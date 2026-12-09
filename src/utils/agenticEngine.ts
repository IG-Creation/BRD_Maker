import {
  BrdDocument,
  FunctionalRequirement,
  MissedSuggestion,
  PersonaGovernanceRule,
  PersonaRole,
  ScenarioCase
} from '../types/brd';
import { cloneBrd, createId, formatCode } from './id';

export const PERSONA_META: Record<
  PersonaRole,
  { label: string; emoji: string; badge: string; focus: string }
> = {
  product: {
    label: 'Product Head',
    emoji: '🎯',
    badge: 'Product & Experience',
    focus: 'Customer value, simple plain-English scope, and everyday user flows'
  },
  uiux: {
    label: 'UI/UX Designer',
    emoji: '🎨',
    badge: 'Screens & Usability',
    focus: 'Clean, modern screens with helpful guidance, clear labels, and zero confusion'
  },
  ops: {
    label: 'Operations Manager',
    emoji: '⚙️',
    badge: 'Operations & Support',
    focus: 'Backup handling, work queues, turnaround times, bulk tasks, and leave cover'
  },
  policy: {
    label: 'Policy Head',
    emoji: '📜',
    badge: 'Policy & Approvals',
    focus: 'Clear approval rules, maker-checker control, exceptions, and customer fairness'
  },
  credit: {
    label: 'Credit Head',
    emoji: '💳',
    badge: 'Credit & Risk',
    focus: 'Credit limits, eligibility checks, cooling-off periods, and safe exposure caps'
  },
  compliance: {
    label: 'Compliance Head',
    emoji: '🛡️',
    badge: 'Compliance & Privacy',
    focus: 'Customer consent, ID verification, privacy protection, and permanent activity history'
  }
};

export const ALL_PERSONAS: PersonaRole[] = [
  'product',
  'uiux',
  'ops',
  'policy',
  'credit',
  'compliance'
];

export function detectActivePersonas(text: string, templateId = ''): PersonaRole[] {
  const lower = `${text} ${templateId}`.toLowerCase();
  const roles = new Set<PersonaRole>(['product', 'uiux']);

  if (
    /\b(credit|loan|limit|limits|underwrit\w*|emi|bnpl|lending|bureau|score|repayment|interest|nbfc|collateral|disburse\w*|delinquen\w*|exposure)\b/.test(
      lower
    )
  ) {
    roles.add('credit');
    roles.add('policy');
    roles.add('compliance');
  }
  if (
    /\b(kyc|aml|pci|gdpr|compliance|audit|consent|pii|privacy|tax|pan|aadhaar|ssn|sanction\w*|regulat\w*|legal|fraud)\b/.test(
      lower
    )
  ) {
    roles.add('compliance');
  }
  if (
    /\b(policy|policies|rule|rules|eligibility|waiver|exception\w*|approval\w*|maker|checker|threshold\w*|refund\w*|discount\w*|governance|tier)\b/.test(
      lower
    )
  ) {
    roles.add('policy');
  }
  if (
    /\b(ops|operation\w*|queue\w*|sla\w*|escalat\w*|manual|support|ticket\w*|reconcil\w*|backoffice|provision\w*|dispatch\w*|workflow\w*)\b/.test(
      lower
    )
  ) {
    roles.add('ops');
  }

  if (roles.size <= 2) {
    roles.add('ops');
    roles.add('policy');
    roles.add('compliance');
  }

  return ALL_PERSONAS.filter((r) => roles.has(r));
}

