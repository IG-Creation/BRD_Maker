import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { SECTION_META } from '../data/templates';
import { HealthReport, SectionId } from '../types/brd';

interface HealthModalProps {
  isOpen: boolean;
  report: HealthReport;
  onClose: () => void;
  onJumpToSection: (section: SectionId) => void;
}

export function HealthModal({
  isOpen,
  report,
  onClose,
  onJumpToSection
}: HealthModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="health-modal-title">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3 id="health-modal-title">BRD Readiness Audit</h3>
            <p className="muted-text">
              {report.completedChecks} of {report.totalChecks} quality gates passed
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="health-banner">
            <div className="health-score-big">{report.score}%</div>
            <div>
              <strong>{report.grade}</strong>
              <p className="muted-text">
                {report.issues.length === 0
                  ? 'All core PM readiness gates satisfied — ready for stakeholder review & export!'
                  : 'Click any item below to jump straight to that section and resolve it.'}
              </p>
            </div>
          </div>

          {report.issues.length === 0 ? (
            <div className="health-all-good">
              <CheckCircle2 size={20} />
              <span>Zero gaps detected. Executive summary, KPIs, scope, ACs, risks, and milestones are complete.</span>
            </div>
          ) : (
            <div className="card-stack mt-md">
              {report.issues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  className={`health-issue-row severity-${issue.severity}`}
                  onClick={() => {
                    onJumpToSection(issue.section);
                    onClose();
                  }}
                >
                  <span className="issue-icon">
                    {issue.severity === 'critical' && <XCircle size={16} />}
                    {issue.severity === 'warning' && <AlertTriangle size={16} />}
                    {issue.severity === 'tip' && <Info size={16} />}
                  </span>
                  <div className="issue-copy">
                    <strong>{SECTION_META[issue.section].shortLabel}</strong>
                    <span>{issue.message}</span>
                  </div>
                  <span className="issue-pts">-{issue.pointsLost} pts</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
