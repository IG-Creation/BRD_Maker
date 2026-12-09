import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTemplateById } from '../data/templates';
import {
  byteaHexToBytes,
  bytesToByteaHex,
  compressJsonLlp1,
  compressRequirementImage,
  compressTextLlp1,
  decompressJsonLlp1,
  decompressTextLlp1,
  inspectLlp1Container
} from '../utils/masterCompressor';
import {
  DEFAULT_SUPABASE_ANON_KEY,
  DEFAULT_SUPABASE_URL,
  loadSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection
} from '../utils/supabaseSync';

describe('Master_Compressor (LLP1) & Supabase Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('compresses and decompresses text and BRD JSON via LLP1 container with CRC32 & SHA-256 verification', async () => {
    const doc = getTemplateById('credit-lending').build();
    const { container, byteaHex, report } = await compressJsonLlp1(doc);

    expect(byteaHex.startsWith('\\x')).toBe(true);
    const header = inspectLlp1Container(container);
    expect(header.magic).toBe('LLP1');
    expect(header.version).toBe(1);
    expect(header.sha256Hex).toBe(report.sha256Hex);

    const roundtrip = await decompressJsonLlp1<typeof doc>(byteaHex);
    expect(roundtrip.id).toBe(doc.id);
    expect(roundtrip.metadata.title).toBe(doc.metadata.title);
    expect(roundtrip.screens).toHaveLength(doc.screens.length);
    expect(roundtrip.governanceRules).toHaveLength(doc.governanceRules.length);

    // Bytea hex helpers roundtrip cleanly
    const bytes = byteaHexToBytes(byteaHex);
    expect(bytesToByteaHex(bytes)).toBe(byteaHex);
  });

  it('detects header tampering and payload corruption via CRC32 / SHA-256 checks', async () => {
    const { container } = await compressTextLlp1('Sensitive BRD data payload '.repeat(30));
    const tamperedHeader = container.slice();
    tamperedHeader[15] ^= 0xff;
    await expect(decompressTextLlp1(tamperedHeader)).rejects.toThrow(/CRC32/i);

    const truncated = container.slice(0, 20);
    await expect(decompressTextLlp1(truncated)).rejects.toThrow(/Truncated/i);
  });

  it('processes and computes integrity hash for uploaded image files', async () => {
    const file = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'mockup.png', {
      type: 'image/png'
    });
    const res = await compressRequirementImage(file);
    expect(res.originalBytes).toBe(8);
    expect(res.sha256.length).toBeGreaterThan(10);
    expect(res.dataUrl).toContain('data:');
  });

  it('defaults Supabase URL & publishable key to user project and handles diagnostics', async () => {
    const cfg = loadSupabaseConfig();
    expect(cfg.url).toBe(DEFAULT_SUPABASE_URL);
    expect(cfg.anonKey).toBe(DEFAULT_SUPABASE_ANON_KEY);
    expect(cfg.autoSync).toBe(true);

    const missingKeyRes = await testSupabaseConnection({ ...cfg, anonKey: '' });
    expect(missingKeyRes.connected).toBe(false);
    expect(missingKeyRes.message).toContain('hqvecofxuxujgboxposc.supabase.co');

    const updated = { ...cfg, anonKey: 'test-anon-key' };
    saveSupabaseConfig(updated);
    expect(loadSupabaseConfig().anonKey).toBe('test-anon-key');

    // Mock 42P01 missing compressed_records relation response
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ code: '42P01', message: 'relation "public.compressed_records" does not exist' }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    const missingTableRes = await testSupabaseConnection(updated);
    expect(missingTableRes.connected).toBe(true);
    expect(missingTableRes.needsMigration).toBe(true);
  });
});
