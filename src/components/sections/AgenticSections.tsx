import { ChangeEvent } from 'react';
import {
  Check,
  ImagePlus,
  Lightbulb,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react';
import {
  BrdDocument,
  PersonaGovernanceRule,
  PersonaRole,
  ScenarioCase,
  ScenarioCategory,
  SupabaseConfig
} from '../../types/brd';
import {
  ALL_PERSONAS,
  PERSONA_META,
  applySuggestionToBrd,
  synthesizeGovernanceRules,
  synthesizeMissedSuggestions,
  synthesizePlainLanguageScenarios
} from '../../utils/agenticEngine';
import { createId, formatCode } from '../../utils/id';
import { generateUiScreens } from '../../utils/screenGenerator';
import { processAndUploadAttachment } from '../../utils/supabaseSync';

interface AgenticProps {
  doc: BrdDocument;
  supabaseConfig?: SupabaseConfig;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const SCENARIO_CATEGORIES: ScenarioCategory[] = [
  'Happy Path',
  'Validation & Input',
  'Permission & Role',
  'Edge Case',
  'Failure & Retry',
  'Compliance & Audit'
];

export function ScenariosEditor({ doc, onChange, onNotify }: AgenticProps) {
  const update = (id: string, patch: Partial<ScenarioCase>) => {
    onChange((prev) => ({
      ...prev,
      scenarios: prev.scenarios.map((s) => (s.id === id ? { ...s, ...patch } : s))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      scenarios: [
        ...prev.scenarios,
        {
          id: createId('sc'),
          code: formatCode('SC', prev.scenarios.length),
          category: 'Edge Case',
          title: '',
          trigger: '',
          expectedBehavior: '',
          nonTechSummary: '',
          ownerRole: 'product'
        }
      ]
    }));
  };

  const handleResynthesize = () => {
    const context = `${doc.executiveSummary.problemStatement} ${doc.executiveSummary.proposedSolution}`;
    const generated = synthesizePlainLanguageScenarios(
      doc.metadata.title,
      context,
      doc.functionalRequirements,
      doc.activePersonas
    );
    onChange((prev) => ({ ...prev, scenarios: generated }));
    onNotify('success', `Generated ${generated.length} plain-English scenarios & edge cases.`);
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <div className="toolbar-left">
          <button type="button" className="btn btn-primary btn-sm" onClick={add}>
            <Plus size={14} />
            <span>Add Scenario</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleResynthesize}>
            <Sparkles size={14} />
            <span>Auto-Cover All Edge Cases</span>
          </button>
        </div>
        <span className="muted-text">{doc.scenarios.length} scenario(s)</span>
      </div>

      {doc.scenarios.length === 0 ? (
        <div className="empty-state">No scenarios logged yet.</div>
      ) : (
        <div className="card-stack">
          {doc.scenarios.map((sc) => (
            <div key={sc.id} className="item-card">
              <div className="item-card-header">
                <div className="item-card-badges">
                  <input
                    type="text"
                    className="code-input"
                    value={sc.code}
                    onChange={(e) => update(sc.id, { code: e.target.value })}
                  />
                  <select
                    value={sc.category}
                    onChange={(e) =>
                      update(sc.id, { category: e.target.value as ScenarioCategory })
                    }
                  >
                    {SCENARIO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sc.ownerRole}
                    onChange={(e) =>
                      update(sc.id, { ownerRole: e.target.value as PersonaRole })
                    }
                  >
                    {ALL_PERSONAS.map((r) => (
                      <option key={r} value={r}>
                        {PERSONA_META[r].emoji} {PERSONA_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete ${sc.code}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      scenarios: prev.scenarios.filter((s) => s.id !== sc.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field span-2">
                  <span>Scenario Title</span>
                  <input
                    type="text"
                    value={sc.title}
                    onChange={(e) => update(sc.id, { title: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>When This Happens (Trigger)</span>
                  <textarea
                    rows={2}
                    value={sc.trigger}
                    onChange={(e) => update(sc.id, { trigger: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>What System Must Do</span>
                  <textarea
                    rows={2}
                    value={sc.expectedBehavior}
                    onChange={(e) => update(sc.id, { expectedBehavior: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Simple Non-Tech Explanation</span>
                  <input
                    type="text"
                    value={sc.nonTechSummary}
                    onChange={(e) => update(sc.id, { nonTechSummary: e.target.value })}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GovernanceEditor({ doc, onChange, onNotify }: AgenticProps) {
  const togglePersona = (role: PersonaRole) => {
    const active = doc.activePersonas.includes(role)
      ? doc.activePersonas.filter((r) => r !== role)
      : [...doc.activePersonas, role];
    const safeActive: PersonaRole[] = active.length > 0 ? active : ['product', 'uiux'];
    const context = `${doc.executiveSummary.problemStatement} ${doc.executiveSummary.proposedSolution}`;
    const rules = synthesizeGovernanceRules(doc.metadata.title, context, safeActive);
    onChange((prev) => ({
      ...prev,
      activePersonas: safeActive,
      governanceRules: rules
    }));
    onNotify('info', `Updated active senior personas (${safeActive.length}).`);
  };

  const update = (id: string, patch: Partial<PersonaGovernanceRule>) => {
    onChange((prev) => ({
      ...prev,
      governanceRules: prev.governanceRules.map((g) => (g.id === id ? { ...g, ...patch } : g))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      governanceRules: [
        ...prev.governanceRules,
        {
          id: createId('gov'),
          role: 'policy',
          ruleTitle: '',
          plainLanguageRule: '',
          exceptionHandling: '',
          slaOrThreshold: ''
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="persona-bar">
        <span className="muted-text">Active Senior Advisory Roles:</span>
        <div className="persona-chips">
          {ALL_PERSONAS.map((role) => {
            const meta = PERSONA_META[role];
            const active = doc.activePersonas.includes(role);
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

      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Governance Rule</span>
        </button>
        <span className="muted-text">{doc.governanceRules.length} rule(s)</span>
      </div>

      <div className="card-stack">
        {doc.governanceRules.map((g) => (
          <div key={g.id} className="item-card">
            <div className="item-card-header">
              <div className="item-card-badges">
                <select
                  value={g.role}
                  onChange={(e) => update(g.id, { role: e.target.value as PersonaRole })}
                >
                  {ALL_PERSONAS.map((r) => (
                    <option key={r} value={r}>
                      {PERSONA_META[r].emoji} {PERSONA_META[r].label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Delete governance rule"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    governanceRules: prev.governanceRules.filter((i) => i.id !== g.id)
                  }))
                }
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div className="form-grid">
              <label className="field span-2">
                <span>Rule Title</span>
                <input
                  type="text"
                  value={g.ruleTitle}
                  onChange={(e) => update(g.id, { ruleTitle: e.target.value })}
                />
              </label>
              <label className="field span-2">
                <span>Plain-English Rule (Easy for Non-Tech Readers)</span>
                <textarea
                  rows={2}
                  value={g.plainLanguageRule}
                  onChange={(e) => update(g.id, { plainLanguageRule: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Exception / Fallback Handling</span>
                <input
                  type="text"
                  value={g.exceptionHandling}
                  onChange={(e) => update(g.id, { exceptionHandling: e.target.value })}
                />
              </label>
              <label className="field">
                <span>SLA / Threshold</span>
                <input
                  type="text"
                  value={g.slaOrThreshold}
                  onChange={(e) => update(g.id, { slaOrThreshold: e.target.value })}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SuggestionsEditor({ doc, onChange, onNotify }: AgenticProps) {
  const handleScanGaps = () => {
    const context = `${doc.executiveSummary.problemStatement} ${doc.executiveSummary.proposedSolution}`;
    const fresh = synthesizeMissedSuggestions(
      doc.metadata.title,
      context,
      doc.functionalRequirements,
      doc.activePersonas
    );
    onChange((prev) => ({ ...prev, suggestions: fresh }));
    onNotify('success', `Found ${fresh.length} high-impact gap suggestions.`);
  };

  const handleApply = (sugId: string) => {
    const res = applySuggestionToBrd(doc, sugId);
    if (!res.appliedSuggestion) return;
    const context = `${res.doc.executiveSummary.problemStatement} ${res.doc.executiveSummary.proposedSolution}`;
    const updatedScreens = generateUiScreens(
      res.doc.metadata.title,
      context,
      res.doc.functionalRequirements,
      res.doc.governanceRules,
      res.doc.activePersonas,
      res.doc.attachments
    );
    onChange(() => ({ ...res.doc, screens: updatedScreens }));
    onNotify('success', `Applied "${res.appliedSuggestion.title}" to BRD & updated UI screens!`);
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleScanGaps}>
          <RefreshCw size={14} />
          <span>Scan BRD for Missed Scenarios</span>
        </button>
        <span className="muted-text">
          {doc.suggestions.filter((s) => !s.applied).length} open suggestion(s)
        </span>
      </div>

      {doc.suggestions.length === 0 ? (
        <div className="empty-state">
          <ShieldCheck size={16} /> All common edge-case & persona recommendations are covered!
        </div>
      ) : (
        <div className="card-stack">
          {doc.suggestions.map((sug) => {
            const roleMeta = PERSONA_META[sug.role];
            return (
              <div key={sug.id} className={`item-card ${sug.applied ? 'section-disabled' : ''}`}>
                <div className="item-card-header">
                  <div className="item-card-badges">
                    <span className="doc-badge">
                      {roleMeta.emoji} {roleMeta.label}
                    </span>
                    <span className={`status-pill ${sug.impact === 'High' ? 'status-urgent' : 'status-in-review'}`}>
                      {sug.impact} Impact
                    </span>
                  </div>
                  <div className="item-card-actions">
                    {sug.applied ? (
                      <span className="doc-badge">
                        <Check size={12} /> Applied
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleApply(sug.id)}
                      >
                        <Lightbulb size={13} />
                        <span>Add to BRD & Screens</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label="Dismiss suggestion"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          suggestions: prev.suggestions.filter((s) => s.id !== sug.id)
                        }))
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <strong>{sug.title}</strong>
                <div className="muted-text">
                  <strong>Why teams miss this:</strong> {sug.reasonWhyMissed}
                </div>
                <div>
                  <strong>Improvisation:</strong> {sug.payloadText}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AttachmentsEditor({
  doc,
  supabaseConfig,
  onChange,
  onNotify
}: AgenticProps) {
  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !supabaseConfig) return;
    for (const file of files) {
      try {
        const { attachment, uploadedToSupabase } = await processAndUploadAttachment(
          file,
          supabaseConfig
        );
        onChange((prev) => ({
          ...prev,
          attachments: [...prev.attachments, attachment]
        }));
        onNotify(
          'success',
          `Compressed "${file.name}" (${attachment.savingsPct}% saved)${uploadedToSupabase ? ' & uploaded to Supabase Storage!' : ' locally.'}`
        );
      } catch {
        onNotify('error', `Failed to process "${file.name}".`);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <label className="btn btn-primary btn-sm upload-btn">
          <ImagePlus size={14} />
          <span>Upload Mockup / Screenshot (Auto-Compressed)</span>
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFileUpload}
          />
        </label>
        <span className="muted-text">{doc.attachments.length} visual attachment(s)</span>
      </div>

      {doc.attachments.length === 0 ? (
        <div className="empty-state">
          Upload screenshots, sketches, or competitor screens — compressed via Master_Compressor WebP pipeline before storing.
        </div>
      ) : (
        <div className="attachment-grid">
          {doc.attachments.map((att) => (
            <div key={att.id} className="item-card">
              <div className="item-card-header">
                <strong>{att.name}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Remove ${att.name}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      attachments: prev.attachments.filter((a) => a.id !== att.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <img src={att.dataUrl} alt={att.name} className="attachment-thumb" />
              <div className="muted-text">
                {att.originalBytes} B -&gt; {att.compressedBytes} B ({att.savingsPct}% saved)
                {att.storagePath ? ' • Synced to Supabase Storage' : ''}
              </div>
              <input
                type="text"
                placeholder="Describe what to take from this screenshot..."
                value={att.notes}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    attachments: prev.attachments.map((a) =>
                      a.id === att.id ? { ...a, notes: e.target.value } : a
                    )
                  }))
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
