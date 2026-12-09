import { ChangeEvent, useState } from 'react';
import { FileText, ImagePlus, Loader2, Sparkles, Trash2, X, Zap } from 'lucide-react';
import { BRD_TEMPLATES } from '../data/templates';
import {
  AiSettings,
  BrdDepth,
  BrdDocument,
  PersonaRole,
  RequirementAttachment,
  ScreenDesignTheme,
  SupabaseConfig
} from '../types/brd';
import { ALL_PERSONAS, PERSONA_META } from '../utils/agenticEngine';
import { aiGenerateBrd } from '../utils/aiAssistant';
import { parseRequirementDocument } from '../utils/docParser';
import { analyzeUploadedReferenceImage } from '../utils/imageAnalyzer';
import { processAndUploadAttachment } from '../utils/supabaseSync';
import { generateUrgentBrd } from '../utils/urgentGenerator';

interface QuickCreateModalProps {
  isOpen: boolean;
  aiSettings: AiSettings;
  supabaseConfig: SupabaseConfig;
  onClose: () => void;
  onCreate: (doc: BrdDocument) => void;
  onOpenAiSettings: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const SAMPLE_NOTES = `Title: Customer Self-Serve Refund & Credit Portal
Owner: Maya Lin
Urgent deadline: Must ship before Q4 peak support spike.
Problem: Support team currently processes 400+ manual refund tickets per week in spreadsheets.
- Users must see eligible orders within 30 days of delivery.
- System must calculate automatic pro-rated refund amount and preview store credit bonus.
- Should notify customer via email immediately when refund settles.
- Out of scope: Partial line-item split refunds across multiple cards (Phase 2).
- KPI: Reduce refund support ticket volume by 55% within 45 days.
- Risk: Fraudulent repeat refund abuse on high-value SKUs.`;

const SAMPLE_VENDOR_VERIFICATION_BRIEF = `Vendor Verification Workflow — Legal & Technical Verification
Screen 1 (Modify): Loan Application -> Verification Tab — add Verification Status, Remarks Eye icon, Open Verification Case & View in Queue menu actions, keeping Vendor Status, User Status & Verification Status separate.
Screen 2 (New): Vendor Verification Master Queue (Loan Origination -> Vendor Verification) — App ID, Legal/Technical Type, Branch, Applicant, Loan Amount, Vendor, Stage-Aware TAT red breach alert, Applicant Eye preview, Review & Approve vs View button.
Screen 3 (New): Verification Case Workspace — Read-only Applicant, Loan & Collateral sections; Vendor edits Legal/Technical report + PDF upload while In Progress or Sent Back (Attempt N archive); Approve / Send Back modals with mandatory remarks & Case Timeline.`;

const SAMPLE_CREDIT_BRIEF = `Instant Credit Line Approval & Policy Exception Desk for B2B merchants.
- Check KYC, credit bureau score, and exposure cap ($50k auto-approve limit).
- Route borderline or high-value requests to Maker-Checker Credit & Policy Head screen.
- Block self-approval and enforce 30-day cooling-off after rejection.`;

export function QuickCreateModal({
  isOpen,
  aiSettings,
  supabaseConfig,
  onClose,
  onCreate,
  onOpenAiSettings,
  onNotify
}: QuickCreateModalProps) {
  const [tab, setTab] = useState<'brief' | 'templates'>('brief');
  const [notes, setNotes] = useState('');
  const [templateId, setTemplateId] = useState('auto');
  const [depth, setDepth] = useState<BrdDepth>('full');
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [targetLaunchDate, setTargetLaunchDate] = useState('');
  const [selectedPersonas, setSelectedPersonas] = useState<PersonaRole[]>([
    'product',
    'uiux',
    'ops',
    'policy',
    'credit',
    'compliance'
  ]);
  const [attachments, setAttachments] = useState<RequirementAttachment[]>([]);
  const [analyzedTheme, setAnalyzedTheme] = useState<ScreenDesignTheme | undefined>(undefined);
  const [includeImgInBrd, setIncludeImgInBrd] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);

