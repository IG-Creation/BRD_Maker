import { BrdDocument, SupabaseConfig } from '../types/brd';
import { buildDepartmentQuickChecks } from '../utils/departmentGuide';
import {
  ScenariosEditor,
  SuggestionsEditor
} from './sections/AgenticSections';

interface ScenariosInsightsViewProps {
  doc: BrdDocument;
  supabaseConfig: SupabaseConfig;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  onBackToBrd: () => void;
}

/**
 * Keeps What-If Scenarios, Edge-Case Suggestions, and Department Checklists
 * cleanly separated from the core BRD document so the BRD stays tight and focused.
 */
export function ScenariosInsightsView({
  doc,
  supabaseConfig,
  onChange,
  onNotify,
  onBackToBrd
}: ScenariosInsightsViewProps) {
  const deptChecks = buildDepartmentQuickChecks(doc);

  return (
    <section className="editor-pane no-print" aria-label="Scenarios and Suggestions Workspace">
      <div className="section-card">
        <div className="section-card-header">
          <div>
            <h2 className="section-title">🧪 What-If Scenarios &amp; 💡 Smart Suggestions</h2>
            <p className="section-desc">
              Kept separate from the core BRD so reviewers see a short, crisp specification first. Apply any missed scenario below in one click.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBackToBrd}>
            📄 Back to Clean BRD
          </button>
        </div>

        <div className="dept-guide-box">
          <div className="dept-guide-title">
            🤝 Department Sign-Off Checklist (Ops, Policy, Credit &amp; Compliance)
          </div>
          <div className="dept-guide-grid">
            {deptChecks.map((item, idx) => (
              <div key={item.department} className={`dept-guide-card dept-tone-${idx % 4}`}>
                <div className="dept-guide-head">
                  <strong>{item.emoji} {item.department}</strong>
                  <span className="dept-guide-focus">{item.focusArea}</span>
                </div>
                <p>{item.whatToCheck}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="section-card">
        <div className="section-card-header">
          <div>
            <h2 className="section-title">💡 Missed Scenarios &amp; Improvisation Checklist</h2>
            <p className="section-desc">
              High-value edge cases and safeguards to review before locking the spec.
            </p>
          </div>
        </div>
        <SuggestionsEditor
          doc={doc}
          supabaseConfig={supabaseConfig}
          onChange={onChange}
          onNotify={onNotify}
        />
      </div>

      <div className="section-card">
        <div className="section-card-header">
          <div>
            <h2 className="section-title">🔍 Edge Cases &amp; What-If Scenarios</h2>
            <p className="section-desc">
              Concrete trigger-and-reaction paths covering unhappy paths, timeouts, permissions, and retries.
            </p>
          </div>
        </div>
        <ScenariosEditor
          doc={doc}
          supabaseConfig={supabaseConfig}
          onChange={onChange}
          onNotify={onNotify}
        />
      </div>
    </section>
  );
}
