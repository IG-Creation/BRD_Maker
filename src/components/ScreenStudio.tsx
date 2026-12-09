import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  WifiOff,
  X
} from 'lucide-react';
import { BrdDocument, UiSampleRecord, UiScreenSpec } from '../types/brd';
import { sanitizeFilename, triggerTextDownload } from '../utils/download';
import { createId } from '../utils/id';
import { defaultScreenTheme } from '../utils/imageAnalyzer';
import {
  exportScreenToReactTsx,
  exportScreensToStandaloneHtml,
  generateUiScreens
} from '../utils/screenGenerator';

interface ScreenStudioProps {
  doc: BrdDocument;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type SimState = 'normal' | 'loading' | 'empty' | 'error' | 'denied';

interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  customerRef: string;
  action: string;
  detail: string;
}

export function ScreenStudio({ doc, onChange, onNotify }: ScreenStudioProps) {
  const screens = doc.screens || [];
  const [selectedScreenId, setSelectedScreenId] = useState<string>(screens[0]?.id || '');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [panelTab, setPanelTab] = useState<'interactive' | 'code' | 'specs'>('interactive');
  const [codeLang, setCodeLang] = useState<'tsx' | 'html'>('tsx');
  const [simState, setSimState] = useState<SimState>('normal');
  const [showInspiration, setShowInspiration] = useState(false);

  // Interactive prototype state
  const [records, setRecords] = useState<UiSampleRecord[]>(
    () => screens[0]?.sampleRecords || []
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [drawerRecord, setDrawerRecord] = useState<UiSampleRecord | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedReviewId, setSelectedReviewId] = useState<string>('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [maskPii, setMaskPii] = useState(true);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([
    {
      id: 'aud_init',
      time: new Date().toLocaleTimeString(),
      actor: doc.metadata.owner || 'PM Studio',
      customerRef: 'CUST-8841294321',
      action: 'INITIALIZED',
      detail: `Loaded high-tech interactive screens for "${doc.metadata.title}"`
    }
  ]);

  const theme =
    doc.screenTheme ||
    defaultScreenTheme(`${doc.metadata.title} ${doc.executiveSummary.proposedSolution}`);
  const primaryColor = theme.primaryHex || '#6366f1';
  const accentColor = theme.accentHex || '#14b8a6';

  useEffect(() => {
    if (screens.length > 0 && !screens.some((s) => s.id === selectedScreenId)) {
      setSelectedScreenId(screens[0].id);
    }
  }, [screens, selectedScreenId]);

  useEffect(() => {
    const firstSamples = screens[0]?.sampleRecords || [];
    setRecords(firstSamples);
    setSelectedReviewId(firstSamples[0]?.id || '');
    setDrawerRecord(null);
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
      doc.attachments,
      doc.screenTheme
    );
    onChange((prev) => ({ ...prev, screens: rebuilt }));
    setSelectedScreenId(rebuilt[0]?.id || '');
    setRecords(rebuilt[0]?.sampleRecords || []);
    onNotify('success', `Re-architected ${rebuilt.length} high-tech UI/UX screens.`);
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

  const handleCopyCode = async () => {
    if (!activeScreen) return;
    const code =
      codeLang === 'tsx'
        ? exportScreenToReactTsx(activeScreen, doc)
        : exportScreensToStandaloneHtml(doc);
    try {
      await navigator.clipboard.writeText(code);
      onNotify('success', `Copied ${codeLang.toUpperCase()} component code!`);
    } catch {
      onNotify('error', 'Clipboard unavailable.');
    }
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
      subtitle: `${tier} • Live Simulator Entry`,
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
        customerRef: `CUST-${Math.floor(1000000000 + Math.random() * 8999999999)}`,
        action: 'CREATED',
        detail: `${newItem.id} (${newItem.title}) queued as ${newStatus}`
      },
      ...prev
    ]);

    onNotify(
      'success',
      isHighRisk
        ? `Submitted ${newItem.id} — auto-flagged for Policy/Credit review!`
        : `Submitted ${newItem.id} cleanly into Command Center!`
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
        customerRef: 'CUST-8841294321',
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
  const slaHealthPct =
    records.length > 0
      ? Math.round(((counts.approved + counts.pending) / records.length) * 100)
      : 100;

  const sliderAmount = Number(formValues.amount || 25000);
  const willAutoApprove =
    sliderAmount <= 50000 &&
    !(formValues.categoryTier || '').includes('Exception') &&
    !(formValues.categoryTier || '').includes('Urgent');

  const inspirationAttachment = doc.attachments?.[0];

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
              Live Canvas
            </button>
            <button
              type="button"
              className={`seg-btn ${panelTab === 'code' ? 'active' : ''}`}
              onClick={() => setPanelTab('code')}
            >
              <Code2 size={12} /> React / HTML
            </button>
            <button
              type="button"
              className={`seg-btn ${panelTab === 'specs' ? 'active' : ''}`}
              onClick={() => setPanelTab('specs')}
            >
              Logic Specs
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

      {/* Design System & Edge-Case State Simulator Toolbar */}
      <div className="canvas-subbar">
        <div className="toolbar-left">
          <span className="muted-text">Edge-Case State Simulator:</span>
          <div className="proto-filter-pills" role="group" aria-label="Simulate edge state">
            {(
              [
                ['normal', '✅ Normal'],
                ['loading', '⏳ Loading'],
                ['empty', '📭 Empty'],
                ['error', '📡 Offline / Error'],
                ['denied', '🔒 Access Denied']
              ] as Array<[SimState, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-chip ${simState === key ? 'active' : ''}`}
                onClick={() => setSimState(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-left">
          <div className="swatch-row" title="Extracted Screen Design Palette">
            {theme.paletteSwatches.map((hex) => (
              <span
                key={hex}
                className="swatch-dot"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
            <span className="muted-text">
              {theme.inspiredByAttachmentName
                ? `Inspired by ${theme.inspiredByAttachmentName}`
                : `${theme.layoutArchetype} blueprint`}
            </span>
          </div>
          {inspirationAttachment && (
            <button
              type="button"
              className="link-btn"
              onClick={() => setShowInspiration((v) => !v)}
            >
              <Layers size={12} />
              <span>{showInspiration ? 'Hide Reference Image' : 'Compare Reference Image'}</span>
            </button>
          )}
        </div>
      </div>

      {showInspiration && inspirationAttachment && (
        <div className="inspiration-card">
          <img
            src={inspirationAttachment.dataUrl}
            alt={inspirationAttachment.name}
            className="inspiration-img"
          />
          <div>
            <strong>🎨 Visual Analysis from &ldquo;{inspirationAttachment.name}&rdquo;</strong>
            <p className="muted-text">
              Detected Archetype: <strong>{theme.layoutArchetype}</strong> • Polarity:{' '}
              <strong>{theme.surfacePolarity}</strong> • Zones:{' '}
              {theme.detectedZones.join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="walkthrough-banner" style={{ borderLeftColor: primaryColor }}>
        <strong>{activeScreen.emoji} {activeScreen.name}</strong> — {activeScreen.nonTechWalkthrough}
      </div>

      {panelTab === 'interactive' && (
        <div
          className={`proto-frame proto-hightech ${deviceMode === 'mobile' ? 'proto-mobile' : 'proto-desktop'}`}
          style={{ ['--proto-primary' as string]: primaryColor, ['--proto-accent' as string]: accentColor }}
        >
          <div className="proto-chrome">
            <div className="proto-dots">
              <span />
              <span />
              <span />
            </div>
            <div className="proto-title">
              {doc.metadata.projectName} • {activeScreen.code} ({deviceMode === 'mobile' ? '📱 Mobile 390px' : '🖥️ Desktop View'})
            </div>
            <span className="proto-live-pill">PREVIEW</span>
          </div>

          <div className="proto-content">
            {simState === 'loading' ? (
              <div className="proto-stack" aria-label="Loading skeleton state">
                <div className="skeleton-bar w-60" />
                <div className="proto-metrics">
                  <div className="skeleton-card" />
                  <div className="skeleton-card" />
                  <div className="skeleton-card" />
                </div>
                <div className="skeleton-row" />
                <div className="skeleton-row" />
                <div className="skeleton-row" />
              </div>
            ) : simState === 'empty' ? (
              <div className="proto-state-box">
                <div className="state-emoji">📭</div>
                <strong>Zero Records Yet</strong>
                <p>{activeScreen.emptyStateText}</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setSimState('normal');
                    const formScr = screens.find((s) => s.screenType === 'form');
                    if (formScr) setSelectedScreenId(formScr.id);
                  }}
                >
                  ➕ Create First Item
                </button>
              </div>
            ) : simState === 'error' ? (
              <div className="proto-state-box error">
                <WifiOff size={28} />
                <strong>Network / Partner Timeout Safeguard</strong>
                <p>{activeScreen.errorStateText}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSimState('normal')}
                >
                  🔄 Retry Connection
                </button>
              </div>
            ) : simState === 'denied' ? (
              <div className="proto-state-box warn">
                <Lock size={28} />
                <strong>Role Permission Guard (Two-Person Approval)</strong>
                <p>
                  This user role cannot approve their own request or view unmasked customer numbers. This safety check is recorded for Compliance review.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSimState('normal')}
                >
                  Return to Authorized View
                </button>
              </div>
            ) : (
              <>
                {activeScreen.screenType === 'dashboard' && (
                  <div className="proto-stack">
                    <div className="proto-telemetry-grid">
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

                      <div className="proto-spark-card">
                        <div className="toolbar-row">
                          <span className="muted-text">📈 7-Day Throughput &amp; SLA</span>
                          <strong>{slaHealthPct}% On-Time</strong>
                        </div>
                        <svg viewBox="0 0 220 46" className="spark-svg" aria-label="Live SLA trend chart">
                          <defs>
                            <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.45" />
                              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.02" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M0 38 L35 30 L70 33 L105 18 L140 22 L175 10 L220 6 L220 46 L0 46 Z"
                            fill="url(#sparkGrad)"
                          />
                          <path
                            d="M0 38 L35 30 L70 33 L105 18 L140 22 L175 10 L220 6"
                            fill="none"
                            stroke={primaryColor}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                        </svg>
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
                        style={{ backgroundColor: primaryColor }}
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
                          <div
                            key={item.id}
                            className="proto-row clickable"
                            onClick={() => setDrawerRecord(item)}
                          >
                            <div>
                              <div className="proto-row-title">
                                <span className="mono">{item.id}</span> {item.title}
                              </div>
                              <div className="muted-text">
                                {item.subtitle} • Owner: {item.owner}
                              </div>
                            </div>
                            <div className="proto-row-right">
                              <strong>{item.metric}</strong>
                              <span className={`proto-status proto-${item.status.toLowerCase()}`}>
                                {item.status}
                              </span>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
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

                    {drawerRecord && (
                      <div className="proto-drawer">
                        <div className="toolbar-row">
                          <strong>
                            🔎 Quick Inspector: {drawerRecord.id} — {drawerRecord.title}
                          </strong>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="Close inspector"
                            onClick={() => setDrawerRecord(null)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <p className="muted-text">
                          {drawerRecord.subtitle} | Metric: <strong>{drawerRecord.metric}</strong> | Queue Owner: {drawerRecord.owner}
                        </p>
                        <div className="proto-checks">
                          <span>✅ Inputs Checked</span>
                          <span>🛡️ History Recorded</span>
                          <span>⚖️ Two-Person Rule Active</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeScreen.screenType === 'form' && (
                  <div className="proto-stack">
                    {activeScreen.fields.some((f) => f.type === 'slider' || f.type === 'select') && (
                      <div
                        className={`simulator-banner ${willAutoApprove ? 'sim-pass' : 'sim-flag'}`}
                      >
                        <strong>
                          {willAutoApprove
                            ? '🟢 Live Policy Decision: Eligible for Instant Auto-Approval'
                            : '🟡 Live Policy Decision: Auto-Routes to Senior Credit / Policy Review'}
                        </strong>
                        <span>
                          {willAutoApprove
                            ? 'Within Tier-1 limits & standard rules.'
                            : 'Threshold crossed — dual-control sign-off triggered automatically.'}
                        </span>
                      </div>
                    )}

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
                                  setFormValues((prev) => ({
                                    ...prev,
                                    [field.name]: e.target.value
                                  }))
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
                                    ⚠️ Above $50,000 threshold — Credit / Policy Head review triggers automatically.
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
                                <span>Confirmed &amp; recorded for audit</span>
                              </label>
                            ) : field.type === 'textarea' ? (
                              <textarea
                                rows={2}
                                placeholder={field.placeholder}
                                value={val}
                                onChange={(e) =>
                                  setFormValues((prev) => ({
                                    ...prev,
                                    [field.name]: e.target.value
                                  }))
                                }
                              />
                            ) : (
                              <input
                                type={field.type === 'date' ? 'date' : 'text'}
                                placeholder={field.placeholder}
                                value={val}
                                onChange={(e) =>
                                  setFormValues((prev) => ({
                                    ...prev,
                                    [field.name]: e.target.value
                                  }))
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
                        style={{ backgroundColor: primaryColor }}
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
                              <CheckCircle2 size={13} /> Separate Approver Verified
                            </span>
                            <span>
                              <ShieldAlert size={13} /> History Recorded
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
                            ✅ Approve &amp; Proceed
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeScreen.screenType === 'audit' && (
                  <div className="proto-stack">
                    <div className="toolbar-row">
                      <span className="muted-text">
                        🛡️ Permanent Activity History ({auditLog.length} events)
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setMaskPii((v) => !v)}
                      >
                        {maskPii ? <Eye size={13} /> : <EyeOff size={13} />}
                        <span>{maskPii ? 'Reveal Customer IDs (Admin)' : 'Hide Customer IDs (Default)'}</span>
                      </button>
                    </div>
                    {auditLog.map((entry) => (
                      <div key={entry.id} className="proto-row">
                        <div>
                          <div className="proto-row-title">
                            <span className="mono">{entry.action}</span> — {entry.detail}
                          </div>
                          <div className="muted-text">
                            Actor: {entry.actor} • Customer ID:{' '}
                            <code>
                              {maskPii
                                ? `******${entry.customerRef.slice(-4)}`
                                : entry.customerRef}
                            </code>{' '}
                            • {entry.time}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeScreen.screenType === 'flow' && (
                  <div className="proto-flow-grid">
                    {[
                      {
                        step: '1',
                        title: '📝 Smart Intake',
                        desc: 'Inline field checks + duplicate lock',
                        targetType: 'form' as const
                      },
                      {
                        step: '2',
                        title: '⚡ Auto-Policy & Credit Gate',
                        desc: 'Checks limits, KYC & risk thresholds',
                        targetType: 'form' as const
                      },
                      {
                        step: '3',
                        title: '⚖️ Maker-Checker Review',
                        desc: 'Dual-control sign-off + mandatory reject note',
                        targetType: 'review' as const
                      },
                      {
                        step: '4',
                        title: '📊 Command Hub & Audit',
                        desc: 'Real-time status + masked immutable ledger',
                        targetType: 'dashboard' as const
                      }
                    ].map((node) => (
                      <button
                        key={node.step}
                        type="button"
                        className="flow-node"
                        onClick={() => {
                          const target = screens.find((s) => s.screenType === node.targetType);
                          if (target) setSelectedScreenId(target.id);
                        }}
                      >
                        <span className="flow-step">{node.step}</span>
                        <strong>{node.title}</strong>
                        <span className="muted-text">{node.desc}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {panelTab === 'code' && (
        <div className="item-card">
          <div className="toolbar-row">
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${codeLang === 'tsx' ? 'active' : ''}`}
                onClick={() => setCodeLang('tsx')}
              >
                React + Tailwind TSX
              </button>
              <button
                type="button"
                className={`seg-btn ${codeLang === 'html' ? 'active' : ''}`}
                onClick={() => setCodeLang('html')}
              >
                Standalone HTML
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyCode}>
              <Copy size={13} />
              <span>Copy {codeLang.toUpperCase()}</span>
            </button>
          </div>
          <textarea
            rows={16}
            readOnly
            className="code-viewer"
            value={
              codeLang === 'tsx'
                ? exportScreenToReactTsx(activeScreen, doc)
                : exportScreensToStandaloneHtml(doc)
            }
          />
        </div>
      )}

      {panelTab === 'specs' && (
        <div className="card-stack">
          <div className="item-card">
            <strong>🎯 Purpose &amp; Non-Tech Walkthrough</strong>
            <p className="muted-text">{activeScreen.purpose}</p>
            <div>{activeScreen.nonTechWalkthrough}</div>
          </div>
          <div className="item-card">
            <strong>⚙️ Screen Business Logic &amp; Guardrails</strong>
            <ul className="plain-list">
              {activeScreen.businessRules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
          <div className="item-card">
            <strong>🖱️ Actions &amp; Field Validations</strong>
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
