import { ChangeEvent, ClipboardEvent, DragEvent, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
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
import { parseRequirementDocument } from '../utils/docParser';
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
  '🔍 Reading your brief or uploaded doc & screen references...',
  '🔄 Mapping simple step-by-step business flow & rules...',
  '💡 Writing clear real-life examples, what-if scenarios & department checks...',
  '🎨 Designing clean, interactive screens tailored to your flow...',
  '🗜️ Master_Compressor (LLP1) saving cleanly...'
];

export function ArchitectBar({
  supabaseConfig,
  compressionStats,
  onCreateDoc,
  onOpenAdvancedModal,
  onNotify
}: ArchitectBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedInput, setExpandedInput] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [depth, setDepth] = useState<BrdDepth>('main-only');
  const [attachments, setAttachments] = useState<RequirementAttachment[]>([]);
  const [docBrief, setDocBrief] = useState<{ name: string; improvisedBrief: string; lineCount: number } | null>(null);
  const [analyzedTheme, setAnalyzedTheme] = useState<ScreenDesignTheme | undefined>(undefined);
  const [thinkingStep, setThinkingStep] = useState<number>(-1);
  const [dragActive, setDragActive] = useState(false);

  const ingestRequirementDocs = async (files: File[]) => {
    const docFiles = files.filter((f) => !f.type.startsWith('image/'));
    if (docFiles.length === 0) return;
    for (const file of docFiles) {
      try {
        const parsed = await parseRequirementDocument(file);
        setDocBrief({
          name: parsed.fileName,
          improvisedBrief: parsed.improvisedBrief,
          lineCount: parsed.lineCount
        });
        onNotify(
          'success',
          `Read "${parsed.fileName}" (${parsed.lineCount} line(s)) — ready to turn into a human BRD + screens!`
        );
      } catch (err) {
        onNotify(
          'error',
          err instanceof Error ? err.message : `Could not read "${file.name}".`
        );
      }
    }
  };

  const handleDocFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    void ingestRequirementDocs(files);
    e.target.value = '';
  };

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

  const handlePaste = (e: ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    void ingestRequirementDocs(files);
  };

  const handleArchitect = async (openView: ViewMode) => {
    if (!prompt.trim() && attachments.length === 0 && !docBrief) {
      onOpenAdvancedModal();
      return;
    }

    const isTestRuntime =
      (import.meta as { env?: { MODE?: string } }).env?.MODE === 'test' ||
      (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

    setThinkingStep(0);
    for (let i = 1; i < THINKING_STEPS.length; i++) {
      if (!isTestRuntime) {
        await new Promise((r) => setTimeout(r, 420));
      }
      setThinkingStep(i);
    }

    const combinedNotes = [prompt.trim(), docBrief?.improvisedBrief].filter(Boolean).join('\n\n');
    const doc = generateUrgentBrd({
      notes: combinedNotes || `Clear workflow screens inspired by ${attachments[0]?.name || 'uploaded image'}`,
      templateId: 'auto',
      depth,
      attachments,
      screenTheme: analyzedTheme,
      includeAttachmentsInBrd: false
    });

    setThinkingStep(-1);
    onCreateDoc(doc, openView);
    setPrompt('');
    setDocBrief(null);
    setAttachments([]);
    setAnalyzedTheme(undefined);
    onNotify(
      'success',
      `Deep-designed "${doc.metadata.title}" with Screen-by-Screen specs, Role Matrix & ${doc.screens.length} interactive screens.`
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
        {expandedInput ? (
          <textarea
            rows={4}
            aria-label="Describe product idea or paste screenshot"
            placeholder="Share your requirement, filters, table columns, logics ('if user clicks X -> system opens Y'), or drop/paste screen screenshots (Ctrl+V)..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={handlePaste}
          />
        ) : (
          <input
            type="text"
            aria-label="Describe product idea or paste screenshot"
            placeholder="Share requirement, logics & screen details OR paste/drop screen screenshots (Ctrl+V)..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (prompt.trim() || attachments.length > 0 || docBrief)) {
                e.preventDefault();
                void handleArchitect('preview');
              }
            }}
          />
        )}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setExpandedInput((v) => !v)}
          title="Switch between compact bar and multi-line requirement studio"
        >
          {expandedInput ? 'Compact Input' : 'Share Long Brief'}
        </button>

        <label
          className="btn btn-secondary btn-sm upload-btn"
          title="Upload Word (.docx), PDF, TXT, or Markdown requirement document"
        >
          <FileText size={14} />
          <span>Upload Doc</span>
          <input
            type="file"
            accept=".txt,.md,.csv,.json,.html,.htm,.rtf,.docx,.pdf"
            hidden
            onChange={handleDocFileChange}
          />
        </label>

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
          onClick={() => void handleArchitect('preview')}
        >
          <Zap size={14} />
          <span>Create BRD</span>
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

      {(attachments.length > 0 || docBrief) && (
        <div className="thumb-row">
          {docBrief && (
            <div className="mini-thumb">
              <FileText size={14} />
              <span>
                📄 Req Doc: {docBrief.name} ({docBrief.lineCount} lines • will improvise logic &amp; examples)
              </span>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Remove ${docBrief.name}`}
                onClick={() => setDocBrief(null)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}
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