export function synthesizePlainLanguageScenarios(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  activePersonas: PersonaRole[]
): ScenarioCase[] {
  const subject = title || 'this request';
  const primaryFr = frs[0]?.title || subject;
  const scenarios: ScenarioCase[] = [
    {
      id: createId('sc'),
      code: 'SC-001',
      category: 'Happy Path',
      title: '✅ Normal Flow (Everything Filled Correctly)',
      trigger: `User opens "${primaryFr}" and submits accurate details.`,
      expectedBehavior:
        'The screen checks all details right away, saves the entry safely, updates the status board, and shows a clear confirmation.',
      nonTechSummary: `Everyday smooth flow for ${subject} — user finishes quickly with clear confirmation.`,
      ownerRole: 'product'
    },
    {
      id: createId('sc'),
      code: 'SC-002',
      category: 'Validation & Input',
      title: '⚠️ Missing Info or Mistyped Values',
      trigger: 'User forgets a required detail, enters zero/negative amounts, or picks an unsupported file.',
      expectedBehavior:
        'The form highlights only that exact box with simple instructions on how to fix it, keeping everything else the user already typed.',
      nonTechSummary: 'Friendly guidance in plain words so users never lose typed details.',
      ownerRole: 'uiux'
    },
    {
      id: createId('sc'),
      code: 'SC-003',
      category: 'Edge Case',
      title: '🔄 Double-Click or Page Refresh Protection',
      trigger: 'User taps Submit twice quickly or refreshes the screen while saving.',
      expectedBehavior:
        'Only the first click is accepted and the button pauses briefly so no duplicate request or double payment can happen.',
      nonTechSummary: 'Stops accidental duplicate entries when someone clicks twice on a slow connection.',
      ownerRole: 'product'
    },
    {
      id: createId('sc'),
      code: 'SC-004',
      category: 'Permission & Role',
      title: '🔒 Approval Separation (Maker-Checker Rule)',
      trigger: 'A viewer tries to approve an item, or the person who created a request tries to approve it themselves.',
      expectedBehavior:
        'Approval buttons stay hidden for non-approvers, self-approval is blocked, and the attempt is recorded in activity history.',
      nonTechSummary: 'Nobody can approve their own request; every team only sees actions meant for their role.',
      ownerRole: 'policy'
    },
    {
      id: createId('sc'),
      code: 'SC-005',
      category: 'Failure & Retry',
      title: '⏱️ Slow Internet or Partner Delay',
      trigger: 'Internet drops briefly or an external verification step takes longer than expected.',
      expectedBehavior:
        'Typed work remains saved on screen with a friendly "Temporarily busy — Please Retry" message so nothing is lost.',
      nonTechSummary: 'Zero lost work during brief network drops; clear retry option for staff and customers.',
      ownerRole: 'ops'
    }
  ];

  if (activePersonas.includes('credit') || /credit|loan|limit|refund|pay/i.test(`${title} ${notes}`)) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Edge Case',
      title: '💳 High Amount, Borderline Score, or Credit Check Unavailable',
      trigger: 'Requested amount crosses standard auto-approval limit, or credit check service is temporarily down.',
      expectedBehavior:
        'Do not auto-reject or silently approve — hold safely and move to the Credit Review queue with the exact reason shown.',
      nonTechSummary: 'High-value or borderline cases pause safely for Credit review instead of causing mistakes.',
      ownerRole: 'credit'
    });
  }

  if (activePersonas.includes('ops')) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Edge Case',
      title: '⏰ Approver on Leave or Delay Warning',
      trigger: 'A pending item sits untouched longer than the target response window (for example, 4 hours or 1 day).',
      expectedBehavior:
        'Send a polite reminder, mark the item "Needs Attention" on the Operations screen, and let the Operations Manager assign a backup.',
      nonTechSummary: 'Items never get stuck if someone is away on leave.',
      ownerRole: 'ops'
    });
  }

  if (activePersonas.includes('compliance')) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Compliance & Audit',
      title: '🛡️ Customer Privacy & Permanent Activity History',
      trigger: 'Support staff opens a customer record, or Compliance reviews past approvals.',
      expectedBehavior:
        'Personal IDs and card numbers stay partly hidden on everyday screens (like ****4321), while all actions stay saved in history.',
      nonTechSummary: 'Keeps customer details private on screen while preserving complete approval proof.',
      ownerRole: 'compliance'
    });
  }

  return scenarios;
}

