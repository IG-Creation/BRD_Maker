import { ArrowRightLeft, Plus, Trash2 } from 'lucide-react';
import {
  ApprovalEntry,
  AssumptionConstraintDependency,
  BrdDocument,
  BusinessObjective,
  RaciRole,
  RiskItem,
  RiskLevel,
  ScopeItem,
  Stakeholder,
  TimelineMilestone,
  UserPersonaFlow
} from '../../types/brd';
import { moveScopeItem } from '../../utils/brdModifiers';
import { createId, formatCode, futureIsoDate, todayIsoDate } from '../../utils/id';

interface SectionEditorProps {
  doc: BrdDocument;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const RACI_ROLES: RaciRole[] = ['Responsible', 'Accountable', 'Consulted', 'Informed'];
const RISK_LEVELS: RiskLevel[] = ['Low', 'Medium', 'High'];

export function ObjectivesEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<BusinessObjective>) => {
    onChange((prev) => ({
      ...prev,
      objectives: prev.objectives.map((o) => (o.id === id ? { ...o, ...patch } : o))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      objectives: [
        ...prev.objectives,
        {
          id: createId('obj'),
          objective: '',
          kpiMetric: '',
          baseline: '',
          target: '',
          timeframe: '30 days post-launch'
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Objective / KPI</span>
        </button>
        <span className="muted-text">{doc.objectives.length} KPI(s)</span>
      </div>
      {doc.objectives.length === 0 ? (
        <div className="empty-state">No objectives added yet.</div>
      ) : (
        <div className="card-stack">
          {doc.objectives.map((obj, idx) => (
            <div key={obj.id} className="item-card">
              <div className="item-card-header">
                <strong>Objective #{idx + 1}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete objective ${idx + 1}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      objectives: prev.objectives.filter((o) => o.id !== obj.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field span-2">
                  <span>Business Objective</span>
                  <input
                    type="text"
                    placeholder="e.g., Reduce onboarding cycle time"
                    value={obj.objective}
                    onChange={(e) => update(obj.id, { objective: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>KPI / Metric</span>
                  <input
                    type="text"
                    placeholder="e.g., Median time to activate"
                    value={obj.kpiMetric}
                    onChange={(e) => update(obj.id, { kpiMetric: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Baseline</span>
                  <input
                    type="text"
                    placeholder="e.g., 48 hours"
                    value={obj.baseline}
                    onChange={(e) => update(obj.id, { baseline: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Target</span>
                  <input
                    type="text"
                    placeholder="e.g., < 4 hours"
                    value={obj.target}
                    onChange={(e) => update(obj.id, { target: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Timeframe</span>
                  <input
                    type="text"
                    placeholder="e.g., 60 days post-GA"
                    value={obj.timeframe}
                    onChange={(e) => update(obj.id, { timeframe: e.target.value })}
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

export function StakeholdersEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<Stakeholder>) => {
    onChange((prev) => ({
      ...prev,
      stakeholders: prev.stakeholders.map((s) => (s.id === id ? { ...s, ...patch } : s))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      stakeholders: [
        ...prev.stakeholders,
        {
          id: createId('stk'),
          name: '',
          role: '',
          department: '',
          raci: 'Consulted',
          signOffStatus: 'Pending'
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Stakeholder</span>
        </button>
        <span className="muted-text">{doc.stakeholders.length} stakeholder(s)</span>
      </div>
      <div className="card-stack">
        {doc.stakeholders.map((s, idx) => (
          <div key={s.id} className="item-card">
            <div className="item-card-header">
              <strong>{s.name || `Stakeholder #${idx + 1}`}</strong>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Remove stakeholder ${idx + 1}`}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    stakeholders: prev.stakeholders.filter((item) => item.id !== s.id)
                  }))
                }
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Name</span>
                <input
                  type="text"
                  placeholder="Full name or lead title"
                  value={s.name}
                  onChange={(e) => update(s.id, { name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Role</span>
                <input
                  type="text"
                  placeholder="e.g., Tech Lead"
                  value={s.role}
                  onChange={(e) => update(s.id, { role: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Department</span>
                <input
                  type="text"
                  placeholder="e.g., Engineering"
                  value={s.department}
                  onChange={(e) => update(s.id, { department: e.target.value })}
                />
              </label>
              <label className="field">
                <span>RACI</span>
                <select
                  value={s.raci}
                  onChange={(e) => update(s.id, { raci: e.target.value as RaciRole })}
                >
                  {RACI_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Sign-Off Status</span>
                <select
                  value={s.signOffStatus}
                  onChange={(e) =>
                    update(s.id, {
                      signOffStatus: e.target.value as Stakeholder['signOffStatus']
                    })
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Changes Requested">Changes Requested</option>
                </select>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScopeEditor({ doc, onChange, onNotify }: SectionEditorProps) {
  const updateItem = (listKey: 'inScope' | 'outOfScope', id: string, patch: Partial<ScopeItem>) => {
    onChange((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  };

  const addItem = (listKey: 'inScope' | 'outOfScope') => {
    onChange((prev) => ({
      ...prev,
      [listKey]: [
        ...prev[listKey],
        {
          id: createId(listKey === 'inScope' ? 'in' : 'out'),
          item: '',
          rationale: '',
          phase: listKey === 'inScope' ? 'Phase 1' : 'Phase 2 / Backlog'
        }
      ]
    }));
  };

  const renderList = (listKey: 'inScope' | 'outOfScope', title: string, items: ScopeItem[]) => (
    <div className="scope-column">
      <div className="toolbar-row">
        <strong>{title}</strong>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => addItem(listKey)}>
          <Plus size={13} />
          <span>Add</span>
        </button>
      </div>
      {items.length === 0 ? (
        <div className="empty-state">No items added.</div>
      ) : (
        <div className="card-stack">
          {items.map((item) => (
            <div key={item.id} className="item-card compact">
              <div className="item-card-header">
                <input
                  type="text"
                  className="phase-input"
                  placeholder="Phase"
                  value={item.phase}
                  onChange={(e) => updateItem(listKey, item.id, { phase: e.target.value })}
                />
                <div className="item-card-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title={listKey === 'inScope' ? 'Move to Out-of-Scope' : 'Move to In-Scope'}
                    aria-label={listKey === 'inScope' ? 'Move to Out-of-Scope' : 'Move to In-Scope'}
                    onClick={() => {
                      onChange((prev) =>
                        moveScopeItem(prev, item.id, listKey === 'inScope' ? 'toOut' : 'toIn')
                      );
                      onNotify(
                        'info',
                        listKey === 'inScope' ? 'Moved item to Out-of-Scope.' : 'Moved item to In-Scope.'
                      );
                    }}
                  >
                    <ArrowRightLeft size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label="Delete scope item"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [listKey]: prev[listKey].filter((i) => i.id !== item.id)
                      }))
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <input
                type="text"
                placeholder="Deliverable or boundary..."
                value={item.item}
                onChange={(e) => updateItem(listKey, item.id, { item: e.target.value })}
              />
              <input
                type="text"
                placeholder="Rationale / decision note..."
                value={item.rationale}
                onChange={(e) => updateItem(listKey, item.id, { rationale: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="section-body scope-split">
      {renderList('inScope', `In-Scope (${doc.inScope.length})`, doc.inScope)}
      {renderList('outOfScope', `Out-of-Scope (${doc.outOfScope.length})`, doc.outOfScope)}
    </div>
  );
}

export function PersonasEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<UserPersonaFlow>) => {
    onChange((prev) => ({
      ...prev,
      personasFlows: prev.personasFlows.map((p) => (p.id === id ? { ...p, ...patch } : p))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      personasFlows: [
        ...prev.personasFlows,
        {
          id: createId('per'),
          personaName: '',
          roleDescription: '',
          painPoints: '',
          primaryFlow: ''
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Persona & Flow</span>
        </button>
      </div>
      {doc.personasFlows.length === 0 ? (
        <div className="empty-state">No user personas added yet.</div>
      ) : (
        <div className="card-stack">
          {doc.personasFlows.map((p, idx) => (
            <div key={p.id} className="item-card">
              <div className="item-card-header">
                <strong>{p.personaName || `Persona #${idx + 1}`}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Delete persona"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      personasFlows: prev.personasFlows.filter((i) => i.id !== p.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Persona Name</span>
                  <input
                    type="text"
                    value={p.personaName}
                    placeholder="e.g., Workspace Admin"
                    onChange={(e) => update(p.id, { personaName: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Role Description</span>
                  <input
                    type="text"
                    value={p.roleDescription}
                    placeholder="Responsibilities and context"
                    onChange={(e) => update(p.id, { roleDescription: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Key Pain Points</span>
                  <input
                    type="text"
                    value={p.painPoints}
                    placeholder="Current friction or bottleneck"
                    onChange={(e) => update(p.id, { painPoints: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Primary User Flow</span>
                  <textarea
                    rows={2}
                    value={p.primaryFlow}
                    placeholder="1. Step one -> 2. Step two -> 3. Outcome"
                    onChange={(e) => update(p.id, { primaryFlow: e.target.value })}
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

export function DependenciesEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<AssumptionConstraintDependency>) => {
    onChange((prev) => ({
      ...prev,
      assumptionsDependencies: prev.assumptionsDependencies.map((d) =>
        d.id === id ? { ...d, ...patch } : d
      )
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      assumptionsDependencies: [
        ...prev.assumptionsDependencies,
        {
          id: createId('dep'),
          kind: 'Dependency',
          description: '',
          owner: prev.metadata.owner,
          impact: 'Medium'
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Entry</span>
        </button>
      </div>
      {doc.assumptionsDependencies.length === 0 ? (
        <div className="empty-state">No assumptions, constraints, or dependencies logged.</div>
      ) : (
        <div className="card-stack">
          {doc.assumptionsDependencies.map((d) => (
            <div key={d.id} className="item-card">
              <div className="item-card-header">
                <div className="item-card-badges">
                  <select
                    value={d.kind}
                    onChange={(e) =>
                      update(d.id, {
                        kind: e.target.value as AssumptionConstraintDependency['kind']
                      })
                    }
                  >
                    <option value="Assumption">Assumption</option>
                    <option value="Constraint">Constraint</option>
                    <option value="Dependency">Dependency</option>
                  </select>
                  <select
                    value={d.impact}
                    onChange={(e) => update(d.id, { impact: e.target.value as RiskLevel })}
                  >
                    {RISK_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        Impact: {l}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Delete dependency"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      assumptionsDependencies: prev.assumptionsDependencies.filter(
                        (i) => i.id !== d.id
                      )
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field span-2">
                  <span>Description</span>
                  <input
                    type="text"
                    value={d.description}
                    placeholder="Describe assumption, constraint, or dependency..."
                    onChange={(e) => update(d.id, { description: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Owner</span>
                  <input
                    type="text"
                    value={d.owner}
                    onChange={(e) => update(d.id, { owner: e.target.value })}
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

export function RisksEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<RiskItem>) => {
    onChange((prev) => ({
      ...prev,
      risks: prev.risks.map((r) => (r.id === id ? { ...r, ...patch } : r))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      risks: [
        ...prev.risks,
        {
          id: createId('rsk'),
          code: formatCode('RSK', prev.risks.length),
          description: '',
          likelihood: 'Medium',
          impact: 'High',
          mitigation: '',
          owner: prev.metadata.owner
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Risk</span>
        </button>
      </div>
      {doc.risks.length === 0 ? (
        <div className="empty-state">No risks documented yet.</div>
      ) : (
        <div className="card-stack">
          {doc.risks.map((r) => (
            <div key={r.id} className="item-card">
              <div className="item-card-header">
                <div className="item-card-badges">
                  <input
                    type="text"
                    className="code-input"
                    value={r.code}
                    onChange={(e) => update(r.id, { code: e.target.value })}
                  />
                  <select
                    aria-label={`Likelihood for ${r.code}`}
                    value={r.likelihood}
                    onChange={(e) => update(r.id, { likelihood: e.target.value as RiskLevel })}
                  >
                    {RISK_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        Likelihood: {l}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Impact for ${r.code}`}
                    value={r.impact}
                    onChange={(e) => update(r.id, { impact: e.target.value as RiskLevel })}
                  >
                    {RISK_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        Impact: {l}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete ${r.code}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      risks: prev.risks.filter((i) => i.id !== r.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field span-2">
                  <span>Risk Description</span>
                  <input
                    type="text"
                    value={r.description}
                    placeholder="What could go wrong?"
                    onChange={(e) => update(r.id, { description: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Mitigation Plan</span>
                  <textarea
                    rows={2}
                    value={r.mitigation}
                    placeholder="How will we prevent or reduce impact?"
                    onChange={(e) => update(r.id, { mitigation: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Owner</span>
                  <input
                    type="text"
                    value={r.owner}
                    onChange={(e) => update(r.id, { owner: e.target.value })}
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

export function TimelineEditor({ doc, onChange }: SectionEditorProps) {
  const update = (id: string, patch: Partial<TimelineMilestone>) => {
    onChange((prev) => ({
      ...prev,
      timeline: prev.timeline.map((m) => (m.id === id ? { ...m, ...patch } : m))
    }));
  };

  const add = () => {
    onChange((prev) => ({
      ...prev,
      timeline: [
        ...prev.timeline,
        {
          id: createId('ms'),
          phase: `Phase ${prev.timeline.length + 1}`,
          deliverable: '',
          targetDate: futureIsoDate(14),
          owner: prev.metadata.owner,
          status: 'Not Started'
        }
      ]
    }));
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={add}>
          <Plus size={14} />
          <span>Add Milestone</span>
        </button>
      </div>
      {doc.timeline.length === 0 ? (
        <div className="empty-state">No milestones added yet.</div>
      ) : (
        <div className="card-stack">
          {doc.timeline.map((m) => (
            <div key={m.id} className="item-card">
              <div className="item-card-header">
                <strong>{m.phase || 'Milestone'}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Delete milestone"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      timeline: prev.timeline.filter((i) => i.id !== m.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Phase</span>
                  <input
                    type="text"
                    value={m.phase}
                    onChange={(e) => update(m.id, { phase: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Target Date</span>
                  <input
                    type="date"
                    value={m.targetDate}
                    onChange={(e) => update(m.id, { targetDate: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Deliverable</span>
                  <input
                    type="text"
                    value={m.deliverable}
                    placeholder="Key artifact or launch readiness gate"
                    onChange={(e) => update(m.id, { deliverable: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Owner</span>
                  <input
                    type="text"
                    value={m.owner}
                    onChange={(e) => update(m.id, { owner: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Status</span>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      update(m.id, { status: e.target.value as TimelineMilestone['status'] })
                    }
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ApprovalsRevisionsEditor({ doc, onChange, onNotify }: SectionEditorProps) {
  const updateApp = (id: string, patch: Partial<ApprovalEntry>) => {
    onChange((prev) => ({
      ...prev,
      approvals: prev.approvals.map((a) => (a.id === id ? { ...a, ...patch } : a))
    }));
  };

  const addApp = () => {
    onChange((prev) => ({
      ...prev,
      approvals: [
        ...prev.approvals,
        {
          id: createId('app'),
          approver: '',
          role: '',
          status: 'Pending',
          date: '',
          comments: ''
        }
      ]
    }));
  };

  const logCurrentRevision = () => {
    onChange((prev) => ({
      ...prev,
      revisions: [
        {
          id: createId('rev'),
          version: prev.metadata.version,
          date: todayIsoDate(),
          author: prev.metadata.owner,
          summary: 'Updated BRD scope and requirements.'
        },
        ...prev.revisions
      ]
    }));
    onNotify('success', 'Logged revision entry.');
  };

  return (
    <div className="section-body">
      <div className="toolbar-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={addApp}>
          <Plus size={14} />
          <span>Add Approver</span>
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={logCurrentRevision}>
          <Plus size={14} />
          <span>Log Revision Entry</span>
        </button>
      </div>

      <h4 className="subsection-title">Sign-Off Matrix</h4>
      {doc.approvals.length === 0 ? (
        <div className="empty-state">No formal approvers added yet.</div>
      ) : (
        <div className="card-stack">
          {doc.approvals.map((a) => (
            <div key={a.id} className="item-card">
              <div className="item-card-header">
                <strong>{a.approver || 'Approver'}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Delete approver"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      approvals: prev.approvals.filter((i) => i.id !== a.id)
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Approver Name</span>
                  <input
                    type="text"
                    value={a.approver}
                    onChange={(e) => updateApp(a.id, { approver: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Role</span>
                  <input
                    type="text"
                    value={a.role}
                    onChange={(e) => updateApp(a.id, { role: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Decision</span>
                  <select
                    value={a.status}
                    onChange={(e) =>
                      updateApp(a.id, { status: e.target.value as ApprovalEntry['status'] })
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </label>
                <label className="field">
                  <span>Date</span>
                  <input
                    type="date"
                    value={a.date}
                    onChange={(e) => updateApp(a.id, { date: e.target.value })}
                  />
                </label>
                <label className="field span-2">
                  <span>Comments</span>
                  <input
                    type="text"
                    value={a.comments}
                    onChange={(e) => updateApp(a.id, { comments: e.target.value })}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      <h4 className="subsection-title">Revision History ({doc.revisions.length})</h4>
      <div className="card-stack">
        {doc.revisions.map((rev) => (
          <div key={rev.id} className="item-card compact">
            <div className="form-grid">
              <label className="field">
                <span>Version</span>
                <input
                  type="text"
                  value={rev.version}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      revisions: prev.revisions.map((r) =>
                        r.id === rev.id ? { ...r, version: e.target.value } : r
                      )
                    }))
                  }
                />
              </label>
              <label className="field">
                <span>Author</span>
                <input
                  type="text"
                  value={rev.author}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      revisions: prev.revisions.map((r) =>
                        r.id === rev.id ? { ...r, author: e.target.value } : r
                      )
                    }))
                  }
                />
              </label>
              <label className="field span-2">
                <span>Summary</span>
                <input
                  type="text"
                  value={rev.summary}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      revisions: prev.revisions.map((r) =>
                        r.id === rev.id ? { ...r, summary: e.target.value } : r
                      )
                    }))
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
