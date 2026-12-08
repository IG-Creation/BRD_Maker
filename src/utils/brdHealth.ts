import { BrdDocument, HealthIssue, HealthReport } from '../types/brd';

export function evaluateBrdHealth(doc: BrdDocument): HealthReport {
  const issues: HealthIssue[] = [];
  let score = 100;
  const totalChecks = 10;
  let completedChecks = 0;

  // 1. Metadata basics (10 pts)
  if (
    doc.metadata.title.trim().length >= 3 &&
    doc.metadata.owner.trim().length >= 2 &&
    doc.metadata.targetLaunchDate.trim().length > 0
  ) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'meta-missing',
      section: 'metadata',
      severity: 'critical',
      message: 'Complete Document Title, Product Owner, and Target Launch Date.',
      pointsLost: 10
    });
  }

  // 2. Executive Summary (15 pts)
  if (
    doc.executiveSummary.problemStatement.trim().length >= 15 &&
    doc.executiveSummary.proposedSolution.trim().length >= 15
  ) {
    completedChecks += 1;
  } else {
    score -= 15;
    issues.push({
      id: 'exec-summary-weak',
      section: 'executiveSummary',
      severity: 'critical',
      message: 'Executive Summary needs a clear Problem Statement and Proposed Solution.',
      pointsLost: 15
    });
  }

  // 3. Business Objectives & KPIs (10 pts)
  const validKpis = doc.objectives.filter(
    (o) => o.objective.trim().length > 0 && o.target.trim().length > 0
  );
  if (validKpis.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'kpi-missing',
      section: 'objectives',
      severity: 'warning',
      message: 'Add at least 1 Business Objective with a concrete Target KPI.',
      pointsLost: 10
    });
  }

  // 4. Stakeholders & Accountable Owner (10 pts)
  const hasAccountable = doc.stakeholders.some(
    (s) => s.name.trim().length > 0 && s.raci === 'Accountable'
  );
  if (doc.stakeholders.length >= 1 && hasAccountable) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'stakeholder-accountable',
      section: 'stakeholders',
      severity: 'warning',
      message: 'Assign at least 1 Stakeholder with RACI = Accountable for clear sign-off.',
      pointsLost: 10
    });
  }

  // 5. Explicit Scope Boundaries (In & Out of Scope) (10 pts)
  if (doc.inScope.length >= 1 && doc.outOfScope.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'scope-boundaries',
      section: 'scope',
      severity: 'warning',
      message: 'Define both In-Scope deliverables and Out-of-Scope exclusions to prevent scope creep.',
      pointsLost: 10
    });
  }

  // 6. Functional Requirements present (15 pts)
  const validFrs = doc.functionalRequirements.filter(
    (fr) => fr.title.trim().length > 0 && fr.description.trim().length > 0
  );
  if (validFrs.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 15;
    issues.push({
      id: 'fr-missing',
      section: 'functionalRequirements',
      severity: 'critical',
      message: 'Add at least 1 Functional Requirement with a title and description.',
      pointsLost: 15
    });
  }

  // 7. Must-Have FRs have Acceptance Criteria (10 pts)
  const mustHaves = validFrs.filter((fr) => fr.priority === 'Must Have');
  const missingAc = mustHaves.filter((fr) => fr.acceptanceCriteria.trim().length < 10);
  if (validFrs.length > 0 && missingAc.length === 0) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'fr-ac-missing',
      section: 'functionalRequirements',
      severity: 'warning',
      message:
        missingAc.length > 0
          ? `${missingAc.length} Must-Have requirement(s) lack Acceptance Criteria.`
          : 'Add testable Acceptance Criteria to your Functional Requirements.',
      pointsLost: 10
    });
  }

  // 8. Non-Functional Requirements / Quality SLAs (5 pts)
  if (doc.nonFunctionalRequirements.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 5;
    issues.push({
      id: 'nfr-missing',
      section: 'nonFunctionalRequirements',
      severity: 'tip',
      message: 'Add at least 1 Non-Functional Requirement (Performance, Security, or Availability).',
      pointsLost: 5
    });
  }

  // 9. Risks & Mitigations (10 pts)
  const mitigatedRisks = doc.risks.filter(
    (r) => r.description.trim().length > 0 && r.mitigation.trim().length > 0
  );
  if (mitigatedRisks.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 10;
    issues.push({
      id: 'risks-missing',
      section: 'risks',
      severity: 'warning',
      message: 'Document at least 1 key Risk with a Mitigation plan.',
      pointsLost: 10
    });
  }

  // 10. Implementation Timeline (5 pts)
  const validMilestones = doc.timeline.filter(
    (m) => m.phase.trim().length > 0 && m.deliverable.trim().length > 0
  );
  if (validMilestones.length >= 1) {
    completedChecks += 1;
  } else {
    score -= 5;
    issues.push({
      id: 'timeline-missing',
      section: 'timeline',
      severity: 'tip',
      message: 'Add at least 1 Implementation Milestone with target date.',
      pointsLost: 5
    });
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  const grade: HealthReport['grade'] =
    clampedScore >= 85 ? 'Ready' : clampedScore >= 60 ? 'Needs Polish' : 'Draft Early';

  return {
    score: clampedScore,
    grade,
    issues,
    completedChecks,
    totalChecks
  };
}
