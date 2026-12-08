import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  ExternalLink,
  Loader2,
  RefreshCw,
  X
} from 'lucide-react';
import { BrdDocument, CompressionReport, SupabaseConfig } from '../types/brd';
import {
  MASTER_COMPRESSOR_SQL_SETUP,
  fetchBrdsFromSupabase,
  syncBrdToSupabase,
  testSupabaseConnection
} from '../utils/supabaseSync';

interface SupabaseModalProps {
  isOpen: boolean;
  config: SupabaseConfig;
  doc: BrdDocument;
  onClose: () => void;
  onSaveConfig: (next: SupabaseConfig) => void;
  onPullDocs: (docs: BrdDocument[]) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function SupabaseModal({
  isOpen,
  config,
  doc,
  onClose,
  onSaveConfig,
  onPullDocs,
  onNotify
}: SupabaseModalProps) {
  const [url, setUrl] = useState(config.url);
  const [anonKey, setAnonKey] = useState(config.anonKey);
  const [workspaceId, setWorkspaceId] = useState(config.workspaceId);
  const [bucketName, setBucketName] = useState(config.bucketName);
  const [autoSync, setAutoSync] = useState(config.autoSync);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [needsSql, setNeedsSql] = useState(false);
  const [lastReport, setLastReport] = useState<CompressionReport | null>(null);

  useEffect(() => {
    if (isOpen) {
      setUrl(config.url);
      setAnonKey(config.anonKey);
      setWorkspaceId(config.workspaceId);
      setBucketName(config.bucketName);
      setAutoSync(config.autoSync);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const currentCfg = (): SupabaseConfig => ({
    url: url.trim(),
    anonKey: anonKey.trim(),
    workspaceId: workspaceId.trim() || 'brd-maker-default',
    bucketName: bucketName.trim() || 'brd-assets',
    autoSync
  });

  const handleSave = () => {
    const next = currentCfg();
    onSaveConfig(next);
    onNotify('success', 'Saved Supabase + Master_Compressor settings.');
  };

  const handleTest = async () => {
    const next = currentCfg();
    onSaveConfig(next);
    setBusy(true);
    try {
      const res = await testSupabaseConnection(next);
      setStatusMsg(res.message);
      setNeedsSql(res.needsMigration);
      onNotify(res.connected && !res.needsMigration ? 'success' : 'info', res.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePushActive = async () => {
    const next = currentCfg();
    onSaveConfig(next);
    setBusy(true);
    try {
      const { report } = await syncBrdToSupabase(doc, next);
      setLastReport(report);
      setStatusMsg(
        `Synced "${doc.metadata.title}" via Master_Compressor LLP1 (${report.originalBytes} B -> ${report.compressedBytes} B, ${report.savingsPct}% saved).`
      );
      onNotify('success', `Compressed (${report.savingsPct}% saved) & saved to Supabase!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Supabase sync failed.';
      setStatusMsg(msg);
      if (msg.toLowerCase().includes('compressed_records')) setNeedsSql(true);
      onNotify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handlePullAll = async () => {
    const next = currentCfg();
    onSaveConfig(next);
    setBusy(true);
    try {
      const { docs, totalOriginalBytes, totalCompressedBytes } =
        await fetchBrdsFromSupabase(next);
      if (docs.length === 0) {
        setStatusMsg('Connected! No compressed BRDs stored yet in this workspace.');
        onNotify('info', 'No BRDs found in Supabase yet.');
      } else {
        onPullDocs(docs);
        const pct =
          totalOriginalBytes > 0
            ? Number((((totalOriginalBytes - totalCompressedBytes) / totalOriginalBytes) * 100).toFixed(1))
            : 0;
        setStatusMsg(
          `Restored ${docs.length} BRD(s) from Supabase (${totalCompressedBytes} B vs ${totalOriginalBytes} B raw — ${pct}% space saved).`
        );
        onNotify('success', `Loaded ${docs.length} compressed BRD(s) from Supabase.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fetch from Supabase failed.';
      setStatusMsg(msg);
      onNotify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(MASTER_COMPRESSOR_SQL_SETUP);
      onNotify('success', 'Copied Master_Compressor SQL setup script!');
    } catch {
      onNotify('error', 'Clipboard unavailable.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="supabase-modal-title">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div>
            <h3 id="supabase-modal-title">Supabase + Master_Compressor Cloud Sync</h3>
            <p className="muted-text">
              Compresses BRDs, screens, and images using <code>IG-Creation/Master_Compressor</code> (<code>LLP1</code> + SHA-256 + WebP) before storing in your Supabase project.
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <label className="field span-2">
              <span>Supabase Project URL</span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://hqvecofxuxujgboxposc.supabase.co"
              />
            </label>
            <label className="field span-2">
              <span>Supabase Anon / Publishable Key (from Project Settings -&gt; API)</span>
              <input
                type="password"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJ... or sb_publishable_..."
              />
            </label>
            <label className="field">
              <span>Workspace / Tenant ID</span>
              <input
                type="text"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Image Storage Bucket</span>
              <input
                type="text"
                value={bucketName}
                onChange={(e) => setBucketName(e.target.value)}
              />
            </label>
          </div>

          <div className="toolbar-row mt-sm">
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
              />
              <span>Auto-sync updates in background (when key set)</span>
            </label>
            <div className="toolbar-left">
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleSave}>
                Save Config
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={handleTest}
              >
                {busy ? <Loader2 size={13} className="spin" /> : <RefreshCw size={13} />}
                <span>Test Connection</span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <div className="doc-callout mt-sm">
              <Database size={14} /> <span>{statusMsg}</span>
            </div>
          )}

          {lastReport && (
            <div className="health-all-good mt-sm">
              <CheckCircle2 size={16} />
              <span>
                LLP1 ({lastReport.algorithmName}) • {lastReport.originalBytes} B -&gt;{' '}
                {lastReport.compressedBytes} B ({lastReport.savingsPct}% saved) • SHA-256:{' '}
                <code>{lastReport.sha256Hex.slice(0, 12)}...</code>
              </span>
            </div>
          )}

          <div className="toolbar-row mt-md">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !anonKey.trim()}
              onClick={handlePushActive}
            >
              <CloudUpload size={15} />
              <span>Compress & Save Active BRD to Supabase</span>
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={busy || !anonKey.trim()}
              onClick={handlePullAll}
            >
              <CloudDownload size={15} />
              <span>Pull & Decompress BRDs from Supabase</span>
            </button>
          </div>

          <div className="modify-panel mt-md">
            <div className="field-header-inline">
              <h4>First-Time Table Setup (Master_Compressor SQL)</h4>
              <div className="toolbar-left">
                <button type="button" className="link-btn" onClick={handleCopySql}>
                  <Copy size={12} /> Copy SQL
                </button>
                <a
                  className="link-btn"
                  href="https://supabase.com/dashboard/project/hqvecofxuxujgboxposc/sql"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Supabase SQL Editor <ExternalLink size={12} />
                </a>
              </div>
            </div>
            {needsSql && (
              <p className="proto-inline-warn">
                Run this SQL once in your Supabase SQL Editor so <code>compressed_records</code> and{' '}
                <code>brd-assets</code> storage bucket exist.
              </p>
            )}
            <textarea rows={5} readOnly value={MASTER_COMPRESSOR_SQL_SETUP} />
          </div>
        </div>
      </div>
    </div>
  );
}
