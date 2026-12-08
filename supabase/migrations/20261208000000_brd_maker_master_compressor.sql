-- Migration: BRD Maker + IG-Creation/Master_Compressor (losslesspack) Storage Schema
-- Compatible with Master_Compressor (compressed_records) + Supabase Storage (brd-assets)
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/hqvecofxuxujgboxposc/sql

CREATE TABLE IF NOT EXISTS public.compressed_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Workspace & BRD identifiers
    tenant_id VARCHAR(64) NOT NULL DEFAULT 'brd-maker-default',
    entity_type VARCHAR(64) NOT NULL DEFAULT 'brd_document',
    external_id VARCHAR(128),
    title VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Master_Compressor LLP1 binary container stored as PostgreSQL BYTEA
    payload BYTEA NOT NULL,

    -- Observability, audit & compression telemetry
    algorithm SMALLINT NOT NULL, -- 0=store, 1=gzip, 2=brotli, 3=zstd
    original_size BIGINT NOT NULL,
    compressed_size BIGINT NOT NULL,
    sha256 CHAR(64) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure columns exist even if compressed_records was created earlier by Master_Compressor
ALTER TABLE public.compressed_records ADD COLUMN IF NOT EXISTS external_id VARCHAR(128);
ALTER TABLE public.compressed_records ADD COLUMN IF NOT EXISTS title VARCHAR(255);
ALTER TABLE public.compressed_records ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS idx_compressed_records_tenant_ext
    ON public.compressed_records (tenant_id, entity_type, external_id)
    WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_compressed_records_filter
    ON public.compressed_records (tenant_id, entity_type, recorded_at DESC);

-- Enable Row Level Security (configure policies for your auth model or public studio workspace)
ALTER TABLE public.compressed_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'compressed_records'
          AND policyname = 'brd_maker_workspace_access'
    ) THEN
        CREATE POLICY brd_maker_workspace_access
            ON public.compressed_records
            FOR ALL
            TO anon, authenticated
            USING (true)
            WITH CHECK (true);
    END IF;
END $$;

-- Storage bucket for Master_Compressor WebP-compressed requirement screenshots & wireframes
INSERT INTO storage.buckets (id, name, public)
VALUES ('brd-assets', 'brd-assets', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND policyname = 'brd_assets_public_rw'
    ) THEN
        CREATE POLICY brd_assets_public_rw
            ON storage.objects
            FOR ALL
            TO anon, authenticated
            USING (bucket_id = 'brd-assets')
            WITH CHECK (bucket_id = 'brd-assets');
    END IF;
END $$;
