import {
  BrdDocument,
  FunctionalRequirement,
  PersonaGovernanceRule,
  PersonaRole,
  RequirementAttachment,
  ScreenDesignTheme,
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
  attachments: RequirementAttachment[] = [],
  screenTheme?: ScreenDesignTheme
): UiScreenSpec[] {
  const context = `${title} ${notes}`.toLowerCase();
  const isVerification =
    /\b(vendor verification|legal verification|technical verification|loan origination|circle rate|chain of title)\b/.test(
      context
    );
  const isCredit =
    !isVerification &&
    (activePersonas.includes('credit') ||
      /\b(credit|loan|limit|limits|bnpl|underwrit\w*|lending|payout\w*)\b/.test(context));
  const isCheckout = /\b(checkout|cart|payment\w*|refund\w*|order\w*|wallet\w*)\b/.test(context);
  const isApi = /\b(api|webhook\w*|sync|erp|crm|integration\w*)\b/.test(context);

  const sampleRecords: UiSampleRecord[] = isVerification
    ? [
        {
          id: 'APP-8841-TECH',
          title: 'Sunrise Textiles — Technical Verification',
          subtitle: 'Submitted by Branch • Market Value Rs 85L • Stage SLA: 14h left',
          metric: 'Attempt 1',
          status: 'Pending',
          owner: 'Approver Desk'
        },
        {
          id: 'APP-8841-LEGAL',
          title: 'Sunrise Textiles — Legal Verification',
          subtitle: 'Sent Back to Vendor • Chain of Title Check Missing • ⚠ TAT Breach',
          metric: 'Attempt 2',
          status: 'Flagged',
          owner: 'Legal Vendor'
        },
        {
          id: 'APP-8829-TECH',
          title: 'Horizon Foods — Technical Verification',
          subtitle: 'Approved by Chief Credit Approver • Ready to Mark Completed',
          metric: 'Approved',
          status: 'Approved',
          owner: 'Branch Ops'
        }
      ]
    : isCredit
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
            subtitle: `${frs[0]?.module || 'Core'} • SLA Healthy`,
            metric: '2h left',
            status: 'Pending',
            owner: 'Ops Lead'
          },
          {
            id: 'ITM-102',
            title: frs[1]?.title || 'Exception / Policy Override Case',
            subtitle: 'Maker-Checker Sign-Off Needed',
            metric: 'High Risk',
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
  if (screenTheme?.inspiredByAttachmentName) {
    sharedRules.unshift(
      `🎨 Layout inspired by "${screenTheme.inspiredByAttachmentName}" (${screenTheme.layoutArchetype} view, palette ${screenTheme.paletteSwatches.slice(0, 3).join(', ')}).`
    );
  } else if (attachments.length > 0) {
    sharedRules.unshift(
      `🎨 Visual layout adapted from reference mockup (${attachments[0].name}).`
    );
  }

  const dashboardScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-01',
    name: `${title || 'Operations'} Command Center`,
    emoji: '📊',
    screenType: 'dashboard',
    purpose: 'Clear daily work hub with live progress trends, on-time SLA tracker, instant search, quick side preview, and 1-click queue actions.',
    nonTechWalkthrough:
      '1. Check today’s pending numbers and SLA tracker at the top. 2. Filter by status or search any customer. 3. Click any row to preview details or jump to Two-Person Approval.',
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
        logicDescription: 'Opens Smart Request & Rule Check Form (SCR-02).'
      },
      {
        id: createId('act'),
        label: 'Inspect Row',
        emoji: '🔎',
        variant: 'secondary',
        logicDescription: 'Opens slide-over detail drawer showing rule checks and history.'
      }
    ],
    businessRules: [
      '📊 Live summary counts update right away whenever items are added, approved, or rejected.',
      '⏰ Requests close to their SLA deadline highlight in amber so teams act on time.',
      ...sharedRules.slice(0, 2)
    ],
    emptyStateText: '✨ Queue is clear! No items match your filter — click "➕ New Request" to add one.',
    errorStateText: '📡 Connection hiccup: your latest saved items are safe on screen. Click Retry to refresh.',
    sampleRecords
  };

  const formScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-02',
    name: isCredit ? 'Smart Credit Check & Intake Form' : 'Smart Intake & Rule Check Form',
    emoji: '📝',
    screenType: 'form',
    purpose: 'Guided intake form that shows live Policy/Credit eligibility as you type, prevents blank errors, and blocks accidental double submissions.',
    nonTechWalkthrough:
      '1. Fill in fields or move the slider to watch the Policy/Credit Decision banner update live. 2. Try submitting empty fields to see plain-English guidance. 3. Submit cleanly to send straight to Command Center.',
    fields: formFields,
    actions: [
      {
        id: createId('act'),
        label: 'Submit Request',
        emoji: '🚀',
        variant: 'primary',
        logicDescription: 'Checks all required fields, stops accidental double-clicks, flags high-risk items, and saves history.'
      },
      {
        id: createId('act'),
        label: 'Reset Draft',
        emoji: '🔄',
        variant: 'secondary',
        logicDescription: 'Clears current draft inputs cleanly.'
      }
    ],
    businessRules: [
      '⚠️ Plain-English field reminders show right under any missing box without clearing what you typed.',
      '🔄 Submit button locks during saving so double-clicks never create duplicate requests.',
      isCredit
        ? '💳 Requests over $50,000 automatically flag as "Flagged — Credit Head Review".'
        : '📜 Urgent or Exception requests route straight to Two-Person Approval.'
    ],
    emptyStateText: 'Fill in the fields above and click 🚀 Submit Request to preview the live workflow.',
    errorStateText: '❌ Please fix the highlighted fields above before submitting.',
    sampleRecords
  };

  const reviewScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-03',
    name: 'Two-Person (Maker-Checker) Approval Desk',
    emoji: '⚖️',
    screenType: 'review',
    purpose: 'Clear sign-off screen with KYC, Policy, and Credit checks shown upfront and mandatory plain-English reasons when rejecting.',
    nonTechWalkthrough:
      '1. Pick any pending case at the top. 2. Review automated Policy & KYC checkmarks. 3. Try clicking Reject with no note to verify Policy protection, or click Approve to update history across all screens.',
    fields: [
      {
        id: createId('fld'),
        name: 'decisionComment',
        label: '💬 Reviewer Decision Note (Required for Rejection)',
        type: 'textarea',
        placeholder: 'Explain approval conditions or exact reason for rejection...',
        required: false,
        validationRule: 'Required (at least 5 characters) when clicking Reject.'
      }
    ],
    actions: [
      {
        id: createId('act'),
        label: 'Approve & Proceed',
        emoji: '✅',
        variant: 'success',
        logicDescription: 'Confirms approver did not create the request, marks Approved, notifies requester, and records history.'
      },
      {
        id: createId('act'),
        label: 'Reject with Reason',
        emoji: '❌',
        variant: 'danger',
        logicDescription: 'Stops empty rejections; marks Rejected and sends exact next steps back to requester.'
      }
    ],
    businessRules: [
      '🔒 Two-Person Rule: whoever creates a request cannot approve it themselves.',
      '❌ Clicking Reject without writing a clear reason is blocked automatically.',
      ...sharedRules.slice(0, 2)
    ],
    emptyStateText: 'Select a pending or flagged item to review.',
    errorStateText: '⚠️ Enter a clear rejection reason before rejecting.',
    sampleRecords
  };

  const auditScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-04',
    name: 'Permanent History & Customer Privacy Log',
    emoji: '🛡️',
    screenType: 'audit',
    purpose: 'Read-only Compliance & Ops history table with hidden sensitive customer IDs, timestamps, and 1-click issue review.',
    nonTechWalkthrough:
      '1. Every submit, approval, or rejection appears here permanently. 2. Toggle Privacy Mask to see how personal customer numbers stay hidden (`******4321`) for everyday staff.',
    fields: [],
    actions: [
      {
        id: createId('act'),
        label: 'Toggle Privacy Mask',
        emoji: '👁️',
        variant: 'secondary',
        logicDescription: 'Shows how sensitive customer numbers stay masked for non-admin teams.'
      }
    ],
    businessRules: [
      '🛡️ Permanent history: once recorded, entries cannot be edited or deleted.',
      '🔒 Sensitive personal and account numbers stay masked by default.'
    ],
    emptyStateText: 'No activity recorded yet in this preview.',
    errorStateText: '⚠️ History export temporarily unavailable.',
    sampleRecords
  };

  const flowScreen: UiScreenSpec = {
    id: createId('scr'),
    code: 'SCR-05',
    name: 'Step-by-Step User Journey & Exception Flow',
    emoji: '🔀',
    screenType: 'flow',
    purpose: 'Simple visual flowchart showing Normal Path, Input Checks, Credit/Policy Escalation, Retry Protection, and Permanent History.',
    nonTechWalkthrough:
      'Click any step below to see its plain-English rule or jump straight to that interactive screen.',
    fields: [],
    actions: [],
    businessRules: [
      '🧭 Shows every normal step, validation check, two-person approval branch, and error recovery path.'
    ],
    emptyStateText: 'Journey flow ready.',
    errorStateText: 'Flow error.',
    sampleRecords
  };

  return [dashboardScreen, formScreen, reviewScreen, auditScreen, flowScreen];
}

