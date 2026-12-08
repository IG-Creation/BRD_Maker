import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles
} from 'lucide-react';
import { BrdDocument, UiSampleRecord, UiScreenSpec } from '../types/brd';
import { triggerTextDownload } from '../utils/download';
import { sanitizeFilename } from '../utils/download';
import { createId } from '../utils/id';
import { exportScreensToStandaloneHtml, generateUiScreens } from '../utils/screenGenerator';

interface ScreenStudioProps {
  doc: BrdDocument;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  action: string;
  detail: string;
}

export function ScreenStudio({ doc, onChange, onNotify }: ScreenStudioProps) {
  const screens = doc.screens || [];
  const [selectedScreenId, setSelectedScreenId] = useState<string>(screens[0]?.id || '');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [panelTab, setPanelTab] = useState<'interactive' | 'specs'>('interactive');

  // Interactive prototype simulation state
  const [records, setRecords] = useState<UiSampleRecord[]>(
    () => screens[0]?.sampleRecords || []
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedReviewId, setSelectedReviewId] = useState<string>('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([
    {
      id: 'aud_init',
      time: new Date().toLocaleTimeString(),
      actor: doc.metadata.owner || 'PM Studio',
      action: 'INITIALIZED',
      detail: `Loaded interactive prototype for "${doc.metadata.title}"`
    }
  ]);

  useEffect(() => {
    if (screens.length > 0 && !screens.some((s) => s.id === selectedScreenId)) {
      setSelectedScreenId(screens[0].id);
    }
  }, [screens, selectedScreenId]);

  useEffect(() => {
    const firstSamples = screens[0]?.sampleRecords || [];
    setRecords(firstSamples);
    setSelectedReviewId(firstSamples[0]?.id || '');
  }, [doc.id]);

  const activeScreen: UiScreenSpec | undefined =
    screens.find((s) => s.id === selectedScreenId) ?? screens[0];

  useEffect(() => {
    if (!activeScreen) return;
    const defaults: Record<string, string> = {};
    for (const field of activeScreen.fields) {
      defaults[field.name] = field.defaultValue ?? '';
    }
    setFormValues(defaults);
    setFormErrors({});
  }, [activeScreen?.id]);

  const handleRegenerate = () => {
    const context = `${doc.metadata.title} ${doc.executiveSummary.problemStatement} ${doc.executiveSummary.proposedSolution}`;
    const rebuilt = generateUiScreens(
      doc.metadata.title,
      context,
      doc.functionalRequirements,
      doc.governanceRules,
      doc.activePersonas,
      doc.attachments
    );
    onChange((prev) => ({ ...prev, screens: rebuilt }));
    setSelectedScreenId(rebuilt[0]?.id || '');
    setRecords(rebuilt[0]?.sampleRecords || []);
    onNotify('success', `Designed ${rebuilt.length} interactive UI/UX screens from current BRD.`);
  };

  const handleExportHtml = () => {
    const html = exportScreensToStandaloneHtml(doc);
    triggerTextDownload(
      html,
      `${sanitizeFilename(doc.metadata.title)}-screens.html`,
      'text/html;charset=utf-8'
    );
    onNotify('success', 'Downloaded standalone HTML UI/UX blueprint.');
  };

  const handleSubmitForm = () => {
    if (!activeScreen) return;
    const errors: Record<string, string> = {};

    for (const f of activeScreen.fields) {
      const val = (formValues[f.name] ?? '').trim();
      if (f.required && f.type === 'toggle' && val !== 'true') {
        errors[f.name] = `Required: please confirm "${f.label}".`;
      } else if (f.required && !val) {
        errors[f.name] = `Please enter "${f.label}" — cannot be left blank.`;
      } else if (f.type === 'text' && val && val.length < 3) {
        errors[f.name] = 'Must be at least 3 characters long.';
      } else if (f.type === 'slider' && Number(val) <= 0) {
        errors[f.name] = 'Amount must be greater than zero.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      onNotify('error', 'Validation paused submission — check highlighted fields.');
      return;
    }

    setFormErrors({});
    const amountNum = Number(formValues.amount || 0);
    const tier = formValues.categoryTier || 'Standard';
    const isHighRisk = amountNum > 50000 || tier.includes('Exception') || tier.includes('Urgent');
    const newStatus: UiSampleRecord['status'] = isHighRisk ? 'Flagged' : 'Pending';
    const newItem: UiSampleRecord = {
      id: `REQ-${Math.floor(100 + Math.random() * 899)}`,
      title: formValues.subjectName || 'New Request',
      subtitle: `${tier} • Submitted live in prototype`,
      metric: amountNum > 0 ? `$${amountNum.toLocaleString()}` : formValues.targetDate || 'Active',
      status: newStatus,
      owner: isHighRisk ? 'Policy / Credit Head' : 'Ops Queue'
    };

    setRecords((prev) => [newItem, ...prev]);
    setSelectedReviewId(newItem.id);
    setAuditLog((prev) => [
      {
        id: createId('aud'),
        time: new Date().toLocaleTimeString(),
        actor: doc.metadata.owner || 'Submitter',
        action: 'CREATED',
        detail: `${newItem.id} (${newItem.title}) entered queue as ${newStatus}`
      },
      ...prev
    ]);

    onNotify(
      'success',
      isHighRisk
        ? `Submitted ${newItem.id} — auto-flagged for Policy/Credit review!`
        : `Submitted ${newItem.id} cleanly into Command Hub!`
    );

    const dash = screens.find((s) => s.screenType === 'dashboard');
    if (dash) setSelectedScreenId(dash.id);
  };

  const handleReviewDecision = (decision: 'Approved' | 'Rejected') => {
    const target = records.find((r) => r.id === selectedReviewId) ?? records[0];
    if (!target) return;

    if (decision === 'Rejected' && reviewComment.trim().length < 5) {
      setReviewError('Policy Head Rule: enter a plain-English rejection reason (min 5 chars).');
      return;
    }

    setReviewError('');
    setRecords((prev) =>
      prev.map((r) => (r.id === target.id ? { ...r, status: decision } : r))
    );
    setAuditLog((prev) => [
      {
        id: createId('aud'),
        time: new Date().toLocaleTimeString(),
        actor: 'Senior Reviewer (Checker)',
        action: decision.toUpperCase(),
        detail: `${target.id} (${target.title}) marked ${decision}${reviewComment ? ` — "${reviewComment.trim()}"` : ''}`
      },
      ...prev
    ]);
    setReviewComment('');
    onNotify(decision === 'Approved' ? 'success' : 'info', `${target.id} ${decision}.`);
  };

  if (screens.length === 0 || !activeScreen) {
    return (
      <div className="empty-state">
        <Sparkles size={16} />
        <span>No UI/UX screens generated yet.</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleRegenerate}>
          Design High-Tech Screens Now
        </button>
      </div>
    );
  }

  const filteredRecords = records.filter((r) => {
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesText =
      !q || `${r.id} ${r.title} ${r.subtitle} ${r.owner}`.toLowerCase().includes(q);
    return matchesStatus && matchesText;
  });

  const activeReviewRecord =
    records.find((r) => r.id === selectedReviewId) ?? records[0];

  const counts = {
    pending: records.filter((r) => r.status === 'Pending').length,
    flagged: records.filter((r) => r.status === 'Flagged').length,
    approved: records.filter((r) => r.status === 'Approved').length
  };

  return (
    <div className="screen-studio">
      <div className="toolbar-row">
        <div className="screen-pills" role="tablist" aria-label="Generated UI screens">
          {screens.map((scr) => (
            <button
              key={scr.id}
              type="button"
              role="tab"
              aria-selected={activeScreen.id === scr.id}
              className={`screen-pill ${activeScreen.id === scr.id ? 'active' : ''}`}
              onClick={() => setSelectedScreenId(scr.id)}
            >
              <span>{scr.emoji}</span>
              <span>{scr.code}: {scr.name}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-left">
          <div className="segmented" role="group" aria-label="Prototype mode">
            <button
              type="button"
              className={`seg-btn ${panelTab === 'interactive' ? 'active' : ''}`}
              onClick={() => setPanelTab('interactive')}
            >
              Live Prototype
            </button>
            <button
              type="button"
              className={`seg-btn ${panelTab === 'specs' ? 'active' : ''}`}
              onClick={() => setPanelTab('specs')}
            >
              <Code2 size={12} /> Logic & Specs
            </button>
          </div>

          <div className="segmented" role="group" aria-label="Viewport size">
            <button
              type="button"
              className={`seg-btn ${deviceMode === 'desktop' ? 'active' : ''}`}
              onClick={() => setDeviceMode('desktop')}
              title="Desktop preview"
              aria-label="Desktop screen viewport"
            >
              <Monitor size={13} />
            </button>
            <button
              type="button"
              className={`seg-btn ${deviceMode === 'mobile' ? 'active' : ''}`}
              onClick={() => setDeviceMode('mobile')}
              title="Mobile preview"
              aria-label="Mobile screen viewport"
            >
              <Smartphone size={13} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRegenerate}
          >
            <RefreshCw size={13} />
            <span>Regenerate</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportHtml}
          >
            <Download size={13} />
            <span>HTML Blueprint</span>
          </button>
        </div>
      </div>

      <div className="walkthrough-banner">
        <strong>{activeScreen.emoji} {activeScreen.name}</strong> — {activeScreen.nonTechWalkthrough}
      </div>

      {panelTab === 'interactive' ? (
        <div className={`proto-frame ${deviceMode === 'mobile' ? 'proto-mobile' : 'proto-desktop'}`}>
          <div className="proto-chrome">
            <div className="proto-dots">
              <span />
              <span />
              <span />
            </div>
            <div className="proto-title">
              {doc.metadata.projectName} • {activeScreen.code} ({deviceMode === 'mobile' ? '📱 Mobile' : '🖥️ Desktop'})
            </div>
          </div>

          <div className="proto-content">
            {activeScreen.screenType === 'dashboard' && (
              <div className="proto-stack">
                <div className="proto-metrics">
                  <div className="proto-kpi">
                    <span>⏳ Pending</span>
                    <strong>{counts.pending}</strong>
                  </div>
                  <div className="proto-kpi warn">
                    <span>⚠️ Flagged</span>
                    <strong>{counts.flagged}</strong>
                  </div>
                  <div className="proto-kpi ok">
                    <span>✅ Approved</span>
                    <strong>{counts.approved}</strong>
                  </div>
                </div>

                <div className="toolbar-row">
                  <div className="proto-filter-pills">
                    {['All', 'Pending', 'Flagged', 'Approved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`filter-chip ${statusFilter === st ? 'active' : ''}`}
                        onClick={() => setStatusFilter(st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const formScr = screens.find((s) => s.screenType === 'form');
                      if (formScr) setSelectedScreenId(formScr.id);
                    }}
                  >
                    ➕ New Request
                  </button>
                </div>

                <input
                  type="search"
                  placeholder="🔍 Search live queue..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                {filteredRecords.length === 0 ? (
                  <div className="empty-state">{activeScreen.emptyStateText}</div>
                ) : (
                  <div className="proto-list">
                    {filteredRecords.map((item) => (
                      <div key={item.id} className="proto-row">
                        <div>
                          <div className="proto-row-title">
                            <span className="mono">{item.id}</span> {item.title}
                          </div>
                          <div className="muted-text">{item.subtitle} • Owner: {item.owner}</div>
                        </div>
                        <div className="proto-row-right">
                          <strong>{item.metric}</strong>
                          <span className={`proto-status proto-${item.status.toLowerCase()}`}>
                            {item.status}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setSelectedReviewId(item.id);
                              const revScr = screens.find((s) => s.screenType === 'review');
                              if (revScr) setSelectedScreenId(revScr.id);
                            }}
                          >
                            ⚖️ Review
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeScreen.screenType === 'form' && (
              <div className="proto-stack">
                {activeScreen.fields.map((field) => {
                  const val = formValues[field.name] ?? '';
                  const err = formErrors[field.name];
                  return (
                    <div key={field.id} className={`proto-field ${err ? 'has-error' : ''}`}>
                      <label>
                        <span>
                          {field.label} {field.required ? ' *' : ''}
                        </span>
                        {field.type === 'select' ? (
                          <select
                            value={val}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                            }
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'slider' ? (
                          <div>
                            <div className="toolbar-row">
                              <input
                                type="range"
                                min={1000}
                                max={100000}
                                step={1000}
                                value={val || '25000'}
                                onChange={(e) =>
                                  setFormValues((prev) => ({
                                    ...prev,
                                    [field.name]: e.target.value
                                  }))
                                }
                              />
                              <strong>${Number(val || 25000).toLocaleString()}</strong>
                            </div>
                            {Number(val) > 50000 && (
                              <div className="proto-inline-warn">
                                ⚠️ Above $50,000 threshold — Credit / Policy Head review will trigger automatically.
                              </div>
                            )}
                          </div>
                        ) : field.type === 'toggle' ? (
                          <label className="proto-toggle">
                            <input
                              type="checkbox"
                              checked={val === 'true'}
                              onChange={(e) =>
                                setFormValues((prev) => ({
                                  ...prev,
                                  [field.name]: e.target.checked ? 'true' : 'false'
                                }))
                              }
                            />
                            <span>Confirmed & recorded for audit</span>
                          </label>
                        ) : field.type === 'textarea' ? (
                          <textarea
                            rows={2}
                            placeholder={field.placeholder}
                            value={val}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                            }
                          />
                        ) : (
                          <input
                            type={field.type === 'date' ? 'date' : 'text'}
                            placeholder={field.placeholder}
                            value={val}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                            }
                          />
                        )}
                      </label>
                      {err && <div className="proto-error">❌ {err}</div>}
                      {field.validationRule && (
                        <div className="muted-text">Rule: {field.validationRule}</div>
                      )}
                    </div>
                  );
                })}
                <div className="toolbar-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setFormValues({});
                      setFormErrors({});
                    }}
                  >
                    🔄 Reset Draft
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSubmitForm}
                  >
                    🚀 Submit Request
                  </button>
                </div>
              </div>
            )}

            {activeScreen.screenType === 'review' && (
              <div className="proto-stack">
                {!activeReviewRecord ? (
                  <div className="empty-state">{activeScreen.emptyStateText}</div>
                ) : (
                  <>
                    <div className="proto-review-selector">
                      {records.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={`filter-chip ${activeReviewRecord.id === r.id ? 'active' : ''}`}
                          onClick={() => setSelectedReviewId(r.id)}
                        >
                          {r.id} ({r.status})
                        </button>
                      ))}
                    </div>

                    <div className="proto-review-card">
                      <div className="toolbar-row">
                        <strong>
                          {activeReviewRecord.id}: {activeReviewRecord.title}
                        </strong>
                        <span
                          className={`proto-status proto-${activeReviewRecord.status.toLowerCase()}`}
                        >
                          {activeReviewRecord.status}
                        </span>
                      </div>
                      <p className="muted-text">
                        {activeReviewRecord.subtitle} • {activeReviewRecord.metric}
                      </p>
                      <div className="proto-checks">
                        <span>
                          <CheckCircle2 size={13} /> KYC / Identity Verified
                        </span>
                        <span>
                          <CheckCircle2 size={13} /> Maker != Checker Validated
                        </span>
                        <span>
                          <ShieldAlert size={13} /> Audit Trail Armed
                        </span>
                      </div>
                    </div>

                    <div className="proto-field">
                      <label>
                        <span>💬 Reviewer Comment (Mandatory to Reject)</span>
                        <textarea
                          rows={2}
                          placeholder="Add approval condition or clear rejection reason..."
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                        />
                      </label>
                      {reviewError && <div className="proto-error">❌ {reviewError}</div>}
                    </div>

                    <div className="toolbar-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleReviewDecision('Rejected')}
                      >
                        ❌ Reject with Reason
                      </button>
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={() => handleReviewDecision('Approved')}
                      >
                        ✅ Approve & Proceed
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeScreen.screenType === 'audit' && (
              <div className="proto-stack">
                {auditLog.map((entry) => (
                  <div key={entry.id} className="proto-row">
                    <div>
                      <div className="proto-row-title">
                        <span className="mono">{entry.action}</span> — {entry.detail}
                      </div>
                      <div className="muted-text">
                        Actor: {entry.actor} • Time: {entry.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="card-stack">
          <div className="item-card">
            <strong>🎯 Purpose & Non-Tech Walkthrough</strong>
            <p className="muted-text">{activeScreen.purpose}</p>
            <div>{activeScreen.nonTechWalkthrough}</div>
          </div>
          <div className="item-card">
            <strong>⚙️ Screen Business Logic & Guardrails</strong>
            <ul className="plain-list">
              {activeScreen.businessRules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
          <div className="item-card">
            <strong>🖱️ Actions & Field Validations</strong>
            <ul className="plain-list">
              {activeScreen.actions.map((act) => (
                <li key={act.id}>
                  <strong>{act.emoji} {act.label}:</strong> {act.logicDescription}
                </li>
              ))}
              {activeScreen.fields.map((f) => (
                <li key={f.id}>
                  <strong>{f.label}</strong> ({f.type}): {f.validationRule || 'Optional field'}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
