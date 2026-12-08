// Supabase Edge Function: brd-architect
// Handles server-side Master_Compressor (LLP1) archive reads/writes & optional AI proxy
// Deploy via: supabase functions deploy brd-architect

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const client = createClient(supabaseUrl, supabaseKey);

    const body = (await req.json()) as {
      action: 'stats' | 'save' | 'list';
      tenantId?: string;
      record?: Record<string, unknown>;
    };

    const tenantId = body.tenantId || 'brd-maker-default';

    if (body.action === 'stats') {
      const { data, error } = await client
        .from('compressed_records')
        .select('original_size, compressed_size')
        .eq('tenant_id', tenantId)
        .eq('entity_type', 'brd_document');

      if (error) throw error;
      const rows = data || [];
      const original = rows.reduce((s, r) => s + Number(r.original_size || 0), 0);
      const compressed = rows.reduce((s, r) => s + Number(r.compressed_size || 0), 0);
      const savingsPct = original > 0 ? Number((((original - compressed) / original) * 100).toFixed(1)) : 0;

      return new Response(
        JSON.stringify({ count: rows.length, originalBytes: original, compressedBytes: compressed, savingsPct }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (body.action === 'save' && body.record) {
      const { data, error } = await client
        .from('compressed_records')
        .insert({ ...body.record, tenant_id: tenantId })
        .select('id')
        .single();
      if (error) throw error;
      return new Response(JSON.stringify({ saved: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { data, error } = await client
      .from('compressed_records')
      .select('id, external_id, title, status, algorithm, original_size, compressed_size, sha256, recorded_at')
      .eq('tenant_id', tenantId)
      .eq('entity_type', 'brd_document')
      .order('recorded_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return new Response(JSON.stringify({ records: data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
