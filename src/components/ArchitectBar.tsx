import { ChangeEvent, ClipboardEvent, DragEvent, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  LayoutDashboard,
  Sparkles,
  Trash2,
  Zap
} from 'lucide-react';
import {
  BrdDepth,
  BrdDocument,
  CompressionReport,
  RequirementAttachment,
  ScreenDesignTheme,
  SupabaseConfig,
  ViewMode
} from '../types/brd';
import { analyzeUploadedReferenceImage } from '../utils/imageAnalyzer';
import { processAndUploadAttachment } from '../utils/supabaseSync';
import { generateUrgentBrd } from '../utils/urgentGenerator';

interface ArchitectBarProps {
  supabaseConfig: SupabaseConfig;
  compressionStats: Pick<CompressionReport, 'originalBytes' | 'compressedBytes' | 'savingsPct'> | null;
  onCreateDoc: (doc: BrdDocument, openView?: ViewMode) => void;
  onOpenAdvancedModal: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const THINKING_STEPS = [
  '🔍 Reading requirement & analyzing visual screen layout...',
  '🎯 Senior Product Head framing simple non-tech flows & edge cases...',
  '🏛️ Ops, Policy, Credit & Compliance Heads verifying rules & gaps...',
  '🎨 Senior UI/UX Designer building high-tech interactive screens...',
  '🗜️ Master_Compressor (LLP1) packing workspace cleanly...'
];

export function ArchitectBar({
  supabaseConfig,
  compressionStats,
  onCreateDoc,
  onOpenAdvancedModal,
  onNotify
}: ArchitectBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [depth, setDepth] = useState<BrdDepth>('main-only');
  const [attachments, setAttachments] = useState<RequirementAttachment[]>([]);
  const [analyzedTheme, setAnalyzedTheme] = useState<ScreenDesignTheme | undefined>(undefined);
  const [thinkingStep, setThinkingStep] = useState<number>(-1);
  const [dragActive, setDragActive] = useState(false);

  const ingestImageFiles = async (files: File[]) => {
    const imgFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imgFiles.length === 0) return;

    for (const file of imgFiles) {
      try {
        const { attachment, uploadedToSupabase } = await processAndUploadAttachment(
          file,
          supabaseConfig
        );
        attachment.purpose = 'screen-inspiration';
        const theme = await analyzeUploadedReferenceImage(attachment, prompt);
        setAnalyzedTheme(theme);
        setAttachments((prev) => [...prev, attachment]);
        onNotify(
          'success',
          `Screen reference "${file.name}" analyzed (${theme.layoutArchetype}, ${attachment.savingsPct}% compressed${uploadedToSupabase ? ', synced to Supabase' : ''}).`
        );
      } catch {
        onNotify('error', `Failed to analyze "${file.name}".`);
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    void ingestImageFiles(files);
    e.target.value = '';
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const files: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      void ingestImageFiles(files);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer?.files || []);
    void ingestImageFiles(files);
  };

  const handleArchitect = async (openView: ViewMode) => {
    if (!prompt.trim() && attachments.length === 0) {
      onOpenAdvancedModal();
      return;
    }

    setThinkingStep(0);
    for (let i = 1; i < THINKING_STEPS.length; i++) {
      await new Promise((r) => setTimeout(r, 70));
      setThinkingStep(i);
    }

    const doc = generateUrgentBrd({
      notes: prompt.trim() || `Advanced high-tech UI screens inspired by ${attachments[0]?.name || 'uploaded reference'}`,
      templateId: 'auto',
      depth,
      attachments,
      screenTheme: analyzedTheme,
      includeAttachmentsInBrd: false
    });

    setThinkingStep(-1);
    onCreateDoc(doc, openView);
    setPrompt('');
    setAttachments([]);
    setAnalyzedTheme(undefined);
    onNotify(
      'success',
      `Architected "${doc.metadata.title}" (${doc.screens.length} high-tech screens & ${doc.suggestions.length} gap suggestions).`
    );
  };

  if (collapsed) {
    return (
      <div className="architect-collapsed no-print">
        <button
          type="button"
          className="link-btn"
          onClick={() => setCollapsed(false)}
        >
          <Sparkles size={13} />
          <span>Expand AI Product &amp; UI/UX Architect Bar</span>
          <ChevronDown size={13} />
        </button>
        {compressionStats && (
          <span className="architect-stat-pill">
            🗜️ Master_Compressor: {compressionStats.savingsPct}% saved ({Math.round(compressionStats.compressedBytes / 1024)} KB)
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      className={`architect-bar no-print ${dragActive ? 'drag-over' : ''}`}
      aria-label="Agentic AI Product & UI/UX Architect"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      <div className="architect-top">
        <div className="architect-title-group">
          <span className="architect-glow-dot" aria-hidden="true" />
          <strong>🧠 AI Product Head &amp; Senior UI/UX Studio</strong>
          <span className="architect-badge-free">♾️ Unlimited • Plain Language • Deep Scenarios</span>
          {compressionStats && (
            <span className="architect-stat-pill">
              🗜️ LLP1 {compressionStats.savingsPct}% saved
            </span>
          )}
        </div>

        <div className="toolbar-left">
          <div className="segmented" role="group" aria-label="Quick Architect BRD Mode">
            {(
              [
                ['one-pager', '📄 1-Pager'],
                ['main-only', '⚡ Main Only'],
                ['full', '📚 Full BRD']
              ] as Array<[BrdDepth, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${depth === val ? 'active' : ''}`}
                onClick={() => setDepth(val)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Collapse Architect Bar"
            onClick={() => setCollapsed(true)}
            title="Minimize bar"
          >
            <ChevronUp size={15} />
          </button>
        </div>
      </div>

      <div className="architect-input-row">
        <input
          type="text"
          aria-label="Describe product idea or paste screenshot"
          placeholder="Describe your requirement in a few words OR paste/drop a screen image (Ctrl+V) — AI thinks as Product, UI/UX, Ops, Policy, Credit & Compliance..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (prompt.trim() || attachments.length > 0)) {
              e.preventDefault();
              void handleArchitect('split');
            }
          }}
        />

        <label
          className="btn btn-secondary btn-sm upload-btn"
          title="Upload image solely as UI/UX screen inspiration"
        >
          <ImagePlus size={14} />
          <span>Screen Image</span>
          <input type="file" accept="image/*" multiple hidden onChange={handleFileChange} />
        </label>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={thinkingStep >= 0}
          onClick={() => void handleArchitect('split')}
        >
          <Zap size={14} />
          <span>Generate BRD + Screens</span>
        </button>

        <button
          type="button"
          className="btn btn-accent btn-sm"
          disabled={thinkingStep >= 0}
          onClick={() => void handleArchitect('screens')}
        >
          <LayoutDashboard size={14} />
          <span>Design Screens Only</span>
        </button>
      </div>

      {thinkingStep >= 0 && (
        <div className="thinking-trace" role="status">
          <Sparkles size={14} className="spin" />
          <span>{THINKING_STEPS[thinkingStep]}</span>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="thumb-row">
          {attachments.map((att) => (
            <div key={att.id} className="mini-thumb">
              <img src={att.dataUrl} alt={att.name} />
              <span>
                🎨 Screen ref: {att.name} ({att.savingsPct}% compressed)
              </span>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Remove ${att.name}`}
                onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