export function synthesizeGovernanceRules(
  title: string,
  notes: string,
  activePersonas: PersonaRole[]
): PersonaGovernanceRule[] {
  const rules: PersonaGovernanceRule[] = [];
  const context = `${title} ${notes}`.toLowerCase();

  if (activePersonas.includes('ops')) {
    rules.push({
      id: createId('gov'),
      role: 'ops',
      ruleTitle: '⚙️ Operations Handling & Backup Queue',
      plainLanguageRule:
        'Any item that cannot finish automatically goes straight into the Operations Queue with a clear reason, assigned owner, and simple Retry or Reassign buttons.',
      exceptionHandling: 'If an automated step fails twice, escalate to the Senior Operations Lead.',
      slaOrThreshold: 'Review flagged items within 2 business hours.'
    });
  }

  if (activePersonas.includes('policy')) {
    rules.push({
      id: createId('gov'),
      role: 'policy',
      ruleTitle: '📜 Two-Person Check & Mandatory Rejection Reason',
      plainLanguageRule:
        'The person creating a request can never approve it. If an approver rejects or returns a request, they must write a short reason so the requester knows what to fix.',
      exceptionHandling: 'Any request outside standard policy limits requires Policy Head sign-off.',
      slaOrThreshold: 'Applies to 100% of approvals and exceptions.'
    });
  }

  if (activePersonas.includes('credit')) {
    const isLending = /(loan|credit|limit|bnpl|underwrit|lending)/.test(context);
    rules.push({
      id: createId('gov'),
      role: 'credit',
      ruleTitle: isLending
        ? '💳 Credit Eligibility, Exposure Limit & Cooling-Off'
        : '💳 Financial Caps & Risk Checks',
      plainLanguageRule: isLending
        ? 'Check customer identity, maximum allowed credit cap, overdue balances, and whether the customer was recently rejected before approving new credit.'
        : 'Enforce clear per-request and daily spending caps; automatically hold unusual spikes for review.',
      exceptionHandling: 'Requests above standard limit move to Credit Head review with risk summary.',
      slaOrThreshold: 'Standard tier auto-checked; high limits reviewed manually.'
    });
  }

  if (activePersonas.includes('compliance')) {
    rules.push({
      id: createId('gov'),
      role: 'compliance',
      ruleTitle: '🛡️ Customer Consent, Privacy & Approval Proof',
      plainLanguageRule:
        'Record customer agreement with date and time, keep sensitive ID/card digits masked on general screens, and preserve a permanent history of every change.',
      exceptionHandling: 'Any suspected fraud or identity mismatch pauses processing immediately for Compliance review.',
      slaOrThreshold: 'Keep approval records for required statutory retention period (e.g., 7 years).'
    });
  }

  if (activePersonas.includes('uiux')) {
    rules.push({
      id: createId('gov'),
      role: 'uiux',
      ruleTitle: '🎨 Simple, Clear Screens for Every User',
      plainLanguageRule:
        'Screens must use everyday wording, clear status badges, mobile-friendly sizing, helpful empty views, and simple inline guidance if anything is missing.',
      exceptionHandling: 'Never display confusing technical error codes to business users or customers.',
      slaOrThreshold: 'Key tasks completed in 3 steps or fewer.'
    });
  }

  return rules;
}

