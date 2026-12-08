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
    label: 'Senior Product Head',
    emoji: '🎯',
    badge: 'Product Strategy',
    focus: 'Customer value, clear non-tech scope, happy + edge scenarios, launch readiness'
  },
  uiux: {
    label: 'Senior UI/UX Designer',
    emoji: '🎨',
    badge: 'UI/UX Architecture',
    focus: 'High-tech functional screens, empty/error states, clear labels, icons & mobile layout'
  },
  ops: {
    label: 'Senior Operations Manager',
    emoji: '⚙️',
    badge: 'Operations & SLA',
    focus: 'Manual fallback, exception queues, SLA timers, bulk actions, escalation paths'
  },
  policy: {
    label: 'Policy Head',
    emoji: '📜',
    badge: 'Policy & Rules',
    focus: 'Eligibility thresholds, maker-checker controls, rule versioning, customer fairness'
  },
  credit: {
    label: 'Credit Head',
    emoji: '💳',
    badge: 'Credit & Risk',
    focus: 'Exposure limits, underwriting checks, bureau fallback, cooling-off & recovery rules'
  },
  compliance: {
    label: 'Compliance Head',
    emoji: '🛡️',
    badge: 'Compliance & Audit',
    focus: 'KYC/AML, consent, PII masking, regulatory retention & immutable audit logs'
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
    /(credit|loan|limit|underwrit|emi|bnpl|lending|bureau|score|repayment|interest|nbfc|collateral|disburse|delinquen|exposure|credit head)/.test(
      lower
    )
  ) {
    roles.add('credit');
    roles.add('policy');
    roles.add('compliance');
  }
  if (
    /(kyc|aml|pci|gdpr|compliance|audit|consent|pii|privacy|tax|pan|aadhaar|ssn|sanction|regulat|legal|fraud)/.test(
      lower
    )
  ) {
    roles.add('compliance');
  }
  if (
    /(policy|rule|eligibility|waiver|exception|approval|maker|checker|threshold|refund|discount|governance|tier)/.test(
      lower
    )
  ) {
    roles.add('policy');
  }
  if (
    /(ops|operation|queue|sla|escalat|manual|support|ticket|reconcil|backoffice|provision|dispatch|workflow)/.test(
      lower
    )
  ) {
    roles.add('ops');
  }

  // Ensure rich default coverage for urgent briefs even with very few words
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
  const subject = title || 'this feature';
  const primaryFr = frs[0]?.title || subject;
  const scenarios: ScenarioCase[] = [
    {
      id: createId('sc'),
      code: 'SC-001',
      category: 'Happy Path',
      title: '✅ Standard Smooth Flow (Everything Valid)',
      trigger: `User starts "${primaryFr}" and fills in all required details accurately.`,
      expectedBehavior:
        'System checks rules in real time, saves the request safely, updates the live dashboard immediately, and shows a clear confirmation message.',
      nonTechSummary: `Normal everyday journey for ${subject}: user submits clean details and sees instant success without waiting or confusion.`,
      ownerRole: 'product'
    },
    {
      id: createId('sc'),
      code: 'SC-002',
      category: 'Validation & Input',
      title: '⚠️ Missing Info, Zero/Negative Values, or Typo',
      trigger: 'User leaves a mandatory field empty, enters an impossible number (like negative amount), or uploads an unsupported file.',
      expectedBehavior:
        'Submit is paused cleanly; the exact field turns red with plain-English help telling the user how to fix it—without wiping out the rest of the form.',
      nonTechSummary: 'Gentle human-friendly guidance instead of cryptic error codes so users never lose typed work.',
      ownerRole: 'uiux'
    },
    {
      id: createId('sc'),
      code: 'SC-003',
      category: 'Edge Case',
      title: '🔄 Double-Click or Browser Refresh Mid-Action',
      trigger: 'User taps Submit twice quickly or refreshes the page while the request is saving.',
      expectedBehavior:
        'Button locks with a saving spinner on first click and uses a unique request key so no duplicate record or double transaction is ever created.',
      nonTechSummary: 'Protects against accidental double submissions when users click twice on slow connections.',
      ownerRole: 'product'
    },
    {
      id: createId('sc'),
      code: 'SC-004',
      category: 'Permission & Role',
      title: '🔒 Unauthorized User or Self-Approval Attempt',
      trigger: 'A viewer tries to approve an item, or the person who created a request tries to approve their own request.',
      expectedBehavior:
        'Action buttons stay disabled/hidden for unauthorized roles, server blocks any bypass attempt, and the system records who tried and when.',
      nonTechSummary: 'Strict separation of duties: the person who submits cannot be the person who approves.',
      ownerRole: 'policy'
    },
    {
      id: createId('sc'),
      code: 'SC-005',
      category: 'Failure & Retry',
      title: '⏱️ Network Drop, Slow Partner API, or Timeout',
      trigger: 'Internet connection drops briefly or an external check takes longer than 5 seconds.',
      expectedBehavior:
        'User draft stays saved locally; screen shows a friendly "Temporarily unavailable — Retry" option and queues failed syncs for safe recovery.',
      nonTechSummary: 'Zero lost work during internet hiccups; clear recovery path for users and ops.',
      ownerRole: 'ops'
    }
  ];

  if (activePersonas.includes('credit') || /credit|loan|limit|refund|pay/i.test(`${title} ${notes}`)) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Edge Case',
      title: '💳 Limit Exceeded, Low Score, or Credit Bureau Timeout',
      trigger: 'Requested amount crosses automated policy threshold, score falls in gray zone, or credit check partner is down.',
      expectedBehavior:
        'Do NOT auto-reject or silently approve—route automatically to Credit Exception Review queue with exact breach reason highlighted.',
      nonTechSummary: 'Borderline or high-value cases pause safely for Credit Head review instead of causing bad debt or wrong rejections.',
      ownerRole: 'credit'
    });
  }

  if (activePersonas.includes('ops')) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Edge Case',
      title: '⏰ Reviewer On Leave or SLA Timer Breached',
      trigger: 'A pending request sits untouched past the target SLA window (e.g., 4 hours or 24 hours).',
      expectedBehavior:
        'System sends reminder alert, tags item "SLA At Risk" on Operations queue, and lets Ops Manager reassign to backup reviewer.',
      nonTechSummary: 'Requests never get stuck forever if someone is out of office.',
      ownerRole: 'ops'
    });
  }

  if (activePersonas.includes('compliance')) {
    scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', scenarios.length),
      category: 'Compliance & Audit',
      title: '🛡️ Sensitive Data Masking & Audit Export Request',
      trigger: 'Support agent views customer record or Compliance auditor exports history for last 12 months.',
      expectedBehavior:
        'Sensitive IDs/account numbers show masked (e.g., ****4321) in normal UI; every view, edit, approval, and rejection is saved in an uneditable log.',
      nonTechSummary: 'Customer privacy protected by default while keeping full legal/audit traceability.',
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
      ruleTitle: '⚙️ Operations Exception Queue & Manual Override',
      plainLanguageRule:
        'Any item that cannot finish automatically must land in a clean Operations Queue with clear reason tags, owner assignment, and 1-click retry or reassign.',
      exceptionHandling: 'If automated flow fails twice, route to Senior Ops Lead with full context.',
      slaOrThreshold: 'Acknowledge exceptions within 2 hours; resolve within 1 business day.'
    });
  }

  if (activePersonas.includes('policy')) {
    rules.push({
      id: createId('gov'),
      role: 'policy',
      ruleTitle: '📜 Maker-Checker & Mandatory Rejection Reason',
      plainLanguageRule:
        'The person creating or submitting a request can never approve it. Any rejection or exception waiver must include a clear written reason for the requester.',
      exceptionHandling: 'Policy exceptions above standard rules require documented Policy Head sign-off.',
      slaOrThreshold: '100% dual-control enforcement on high-impact changes.'
    });
  }

  if (activePersonas.includes('credit')) {
    const isLending = /(loan|credit|limit|bnpl|underwrit|lending)/.test(context);
    rules.push({
      id: createId('gov'),
      role: 'credit',
      ruleTitle: isLending
        ? '💳 Credit Eligibility, Exposure Cap & Cooling-Off Rule'
        : '💳 Financial Exposure & Threshold Guardrails',
      plainLanguageRule: isLending
        ? 'Check customer identity, maximum exposure cap, active delinquency status, and cooling-off period after prior rejection before releasing funds or raising limits.'
        : 'Enforce per-transaction and daily cumulative monetary caps; automatically hold unusual velocity spikes for risk review.',
      exceptionHandling: 'High-value overrides escalate to Credit Committee with risk score summary.',
      slaOrThreshold: 'Auto-approve up to Tier-1 cap; manual Credit review above cap.'
    });
  }

  if (activePersonas.includes('compliance')) {
    rules.push({
      id: createId('gov'),
      role: 'compliance',
      ruleTitle: '🛡️ Consent, PII Masking & Immutable Audit Trail',
      plainLanguageRule:
        'Capture explicit user timestamped consent where needed, mask personal IDs/cards on screen, and never delete or overwrite historical audit logs.',
      exceptionHandling: 'Suspected fraud or AML match freezes payout/activation immediately and alerts Compliance.',
      slaOrThreshold: 'Retain audit events >= 7 years (or local regulatory mandate).'
    });
  }

  if (activePersonas.includes('uiux')) {
    rules.push({
      id: createId('gov'),
      role: 'uiux',
      ruleTitle: '🎨 Clarity First: Empty, Loading, Error & Mobile States',
      plainLanguageRule:
        'Every screen must use plain non-technical wording, clear icons/emojis, responsive mobile layout, skeleton loaders, empty-state CTAs, and inline field validation.',
      exceptionHandling: 'Never show raw JSON or technical stack traces to end users.',
      slaOrThreshold: 'WCAG AA contrast + <= 3 clicks for primary tasks.'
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
      title: '🛡️ Add Uneditable Audit Trail & Export Log',
      reasonWhyMissed: 'Teams often build the main action first and forget auditors will ask "who approved/edited this and when?"',
      impact: 'High',
      applied: false,
      targetKind: 'fr',
      payloadText: 'Record every creation, edit, approval, rejection, and export with user name, role, timestamp, and reason in an uneditable audit screen.'
    });
  }

  if (!/(maker|checker|self-approv|dual|reason on reject)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'policy',
      title: '📜 Enforce Maker-Checker & Mandatory Rejection Reason',
      reasonWhyMissed: 'Without blocking self-approval and requiring a clear rejection note, requests bounce back endlessly and fail policy audits.',
      impact: 'High',
      applied: false,
      targetKind: 'governance',
      payloadText: 'Block requester from approving their own submission and require a plain-English comment whenever a reviewer clicks Reject or Request Changes.'
    });
  }

  if (!/(bulk|csv|export|queue|reassign|sla|escalat)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'ops',
      title: '⚙️ Add SLA Escalation Timer & Backup Reassignment',
      reasonWhyMissed: 'When an approver or ops agent goes on leave, urgent cases stall unless Operations can reassign or auto-escalate.',
      impact: 'High',
      applied: false,
      targetKind: 'fr',
      payloadText: 'Display SLA countdown badges on pending items, trigger reminder alerts at 75% SLA, and allow Operations Manager to reassign items.'
    });
  }

  if (
    activePersonas.includes('credit') &&
    !/(cooling|exposure|cap|delinquen|bureau fallback|duplicate pan)/.test(combined)
  ) {
    suggestions.push({
      id: createId('sug'),
      role: 'credit',
      title: '💳 Add Credit Exposure Cap, Cooling-Off & Bureau Fallback',
      reasonWhyMissed: 'Repeat applications right after rejection or external credit bureau outages can cause either bad debt or total system downtime.',
      impact: 'High',
      applied: false,
      targetKind: 'governance',
      payloadText: 'Enforce 30-day cooling-off on rejected high-risk profiles, cap aggregate exposure across linked accounts, and route to manual review if bureau API times out.'
    });
  }

  if (!/(empty state|mobile|loading|double|retry|offline|accessibility)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'uiux',
      title: '🎨 Design Empty States, Double-Click Lock & Mobile View',
      reasonWhyMissed: 'Specs usually describe the filled screen, forgetting first-time zero-data views, slow mobile clicks, and keyboard accessibility.',
      impact: 'Medium',
      applied: false,
      targetKind: 'scenario',
      payloadText: 'Show helpful guided empty state for new users, disable submit button during processing to stop double clicks, and ensure full mobile layout.'
    });
  }

  if (!/(rollback|feature flag|pilot|dry run|notification)/.test(combined)) {
    suggestions.push({
      id: createId('sug'),
      role: 'product',
      title: '🎯 Add Feature Flag Rollout & Customer Status Alerts',
      reasonWhyMissed: 'Releasing to 100% of users on day 1 without a kill switch or proactive status alerts increases support tickets.',
      impact: 'Medium',
      applied: false,
      targetKind: 'risk',
      payloadText: 'Ship behind a quick toggle/feature flag for staged rollout and send plain-language status updates at each milestone.'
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
      acceptanceCriteria: `Given an active user or reviewer, when "${sug.title}" is triggered, then ${sug.payloadText}`,
      status: 'Proposed'
    });
    next.enabledSections.functionalRequirements = true;
  } else if (sug.targetKind === 'governance') {
    next.governanceRules.push({
      id: createId('gov'),
      role: sug.role,
      ruleTitle: sug.title,
      plainLanguageRule: sug.payloadText,
      exceptionHandling: 'Escalate overrides to role head with logged reason.',
      slaOrThreshold: sug.impact === 'High' ? 'Mandatory Gate' : 'Standard Control'
    });
    next.enabledSections.governance = true;
  } else if (sug.targetKind === 'scenario') {
    next.scenarios.push({
      id: createId('sc'),
      code: formatCode('SC', next.scenarios.length),
      category: 'Edge Case',
      title: sug.title,
      trigger: 'Edge condition encountered during live user flow.',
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