  if (!isOpen) return null;

  const togglePersona = (role: PersonaRole) => {
    setSelectedPersonas((prev) =>
      prev.includes(role)
        ? prev.length > 1
          ? prev.filter((r) => r !== role)
          : prev
        : [...prev, role]
    );
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const { attachment, uploadedToSupabase } = await processAndUploadAttachment(
          file,
          supabaseConfig
        );
        attachment.purpose = 'screen-inspiration';
        const theme = await analyzeUploadedReferenceImage(attachment, notes);
        setAnalyzedTheme(theme);
        setAttachments((prev) => [...prev, attachment]);
        onNotify(
          'success',
          `Analyzed "${file.name}" (${theme.layoutArchetype}, ${theme.paletteSwatches.slice(0, 2).join(' ')}) & compressed ${attachment.savingsPct}%${uploadedToSupabase ? ' + synced to Supabase' : ''}.`
        );
      } catch {
        onNotify('error', `Could not process "${file.name}".`);
      }
    }
    e.target.value = '';
  };

  const handleDocUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseRequirementDocument(file);
      setNotes((prev) =>
        prev.trim() ? `${prev.trim()}\n\n${parsed.improvisedBrief}` : parsed.improvisedBrief
      );
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanName) setTitle(cleanName);
      }
      onNotify(
        'success',
        `Loaded "${parsed.fileName}" (${parsed.lineCount} lines) & structured rules/examples automatically!`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : `Could not read "${file.name}".`);
    }
    e.target.value = '';
  };

  const handleInstantGenerate = () => {
    const doc = generateUrgentBrd({
      notes,
      templateId,
      depth,
      title,
      owner,
      targetLaunchDate,
      activePersonas: selectedPersonas,
      attachments,
      screenTheme: analyzedTheme,
      includeAttachmentsInBrd: includeImgInBrd
    });
    onCreate(doc);
    onNotify(
      'success',
      `Created "${doc.metadata.title}" with ${doc.screens.length} advanced UI/UX screens & ${doc.suggestions.length} smart suggestions.`
    );
    onClose();
  };

  const handleAiGenerate = async () => {
    if (!aiSettings.apiKey.trim() && aiSettings.provider !== 'ollama') {
      onOpenAiSettings();
      return;
    }
    if (!notes.trim() && !title.trim() && attachments.length === 0) {
      onNotify('error', 'Enter a brief, title, or upload a screenshot for AI to draft.');
      return;
    }
    setLoadingAi(true);
    try {
      const prompt = [
        title ? `Title: ${title}` : '',
        owner ? `Owner: ${owner}` : '',
        `Mode: ${depth}`,
        `Active Senior Roles: ${selectedPersonas.map((p) => PERSONA_META[p].label).join(', ')}`,
        notes
      ]
        .filter(Boolean)
        .join('\n');
      const doc = await aiGenerateBrd(prompt, aiSettings, attachments);
      if (targetLaunchDate) doc.metadata.targetLaunchDate = targetLaunchDate;
      onCreate(doc);
      onNotify('success', `AI drafted "${doc.metadata.title}".`);
      onClose();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quick-create-title">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div>
            <h3 id="quick-create-title">Agentic 60-Second BRD &amp; UI/UX Studio</h3>
            <p className="muted-text">
              Unlimited creation — acts as Senior Product Head, UI/UX Designer, Ops, Policy, Credit &amp; Compliance Heads in plain English.
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'brief' ? 'active' : ''}`}
            onClick={() => setTab('brief')}
          >
            <Zap size={14} />
            <span>From Brief, Notes or Image</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'templates' ? 'active' : ''}`}
            onClick={() => setTab('templates')}
          >
            <span>Domain Blueprints ({BRD_TEMPLATES.length})</span>
          </button>
        </div>

        {tab === 'brief' ? (
          <div className="modal-body">
            <div className="form-grid">
              <label className="field">
                <span>BRD Title (optional — auto-detected)</span>
                <input
                  type="text"
                  placeholder="e.g., Instant Credit Limit Portal"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Product Owner (optional)</span>
                <input
                  type="text"
                  placeholder="e.g., Alex Rivera"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Domain Blueprint</span>
                <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                  <option value="auto">Auto-Detect Best Blueprint</option>
                  {BRD_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>BRD Format Mode</span>
                <select value={depth} onChange={(e) => setDepth(e.target.value as BrdDepth)}>
                  <option value="one-pager">📄 One-Pager BRD (Crisp Executive Summary)</option>
                  <option value="main-only">⚡ Main Content Only (No Objectives/Fluff — Pure Logic &amp; Screens)</option>
                  <option value="full">📚 Full Enterprise BRD (All 17 Sections)</option>
                </select>
              </label>
            </div>

            <div className="persona-bar mt-sm">
              <span className="muted-text">Department Reviewers Included Automatically:</span>
              <div className="persona-chips">
                {ALL_PERSONAS.map((role) => {
                  const meta = PERSONA_META[role];
                  const active = selectedPersonas.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      className={`filter-chip ${active ? 'active' : ''}`}
                      onClick={() => togglePersona(role)}
                    >
                      {meta.emoji} {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field mt-sm">
              <div className="field-header-inline">
                <span>Share Requirement (Short sentence, bullets, or notes)</span>
                <div className="toolbar-left">
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setNotes(SAMPLE_VENDOR_VERIFICATION_BRIEF)}
                  >
                    Load Vendor Verification Example
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setNotes(SAMPLE_CREDIT_BRIEF)}
                  >
                    Load Credit/Policy Brief
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setNotes(SAMPLE_NOTES)}
                  >
                    Load Sample Urgent Notes
                  </button>
                </div>
              </div>
              <textarea
                rows={5}
                placeholder="Type even 1 short sentence — Studio expands every scenario, plain-English rule, missed edge case, and functional UI/UX screens..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="upload-strip mt-sm">
              <label className="btn btn-secondary btn-sm upload-btn">
                <FileText size={14} />
                <span>Upload Requirement Doc (.docx, .pdf, .txt, .md)</span>
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json,.html,.htm,.rtf,.docx,.pdf"
                  hidden
                  onChange={handleDocUpload}
                />
              </label>
              <label className="btn btn-secondary btn-sm upload-btn">
                <ImagePlus size={14} />
                <span>Upload Reference Screen Image</span>
                <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={includeImgInBrd}
                  onChange={(e) => setIncludeImgInBrd(e.target.checked)}
                />
                <span>Also include image inside BRD doc</span>
              </label>
              <label className="field inline-date">
                <input
                  type="date"
                  aria-label="Target Launch Date"
                  value={targetLaunchDate}
                  onChange={(e) => setTargetLaunchDate(e.target.value)}
                />
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="thumb-row mt-xs">
                {attachments.map((att) => (
                  <div key={att.id} className="mini-thumb">
                    <img src={att.dataUrl} alt={att.name} />
                    <span>{att.name} ({att.savingsPct}% saved)</span>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Remove ${att.name}`}
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loadingAi}
                onClick={handleAiGenerate}
              >
                {loadingAi ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                <span>
                  {aiSettings.apiKey || aiSettings.provider === 'ollama'
                    ? 'Draft with External AI'
                    : 'Configure Optional AI Key'}
                </span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleInstantGenerate}
              >
                <Zap size={14} />
                <span>Generate BRD Instantly</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="modal-body">
            <div className="template-grid">
              {BRD_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="template-card">
                  <div className="template-meta">
                    <span className="doc-badge">{tpl.category}</span>
                    <span className="muted-text">~{tpl.estimatedMinutes} min</span>
                  </div>
                  <h4>{tpl.name}</h4>
                  <p>{tpl.tagline}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const doc = tpl.build({ depth, activePersonas: selectedPersonas });
                      onCreate(doc);
                      onNotify('success', `Started from "${tpl.name}".`);
                      onClose();
                    }}
                  >
                    Use Blueprint
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
