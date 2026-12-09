import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { BrdDocument, CompressionReport, RequirementAttachment, SupabaseConfig } from '../types/brd';
import { hydrateBrdDocument } from './markdownImport';
import {
  compressJsonLlp1,
  compressRequirementImage,
  decompressJsonLlp1
} from './masterCompressor';
import { createId } from './id';

export const DEFAULT_SUPABASE_URL = 'https://hqvecofxuxujgboxposc.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_CvWZzHlJo_xXMOumx3l4gg_N4NhZaX3';

const SUPABASE_CONFIG_KEY = 'brd_maker_v1_supabase';

export const DEFAULT_SUPABASE_CONFIG: SupabaseConfig = {
  url: DEFAULT_SUPABASE_URL,
  anonKey: DEFAULT_SUPABASE_ANON_KEY,
  workspaceId: 'brd-maker-default',
  bucketName: 'brd-assets',
  autoSync: true
};

export function loadSupabaseConfig(): SupabaseConfig {
  try {
    const raw = globalThis.localStorage?.getItem(SUPABASE_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_SUPABASE_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
    return {
      url: (parsed.url || DEFAULT_SUPABASE_URL).trim(),
      anonKey: (parsed.anonKey || DEFAULT_SUPABASE_ANON_KEY).trim(),
      workspaceId: (parsed.workspaceId || 'brd-maker-default').trim(),
      bucketName: (parsed.bucketName || 'brd-assets').trim(),
      autoSync: parsed.autoSync !== undefined ? Boolean(parsed.autoSync) : true
    };
  } catch {
    return { ...DEFAULT_SUPABASE_CONFIG };
  }
}

export function saveSupabaseConfig(config: SupabaseConfig): boolean {
  try {
    globalThis.localStorage?.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function createConfiguredSupabaseClient(config: SupabaseConfig): SupabaseClient {
  if (!config.url.trim() || !config.anonKey.trim()) {
    throw new Error('Supabase Project URL and Anon/Publishable Key are required.');
  }
  return createClient(config.url.trim(), config.anonKey.trim());
}

export interface SupabaseHealthResult {
  connected: boolean;
  needsMigration: boolean;
  message: string;
}

export async function testSupabaseConnection(config: SupabaseConfig): Promise<SupabaseHealthResult> {
  if (!config.url.trim() || !config.anonKey.trim()) {
    return {
      connected: false,
      needsMigration: false,
      message: 'Add your Supabase Anon/Publishable Key to connect to hqvecofxuxujgboxposc.supabase.co.'
    };
  }

  try {
    const client = createConfiguredSupabaseClient(config);
    const { error } = await client
      .from('compressed_records')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    if (error) {
      const msg = error.message || '';
      if (msg.includes('relation') && msg.includes('does not exist')) {
        return {
          connected: true,
          needsMigration: true,
          message: 'Connected to Supabase! Run the Master_Compressor SQL setup script in SQL Editor to create compressed_records.'
        };
      }
      if (error.code === '42P01') {
        return {
          connected: true,
          needsMigration: true,
          message: 'Connected to Supabase! Create the compressed_records table using the SQL migration below.'
        };
      }
      return {
        connected: false,
        needsMigration: false,
        message: `Supabase error: ${msg}`
      };
    }

    return {
      connected: true,
      needsMigration: false,
      message: 'Connected to Supabase + Master_Compressor (compressed_records ready).'
    };
  } catch (err) {
    return {
      connected: false,
      needsMigration: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase.'
    };
  }
}

interface CompressedRecordRow {
  id: string;
  tenant_id: string;
  entity_type: string;
  external_id?: string | null;
  title?: string | null;
  status: string;
  payload: string;
  algorithm: number;
  original_size: number;
  compressed_size: number;
  sha256: string;
  recorded_at: string;
}

export async function syncBrdToSupabase(
  doc: BrdDocument,
  config: SupabaseConfig
): Promise<{ report: CompressionReport; recordId?: string }> {
  const client = createConfiguredSupabaseClient(config);
  const { byteaHex, report } = await compressJsonLlp1(doc);

  const rowPayload = {
    tenant_id: config.workspaceId || 'brd-maker-default',
    entity_type: 'brd_document',
    external_id: doc.id,
    title: doc.metadata.title || 'Untitled BRD',
    status: doc.metadata.status.toUpperCase(),
    recorded_at: doc.updatedAt || new Date().toISOString(),
    payload: byteaHex,
    algorithm: report.algorithmId,
    original_size: report.originalBytes,
    compressed_size: report.compressedBytes,
    sha256: report.sha256Hex
  };

  // Check if record exists for (tenant_id, entity_type, external_id) cleanly without requiring upsert conflict constraints
  const { data: existing, error: lookupError } = await client
    .from('compressed_records')
    .select('id')
    .eq('tenant_id', rowPayload.tenant_id)
    .eq('entity_type', 'brd_document')
    .eq('external_id', doc.id)
    .limit(1);

  if (lookupError) {
    throw new Error(`Supabase lookup failed: ${lookupError.message}`);
  }

  if (existing && existing.length > 0) {
    const existingId = (existing[0] as { id: string }).id;
    const { error: updateErr } = await client
      .from('compressed_records')
      .update(rowPayload)
      .eq('id', existingId);
    if (updateErr) throw new Error(`Supabase update failed: ${updateErr.message}`);
    return { report, recordId: existingId };
  }

  const { data: inserted, error: insertErr } = await client
    .from('compressed_records')
    .insert(rowPayload)
    .select('id')
    .single();

  if (insertErr) throw new Error(`Supabase insert failed: ${insertErr.message}`);
  return { report, recordId: (inserted as { id?: string } | null)?.id };
}

export async function fetchBrdsFromSupabase(config: SupabaseConfig): Promise<{
  docs: BrdDocument[];
  totalOriginalBytes: number;
  totalCompressedBytes: number;
}> {
  const client = createConfiguredSupabaseClient(config);
  const { data, error } = await client
    .from('compressed_records')
    .select('*')
    .eq('tenant_id', config.workspaceId || 'brd-maker-default')
    .eq('entity_type', 'brd_document')
    .order('recorded_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Supabase fetch failed: ${error.message}`);
  }

  const rows = (data || []) as CompressedRecordRow[];
  const docs: BrdDocument[] = [];
  let totalOriginalBytes = 0;
  let totalCompressedBytes = 0;

  for (const row of rows) {
    totalOriginalBytes += Number(row.original_size || 0);
    totalCompressedBytes += Number(row.compressed_size || 0);
    if (typeof row.payload === 'string' && row.payload.length > 0) {
      const unpacked = await decompressJsonLlp1<Partial<BrdDocument>>(row.payload);
      docs.push(hydrateBrdDocument(unpacked));
    }
  }

  return { docs, totalOriginalBytes, totalCompressedBytes };
}

export async function processAndUploadAttachment(
  file: File,
  config: SupabaseConfig,
  notes = ''
): Promise<{ attachment: RequirementAttachment; uploadedToSupabase: boolean }> {
  const compressed = await compressRequirementImage(file);
  const attachment: RequirementAttachment = {
    id: createId('img'),
    name: file.name,
    mimeType: compressed.mimeType,
    originalBytes: compressed.originalBytes,
    compressedBytes: compressed.compressedBytes,
    savingsPct: compressed.savingsPct,
    width: compressed.width,
    height: compressed.height,
    sha256: compressed.sha256,
    dataUrl: compressed.dataUrl,
    notes: notes.trim() || `Reference visual uploaded (${compressed.width || '?'}x${compressed.height || '?'}).`
  };

  if (!config.url.trim() || !config.anonKey.trim()) {
    return { attachment, uploadedToSupabase: false };
  }

  try {
    const client = createConfiguredSupabaseClient(config);
    const path = `${config.workspaceId || 'brd-maker-default'}/${attachment.id}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}.webp`;
    const { error } = await client.storage.from(config.bucketName || 'brd-assets').upload(
      path,
      compressed.bytes,
      {
        contentType: compressed.mimeType,
        upsert: true
      }
    );
    if (!error) {
      attachment.storagePath = path;
      return { attachment, uploadedToSupabase: true };
    }
    return { attachment, uploadedToSupabase: false };
  } catch {
    return { attachment, uploadedToSupabase: false };
  }
}

export const MASTER_COMPRESSOR_SQL_SETUP = `-- Run once in Supabase SQL Editor: https://supabase.com/dashboard/project/hqvecofxuxujgboxposc/sql
CREATE TABLE IF NOT EXISTS public.compressed_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL DEFAULT 'brd-maker-default',
    entity_type VARCHAR(64) NOT NULL DEFAULT 'brd_document',
    external_id VARCHAR(128),
    title VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    payload BYTEA NOT NULL,
    algorithm SMALLINT NOT NULL,
    original_size BIGINT NOT NULL,
    compressed_size BIGINT NOT NULL,
    sha256 CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.compressed_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'compressed_records' AND policyname = 'brd_maker_workspace_access'
    ) THEN
        CREATE POLICY brd_maker_workspace_access ON public.compressed_records
            FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
    END IF;
END $$;

INSERT INTO storage.buckets (id, name, public) VALUES ('brd-assets', 'brd-assets', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'brd_assets_public_rw'
    ) THEN
        CREATE POLICY brd_assets_public_rw ON storage.objects
            FOR ALL TO anon, authenticated USING (bucket_id = 'brd-assets') WITH CHECK (bucket_id = 'brd-assets');
    END IF;
END $$;`;
