import { useState } from 'react';
import { Loader2, Sparkles, X, Zap } from 'lucide-react';
import { BRD_TEMPLATES } from '../data/templates';
import { AiSettings, BrdDepth, BrdDocument } from '../types/brd';
import { aiGenerateBrd } from '../utils/aiAssistant';
import { generateUrgentBrd } from '../utils/urgentGenerator';

interface QuickCreateModalProps {
  isOpen: boolean;
  aiSettings: AiSettings;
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

export function QuickCreateModal({
  isOpen,
  aiSettings,
  onClose,
  onCreate,
  onOpenAiSettings,
  onNotify
}: QuickCreateModalProps) {
  const [tab, setTab] = useState<'brief' | 'templates'>('brief');
  const [notes, setNotes] = useState('');
  const [templateId, setTemplateId] = useState('auto');
  const [depth, setDepth] = useState<BrdDepth>('standard');
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [targetLaunchDate, setTargetLaunchDate] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  if (!isOpen) return null;

  const handleInstantGenerate = () => {
    const doc = generateUrgentBrd({
      notes,
      templateId,
      depth,
      title,
      owner,
      targetLaunchDate
    });
    onCreate(doc);
    onNotify('success', `Created "${doc.metadata.title}" in under 1 second.`);
    onClose();
  };

  const handleAiGenerate = async () => {
    if (!aiSettings.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    if (!notes.trim() && !title.trim()) {
      onNotify('error', 'Enter a brief or title for AI to draft.');
      return;
    }
    setLoadingAi(true);
    try {
      const prompt = [title ? `Title: ${title}` : '', owner ? `Owner: ${owner}` : '', notes]
        .filter(Boolean)
        .join('\n');
      const doc = await aiGenerateBrd(prompt, aiSettings);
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
            <h3 id="quick-create-title">60-Second Urgent BRD Generator</h3>
            <p className="muted-text">
              Paste raw meeting notes, Slack threads, or pick a ready domain blueprint.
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
            <span>From Urgent Brief / Notes</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'templates' ? 'active' : ''}`}
            onClick={() => setTab('templates')}
          >
            <span>Browse Domain Blueprints ({BRD_TEMPLATES.length})</span>
          </button>
        </div>

        {tab === 'brief' ? (
          <div className="modal-body">
            <div className="form-grid">
              <label className="field">
                <span>BRD Title (optional — auto-detected)</span>
                <input
                  type="text"
                  placeholder="e.g., Instant Partner Webhook Sync"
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
                <span>Detail Depth</span>
                <select value={depth} onChange={(e) => setDepth(e.target.value as BrdDepth)}>
                  <option value="express">Express 1-Pager (Urgent Executive)</option>
                  <option value="standard">Standard Executive BRD (All 12 Sections)</option>
                  <option value="enterprise">Enterprise Comprehensive</option>
                </select>
              </label>
              <label className="field">
                <span>Target Launch Date (optional)</span>
                <input
                  type="date"
                  value={targetLaunchDate}
                  onChange={(e) => setTargetLaunchDate(e.target.value)}
                />
              </label>
            </div>

            <div className="field mt-sm">
              <div className="field-header-inline">
                <span>Raw Notes / Slack Thread / Requirements Dump</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setNotes(SAMPLE_NOTES)}
                >
                  Load Sample Urgent Notes
                </button>
              </div>
              <textarea
                rows={7}
                placeholder="Paste bullets, problems, KPIs, risks, out-of-scope notes, or even a 2-sentence urgent idea..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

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
                <span>{aiSettings.apiKey ? 'Draft with AI' : 'Configure AI Key'}</span>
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
                      const doc = tpl.build({ depth });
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
