import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  Copy,
  Hash,
  Plus,
  Sparkles,
  Trash2,
  Wand2
} from 'lucide-react';
import {
  BrdDocument,
  FunctionalRequirement,
  MoscowPriority,
  NfrCategory,
  NonFunctionalRequirement,
  RequirementStatus
} from '../../types/brd';
import {
  demoteRequirementToOutOfScope,
  fillMissingAcceptanceCriteria,
  generateGivenWhenThen,
  injectStandardNfrs,
  renumberRequirementCodes
} from '../../utils/brdModifiers';
import { createId, formatCode } from '../../utils/id';

const PRIORITIES: MoscowPriority[] = ['Must Have', 'Should Have', 'Could Have', "Won't Have"];
const FR_STATUSES: RequirementStatus[] = ['Proposed', 'Approved', 'In Progress', 'Verified', 'Deferred'];
const NFR_CATEGORIES: NfrCategory[] = [
  'Performance',
  'Security',
  'Scalability',
  'Availability',
  'Accessibility',
  'Compliance',
  'Observability'
];

interface EditorProps {
  doc: BrdDocument;
  filterQuery: string;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function FunctionalRequirementsEditor({ doc, filterQuery, onChange, onNotify }: EditorProps) {
  const query = filterQuery.trim().toLowerCase();

  const updateFr = (id: string, patch: Partial<FunctionalRequirement>) => {
    onChange((prev) => ({
      ...prev,
      functionalRequirements: prev.functionalRequirements.map((fr) =>
        fr.id === id ? { ...fr, ...patch } : fr
      )
    }));
  };

  const addFr = () => {
    onChange((prev) => {
      const nextFr: FunctionalRequirement = {
        id: createId('fr'),
        code: formatCode('FR', prev.functionalRequirements.length),
        module: 'Core Workflow',
        title: '',
        description: '',
        priority: 'Must Have',
        acceptanceCriteria: '',
        status: 'Proposed'
      };
      return {
        ...prev,
        functionalRequirements: [...prev.functionalRequirements, nextFr]
      };
    });
  };

  const duplicateFr = (fr: FunctionalRequirement) => {
    onChange((prev) => {
      const idx = prev.functionalRequirements.findIndex((item) => item.id === fr.id);
      const copy: FunctionalRequirement = {
        ...fr,
        id: createId('fr'),
        code: formatCode('FR', prev.functionalRequirements.length),
        title: fr.title ? `${fr.title} (Copy)` : ''
      };
      const list = [...prev.functionalRequirements];
      list.splice(idx + 1, 0, copy);
      return { ...prev, functionalRequirements: list };
    });
    onNotify('info', 'Duplicated functional requirement.');
  };

  const moveFr = (idx: number, dir: -1 | 1) => {
    onChange((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.functionalRequirements.length) return prev;
      const list = [...prev.functionalRequirements];
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...prev, functionalRequirements: list };
    });
  };

  const removeFr = (id: string) => {
    onChange((prev) => ({
      ...prev,
      functionalRequirements: prev.functionalRequirements.filter((fr) => fr.id !== id)
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <div className="toolbar-left">
          <button type="button" className="btn btn-primary btn-sm" onClick={addFr}>
            <Plus size={14} />
            <span>Add Requirement</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              let count = 0;
              onChange((prev) => {
                const res = fillMissingAcceptanceCriteria(prev);
                count = res.updatedCount;
                return res.doc;
              });
              onNotify(
                count > 0 ? 'success' : 'info',
                count > 0
                  ? `Generated Given/When/Then criteria for ${count} requirement(s).`
                  : 'All requirements already have Acceptance Criteria.'
              );
            }}
          >
            <Wand2 size={14} />
            <span>Auto-Fill Missing ACs</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onChange((prev) => renumberRequirementCodes(prev));
              onNotify('success', 'Renumbered FR, NFR, and Risk IDs sequentially.');
            }}
          >
            <Hash size={14} />
            <span>Renumber IDs</span>
          </button>
        </div>
        <span className="muted-text">{doc.functionalRequirements.length} requirement(s)</span>
      </div>

      {doc.functionalRequirements.length === 0 ? (
        <div className="empty-state">
          No functional requirements yet. Click <strong>Add Requirement</strong> to capture capabilities fast.
        </div>
      ) : (
        <div className="card-stack">
          {doc.functionalRequirements.map((fr, idx) => {
            if (
              query &&
              !`${fr.code} ${fr.module} ${fr.title} ${fr.description} ${fr.acceptanceCriteria}`
                .toLowerCase()
                .includes(query)
            ) {
              return null;
            }
            return (
              <div key={fr.id} className="item-card">
                <div className="item-card-header">
                  <div className="item-card-badges">
                    <input
                      type="text"
                      aria-label={`Requirement code ${fr.code}`}
                      className="code-input"
                      value={fr.code}
                      onChange={(e) => updateFr(fr.id, { code: e.target.value })}
                    />
                    <input
                      type="text"
                      aria-label={`Module for ${fr.code}`}
                      className="module-input"
                      placeholder="Module"
                      value={fr.module}
                      onChange={(e) => updateFr(fr.id, { module: e.target.value })}
                    />
                    <select
                      aria-label={`Priority for ${fr.code}`}
                      className={`priority-select priority-${fr.priority.toLowerCase().replace(/[^a-z]/g, '-')}`}
                      value={fr.priority}
                      onChange={(e) =>
                        updateFr(fr.id, { priority: e.target.value as MoscowPriority })
                      }
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`Status for ${fr.code}`}
                      value={fr.status}
                      onChange={(e) =>
                        updateFr(fr.id, { status: e.target.value as RequirementStatus })
                      }
                    >
                      {FR_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="item-card-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => moveFr(idx, -1)}
                      disabled={idx === 0}
                      title="Move requirement up"
                      aria-label={`Move ${fr.code} up`}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => moveFr(idx, 1)}
                      disabled={idx === doc.functionalRequirements.length - 1}
                      title="Move requirement down"
                      aria-label={`Move ${fr.code} down`}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => duplicateFr(fr)}
                      title="Duplicate requirement"
                      aria-label={`Duplicate ${fr.code}`}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        onChange((prev) => demoteRequirementToOutOfScope(prev, fr.id));
                        onNotify('info', `Moved ${fr.code} to Out-of-Scope.`);
                      }}
                      title="Defer to Out-of-Scope"
                      aria-label={`Defer ${fr.code} to Out-of-Scope`}
                    >
                      <ArrowRightLeft size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => removeFr(fr.id)}
                      title="Delete requirement"
                      aria-label={`Delete ${fr.code}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="field span-2">
                    <span>Requirement Title</span>
                    <input
                      type="text"
                      placeholder="Short action-oriented requirement title"
                      value={fr.title}
                      onChange={(e) => updateFr(fr.id, { title: e.target.value })}
                    />
                  </label>
                  <label className="field span-2">
                    <span>Detailed Description</span>
                    <textarea
                      rows={2}
                      placeholder="What must the system do and for which actor?"
                      value={fr.description}
                      onChange={(e) => updateFr(fr.id, { description: e.target.value })}
                    />
                  </label>
                  <div className="field span-2">
                    <div className="field-header-inline">
                      <span>Acceptance Criteria (Given / When / Then)</span>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() =>
                          updateFr(fr.id, { acceptanceCriteria: generateGivenWhenThen(fr) })
                        }
                      >
                        <Sparkles size={12} />
                        <span>Generate AC</span>
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Given ..., when ..., then ..."
                      value={fr.acceptanceCriteria}
                      onChange={(e) => updateFr(fr.id, { acceptanceCriteria: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function NonFunctionalRequirementsEditor({
  doc,
  filterQuery,
  onChange,
  onNotify
}: EditorProps) {
  const query = filterQuery.trim().toLowerCase();
  const updateNfr = (id: string, patch: Partial<NonFunctionalRequirement>) => {
    onChange((prev) => ({
      ...prev,
      nonFunctionalRequirements: prev.nonFunctionalRequirements.map((n) =>
        n.id === id ? { ...n, ...patch } : n
      )
    }));
  };

  const addNfr = () => {
    onChange((prev) => ({
      ...prev,
      nonFunctionalRequirements: [
        ...prev.nonFunctionalRequirements,
        {
          id: createId('nfr'),
          code: formatCode('NFR', prev.nonFunctionalRequirements.length),
          category: 'Performance',
          requirement: '',
          targetMetric: '',
          priority: 'Must Have'
        }
      ]
    }));
  };

  const removeNfr = (id: string) => {
    onChange((prev) => ({
      ...prev,
      nonFunctionalRequirements: prev.nonFunctionalRequirements.filter((n) => n.id !== id)
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <div className="toolbar-left">
          <button type="button" className="btn btn-primary btn-sm" onClick={addNfr}>
            <Plus size={14} />
            <span>Add NFR</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              let added = 0;
              onChange((prev) => {
                const res = injectStandardNfrs(prev);
                added = res.addedCount;
                return res.doc;
              });
              onNotify(
                added > 0 ? 'success' : 'info',
                added > 0
                  ? `Added ${added} standard enterprise NFR(s).`
                  : 'All standard NFR categories already exist.'
              );
            }}
          >
            <Sparkles size={14} />
            <span>+ Standard NFR SLA Pack</span>
          </button>
        </div>
        <span className="muted-text">{doc.nonFunctionalRequirements.length} NFR(s)</span>
      </div>

      {doc.nonFunctionalRequirements.length === 0 ? (
        <div className="empty-state">
          No Non-Functional Requirements yet. Click <strong>+ Standard NFR SLA Pack</strong> to inject performance, security, and uptime baselines in 1 second.
        </div>
      ) : (
        <div className="card-stack">
          {doc.nonFunctionalRequirements.map((nfr) => {
            if (
              query &&
              !`${nfr.code} ${nfr.category} ${nfr.requirement} ${nfr.targetMetric}`
                .toLowerCase()
                .includes(query)
            ) {
              return null;
            }
            return (
              <div key={nfr.id} className="item-card">
              <div className="item-card-header">
                <div className="item-card-badges">
                  <input
                    type="text"
                    className="code-input"
                    aria-label={`NFR code ${nfr.code}`}
                    value={nfr.code}
                    onChange={(e) => updateNfr(nfr.id, { code: e.target.value })}
                  />
                  <select
                    aria-label={`Category for ${nfr.code}`}
                    value={nfr.category}
                    onChange={(e) =>
                      updateNfr(nfr.id, { category: e.target.value as NfrCategory })
                    }
                  >
                    {NFR_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Priority for ${nfr.code}`}
                    value={nfr.priority}
                    onChange={(e) =>
                      updateNfr(nfr.id, { priority: e.target.value as MoscowPriority })
                    }
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => removeNfr(nfr.id)}
                  aria-label={`Delete ${nfr.code}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field span-2">
                  <span>Requirement</span>
                  <input
                    type="text"
                    placeholder="Non-functional quality requirement..."
                    value={nfr.requirement}
                    onChange={(e) => updateNfr(nfr.id, { requirement: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Target Metric / SLA</span>
                  <input
                    type="text"
                    placeholder="e.g., p95 < 300ms, 99.9% uptime, WCAG 2.1 AA"
                    value={nfr.targetMetric}
                    onChange={(e) => updateNfr(nfr.id, { targetMetric: e.target.value })}
                  />
                </label>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
