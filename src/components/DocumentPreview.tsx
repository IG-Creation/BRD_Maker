import { memo } from 'react';
import { BrdDocument, SectionId } from '../types/brd';
import { formatHumanExample, formatImportanceLabel } from '../utils/humanizeBrd';

interface DocumentPreviewProps {
  doc: BrdDocument;
  onJumpToSection: (section: SectionId) => void;
  onOpenInsights?: () => void;
}

const EXCLUDED_FROM_CLEAN_BRD = new Set<SectionId>([
  'scenarios',
  'suggestions',
  'governance',
  'screens'
]);

export const DocumentPreview = memo(function DocumentPreview({
  doc,
  onJumpToSection,
  onOpenInsights
}: DocumentPreviewProps) {
  const isMainOnly = doc.depth === 'main-only';
  const recommendedSet =
    doc.recommendedPreviewSections && doc.recommendedPreviewSections.length > 0
      ? new Set<SectionId>(doc.recommendedPreviewSections)
      : null;

  const enabled = (id: SectionId) => {
    if (EXCLUDED_FROM_CLEAN_BRD.has(id)) return false;
    if (doc.enabledSections[id] === false) return false;
    if (isMainOnly && recommendedSet && !recommendedSet.has(id)) {
      return false;
    }
    return true;
  };

  return (
    <section className="preview-pane" aria-label="Live Executive Document Preview">
      <article className="doc-sheet">
        <header className="doc-banner">
          <div className="doc-banner-top">
            <span className="doc-badge">{doc.metadata.status}</span>
            <span className="doc-version">Version {doc.metadata.version}</span>
            {(doc.depth === 'express' || doc.depth === 'one-pager') && (
              <span className="doc-badge express">📄 One-Pager Mode</span>
            )}
            {doc.depth === 'main-only' && (
              <span className="doc-badge express">⚡ Main Content Only</span>
            )}
            {onOpenInsights && (doc.scenarios.length > 0 || doc.suggestions.length > 0) && (
              <button
                type="button"
                className="link-btn insights-jump-pill"
                onClick={onOpenInsights}
              >
                🧪 Scenarios ({doc.scenarios.length}) &amp; Ideas ({doc.suggestions.length}) — View Separately →
              </button>
            )}
            <span className="doc-ref-quiet">{doc.metadata.docCode}</span>
          </div>
          <h1 className="doc-title">{doc.metadata.title || 'Untitled Business Requirements Document'}</h1>
          <div className="doc-submeta">
            <span>
              <strong>Initiative:</strong> {doc.metadata.projectName || '—'}
            </span>
            <span>
              <strong>Owner:</strong> {doc.metadata.owner || '—'}
            </span>
            <span>
              <strong>Target:</strong> {doc.metadata.targetLaunchDate || 'TBD'}
            </span>
            <span>
              <strong>Updated:</strong> {doc.metadata.lastUpdated}
            </span>
          </div>
        </header>

        {doc.sectionOrder.map((sectionId) => {
          if (!enabled(sectionId)) return null;

          switch (sectionId) {
            case 'metadata':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('metadata')}
                >
                  <h2>1. Document Control &amp; Overview</h2>
                  <div className="exec-grid">
                    <div className="story-mini-card">
                      <h4>Prepared By</h4>
                      <p>{doc.metadata.owner || 'Product Team'}</p>
                    </div>
                    <div className="story-mini-card">
                      <h4>Department</h4>
                      <p>{doc.metadata.department || 'Cross-Functional'}</p>
                    </div>
                    <div className="story-mini-card">
                      <h4>Target Launch</h4>
                      <p>{doc.metadata.targetLaunchDate || 'TBD'}</p>
                    </div>
                    <div className="story-mini-card">
                      <h4>Status &amp; Version</h4>
                      <p>{doc.metadata.status} (v{doc.metadata.version})</p>
                    </div>
                  </div>
                </section>
              );

            case 'executiveSummary':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('executiveSummary')}
                >
                  <h2>2. Executive Summary</h2>
                  <div className="exec-grid">
                    <div className="exec-card exec-tone-0">
                      <h4>🚩 Why We Need This (Problem)</h4>
                      <p>{doc.executiveSummary.problemStatement || 'Not yet defined.'}</p>
                    </div>
                    <div className="exec-card exec-tone-1">
                      <h4>✨ What We Are Building (Solution)</h4>
                      <p>{doc.executiveSummary.proposedSolution || 'Not yet defined.'}</p>
                    </div>
                    <div className="exec-card exec-tone-2">
                      <h4>📈 Expected Business Impact</h4>
                      <p>{doc.executiveSummary.businessValue || 'Not yet defined.'}</p>
                    </div>
                    {doc.executiveSummary.urgencyDriver && (
                      <div className="exec-card exec-tone-3">
                        <h4>⏰ Key Timing / Urgency</h4>
                        <p>{doc.executiveSummary.urgencyDriver}</p>
                      </div>
                    )}
                  </div>
                </section>
              );

            case 'objectives':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('objectives')}
                >
                  <h2>3. Business Objectives & Success Metrics</h2>
                  {doc.objectives.length === 0 ? (
                    <p className="doc-empty">No KPIs documented yet.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Objective</th>
                          <th>KPI Metric</th>
                          <th>Baseline</th>
                          <th>Target</th>
                          <th>Timeframe</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.objectives.map((o) => (
                          <tr key={o.id}>
                            <td>{o.objective}</td>
                            <td>{o.kpiMetric}</td>
                            <td>{o.baseline || '—'}</td>
                            <td>
                              <strong>{o.target || '—'}</strong>
                            </td>
                            <td>{o.timeframe || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'stakeholders':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('stakeholders')}
                >
                  <h2>4. Stakeholders & RACI Matrix</h2>
                  {doc.stakeholders.length === 0 ? (
                    <p className="doc-empty">No stakeholders documented yet.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Role</th>
                          <th>Department</th>
                          <th>RACI</th>
                          <th>Sign-Off</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.stakeholders.map((s) => (
                          <tr key={s.id}>
                            <td>{s.name}</td>
                            <td>{s.role}</td>
                            <td>{s.department}</td>
                            <td>{s.raci}</td>
                            <td>{s.signOffStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'scope':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('scope')}
                >
                  <h2>5. Scope Boundaries</h2>
                  <div className="doc-scope-grid">
                    <div className="scope-box in">
                      <h4>In-Scope</h4>
                      {doc.inScope.length === 0 ? (
                        <p className="doc-empty">None specified.</p>
                      ) : (
                        <ul>
                          {doc.inScope.map((i) => (
                            <li key={i.id}>
                              <strong>{i.item}</strong>
                              {i.phase ? ` (${i.phase})` : ''}
                              {i.rationale ? ` — ${i.rationale}` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="scope-box out">
                      <h4>Out-of-Scope</h4>
                      {doc.outOfScope.length === 0 ? (
                        <p className="doc-empty">None specified.</p>
                      ) : (
                        <ul>
                          {doc.outOfScope.map((i) => (
                            <li key={i.id}>
                              <strong>{i.item}</strong>
                              {i.phase ? ` (${i.phase})` : ''}
                              {i.rationale ? ` — ${i.rationale}` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>
              );

            case 'personasFlows':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('personasFlows')}
                >
                  <h2>6. User Personas & Core Flows</h2>
                  {doc.personasFlows.length === 0 ? (
                    <p className="doc-empty">No personas documented.</p>
                  ) : (
                    <div className="doc-list">
                      {doc.personasFlows.map((p) => (
                        <div key={p.id} className="doc-callout">
                          <strong>{p.personaName || 'User Persona'}</strong> — {p.roleDescription}
                          {p.painPoints && (
                            <div>
                              <em>Pain Points:</em> {p.painPoints}
                            </div>
                          )}
                          {p.primaryFlow && (
                            <div>
                              <em>Flow:</em> {p.primaryFlow}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'functionalRequirements': {
              const hasScreenSpecs = Boolean(doc.screenSpecs && doc.screenSpecs.length > 0);
              const isOnePager = doc.depth === 'one-pager' || doc.depth === 'express';
              const showStoryFallback = !hasScreenSpecs || doc.depth === 'full';
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('functionalRequirements')}
                >
                  <h2>Core Business Logics &amp; Screen-by-Screen Specification</h2>

                  {doc.coreLogics && doc.coreLogics.length > 0 && (
                    <div className="core-logics-box">
                      <strong>⚡ Overall Logics &amp; Workflow Principles</strong>
                      {doc.workflowEngineRule && <p className="subtext">{doc.workflowEngineRule}</p>}
                      <ul className="spec-bullets">
                        {doc.coreLogics.map((logic, idx) => (
                          <li key={idx}>{logic}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {hasScreenSpecs && (
                    <div className="deep-spec-wrap">
                      {!isOnePager &&
                        doc.screenSpecs!.map((sp, sIdx) => (
                          <div key={sp.id} className={`screen-spec-card spec-tone-${sIdx % 3}`}>
                            <div className="screen-spec-header">
                              <div>
                                <span className={`spec-kind-badge ${sp.changeKind === 'Modify' ? 'kind-modify' : 'kind-new'}`}>
                                  {sp.screenNumber}
                                </span>
                                <div className="screen-spec-title">{sp.title}</div>
                              </div>
                              <span className="spec-nav-line">📍 {sp.navigationPath}</span>
                            </div>
                            <p className="story-logic">{sp.purpose}</p>
                            {sp.existingNote && (
                              <div className="spec-existing-note">📌 {sp.existingNote}</div>
                            )}

                            {sp.staticSections && sp.staticSections.length > 0 && (
                              <div className="spec-subblock">
                                <strong>Read-Only Reference Sections (Always Visible)</strong>
                                <div className="story-cards-grid">
                                  {sp.staticSections.map((st, idx) => (
                                    <div key={idx} className="story-mini-card">
                                      <h4>{st.title}</h4>
                                      <p className="spec-mini-text">{st.details}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {sp.filtersTable && sp.filtersTable.length > 0 && (
                              <div className="spec-subblock">
                                <strong>🔍 Filters &amp; Search Controls</strong>
                                <table className="doc-table">
                                  <thead>
                                    <tr>
                                      <th>Filter</th>
                                      <th>Type</th>
                                      <th>Filter Logic &amp; Behavior</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sp.filtersTable.map((flt, fIdx) => (
                                      <tr key={fIdx}>
                                        <td><strong>{flt.filter}</strong></td>
                                        <td>{flt.inputType}</td>
                                        <td>{flt.defaultAndLogic}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sp.elementsTable.length > 0 && (
                              <div className="spec-subblock">
                                <strong>📋 Table Columns &amp; Screen Elements</strong>
                                <table className="doc-table">
                                  <thead>
                                    <tr>
                                      <th>Element / Column</th>
                                      <th>Type</th>
                                      <th>Display &amp; Business Logic</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sp.elementsTable.map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        <td><strong>{row.element}</strong></td>
                                        <td>{row.type}</td>
                                        <td>{row.logic}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sp.popupAndActionRules && sp.popupAndActionRules.length > 0 && (
                              <div className="spec-subblock">
                                <strong>👁️ Eye View, Popups &amp; Action Buttons</strong>
                                <table className="doc-table">
                                  <thead>
                                    <tr>
                                      <th>Trigger / Button</th>
                                      <th>Popup / Target Opened</th>
                                      <th>System Reaction &amp; Rules</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sp.popupAndActionRules.map((pa, pIdx) => (
                                      <tr key={pIdx}>
                                        <td><strong>{pa.trigger}</strong></td>
                                        <td>{pa.opensOrAction}</td>
                                        <td>{pa.systemReaction}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sp.editabilityRules && sp.editabilityRules.length > 0 && (
                              <div className="spec-subblock">
                                <strong>📝 Form Editability &amp; Rework Rules</strong>
                                <table className="doc-table">
                                  <thead>
                                    <tr>
                                      <th>Rule</th>
                                      <th>How It Works</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sp.editabilityRules.map((er, eIdx) => (
                                      <tr key={eIdx}>
                                        <td><strong>{er.rule}</strong></td>
                                        <td>{er.detail}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sp.fieldGroups && sp.fieldGroups.length > 0 && (
                              <div className="spec-fieldgroups">
                                {sp.fieldGroups.map((fg, fIdx) => (
                                  <div key={fIdx} className="spec-subblock">
                                    <strong>{fg.groupTitle} (* = Mandatory)</strong>
                                    <table className="doc-table">
                                      <thead>
                                        <tr>
                                          <th>Field</th>
                                          <th>Input Type</th>
                                          <th>Rules &amp; Options</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {fg.fields.map((fld, idx) => (
                                          <tr key={idx}>
                                            <td>
                                              <strong>
                                                {fld.label}
                                                {fld.required ? ' *' : ''}
                                              </strong>
                                            </td>
                                            <td>{fld.inputType}</td>
                                            <td>{fld.rules}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ))}
                              </div>
                            )}

                            {sp.ifThenLogics && sp.ifThenLogics.length > 0 && (
                              <div className="spec-subblock">
                                <strong>⚡ Conditional Interactions (If User Does This → System Reacts)</strong>
                                <table className="doc-table">
                                  <thead>
                                    <tr>
                                      <th>When / Condition</th>
                                      <th>System Reaction &amp; Screen Behavior</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sp.ifThenLogics.map((it, iIdx) => (
                                      <tr key={iIdx}>
                                        <td><strong>{it.condition}</strong></td>
                                        <td>{it.reaction}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ))}

                      {doc.roleStatusMatrix && doc.roleStatusMatrix.length > 0 && (
                        <div className="screen-spec-card spec-tone-2">
                          <div className="screen-spec-header">
                            <div className="screen-spec-title">🔑 Roles &amp; Permitted Actions (By Current Status)</div>
                          </div>
                          <table className="doc-table">
                            <thead>
                              <tr>
                                <th>Status</th>
                                <th>{doc.roleColumnLabels?.actor1 || 'Primary User Sees'}</th>
                                <th>{doc.roleColumnLabels?.actor2 || 'Operations / Branch Sees'}</th>
                                <th>{doc.roleColumnLabels?.actor3 || 'Approver Sees'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {doc.roleStatusMatrix.map((row, idx) => (
                                <tr key={idx}>
                                  <td><strong>{row.status}</strong></td>
                                  <td>{row.actor1View}</td>
                                  <td>{row.actor2View}</td>
                                  <td>{row.actor3View}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {doc.syncAndAuditRules && doc.syncAndAuditRules.length > 0 && !isOnePager && (
                        <div className="sync-rule-banner">
                          <strong>🔄 Cross-Screen Sync Rule</strong>
                          <ul className="spec-bullets">
                            {doc.syncAndAuditRules.map((r, idx) => (
                              <li key={idx}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {showStoryFallback && doc.functionalRequirements.length > 0 && (
                    <div className="story-cards-list mt-sm">
                      {doc.functionalRequirements.map((fr, idx) => (
                        <div key={fr.id} className={`story-card story-tone-${idx % 4}`}>
                          <div className="story-card-head">
                            <span className="story-num">{idx + 1}</span>
                            <strong>{fr.title || 'Core Rule'}</strong>
                            <span className={`story-priority prio-${fr.priority.toLowerCase().replace(/[^a-z]/g, '-')}`}>
                              {formatImportanceLabel(fr.priority)}
                            </span>
                          </div>
                          {fr.description && (
                            <p className="story-logic">
                              <strong>How it works:</strong> {fr.description}
                            </p>
                          )}
                          <div className="story-example">
                            <span>💡</span>
                            <span>{formatHumanExample(fr)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!hasScreenSpecs && doc.functionalRequirements.length === 0 && (
                    <p className="doc-empty">No business logics or screens defined yet.</p>
                  )}
                </section>
              );
            }

            case 'scenarios':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('scenarios')}
                >
                  <h2>🔍 What-If Scenarios &amp; Real Examples</h2>
                  {doc.scenarios.length === 0 ? (
                    <p className="doc-empty">No scenarios added yet.</p>
                  ) : (
                    <div className="story-cards-grid">
                      {doc.scenarios.map((sc, idx) => (
                        <div key={sc.id} className={`scenario-card scenario-tone-${idx % 4}`}>
                          <div className="scenario-card-head">
                            <strong>{sc.title}</strong>
                            <span className="dept-guide-focus">{sc.category}</span>
                          </div>
                          <div className="scenario-row">
                            <span className="scenario-label">When:</span> {sc.trigger}
                          </div>
                          <div className="scenario-row">
                            <span className="scenario-label">Result:</span> {sc.expectedBehavior}
                          </div>
                          <div className="scenario-takeaway">
                            💬 {sc.nonTechSummary}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'governance':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('governance')}
                >
                  <h2>🏛️ Team Rules &amp; Approval Checks</h2>
                  {doc.governanceRules.length === 0 ? (
                    <p className="doc-empty">No team rules specified.</p>
                  ) : (
                    <div className="story-cards-grid">
                      {doc.governanceRules.map((g, idx) => (
                        <div key={g.id} className={`scenario-card scenario-tone-${(idx + 1) % 4}`}>
                          <div className="scenario-card-head">
                            <strong>{g.ruleTitle}</strong>
                            <span className="dept-guide-focus">{g.slaOrThreshold}</span>
                          </div>
                          <div className="scenario-row">
                            <span className="scenario-label">Rule:</span> {g.plainLanguageRule}
                          </div>
                          <div className="scenario-takeaway">
                            🛡️ <strong>If exception occurs:</strong> {g.exceptionHandling}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'screens':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('screens')}
                >
                  <h2>🖥️ Interactive Screen Walkthroughs</h2>
                  {doc.screens.length === 0 ? (
                    <p className="doc-empty">No UI screens designed yet.</p>
                  ) : (
                    <div className="doc-list">
                      {doc.screens.map((scr) => (
                        <div key={scr.id} className="doc-callout">
                          <strong>
                            {scr.code}: {scr.emoji} {scr.name}
                          </strong>{' '}
                          — {scr.purpose}
                          <div className="subtext">{scr.nonTechWalkthrough}</div>
                          {scr.businessRules.length > 0 && (
                            <div className="subtext">
                              <strong>Rules:</strong> {scr.businessRules.join(' • ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'suggestions':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('suggestions')}
                >
                  <h2>💡 Helpful Additions &amp; Edge-Case Checks</h2>
                  {doc.suggestions.length === 0 ? (
                    <p className="doc-empty">No pending suggestions.</p>
                  ) : (
                    <div className="doc-list">
                      {doc.suggestions.map((sug) => (
                        <div key={sug.id} className="doc-callout">
                          <strong>
                            {sug.applied ? '✅' : '💡'} {sug.title}
                          </strong>{' '}
                          ({sug.impact} Impact)
                          <div className="subtext">{sug.reasonWhyMissed}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'attachments':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('attachments')}
                >
                  <h2>🖼️ Reference Images & Mockups</h2>
                  {doc.attachments.length === 0 ? (
                    <p className="doc-empty">No visual attachments uploaded.</p>
                  ) : (
                    <div className="attachment-grid">
                      {doc.attachments.map((att) => (
                        <div key={att.id} className="doc-callout">
                          <img src={att.dataUrl} alt={att.name} className="attachment-thumb" />
                          <strong>{att.name}</strong> ({att.savingsPct}% compressed) — {att.notes}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );

            case 'nonFunctionalRequirements':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('nonFunctionalRequirements')}
                >
                  <h2>8. Speed, Safety &amp; Reliability Standards</h2>
                  {doc.nonFunctionalRequirements.length === 0 ? (
                    <p className="doc-empty">No service standards defined yet.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Focus Area</th>
                          <th>What We Promise</th>
                          <th>Target Measure</th>
                          <th>Importance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.nonFunctionalRequirements.map((nfr) => (
                          <tr key={nfr.id}>
                            <td><strong>{nfr.category}</strong></td>
                            <td>{nfr.requirement}</td>
                            <td>{nfr.targetMetric}</td>
                            <td>{formatImportanceLabel(nfr.priority)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'assumptionsDependencies':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('assumptionsDependencies')}
                >
                  <h2>9. Assumptions, Constraints & Dependencies</h2>
                  {doc.assumptionsDependencies.length === 0 ? (
                    <p className="doc-empty">None documented.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Description</th>
                          <th>Owner</th>
                          <th>Impact</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.assumptionsDependencies.map((d) => (
                          <tr key={d.id}>
                            <td>{d.kind}</td>
                            <td>{d.description}</td>
                            <td>{d.owner}</td>
                            <td>{d.impact}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'risks':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('risks')}
                >
                  <h2>10. Risks & Mitigation Plan</h2>
                  {doc.risks.length === 0 ? (
                    <p className="doc-empty">No risks logged.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Potential Risk</th>
                          <th>Likelihood / Impact</th>
                          <th>How We Prevent or Handle It</th>
                          <th>Owner</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.risks.map((r) => (
                          <tr key={r.id}>
                            <td>{r.description}</td>
                            <td>
                              {r.likelihood} / {r.impact}
                            </td>
                            <td>{r.mitigation}</td>
                            <td>{r.owner}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'timeline':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('timeline')}
                >
                  <h2>11. Implementation Timeline & Milestones</h2>
                  {doc.timeline.length === 0 ? (
                    <p className="doc-empty">No milestones added.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Phase</th>
                          <th>Deliverable</th>
                          <th>Target Date</th>
                          <th>Owner</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.timeline.map((m) => (
                          <tr key={m.id}>
                            <td>{m.phase}</td>
                            <td>{m.deliverable}</td>
                            <td>{m.targetDate || 'TBD'}</td>
                            <td>{m.owner}</td>
                            <td>{m.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'approvals':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('approvals')}
                >
                  <h2>12. Sign-Off & Revision History</h2>
                  {doc.approvals.length > 0 && (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Approver</th>
                          <th>Role</th>
                          <th>Decision</th>
                          <th>Date</th>
                          <th>Comments</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.approvals.map((a) => (
                          <tr key={a.id}>
                            <td>{a.approver}</td>
                            <td>{a.role}</td>
                            <td>{a.status}</td>
                            <td>{a.date || '—'}</td>
                            <td>{a.comments || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {doc.revisions.length > 0 && (
                    <table className="doc-table mt-sm">
                      <thead>
                        <tr>
                          <th>Version</th>
                          <th>Date</th>
                          <th>Author</th>
                          <th>Change Summary</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.revisions.map((r) => (
                          <tr key={r.id}>
                            <td>v{r.version}</td>
                            <td>{r.date}</td>
                            <td>{r.author}</td>
                            <td>{r.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );
          }
        })}
      </article>
    </section>
  );
});
