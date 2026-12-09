import { BrdDocument, PersonaRole } from '../types/brd';

export interface DepartmentCheckItem {
  emoji: string;
  department: string;
  focusArea: string;
  whatToCheck: string;
}

/**
 * Summarizes what each business team should verify before signing off on the BRD,
 * written in clear non-technical language for fast cross-team approvals.
 */
export function buildDepartmentQuickChecks(doc: BrdDocument): DepartmentCheckItem[] {
  const active = new Set<PersonaRole>(doc.activePersonas || []);
  const items: DepartmentCheckItem[] = [];

  items.push({
    emoji: '🎯',
    department: 'Product & Design',
    focusArea: 'Scope & User Journey',
    whatToCheck: `Confirm the ${doc.functionalRequirements.length} core feature(s), what is out of scope, and the ${doc.screens.length || 0} screen mockup(s) match your launch goal (${doc.metadata.targetLaunchDate || 'TBD'}).`
  });

  if (active.has('ops') || doc.governanceRules.some((g) => g.role === 'ops') || doc.scenarios.length > 0) {
    items.push({
      emoji: '⚙️',
      department: 'Operations Team',
      focusArea: 'Daily Work & Delays',
      whatToCheck:
        'Check handover timers (24h reminders), what happens if an approver is on leave, and how failed or slow updates are retried safely.'
    });
  }

  if (
    active.has('policy') ||
    active.has('credit') ||
    doc.governanceRules.some((g) => g.role === 'policy' || g.role === 'credit')
  ) {
    items.push({
      emoji: '💳',
      department: 'Policy & Credit Head',
      focusArea: 'Limits & Approvals',
      whatToCheck:
        'Verify auto-approval limits, cooling-off rules after rejection, mandatory rejection reasons, and two-person (Maker-Checker) sign-off.'
    });
  }

  if (
    active.has('compliance') ||
    doc.governanceRules.some((g) => g.role === 'compliance')
  ) {
    items.push({
      emoji: '🛡️',
      department: 'Compliance & Legal',
      focusArea: 'Privacy & Records',
      whatToCheck:
        'Confirm customer consent/KYC checks stay mandatory, sensitive IDs remain hidden on everyday screens, and decision history cannot be erased.'
    });
  }

  return items;
}
