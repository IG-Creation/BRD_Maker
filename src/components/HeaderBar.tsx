import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  LayoutDashboard,
  Moon,
  Plus,
  Printer,
  Redo2,
  Search,
  Sparkles,
  Sun,
  Undo2,
  Upload,
  Zap
} from 'lucide-react';
import { BrdDocument, HealthReport, ViewMode } from '../types/brd';

interface HeaderBarProps {
  doc: BrdDocument;
  docs: BrdDocument[];
  health: HealthReport;
  viewMode: ViewMode;
  theme: 'light' | 'dark';
  canUndo: boolean;
  canRedo: boolean;
  hasAiKey: boolean;
  hasSupabase: boolean;
  onSelectDoc: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onToggleTheme: () => void;
  onOpenQuickCreate: () => void;
  onOpenQuickModify: () => void;
  onOpenImport: () => void;
  onOpenHealth: () => void;
  onOpenSnapshots: () => void;
  onOpenAiSettings: () => void;
  onOpenSupabase: () => void;
  onExportDocx: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onPrintPdf: () => void;
  onCopyMarkdown: () => void;
  onCopySlack: () => void;
  onCopyJira: () => void;
}

export function HeaderBar({
  doc,
  docs,
  health,
  viewMode,
  theme,
  canUndo,
  canRedo,
  hasAiKey,
  hasSupabase,
  onSelectDoc,
  onUndo,
  onRedo,
  onChangeViewMode,
  onToggleTheme,
  onOpenQuickCreate,
  onOpenQuickModify,
  onOpenImport,
  onOpenHealth,
  onOpenSnapshots,
  onOpenAiSettings,
  onOpenSupabase,
  onExportDocx,
  onExportMarkdown,
  onExportJson,
  onPrintPdf,
  onCopyMarkdown,
  onCopySlack,
  onCopyJira
}: HeaderBarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [exportOpen]);

  const healthColor =
    health.score >= 85 ? 'health-good' : health.score >= 60 ? 'health-warn' : 'health-low';

  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <div className="brand">
          <div className="brand-badge" aria-hidden="true">
            <Zap size={16} />
          </div>
          <div>
            <div className="brand-title">BRD Maker</div>
            <div className="brand-sub">Rapid PM Studio</div>
          </div>
        </div>

        <div className="doc-selector-wrap">
          <select
            aria-label="Active BRD document"
            className="doc-select"
            value={doc.id}
            onChange={(e) => onSelectDoc(e.target.value)}
          >
            {docs.map((item) => (
              <option key={item.id} value={item.id}>
                {item.metadata.docCode} — {item.metadata.title || 'Untitled BRD'} (v
                {item.metadata.version})
              </option>
            ))}
          </select>
          <span className={`status-pill status-${doc.metadata.status.toLowerCase().replace(/\s+/g, '-')}`}>
            {doc.metadata.status}
          </span>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="btn-group" aria-label="History controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 size={15} />
          </button>
        </div>

        <button
          type="button"
          className={`btn btn-sm health-pill ${healthColor}`}
          onClick={onOpenHealth}
          title="Inspect BRD readiness score"
        >
          <Activity size={14} />
          <span>{health.score}% {health.grade}</span>
        </button>

        <div className="segmented" role="group" aria-label="Workspace view mode">
          <button
            type="button"
            className={`seg-btn ${viewMode === 'editor' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('editor')}
          >
            Edit
          </button>
          <button
            type="button"
            className={`seg-btn ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('split')}
          >
            Split
          </button>
          <button
            type="button"
            className={`seg-btn ${viewMode === 'preview' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('preview')}
          >
            Preview
          </button>
          <button
            type="button"
            className={`seg-btn ${viewMode === 'insights' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('insights')}
            title="What-If Scenarios, Edge Cases & Smart Suggestions (separate from core BRD)"
          >
            Scenarios &amp; Ideas
          </button>
          <button
            type="button"
            className={`seg-btn ${viewMode === 'screens' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('screens')}
            title="Interactive UI/UX Screen Prototypes"
          >
            <LayoutDashboard size={12} /> Screens
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenQuickModify}
          title="Quick Modify, Find & Replace (Ctrl+K)"
        >
          <Search size={14} />
          <span>Quick Modify</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenSnapshots}
          title="Version Snapshots & Diff"
        >
          <History size={14} />
          <span>Versions</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenImport}
          title="Import Markdown, JSON, or Notes"
        >
          <Upload size={14} />
          <span>Import</span>
        </button>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenQuickCreate}
          title="Create a new BRD in 60 seconds"
        >
          <Plus size={14} />
          <span>New BRD</span>
        </button>

        <div className="dropdown" ref={exportRef}>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() => setExportOpen((v) => !v)}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
          >
            <Download size={14} />
            <span>Export</span>
            <ChevronDown size={13} />
          </button>
          {exportOpen && (
            <div className="dropdown-menu" role="menu">
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportDocx();
                }}
              >
                <FileText size={15} />
                <span>Download Word (.docx)</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onPrintPdf();
                }}
              >
                <Printer size={15} />
                <span>Print / Save as PDF</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportMarkdown();
                }}
              >
                <FileSpreadsheet size={15} />
                <span>Download Markdown (.md)</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportJson();
                }}
              >
                <Download size={15} />
                <span>Download JSON Backup (.brd.json)</span>
              </button>
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onCopyMarkdown();
                }}
              >
                <Copy size={15} />
                <span>Copy as Markdown</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onCopySlack();
                }}
              >
                <Copy size={15} />
                <span>Copy 1-Page Slack / Teams Brief</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onCopyJira();
                }}
              >
                <Copy size={15} />
                <span>Copy Jira / Confluence Markup</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className={`btn btn-secondary btn-sm ${hasSupabase ? 'ai-connected' : ''}`}
          onClick={onOpenSupabase}
          title="Connect Supabase + Master_Compressor Cloud Sync"
          aria-label="Supabase sync"
        >
          <Database size={14} />
          <span>{hasSupabase ? 'Supabase Sync' : 'Supabase'}</span>
        </button>

        <button
          type="button"
          className={`btn btn-ghost btn-sm ${hasAiKey ? 'ai-connected' : ''}`}
          onClick={onOpenAiSettings}
          title={hasAiKey ? 'AI Copilot Configured' : 'Configure Optional AI Key'}
          aria-label="AI settings"
        >
          <Sparkles size={15} />
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </div>
    </header>
  );
}