export function synthesizeMissedSuggestions(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  activePersonas: PersonaRole[]
): MissedSuggestion[] {
  const combined = `${title} ${notes} ${frs.map((f) => `${f.title} ${f.description}`).join(' ')}`.toLowerCase();
  const suggestions: MissedSuggestion[] = [];

  if (!/(audit|log|history|who changed)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'compliance',
      title: '🛡️ Add Permanent Approval & Change History',
      reasonWhyMissed: 'Teams often focus on the main flow and forget Finance/Compliance will ask "who approved this and when?"',
      impact: 'High',
      applied: false,
      targetKind: 'fr',
      payloadText: 'Save every submission, edit, approval, and rejection with person name, team, date, and reason in a permanent history tab.'
    });
  }

  if (!/(maker|checker|self-approv|dual|reason on reject)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'policy',
      title: '📜 Block Self-Approval & Require Rejection Note',
      reasonWhyMissed: 'Without blocking self-approval and requiring a clear rejection note, requests bounce back without clarity and fail policy checks.',
      impact: 'High',
      applied: false,
      targetKind: 'governance',
      payloadText: 'Prevent the requester from approving their own entry and require a short plain-English note whenever an item is rejected.'
    });
  }

  if (!/(bulk|csv|export|queue|reassign|sla|escalat)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'ops',
      title: '⚙️ Add Delay Reminders & Leave Backup Assignment',
      reasonWhyMissed: 'If an approver is away on leave, customer or internal requests sit waiting unless Operations can reassign them.',
      impact: 'High',
      applied: false,
      targetKind: 'fr',
      payloadText: 'Show clear waiting-time badges on pending items, send reminder alerts when delayed, and let Operations reassign to a backup approver.'
    });
  }

  if (
    activePersonas.includes('credit') &&
    !/(cooling|exposure|cap|delinquen|bureau fallback|duplicate pan)/.test(combined)
  ) {
    suggestions.push({
      id: createId('sug'),
      role: 'credit',
      title: '💳 Add Exposure Cap, Cooling-Off & Check-Outage Fallback',
      reasonWhyMissed: 'Repeat re-applications right after rejection or temporary bureau outages can cause either bad risk exposure or stalled sales.',
      impact: 'High',
      applied: false,
      targetKind: 'governance',
      payloadText: 'Apply a 30-day cooling-off rule after rejection, cap total linked exposure, and route to manual review if external credit check is slow.'
    });
  }

  if (!/(empty state|mobile|loading|double|retry|offline|accessibility)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'uiux',
      title: '🎨 Include First-Time Empty Screen, Double-Click Lock & Phone View',
      reasonWhyMissed: 'Requirements usually describe only the full screen and forget new empty queues, impatient double-clicks, and mobile use.',
      impact: 'Medium',
      applied: false,
      targetKind: 'scenario',
      payloadText: 'Show a helpful empty screen on first visit, lock Submit briefly to prevent double entries, and support mobile screens cleanly.'
    });
  }

  if (!/(rollback|feature flag|pilot|dry run|notification)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'product',
      title: '🎯 Start with Small Pilot Group & Send Status Updates',
      reasonWhyMissed: 'Launching to everyone at once without a small pilot or clear email/in-app status updates creates extra support tickets.',
      impact: 'Medium',
      applied: false,
      targetKind: 'risk',
      payloadText: 'Roll out to a small pilot team first with an easy on/off switch and notify users clearly whenever status changes.'
    });
  }

  return suggestions;
}

export function applySuggestionToBrd(doc: BrdDocument, suggestionId: string): {
  doc: BrdDocument;
  appliedSuggestion?: MissedSuggestion;
} {
  const next = cloneBrd(doc);
  const idx = next.suggestions.findIndex((s) => s.id === suggestionId);
  if (idx < 0) return { doc };

  const sug = next.suggestions[idx];
  if (sug.applied) return { doc };
  sug.applied = true;

  if (sug.targetKind === 'fr') {
    next.functionalRequirements.push({
      id: createId('fr'),
      code: formatCode('FR', next.functionalRequirements.length),
      module: PERSONA_META[sug.role].badge,
      title: sug.title,
      description: sug.payloadText,
      priority: sug.impact === 'High' ? 'Must Have' : 'Should Have',
      acceptanceCriteria: `How to verify: When "${sug.title}" is tested, ${sug.payloadText}`,
      status: 'Proposed'
    });
    next.enabledSections.functionalRequirements = true;
  } else if (sug.targetKind === 'governance') {
    next.governanceRules.push({
      id: createId('gov'),
      role: sug.role,
      ruleTitle: sug.title,
      plainLanguageRule: sug.payloadText,
      exceptionHandling: 'Escalate special exceptions to the department head with written reason.',
      slaOrThreshold: sug.impact === 'High' ? 'Required Rule' : 'Standard Guideline'
    });
    next.enabledSections.governance = true;
  } else if (sug.targetKind === 'scenario') {
    next.scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', next.scenarios.length),
      category: 'Edge Case',
      title: sug.title,
      trigger: 'Everyday edge situation during normal usage.',
      expectedBehavior: sug.payloadText,
      nonTechSummary: sug.payloadText,
      ownerRole: sug.role
    });
    next.enabledSections.scenarios = true;
  } else if (sug.targetKind === 'risk') {
    next.risks.push({
      id: createId('rsk'),
      code: formatCode('RSK', next.risks.length),
      description: `${sug.title}: ${sug.reasonWhyMissed}`,
      likelihood: 'Medium',
      impact: sug.impact,
      mitigation: sug.payloadText,
      owner: next.metadata.owner
    });
  }

  next.updatedAt = new Date().toISOString();
  return { doc: next, appliedSuggestion: sug };
}
