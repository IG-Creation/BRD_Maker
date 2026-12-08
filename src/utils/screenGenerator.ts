import {
  BrdDocument,
  FunctionalRequirement,
  PersonaGovernanceRule,
  PersonaRole,
  RequirementAttachment,
  UiFieldSpec,
  UiSampleRecord,
  UiScreenSpec
} from '../types/brd';
import { createId } from './id';

export function generateUiScreens(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  governanceRules: PersonaGovernanceRule[],
  activePersonas: PersonaRole[],
  attachments: RequirementAttachment[] = []
): UiScreenSpec[] {
  const context = `${title} ${notes}`.toLowerCase();
  const isCredit =
    activePersonas.includes('credit') ||
    /(credit|loan|limit|bnpl|underwrit|lending|payout)/.test(context);
  const isCheckout = /(checkout|cart|payment|refund|order|wallet)/.test(context);
  const isApi = /(api|webhook|sync|erp|crm|integration)/.test(context);

  const sampleRecords: UiSampleRecord[] = isCredit
    ? [
        {
          id: 'REQ-901',
          title: 'Apex Retail Pvt Ltd',
          subtitle: 'Credit Limit Increase • Bureau Score 785',
          metric: '$50,000',
          status: 'Pending',
          owner: 'Credit Queue'
        },
        {
          id: 'REQ-902',
          title: 'Zenith Logistics',
          subtitle: 'Working Capital Line • Auto-KYC Verified',
          metric: '$125,000',
          status: 'Flagged',
          owner: 'Credit Head'
        },
        {
          id: 'REQ-903',
          title: 'Nova MedTech Co',
          subtitle: 'Standard Tier-1 Limit • Instant Policy Pass',
          metric: '$18,000',
          status: 'Approved',
          owner: 'Auto-Engine'
        }
      ]
    : isCheckout
      ? [
          {
            id: 'ORD-401',
            title: 'Order #88412 — Priya S.',
            subtitle: 'Express Refund Preview • Within 30-Day Window',
            metric: '$142.00',
            status: 'Pending',
            owner: 'Ops Queue'
          },
          {
            id: 'ORD-402',
            title: 'Order #88419 — High-Value SKU',
            subtitle: 'Repeat Return Flag • Policy Check Required',
            metric: '$890.00',
            status: 'Flagged',
            owner: 'Policy Lead'
          },
          {
            id: 'ORD-403',
            title: 'Order #88390 — Store Credit',
            subtitle: 'Instant Wallet Credit Settled',
            metric: '$64.50',
            status: 'Approved',
            owner: 'System'
          }
        ]
      : [
          {
            id: 'ITM-101',
            title: frs[0]?.title || `${title} — Primary Request`,
            subtitle: `${frs[0]?.module || 'Core'} • Submitted 14 mins ago`,
            metric: 'SLA: 2h left',
            status: 'Pending',
            owner: 'Ops Lead'
          },
          {
            id: 'ITM-102',
            title: frs[1]?.title || 'Exception / Policy Override Case',
            subtitle: 'Needs Maker-Checker Sign-Off',
            metric: 'High Priority',
            status: 'Flagged',
            owner: 'Policy Head'
          },
          {
            id: 'ITM-103',
            title: frs[2]?.title || 'Verified Standard Entry',
            subtitle: 'Completed & Audit Logged',
            metric: '100% Pass',
            status: 'Approved',
            owner: 'Auto-Flow'
          }
        ];

  const formFields: UiFieldSpec[] = [
    {
      id: createId('fld'),
      name: 'subjectName',
      label: isCredit
        ? '🏢 Applicant / Business Name'
        : isCheckout
          ? '🛒 Customer / Order Reference'
          : isApi
            ? '🔌 Partner System / Endpoint Name'
            : '📝 Request Title / Account Name',
      type: 'text',
      placeholder: isCredit ? 'e.g., Horizon Foods Pvt Ltd' : 'Enter clear name...',
      required: true,
      validationRule: 'Minimum 3 characters; cannot be blank.',
      defaultValue: ''
    },
    {
      id: createId('fld'),
      name: 'categoryTier',
      label: isCredit
        ? '💳 Credit Product / Risk Tier'
        : '🏷️ Category / Priority Level',
      type: 'select',
      required: true,
      options: isCredit
        ? ['Tier 1 — Standard Line', 'Tier 2 — Growth Credit', 'High-Value Exception']
        : ['Urgent (Fast-Track)', 'Standard Flow', 'Policy Exception'],
      defaultValue: isCredit ? 'Tier 1 — Standard Line' : 'Standard Flow'
    }
  ];

  if (isCredit || isCheckout) {
    formFields.push({
      id: createId('fld'),
      name: 'amount',
      label: isCredit ? '💰 Requested Credit Limit ($)' : '💵 Transaction / Refund Amount ($)',
      type: 'slider',
      required: true,
      validationRule: 'Must be > $0; amounts above $50,000 automatically flag Credit/Policy Head review.',
      defaultValue: '25000'
    });
  } else {
    formFields.push({
      id: createId('fld'),
      name: 'targetDate',
      label: '📅 Target Completion / Effective Date',
      type: 'date',
      required: true,
      validationRule: 'Cannot be in the past.',
      defaultValue: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    });
  }

  if (activePersonas.includes('compliance')) {
    formFields.push({
      id: createId('fld'),
      name: 'consentVerified',
      label: '🛡️ Customer Consent & KYC Check Confirmed',
      type: 'toggle',
      required: true,
      validationRule: 'Must be checked before submission for compliance audit.',
      defaultValue: 'true'
    });
  }

  formFields.push({
    id: createId('fld'),
    name: 'notes',
    label: '🗒️ Business Justification / Plain-English Notes',
    type: 'textarea',
    placeholder: 'Explain context for reviewer & audit log...',
    required: false,
    defaultValue: ''
  });

  const sharedRules = governanceRules.slice(0, 4).map((g) => `${g.ruleTitle}: ${g.plainLanguageRule}`);
  if (attachments.length > 0) {
    sharedRules.push(
      `🖼️ Visual Reference Attached (${attachments.length} compressed image): Match layout hierarchy and controls from uploaded mockups.`
    );
  }

  const dashboardScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-01',
    name: `${title || 'Operations'} Command Hub`,
    emoji: '📊',
    screenType: 'dashboard',
    purpose: 'Gives Operations, Product, and Leadership a single live view of pending requests, SLA flags, and instant actions.',
    nonTechWalkthrough:
      '1. Top cards show live counts of Pending, Flagged, and Approved items. 2. Click status pills or search to filter instantly. 3. Click "+ New Request" to test live intake or click any item to inspect & approve.',
    fields: [
      {
        id: createId('fld'),
        name: 'searchQuery',
        label: '🔍 Quick Search',
        type: 'text',
        placeholder: 'Search by name, ID, or owner...'
      }
    ],
    actions: [
      {
        id: createId('act'),
        label: 'New Request',
        emoji: '➕',
        variant: 'primary',
        logicDescription: 'Opens Smart Intake Studio (SCR-02) with blank validated form.'
      },
      {
        id: createId('act'),
        label: 'Review Flagged',
        emoji: '⚖️',
        variant: 'secondary',
        logicDescription: 'Filters queue to Policy/Credit exceptions needing senior sign-off.'
      }
    ],
    businessRules: [
      '📊 Real-time status counts update immediately on every submission or decision.',
      '⏰ Items nearing SLA automatically highlight with ⚠️ amber flag.',
      ...sharedRules.slice(0, 2)
    ],
    emptyStateText: '✨ All caught up! No requests match this filter — click "➕ New Request" to create one.',
    errorStateText: '⚠️ Unable to refresh queue right now. Cached view remains visible; click Retry.',
    sampleRecords
  };

  const formScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-02',
    name: isCredit ? 'Smart Credit Intake & Pre-Check' : 'Smart Request & Validation Form',
    emoji: '📝',
    screenType: 'form',
    purpose: 'Captures clean user input with plain-English validation before entering approval or execution queues.',
    nonTechWalkthrough:
      '1. Fill in fields (try leaving required fields blank or sliding amount > $50,000 to see live policy flagging!). 2. Click Submit — valid requests appear immediately on the Command Hub and Audit Log.',
    fields: formFields,
    actions: [
      {
        id: createId('act'),
        label: 'Submit Request',
        emoji: '🚀',
        variant: 'primary',
        logicDescription: 'Validates all rules, prevents double-click duplicates, auto-flags high risk/amounts, and logs audit event.'
      },
      {
        id: createId('act'),
        label: 'Reset Draft',
        emoji: '🔄',
        variant: 'secondary',
        logicDescription: 'Clears inputs after confirmation.'
      }
    ],
    businessRules: [
      '⚠️ Inline field errors explain exact fix in plain English without clearing typed values.',
      '🔄 Submit button locks during save to prevent accidental duplicate records.',
      isCredit
        ? '💳 Requests over $50,000 automatically flag as "Flagged — Credit Head Review".'
        : '📜 Express/Exception requests automatically flag for Maker-Checker review.'
    ],
    emptyStateText: 'Fill in the fields above and click 🚀 Submit Request to test live logic.',
    errorStateText: '❌ Please fix the highlighted fields above before submitting.',
    sampleRecords
  };

  const reviewScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-03',
    name: 'Maker-Checker Review & Decision Console',
    emoji: '⚖️',
    screenType: 'review',
    purpose: 'Empowers Policy, Credit, Operations, and Compliance reviewers to verify checks and approve or reject cleanly.',
    nonTechWalkthrough:
      '1. Pick any request from the left list. 2. Review automatic Policy/Credit/Compliance checks. 3. Click Approve OR enter a mandatory reason before clicking Reject.',
    fields: [
      {
        id: createId('fld'),
        name: 'decisionComment',
        label: '💬 Reviewer Decision Note (Required for Rejection)',
        type: 'textarea',
        placeholder: 'Explain approval conditions or what requester must fix...',
        required: false,
        validationRule: 'Mandatory (>= 5 chars) when clicking Reject.'
      }
    ],
    actions: [
      {
        id: createId('act'),
        label: 'Approve & Proceed',
        emoji: '✅',
        variant: 'success',
        logicDescription: 'Checks maker != checker rule, updates status to Approved, notifies requester, and writes audit log.'
      },
      {
        id: createId('act'),
        label: 'Reject with Reason',
        emoji: '❌',
        variant: 'danger',
        logicDescription: 'Blocks rejection if comment is empty; transitions to Rejected and alerts requester.'
      }
    ],
    businessRules: [
      '🔒 Maker-Checker rule: Creator cannot approve their own item.',
      '❌ Rejecting without a clear comment is blocked automatically.',
      ...sharedRules.slice(0, 2)
    ],
    emptyStateText: 'Select a pending or flagged item to review.',
    errorStateText: '⚠️ Enter a clear rejection reason before rejecting.',
    sampleRecords
  };

  const auditScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-04',
    name: 'Immutable Audit Trail & Recovery',
    emoji: '🛡️',
    screenType: 'audit',
    purpose: 'Provides complete visibility for Compliance, Ops, and Support — showing every action, actor, timestamp, and retry state.',
    nonTechWalkthrough:
      '1. Every submit, approve, or reject action from SCR-02 and SCR-03 appears here automatically with timestamps. 2. Masked sensitive fields keep PII safe.',
    fields: [],
    actions: [
      {
        id: createId('act'),
        label: 'Export Audit CSV',
        emoji: '📥',
        variant: 'secondary',
        logicDescription: 'Downloads timestamped uneditable activity history.'
      }
    ],
    businessRules: [
      '🛡️ Append-only history: entries can never be edited or deleted.',
      '🔒 Sensitive personal/payment IDs stay masked on screen.'
    ],
    emptyStateText: 'No audit events recorded yet in this session.',
    errorStateText: '⚠️ Audit export temporarily unavailable.',
    sampleRecords
  };

  return [dashboardScreen, formScreen, reviewScreen, auditScreen];
}