export function exportScreenToReactTsx(screen: UiScreenSpec, doc: BrdDocument): string {
  const componentName = screen.name.replace(/[^a-zA-Z0-9]/g, '') || 'GeneratedScreen';
  const theme = doc.screenTheme;
  const primary = theme?.primaryHex || '#6366f1';

  return `import React, { useState } from 'react';

/**
 * ${screen.code}: ${screen.name}
 * UI Screen Walkthrough Reference (${doc.metadata.docCode} v${doc.metadata.version})
 * Purpose: ${screen.purpose}
 */
export function ${componentName}() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'All' | 'Pending' | 'Flagged' | 'Approved'>('All');

  const records = ${JSON.stringify(screen.sampleRecords, null, 4)};
  const filtered = records.filter((r) =>
    (status === 'All' || r.status === status) &&
    r.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '${primary}' }}>
              ${screen.code} • ${doc.metadata.projectName}
            </span>
            <h1 className="text-2xl font-bold mt-1">${screen.emoji} ${screen.name}</h1>
            <p className="text-sm text-slate-400">${screen.purpose}</p>
          </div>
          <button
            type="button"
            className="px-4 py-2 rounded-lg font-semibold text-white"
            style={{ backgroundColor: '${primary}' }}
          >
            ${screen.actions[0]?.emoji || '⚡'} ${screen.actions[0]?.label || 'Primary Action'}
          </button>
        </header>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            {(['All', 'Pending', 'Flagged', 'Approved'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatus(tab)}
                className={\`px-3 py-1.5 rounded-full text-xs font-semibold \${
                  status === tab ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                }\`}
              >
                {tab}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search records..."
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm"
          />
        </div>

        <div className="grid gap-3">
          {filtered.map((item) => (
            <div key={item.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-semibold">{item.id} — {item.title}</div>
                <div className="text-xs text-slate-400">{item.subtitle}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">{item.metric}</span>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300">
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
`;
}

