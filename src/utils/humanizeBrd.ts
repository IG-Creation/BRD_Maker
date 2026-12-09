import { BrdDocument, FunctionalRequirement, MoscowPriority } from '../types/brd';

export interface ProcessStepItem {
  step: number;
  emoji: string;
  title: string;
  actor: string;
  description: string;
}

/**
 * Converts engineering-style MoSCoW badges into warm human importance labels for department reviewers.
 */
export function formatImportanceLabel(priority: MoscowPriority): string {
  switch (priority) {
    case 'Must Have':
      return 'Must Do';
    case 'Should Have':
      return 'Important';
    case 'Could Have':
      return 'Good to Have';
    case "Won't Have":
      return 'Later Phase';
    default:
      return priority;
  }
}

/**
 * Turns stiff Given/When/Then strings into a clear conversational "For example: ..." story.
 */
export function formatHumanExample(fr: FunctionalRequirement): string {
  const raw = (fr.acceptanceCriteria || '').trim();
  if (!raw) {
    const subject = fr.title || 'this step';
    return `For example: When a team member completes "${subject}", the screen checks the details right away and confirms everything saved cleanly.`;
  }

  // Convert formal "Given X, when Y, then Z" smoothly into natural human phrasing
  const gwtMatch = raw.match(/^\s*given\s+(.+?),?\s+when\s+(.+?),?\s+then\s+(.+)$/i);
  if (gwtMatch) {
    const context = gwtMatch[1].replace(/^an authorized (?:user|team member)$/i, 'a team member').trim();
    const action = gwtMatch[2].trim();
    const outcome = gwtMatch[3].trim();
    const cleanOutcome = outcome.charAt(0).toLowerCase() + outcome.slice(1);
    const intro =
      /^(an authorized user|a team member)$/i.test(context)
        ? `When ${action},`
        : `If ${context} and ${action.replace(/^they\s+/i, '')},`;
    return `For example: ${intro} ${cleanOutcome}`;
  }

  if (/^for example:/i.test(raw) || /^example:/i.test(raw)) {
    return raw;
  }
  return `For example: ${raw}`;
}

/**
 * Builds a clean visual Step 1 -> Step 2 -> Step 3 -> Step 4 business journey for every BRD.
 */
export function buildVisualProcessSteps(doc: BrdDocument): ProcessStepItem[] {
  const title = doc.metadata.title || 'this workflow';
  const fr1 = doc.functionalRequirements[0];
  const fr2 = doc.functionalRequirements[1];
  const hasCreditOrPolicy =
    doc.activePersonas?.includes('credit') ||
    doc.activePersonas?.includes('policy') ||
    doc.governanceRules.some((g) => g.role === 'credit' || g.role === 'policy');

  const steps: ProcessStepItem[] = [
    {
      step: 1,
      emoji: '📝',
      title: '1. Submit Request Clearly',
      actor: doc.personasFlows[0]?.personaName || 'Team Member / Customer',
      description: fr1?.description
        ? fr1.description
        : `User fills in the guided details for "${title}" with instant plain-English validation before submitting.`
    },
    {
      step: 2,
      emoji: '⚡',
      title: '2. Automatic Rule & Limit Check',
      actor: 'System Check',
      description: hasCreditOrPolicy
        ? 'Checks eligibility, duplicate requests, customer consent/KYC, and policy limits automatically in seconds.'
        : 'Checks required fields, prevents accidental duplicate clicks, and flags urgent items automatically.'
    },
    {
      step: 3,
      emoji: '⚖️',
      title: '3. Approval & Exception Handover',
      actor: hasCreditOrPolicy ? 'Policy / Credit / Ops Head' : 'Assigned Reviewer',
      description: fr2?.description
        ? fr2.description
        : 'Clean standard cases move ahead automatically; exceptions go to a separate approver who must add a reason if rejecting.'
    },
    {
      step: 4,
      emoji: '✅',
      title: '4. Instant Confirmation & Permanent Record',
      actor: 'All Teams & Compliance',
      description:
        'Sends instant status updates to the requester, hides sensitive customer IDs on everyday views, and saves a permanent activity log.'
    }
  ];

  return steps;
}
