import { BrdDocument, SectionId } from '../types/brd';
import { buildDepartmentQuickChecks } from '../utils/departmentGuide';

interface DocumentPreviewProps {
  doc: BrdDocument;
  onJumpToSection: (section: SectionId) => void;
}

export function DocumentPreview({ doc, onJumpToSection }: DocumentPreviewProps) {
  const enabled = (id: SectionId) => doc.enabledSections[id] !== false;
  const mustHaveCount = doc.functionalRequirements.filter((f) => f.priority === 'Must Have').length;
  const deptChecks = buildDepartmentQuickChecks(doc);

  return (
    <section className="preview-pane" aria-label="Live Executive Document Preview">
      <article className="doc-sheet">
        <header className="doc-banner">
          <div className="doc-banner-top">
            <span className="doc-code">{doc.metadata.docCode}</span>
            <span className="doc-badge">{doc.metadata.status}</span>
            <span className="doc-version">Version {doc.metadata.version}</span>
            {(doc.depth === 'express' || doc.depth === 'one-pager') && (
              <span className="doc-badge express">📄 One-Pager Mode</span>
            )}
            {doc.depth === 'main-only' && (
              <span className="doc-badge express">⚡ Main Content Only</span>
            )}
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
              <strong>Launch Target:</strong> {doc.metadata.targetLaunchDate || 'TBD'}
            </span>
            <span>
              <strong>Updated:</strong> {doc.metadata.lastUpdated}
            </span>
          </div>
          <div className="doc-kpi-strip">
            <div>
              <strong>{doc.functionalRequirements.length}</strong> Requirements ({mustHaveCount} Must)
            </div>
            <div>
              <strong>{doc.objectives.length}</strong> KPIs
            </div>
            <div>
              <strong>{doc.risks.length}</strong> Risks
            </div>
            <div>
              <strong>{doc.timeline.length}</strong> Milestones
            </div>
          </div>
        </header>

        <section className="dept-guide-box" aria-label="Department Quick-Check Before Approval">
          <div className="dept-guide-title">
            🤝 Department Quick-Check (What Each Team Should Verify Before Sign-Off)
          </div>
          <div className="dept-guide-grid">
            {deptChecks.map((item) => (
              <div key={item.department} className="dept-guide-card">
                <div className="dept-guide-head">
                  <strong>{item.emoji} {item.department}</strong>
                  <span className="dept-guide-focus">{item.focusArea}</span>
                </div>
                <p>{item.whatToCheck}</p>
              </div>
            ))}
          </div>
        </section>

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
                  <h2>1. Document Control & Metadata</h2>
                  <table className="doc-table">
                    <tbody>
                      <tr>
                        <th>Document ID</th>
                        <td>{doc.metadata.docCode}</td>
                        <th>Department</th>
                        <td>{doc.metadata.department || '—'}</td>
                      </tr>
                      <tr>
                        <th>Owner / PM</th>
                        <td>{doc.metadata.owner || '—'}</td>
                        <th>Target Launch</th>
                        <td>{doc.metadata.targetLaunchDate || 'TBD'}</td>
                      </tr>
                      <tr>
                        <th>Tags</th>
                        <td colSpan={3}>{doc.metadata.tags.join(', ') || 'None'}</td>
                      </tr>
                    </tbody>
                  </table>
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
                    <div>
                      <h4>Problem Statement</h4>
                      <p>{doc.executiveSummary.problemStatement || 'Not yet defined.'}</p>
                    </div>
                    <div>
                      <h4>Proposed Solution</h4>
                      <p>{doc.executiveSummary.proposedSolution || 'Not yet defined.'}</p>
                    </div>
                    <div>
                      <h4>Business Value</h4>
                      <p>{doc.executiveSummary.businessValue || 'Not yet defined.'}</p>
                    </div>
                    {doc.executiveSummary.urgencyDriver && (
                      <div>
                        <h4>Urgency Driver</h4>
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

            case 'functionalRequirements':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('functionalRequirements')}
                >
                  <h2>7. Functional Requirements</h2>
                  {doc.functionalRequirements.length === 0 ? (
                    <p className="doc-empty">No functional requirements defined yet.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Module</th>
                          <th>Requirement & Details</th>
                          <th>Priority</th>
                          <th>Acceptance Criteria</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.functionalRequirements.map((fr) => (
                          <tr key={fr.id}>
                            <td className="mono">{fr.code}</td>
                            <td>{fr.module}</td>
                            <td>
                              <strong>{fr.title}</strong>
                              {fr.description && <div className="subtext">{fr.description}</div>}
                            </td>
                            <td>{fr.priority}</td>
                            <td>{fr.acceptanceCriteria || '—'}</td>
                            <td>{fr.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );

            case 'scenarios':
              return (
                <section
                  key={sectionId}
                  className="doc-section"
                  onClick={() => onJumpToSection('scenarios')}
                >
                  <h2>🔍 Scenarios & Edge Cases (Plain Language)</h2>
                  {doc.scenarios.length === 0 ? (
                    <p className="doc-empty">No scenarios added yet.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Category</th>
                          <th>Scenario & Trigger</th>
                          <th>Expected Behavior</th>
                          <th>Simple Summary</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.scenarios.map((sc) => (
                          <tr key={sc.id}>
                            <td className="mono">{sc.code}</td>
                            <td>{sc.category}</td>
                            <td>
                              <strong>{sc.title}</strong>
                              <div className="subtext">{sc.trigger}</div>
                            </td>
                            <td>{sc.expectedBehavior}</td>
                            <td>{sc.nonTechSummary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
                  <h2>🏛️ Ops, Policy, Credit & Compliance Rules</h2>
                  {doc.governanceRules.length === 0 ? (
                    <p className="doc-empty">No governance rules specified.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>Role</th>
                          <th>Rule</th>
                          <th>Plain-Language Policy</th>
                          <th>Exception Handling</th>
                          <th>SLA / Threshold</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.governanceRules.map((g) => (
                          <tr key={g.id}>
                            <td>{g.role.toUpperCase()}</td>
                            <td>
                              <strong>{g.ruleTitle}</strong>
                            </td>
                            <td>{g.plainLanguageRule}</td>
                            <td>{g.exceptionHandling}</td>
                            <td>{g.slaOrThreshold}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
                  <h2>8. Non-Functional Requirements</h2>
                  {doc.nonFunctionalRequirements.length === 0 ? (
                    <p className="doc-empty">No NFRs defined.</p>
                  ) : (
                    <table className="doc-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Category</th>
                          <th>Requirement</th>
                          <th>Target Metric</th>
                          <th>Priority</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.nonFunctionalRequirements.map((nfr) => (
                          <tr key={nfr.id}>
                            <td className="mono">{nfr.code}</td>
                            <td>{nfr.category}</td>
                            <td>{nfr.requirement}</td>
                            <td>{nfr.targetMetric}</td>
                            <td>{nfr.priority}</td>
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
                          <th>ID</th>
                          <th>Risk</th>
                          <th>L / I</th>
                          <th>Mitigation Strategy</th>
                          <th>Owner</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.risks.map((r) => (
                          <tr key={r.id}>
                            <td className="mono">{r.code}</td>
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
}