export function exportScreensToStandaloneHtml(doc: BrdDocument): string {
  const esc = (s: string) =>
    (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const screensHtml = doc.screens
    .map(
      (scr) => `
    <section class="screen-card">
      <div class="screen-head">
        <span class="badge">${esc(scr.code)}</span>
        <h2>${esc(scr.emoji)} ${esc(scr.name)}</h2>
      </div>
      <p class="purpose">${esc(scr.purpose)}</p>
      <div class="walkthrough"><strong>Plain-English Walkthrough:</strong> ${esc(scr.nonTechWalkthrough)}</div>
      <div class="grid">
        <div>
          <h3>Interactive Fields</h3>
          <ul>
            ${scr.fields
              .map(
                (f) =>
                  `<li><strong>${esc(f.label)}</strong> (${esc(f.type)})${f.required ? ' *' : ''} — ${esc(f.validationRule || 'Optional')}</li>`
              )
              .join('') || '<li>Read-only display table</li>'}
          </ul>
        </div>
        <div>
          <h3>Buttons & Logic</h3>
          <ul>
            ${scr.actions
              .map(
                (a) =>
                  `<li><strong>${esc(a.emoji)} ${esc(a.label)}:</strong> ${esc(a.logicDescription)}</li>`
              )
              .join('')}
          </ul>
        </div>
      </div>
      <h3>Business Rules</h3>
      <ul>${scr.businessRules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(doc.metadata.title)} — UI/UX Screen Blueprint</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f1f5f9; margin: 0; padding: 2rem; line-height: 1.5; }
    .wrap { max-width: 980px; margin: 0 auto; }
    .screen-card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .screen-head { display: flex; align-items: center; gap: 0.75rem; }
    .badge { background: #4f46e5; color: #fff; padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.8rem; font-weight: 700; }
    .purpose { color: #94a3b8; }
    .walkthrough { background: rgba(79,70,229,0.16); border-left: 3px solid #6366f1; padding: 0.75rem; border-radius: 6px; margin: 0.75rem 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
    h1 { margin-top: 0; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>🎨 ${esc(doc.metadata.title)} — High-Tech UI/UX Screen Blueprint</h1>
    <p>Document ID: ${esc(doc.metadata.docCode)} | Version ${esc(doc.metadata.version)} | Owner: ${esc(doc.metadata.owner)}</p>
    ${screensHtml}
  </div>
</body>
</html>`;
}