export function exportScreensToStandaloneHtml(doc: BrdDocument): string {
  const esc = (s: string) =>
    (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const primary = doc.screenTheme?.primaryHex || '#6366f1';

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
              .join('') || '<li>Interactive visual telemetry & action workspace</li>'}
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
              .join('') || '<li>Clickable flowchart journey nodes</li>'}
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
  <title>${esc(doc.metadata.title)} — Interactive Screen Walkthrough</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #090d16; color: #f1f5f9; margin: 0; padding: 2rem; line-height: 1.5; }
    .wrap { max-width: 1020px; margin: 0 auto; }
    .screen-card { background: linear-gradient(145deg, #111827, #0f172a); border: 1px solid #334155; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 18px 40px rgba(0,0,0,0.4); }
    .screen-head { display: flex; align-items: center; gap: 0.75rem; }
    .badge { background: ${primary}; color: #fff; padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.8rem; font-weight: 700; }
    .purpose { color: #94a3b8; }
    .walkthrough { background: rgba(99,102,241,0.14); border-left: 3px solid ${primary}; padding: 0.8rem; border-radius: 6px; margin: 0.75rem 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
    h1 { margin-top: 0; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>🎨 ${esc(doc.metadata.title)} — Interactive Screen Walkthrough</h1>
    <p>Document ID: ${esc(doc.metadata.docCode)} | Version ${esc(doc.metadata.version)} | Owner: ${esc(doc.metadata.owner)}</p>
    ${screensHtml}
  </div>
</body>
</html>`;
}
