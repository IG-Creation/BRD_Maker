import {
  FunctionalRequirement,
  PersonaRole,
  RoleStatusMatrixRow,
  ScreenBlueprintElement,
  ScreenBlueprintSpec,
  ScreenDesignTheme,
  ScreenFieldGroup,
  ScreenFilterSpec,
  ScreenIfThenLogic,
  ScreenPopupActionSpec,
  SectionId
} from '../types/brd';
import { createId } from './id';

export interface DeepBrdArchitecture {
  workflowEngineRule: string;
  coreLogics: string[];
  recommendedPreviewSections: SectionId[];
  screenSpecs: ScreenBlueprintSpec[];
  roleColumnLabels: { actor1: string; actor2: string; actor3: string };
  roleStatusMatrix: RoleStatusMatrixRow[];
  syncAndAuditRules: string[];
  modifiedImprovements: string[];
}

interface DomainBlueprintSeed {
  coreLogics: string[];
  screen1Title: string;
  screen1Nav: string;
  screen1Filters: ScreenFilterSpec[];
  screen1Columns: ScreenBlueprintElement[];
  screen1Popups: ScreenPopupActionSpec[];
  screen1IfThen: ScreenIfThenLogic[];
  screen2Title: string;
  screen2Nav: string;
  screen2Filters: ScreenFilterSpec[];
  screen2Columns: ScreenBlueprintElement[];
  screen2Popups: ScreenPopupActionSpec[];
  screen2IfThen: ScreenIfThenLogic[];
  screen3Title: string;
  screen3Fields: ScreenFieldGroup[];
  actor1: string;
  actor2: string;
  actor3: string;
}

const DOMAIN_PACKS: Record<string, DomainBlueprintSeed> = {
  'credit-lending': {
    coreLogics: [
      'Auto-clear clean Tier-1 requests up to policy cap ($50,000); flag higher amounts or 30-day repeat rejections for Credit Head review.',
      'Whoever initiates or submits a request as Branch/RM cannot approve the same case as Approver.',
      'One status record drives all three screens live — remarks entered on Screen 3 appear immediately in Screens 1 and 2.'
    ],
    screen1Title: 'Loan Application -> Credit & Limit Check Tab',
    screen1Nav: 'Loan Origination -> Application -> Credit Tab',
    screen1Filters: [
      { filter: 'Product / Facility Type', inputType: 'Dropdown', defaultAndLogic: 'Default: All. Filters credit requests by Term Loan, Working Capital, or Limit Top-Up.' },
      { filter: 'Decision Status', inputType: 'Multi-select pill', defaultAndLogic: 'Default: All Active. Lets user narrow by In Progress, Pending Credit, Sent Back, or Approved.' }
    ],
    screen1Columns: [
      { element: 'Requested Limit & Existing Exposure', type: 'Currency + cap badge', logic: 'Pulled from customer master; highlights red if total exposure crosses policy cap.' },
      { element: 'KYC & Bureau Score Status', type: 'Read-only status pill', logic: 'Shows Pass, Pending, or 30-Day Cooling-Off Flag automatically.' },
      { element: 'Decision Status (Single Truth)', type: 'Read-only badge', logic: 'Mirrors live Screen 3 decision across Screens 1, 2, and 3.' },
      { element: 'Remarks', type: 'Eye icon', logic: 'Disabled with tooltip "No remarks yet" until Credit Head or Ops logs a decision comment.' }
    ],
    screen1Popups: [
      { trigger: 'Click Remarks Eye Icon', opensOrAction: 'Read-only Remarks History Popup', systemReaction: 'Displays comment text, approver name, role, and exact timestamp without leaving the tab.' },
      { trigger: 'Click ⋮ Action -> Open Credit Case', opensOrAction: 'Navigates to Screen 3 Case Workspace', systemReaction: 'Opens that exact customer limit file with KYC, bureau summary, and decision buttons.' }
    ],
    screen1IfThen: [
      { condition: 'If requested limit is <= $50,000 and KYC + Bureau checks pass cleanly', reaction: 'System marks case Eligible for Fast-Track Approval and highlights the submit action.' },
      { condition: 'If applicant was rejected within the last 30 days', reaction: 'System locks automatic approval and shows a clear warning: "Cooling-off period active — requires Credit Head exception."' }
    ],
    screen2Title: 'Credit Underwriting Master Queue',
    screen2Nav: 'Sidebar -> Credit Origination -> Underwriting Queue',
    screen2Filters: [
      { filter: 'Quick Search', inputType: 'Text box', defaultAndLogic: 'Searches by App ID, Business Name, PAN (masked), or RM Name with instant refresh.' },
      { filter: 'Branch & Stage Status', inputType: 'Dropdowns', defaultAndLogic: 'Default: Submitted for Approval. Filters by Branch, In Review, Sent Back, or Overdue SLA.' },
      { filter: 'Amount Band / SLA Overdue Only', inputType: 'Toggle + Range', defaultAndLogic: 'If Overdue Only is toggled ON, table filters to rows exceeding active stage TAT.' }
    ],
    screen2Columns: [
      { element: 'App ID, Applicant & Branch', type: 'Link + text', logic: 'Pulled from loan master data; shows masked ID for non-credit viewers.' },
      { element: 'Requested Limit & Bureau Score', type: 'Currency + score pill', logic: 'Shows requested amount beside credit score; flags borderline scores in amber.' },
      { element: 'Stage-Aware TAT', type: 'Live SLA timer + ⚠', logic: 'Tracks active stage (RM 24h, Ops KYC 24h, Credit Head 24h); flags ⚠ red when breached.' },
      { element: 'Decision Status', type: 'Read-only status badge', logic: 'Same single status shown on Screens 1 and 3.' },
      { element: 'Applicant Eye View', type: 'Eye icon', logic: 'Opens read-only card with Promoter Name, DOB, Masked PAN, Mobile, and Address.' },
      { element: 'Action Button', type: 'Smart CTA ("Review & Approve" / "View")', logic: 'Shows "Review & Approve" only for Approver when awaiting Credit decision; otherwise "View".' }
    ],
    screen2Popups: [
      { trigger: 'Click Applicant Eye Icon', opensOrAction: 'Lightweight Applicant Profile Popup', systemReaction: 'Shows Promoter/Co-Applicant details read-only without navigating away from queue.' },
      { trigger: 'Click "Review & Approve" or "View"', opensOrAction: 'Opens Screen 3 Credit Case Workspace', systemReaction: 'Loads full credit file with role-appropriate edit or sign-off controls.' }
    ],
    screen2IfThen: [
      { condition: 'If user picks Filter "Overdue TAT" or searches an App ID', reaction: 'Queue table immediately filters matching rows and updates the visible counter.' },
      { condition: 'If logged-in user does not hold Credit Approver role', reaction: 'Action column automatically renders read-only "View" instead of "Review & Approve".' }
    ],
    screen3Title: 'Credit Case Review & Decision Workspace',
    screen3Fields: [
      {
        groupTitle: 'Underwriting & Limit Assessment Fields',
        fields: [
          { label: 'Approved Credit Limit ($)', inputType: 'Currency input', required: true, rules: 'Cannot exceed requested limit unless Credit Head provides exception note.' },
          { label: 'Policy Exception Type', inputType: 'Dropdown', required: true, rules: 'Standard Policy / High Exposure Waiver / Cooling-Off Override.' },
          { label: 'Decision Remarks', inputType: 'Textarea', required: true, rules: 'Mandatory when clicking Send Back or Reject (minimum 5 characters).' }
        ]
      }
    ],
    actor1: 'Sales / RM Sees',
    actor2: 'Credit Ops Sees',
    actor3: 'Credit Head Sees'
  },
  'payout-invoice': {
    coreLogics: [
      'Every vendor payout checks active tax ID (GST/TIN) and bank verification before funds can be queued for release.',
      'Payouts above configured threshold (e.g., $25,000) automatically require Finance Head two-person approval.',
      'Maker cannot self-approve any payout batch they uploaded or edited.'
    ],
    screen1Title: 'Vendor Bill & Payout Intake Tab',
    screen1Nav: 'Accounts Payable -> Invoices -> New Payout Tab',
    screen1Filters: [
      { filter: 'Vendor / Date Range', inputType: 'Search + Date picker', defaultAndLogic: 'Default: Last 30 days. Searches by Invoice #, Vendor Name, or Purchase Order.' },
      { filter: 'Payout Status', inputType: 'Status dropdown', defaultAndLogic: 'All / Draft / Pending Finance / Sent Back / Approved / Paid.' }
    ],
    screen1Columns: [
      { element: 'Invoice # & Vendor Name', type: 'Text link', logic: 'Pulled from vendor master; links to uploaded invoice PDF.' },
      { element: 'Masked Bank Account & Tax Check', type: 'Verified badge', logic: 'Masks account number (`******4821`); displays green Verified only if bank + GST pass.' },
      { element: 'Amount & Due Date', type: 'Currency + Date', logic: 'Highlights red if amount > $25,000 (triggers Finance Head gate).' },
      { element: 'Approval Status & Remarks Eye', type: 'Status + Eye icon', logic: 'Mirrors Screen 3 live; Remarks Eye stays greyed until Finance logs feedback.' }
    ],
    screen1Popups: [
      { trigger: 'Click Remarks Eye Icon', opensOrAction: 'Finance Feedback Popup', systemReaction: 'Shows exact hold/rejection reason, reviewer name, and timestamp.' },
      { trigger: 'Click Submit Payout', opensOrAction: 'Pre-flight Tax & Duplicate Check', systemReaction: 'Blocks duplicate invoice numbers cleanly before entering Master Queue.' }
    ],
    screen1IfThen: [
      { condition: 'If bank check or tax ID verification fails', reaction: 'System blocks release, sets status Held — Ops Action Required, and alerts Ops within SLA window.' },
      { condition: 'If payout amount exceeds $25,000', reaction: 'System automatically flags Finance Head Two-Person Sign-Off Required.' }
    ],
    screen2Title: 'Vendor Payout Master Queue',
    screen2Nav: 'Sidebar -> Finance -> Payout Approval Queue',
    screen2Filters: [
      { filter: 'Quick Search & Payment Mode', inputType: 'Search + Dropdown', defaultAndLogic: 'Searches Invoice #, Vendor, or UTR; filters NEFT/RTGS/ACH/Wire.' },
      { filter: 'Amount Slab & Active SLA', inputType: 'Dropdowns', defaultAndLogic: 'Standard <= $25k / High-Value > $25k / Bank Failed / Overdue.' }
    ],
    screen2Columns: [
      { element: 'Invoice # & Vendor', type: 'Text', logic: 'Shows invoice reference alongside vendor category.' },
      { element: 'Payable Amount & Threshold Flag', type: 'Currency + Badge', logic: 'Shows exact payout amount and Dual-Control pill above $25,000.' },
      { element: 'Bank Verification & Stage TAT', type: 'Badge + SLA timer', logic: 'Flags ⚠ red if bank check fails or Finance review exceeds 24h SLA.' },
      { element: 'Vendor Quick Preview (Eye)', type: 'Eye icon', logic: 'Opens lightweight popup showing Vendor GST/Tax ID, Masked Bank Details, and Contact.' },
      { element: 'Action Button', type: 'Review & Approve / View', logic: 'Shows "Review & Approve" only for Finance Approver when Pending Approval; otherwise "View".' }
    ],
    screen2Popups: [
      { trigger: 'Click Vendor Eye Icon', opensOrAction: 'Read-Only Bank & Tax Summary Card', systemReaction: 'Displays verified beneficiary details without switching screens.' },
      { trigger: 'Click Review & Approve', opensOrAction: 'Opens Screen 3 Payout Decision Desk', systemReaction: 'Loads invoice PDF preview, line items, and Approve/Send Back controls.' }
    ],
    screen2IfThen: [
      { condition: 'If user clicks Export Selected in Queue', reaction: 'Downloads summary CSV with sensitive bank numbers masked cleanly.' },
      { condition: 'If Approver was the same user who created the payout', reaction: 'Approve button stays locked with message: "Two-person rule: creator cannot approve own payout."' }
    ],
    screen3Title: 'Payout Verification & Sign-Off Workspace',
    screen3Fields: [
      {
        groupTitle: 'Payout Check & Sign-Off Details',
        fields: [
          { label: 'Tax / GST & Bank Match Verified', inputType: 'Read-only checkmarks', required: true, rules: 'Must both be Verified before Release.' },
          { label: 'Approved Payout Amount', inputType: 'Currency input', required: true, rules: 'Editable only during Ops/Draft stage; locked after submission.' },
          { label: 'Approver Remarks', inputType: 'Textarea', required: true, rules: 'Mandatory when clicking Send Back or Reject.' }
        ]
      }
    ],
    actor1: 'AP Clerk / Maker Sees',
    actor2: 'Finance Ops Sees',
    actor3: 'Finance Head Sees'
  },
  'refund-order': {
    coreLogics: [
      'Customer orders within the eligible return window preview instant refund or store credit calculation automatically.',
      'High-value returns or accounts with 3+ recent returns auto-flag Policy Review instead of instant payout.',
      'Double-tapping Submit/Refund is blocked so customers never receive duplicate credits.'
    ],
    screen1Title: 'Order History -> Self-Serve Return & Refund Tab',
    screen1Nav: 'Orders -> Order Details -> Return / Refund Tab',
    screen1Filters: [
      { filter: 'Order Search & Time Window', inputType: 'Search + Dropdown', defaultAndLogic: 'Default: Last 30 days (Eligible window).' }
    ],
    screen1Columns: [
      { element: 'Order # & Items', type: 'Text + Item thumbs', logic: 'Shows delivered items; greys out items past return window with exact reason.' },
      { element: 'Refund Preview & Store Credit Bonus', type: 'Currency preview', logic: 'Auto-calculates pro-rated refund vs instant wallet credit bonus.' },
      { element: 'Refund Status & Remarks Eye', type: 'Badge + Eye icon', logic: 'Syncs live with Support/Ops decisions; Eye opens plain reason if held.' }
    ],
    screen1Popups: [
      { trigger: 'Click Eye Icon on Refund Status', opensOrAction: 'Refund Timeline & Note Popup', systemReaction: 'Shows exact refund status, expected settlement date, and any Ops note.' },
      { trigger: 'Click Confirm Refund Request', opensOrAction: 'Eligibility & Double-Tap Lock', systemReaction: 'Validates proof upload if damaged SKU and locks duplicate submissions.' }
    ],
    screen1IfThen: [
      { condition: 'If order is older than 30 days', reaction: 'Return checkboxes stay disabled and display "Outside 30-day return window — contact Support for exception."' },
      { condition: 'If refund amount crosses high-value cap or repeat-return flag triggers', reaction: 'Case enters Policy Review Queue cleanly instead of instant auto-settlement.' }
    ],
    screen2Title: 'Refund & Exception Master Queue',
    screen2Nav: 'Sidebar -> Support Operations -> Refunds Queue',
    screen2Filters: [
      { filter: 'Order / Customer Search & Status', inputType: 'Search + Dropdown', defaultAndLogic: 'Filters by Auto-Settled, Pending Ops Check, Flagged Repeat Return, Completed.' },
      { filter: 'Reason & Risk Flag', inputType: 'Dropdowns', defaultAndLogic: 'Damaged / Wrong Item / Late Delivery / Repeat Return Alert.' }
    ],
    screen2Columns: [
      { element: 'Order #, Customer & SKU', type: 'Text link', logic: 'Pulled from Order master; masks phone/card digits.' },
      { element: 'Refund Amount & Mode', type: 'Currency + Channel pill', logic: 'Shows Original Card vs Instant Wallet.' },
      { element: 'Fraud / Policy Flag & Stage TAT', type: 'Alert badge + timer', logic: 'Flags repeat returns in amber and overdue refunds > 24h in red ⚠.' },
      { element: 'Order Eye Preview', type: 'Eye icon', logic: 'Opens lightweight popup with delivery date, item photos, and past return count.' },
      { element: 'Action Button', type: 'Review & Approve / View', logic: 'Shows "Review & Approve" for Team Lead on flagged cases; "View" otherwise.' }
    ],
    screen2Popups: [
      { trigger: 'Click Order Eye Icon', opensOrAction: 'Customer Order & Proof Popup', systemReaction: 'Shows uploaded photo proof and prior return history without leaving queue.' }
    ],
    screen2IfThen: [
      { condition: 'If Team Lead clicks Reject Refund with empty reason', reaction: 'Action stays disabled and requires plain-English customer explanation.' }
    ],
    screen3Title: 'Refund Investigation & Settlement Desk',
    screen3Fields: [
      {
        groupTitle: 'Refund Decision Details',
        fields: [
          { label: 'Refund Method', inputType: 'Dropdown', required: true, rules: 'Original Payment Method / Instant Store Wallet.' },
          { label: 'Approved Refund Amount ($)', inputType: 'Currency input', required: true, rules: 'Cannot exceed net item paid amount.' },
          { label: 'Customer-Facing Decision Note', inputType: 'Textarea', required: true, rules: 'Required for Rejection or Partial Refund.' }
        ]
      }
    ],
    actor1: 'Customer / Agent Sees',
    actor2: 'Support Ops Sees',
    actor3: 'Policy Lead Sees'
  }
};

function detectDomainKey(text: string, templateId: string): string {
  const lower = `${text} ${templateId}`.toLowerCase();
  if (/(vendor verification|legal verification|technical verification|loan origination|circle rate|chain of title|sent back to vendor)/.test(lower)) {
    return 'vendor-verification';
  }
  if (/(vendor.*payout|invoice|reimbursement|gst|accounts payable|bill.*approval)/.test(lower)) {
    return 'payout-invoice';
  }
  if (/\b(refund|return|chargeback|order.*cancel|wallet credit)\b/.test(lower)) {
    return 'refund-order';
  }
  if (templateId === 'credit-lending' || /\b(credit|loan|limit|bnpl|lending|underwrit\w*|bureau|exposure)\b/.test(lower)) {
    return 'credit-lending';
  }
  return 'custom';
}

function extractPipeTableFromNotes(lines: string[]): ScreenBlueprintElement[] {
  const elements: ScreenBlueprintElement[] = [];
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('|') || /^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(trimmed)) continue;
    const cells = trimmed
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
    if (cells.length < 2) continue;
    if (/^(element|column|field|rule|status|verification status|filter)$/i.test(cells[0])) continue;
    elements.push({
      element: cells[0],
      type: cells.length >= 3 ? cells[1] : 'Field / Control',
      logic: cells.length >= 3 ? cells.slice(2).join(' — ') : cells[1]
    });
  }
  return elements;
}

function splitOutsideParens(text: string): string[] {
  const normalized = text.replace(/\)\s+and\s+/gi, '), ').replace(/,\s*and\s+/gi, ', ').replace(/\s+and\s+/gi, ', ');
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of normalized) {
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts.map((p) => p.replace(/^(and|or)\s+/i, '').trim()).filter((p) => p.length > 1);
}

function extractIfThenFromNotes(notes: string): ScreenIfThenLogic[] {
  const results: ScreenIfThenLogic[] = [];
  const lines = notes
    .split(/\r?\n|;|(?<=[.!?])\s+/)
    .map((l) => l.replace(/^[-*•\d.)]+\s*/, '').replace(/^logics?\s*:\s*/i, '').trim())
    .filter(Boolean);

  for (const line of lines) {
    const match = line.match(/^(if|when|on\s+successful|on\s+clicking|once|unless)\s+(.+?)(?:,|->|then)\s*(.+)$/i);
    if (match && match[2].length > 4 && match[3].length > 4) {
      const lead = /^if$/i.test(match[1]) ? 'If' : match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
      results.push({
        condition: `${lead} ${match[2].trim()}`,
        reaction: match[3].replace(/^then\s+/i, '').trim()
      });
    }
    if (results.length >= 6) break;
  }
  return results;
}

function extractFiltersFromNotes(notes: string, subject: string): ScreenFilterSpec[] {
  const found: ScreenFilterSpec[] = [];
  const filterMatch = notes.match(/\bfilters?\s*(?:for|by|include|:)\s*([^.!;\n]+)/i);
  if (filterMatch && filterMatch[1]) {
    const items = splitOutsideParens(filterMatch[1]).slice(0, 6);
    for (const item of items) {
      const parenMatch = item.match(/\(([^)]+)\)/);
      const label = item.replace(/\([^)]+\)/g, '').trim();
      if (!label) continue;
      const lowerLabel = label.toLowerCase();
      const inputType = /\b(?:date|month|range|period|tat|sla)\b/.test(lowerLabel)
        ? 'Date range picker'
        : parenMatch || /\b(?:status|type|category|warehouse|branch|role|department|band|mode)\b/.test(lowerLabel)
          ? 'Dropdown selector'
          : /\b(?:search|code|id|sku|name|phone|email|number)\b/.test(lowerLabel)
            ? 'Search / text filter'
            : 'Filter control';
      const defaultAndLogic = parenMatch
        ? `Default: All. Options: ${parenMatch[1].trim()}. Updating "${label}" refreshes the table immediately.`
        : `Default: All. Selecting or entering "${label}" filters matching "${subject}" rows live without losing context.`;
      found.push({ filter: label, inputType, defaultAndLogic });
    }
  }
  if (found.length > 0) return found;

  const lower = notes.toLowerCase();
  if (/search/.test(lower)) {
    found.push({
      filter: 'Quick Search',
      inputType: 'Text search input',
      defaultAndLogic: `Search "${subject}" records by Reference ID, Name, or Owner with instant table refresh.`
    });
  }
  if (/date|month|range|tat|sla|overdue/.test(lower)) {
    found.push({
      filter: 'Date Window / Overdue SLA',
      inputType: 'Date range + toggle',
      defaultAndLogic: 'Default: All open items. Toggling Overdue filters immediately to breached rows.'
    });
  }
  found.push({
    filter: 'Status & Category / Owner',
    inputType: 'Dropdown filters',
    defaultAndLogic: 'Updates table immediately; shows empty-state clear option if 0 records match.'
  });
  return found;
}

function extractProseTableElements(notes: string): ScreenBlueprintElement[] {
  const pipeRows = extractPipeTableFromNotes(notes.split(/\r?\n/));
  if (pipeRows.length > 0) return pipeRows;

  const sentences = notes.split(/\r?\n|;|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  let extractedRaw = '';
  for (const sentence of sentences) {
    const tableMatch = sentence.match(
      /\b(?:table|grid|list|columns?|fields?|queue\s+(?:showing|with|columns?|fields?|displays?))\s*(?:showing|with|having|contains?|includes?|are|:)\s*([^.!;\n]+)/i
    );
    if (tableMatch && tableMatch[1] && !/^\s*filters?\s+/i.test(tableMatch[1])) {
      extractedRaw = tableMatch[1];
      break;
    }
  }
  if (!extractedRaw) return [];

  return splitOutsideParens(extractedRaw)
    .slice(0, 8)
    .map((rawCol) => {
      const col = rawCol.trim();
      const lower = col.toLowerCase();
      if (/eye|preview/.test(lower)) {
        return {
          element: col,
          type: 'Eye icon popup trigger',
          logic: 'Opens quick read-only details popup on the same screen without leaving the table.'
        };
      }
      if (/status|stage|state/.test(lower)) {
        return {
          element: col,
          type: 'Read-only status badge',
          logic: 'Mirrors live record status synced directly with action popups and Screen 2.'
        };
      }
      if (/qty|quantity|amount|balance|count|total|limit/.test(lower)) {
        return {
          element: col,
          type: 'Numeric / Quantity',
          logic: `Shows live "${col}" and recalculates immediately after approved updates.`
        };
      }
      if (/sku|code|id|number|ref/.test(lower)) {
        return {
          element: col,
          type: 'Identifier column',
          logic: `Displays unique "${col}" for search, sorting, and row-level drilldown.`
        };
      }
      return {
        element: col,
        type: 'Table column',
        logic: `Shows "${col}" clearly in the queue table pulled from master/intake data.`
      };
    });
}

function extractProsePopups(notes: string): ScreenPopupActionSpec[] {
  const found: ScreenPopupActionSpec[] = [];
  const sentences = notes.split(/\r?\n|;|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    if (/^\s*(?:table|columns?|filters?)\b/i.test(sentence)) continue;
    if (/(?:popup|pop-?up|modal|drawer)|(?:clicking|click|tap)\s+[^.]*?\beye\b/i.test(sentence)) {
      const opensMatch = sentence.match(/(?:opens?|shows?|displays?)\s+(?:a\s+)?(?:popup|pop-?up|modal|drawer)?\s*(?:with|showing|for)?\s*(.+)/i);
      const detail = opensMatch?.[1]?.replace(/[.!?]+$/, '').trim() || sentence;
      found.push({
        trigger: /eye/i.test(sentence) ? 'Click Eye View Icon on Row' : 'Click Row Detail / Popup Trigger',
        opensOrAction: 'Detail Popup / Modal Overlay',
        systemReaction: `Displays ${detail} without leaving the current screen or clearing active filters.`
      });
    }
    if (found.length >= 3) break;
  }
  return found;
}

function inferSubjectNoun(title: string, notes: string): string {
  const cleaned = (title || '')
    .replace(/^(business requirement document|brd|prd|new initiative)\s*/i, '')
    .split(/[:.;]\s+|\s+[—-]\s+/)[0]
    ?.trim();
  if (cleaned && cleaned.length >= 4 && cleaned.length <= 48) return cleaned;
  const firstClause = (notes.split(/\r?\n|[:.;]\s+/)[0] || 'Workflow').trim();
  if (firstClause.length <= 44) return firstClause;
  return firstClause.slice(0, 44).replace(/\s+\S*$/, '').trim() || 'Workflow';
}

function selectRecommendedSections(notes: string, depth: string): SectionId[] {
  const lower = notes.toLowerCase();
  const base: SectionId[] = ['functionalRequirements'];

  if (depth === 'full') {
    return [
      'metadata',
      'executiveSummary',
      'objectives',
      'stakeholders',
      'scope',
      'personasFlows',
      'functionalRequirements',
      'screens',
      'attachments',
      'nonFunctionalRequirements',
      'assumptionsDependencies',
      'risks',
      'timeline',
      'approvals'
    ];
  }

  // Only include extra sections when genuinely mentioned or helpful for the concise BRD!
  if (/(out of scope|out-of-scope|exclude|phase 2|not included)/.test(lower)) {
    base.unshift('scope');
  }
  if (/(kpi|metric|increase by|reduce by|target:|\d+%)/.test(lower)) {
    base.unshift('objectives');
  }
  if (/(risk|mitigation|blocker)/.test(lower)) {
    base.push('risks');
  }
  if (/(timeline|milestone|phase 1:|go-live|launch date)/.test(lower)) {
    base.push('timeline');
  }
  return base;
}

function buildVendorVerificationDeep(notes: string): DeepBrdArchitecture {
  const screen1: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 1 (Modify)',
    title: 'Loan Application -> Verification Tab',
    changeKind: 'Modify',
    navigationPath: 'Loan Application -> Verification Tab',
    purpose: 'Shows live Legal & Technical verification progress right inside the loan file with single-source status and remark history.',
    existingNote:
      'Existing table (Verification Type, Select Vendor, Status, Initiated Date, Vendor Status, Vendor Result, Completion Date, User Status, Action) stays. Add controls below.',
    filtersTable: [
      {
        filter: 'Verification Type Filter',
        inputType: 'Pill / Dropdown (All | Legal | Technical)',
        defaultAndLogic: 'Default: All. Lets branch or credit filter immediately if multiple checks exist on one loan.'
      }
    ],
    elementsTable: [
      {
        element: 'Verification Status (New Column)',
        type: 'Read-only status badge',
        logic:
          'System-computed enum: Pending, Not Initiated, In Progress, Report Submitted by Vendor, Submitted by Branch, Sent Back to Vendor, Sent Back to Branch, Approved, Completed. Always mirrors Screen 3.'
      },
      {
        element: 'Remarks (New Column)',
        type: 'Eye icon button',
        logic:
          'Enabled only after an Approve or Send Back action occurs in Screen 3. Disabled/greyed with tooltip "No remarks yet" before that.'
      },
      {
        element: 'Vendor Status vs User Status vs Verification Status',
        type: 'Separation guardrail',
        logic:
          'Must stay three distinct fields (never merged): Vendor Status = vendor progress; User Status = branch push forward; Verification Status = official approval state synced across Screens 1, 2, 3.'
      }
    ],
    popupAndActionRules: [
      {
        trigger: 'Click Remarks Eye Icon',
        opensOrAction: 'Read-Only Remarks Popup',
        systemReaction: 'Displays remark text, author name, role, and exact date/time without leaving Screen 1.'
      },
      {
        trigger: 'Click "⋮" -> Open Verification Case',
        opensOrAction: 'Navigates to Screen 3 Case Workspace',
        systemReaction: 'Shown only once a report/case exists; opens that exact App ID + Verification Type.'
      },
      {
        trigger: 'Click "⋮" -> View in Verification Queue',
        opensOrAction: 'Navigates to Screen 2 Master Queue',
        systemReaction: 'Opens Queue pre-filtered to the current Loan Application ID.'
      }
    ],
    ifThenLogics: [
      {
        condition: 'If Loan has both Legal & Technical checks and Legal is Approved while Technical is Sent Back',
        reaction: 'Overall Application verification banner displays "Partially Approved — Pending Technical Rework" and blocks early loan sanction.'
      },
      {
        condition: 'If Approver saves remarks on Screen 3',
        reaction: 'Remarks Eye icon on Screen 1 immediately activates for that row showing the exact saved remark.'
      }
    ]
  };

  const screen2: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 2 (New)',
    title: 'Vendor Verification Master Queue',
    changeKind: 'New',
    navigationPath: 'Sidebar -> Loan Origination -> Vendor Verification',
    purpose: 'Single master queue tracking every verification instance (one row per Verification Type per Loan Application) for Branch & Approver.',
    filtersTable: [
      {
        filter: 'Search (App ID / Applicant)',
        inputType: 'Search box',
        defaultAndLogic: 'Matches App ID or Applicant Name instantly on typing.'
      },
      {
        filter: 'Verification Type & Branch',
        inputType: 'Dropdowns',
        defaultAndLogic: 'Filters Legal vs Technical rows and scoped branch(es).'
      },
      {
        filter: 'Verification Status & Overdue TAT',
        inputType: 'Status dropdown + Toggle',
        defaultAndLogic: 'Default: All Active. Lets Approver filter immediately to "Submitted by Branch" or breached SLA rows.'
      }
    ],
    elementsTable: [
      { element: 'App ID & Type', type: 'Text + Pill', logic: 'Loan Application ID paired with Legal or Technical (2 rows shown if loan uses both).' },
      { element: 'Branch, Applicant & Requested Loan Amount', type: 'Read-only master fields', logic: 'Pulled live from Loan Application master data.' },
      { element: 'Vendor, Initiated By & On', type: 'User & Timestamp', logic: 'Vendor assigned on Screen 1 plus initiating branch user and date/time.' },
      {
        element: 'TAT (Stage-Aware)',
        type: 'Countdown / ⚠ Red flag',
        logic: 'Measured against active open stage: Vendor SLA (48h) while In Progress, Branch SLA (24h) while Report Submitted, Approver SLA (24h) while Submitted by Branch. Flags ⚠ red on breach.'
      },
      { element: 'Verification Status', type: 'Live badge', logic: 'Identical enum to Screen 1 & Screen 3; drives row CTA label.' }
    ],
    popupAndActionRules: [
      {
        trigger: 'Click Applicant Eye Icon',
        opensOrAction: 'Applicant & Co-Applicant Preview Popup (No Navigation)',
        systemReaction: 'Read-only cards pulled from Applicants tab showing Name, DOB, Father’s Name, Mobile Number, and Current Address.'
      },
      {
        trigger: 'Click "Review & Approve" / "View"',
        opensOrAction: 'Opens Screen 3 Verification Case Workspace',
        systemReaction: 'Label shows "Review & Approve" ONLY when Status = Submitted by Branch and user has Approver role; otherwise shows "View".'
      }
    ],
    ifThenLogics: [
      {
        condition: 'If user clicks a filter or toggles Overdue TAT',
        reaction: 'Queue refreshes in place showing matching rows cleanly; empty state displays "No verification cases match these filters."'
      },
      {
        condition: 'If case returns from Screen 3 with Updated Status',
        reaction: 'Queue row immediately reflects new Status and resets TAT clock for the new active stage.'
      }
    ]
  };

  const screen3: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 3 (New)',
    title: 'Verification Case Workspace',
    changeKind: 'New',
    navigationPath: 'Opened from Screen 1 or Screen 2 row action',
    purpose: 'Dedicated case screen where Vendor submits report, Branch forwards/handles rework, and Approver takes the final decision.',
    staticSections: [
      { title: 'Applicant & Co-Applicant Details (Read-Only)', details: 'Name, DOB, Father’s Name, Mobile Number, Current Address (one card per person).' },
      { title: 'Loan Details (Read-Only)', details: 'App ID, Product, Requested Loan Amount, Branch, Tenure, Purpose, Initiated By/On.' },
      { title: 'Attached Collateral Documents (View / Download)', details: 'Sale Deed, Khasra, EC, Property Tax Receipt already uploaded in Loan Collateral tab.' }
    ],
    elementsTable: [
      { element: 'Verification Report Form', type: 'Role-locked section', logic: 'Editable ONLY for Vendor while Status is In Progress or Sent Back to Vendor; read-only for all other roles/statuses.' },
      { element: 'Remarks History Panel & Case Timeline', type: 'Shared history feed', logic: 'Logs every transition (who, role, action, attempt #, timestamp, remarks) — exact same remarks displayed in Screen 1 Eye popup.' }
    ],
    editabilityRules: [
      { rule: 'Mandatory Signed Upload', detail: 'Vendor must attach signed PDF report (<= 10 MB) and site/doc photos before "Submit Report" enables.' },
      { rule: 'Rework Attempt Counter ("Attempt N")', detail: 'When Sent Back to Vendor, form re-opens cleanly tagged "Attempt N" — previous submissions stay archived in Timeline.' }
    ],
    fieldGroups: [
      {
        groupTitle: 'Technical Verification Fields (* Mandatory)',
        fields: [
          { label: 'Property Visit Date', inputType: 'Date', required: true, rules: 'Cannot be in future.' },
          { label: 'Nature of Property / Usage', inputType: 'Dropdown', required: true, rules: 'Residential / Commercial / Industrial / Mixed.' },
          { label: 'Property Unit Type', inputType: 'Dropdown', required: false, rules: 'Independent House / Apartment / Plot.' },
          { label: 'Total Market Value & Circle Rate', inputType: 'Currency', required: true, rules: 'Warns gently if Market Value < Circle Rate.' },
          { label: 'Property Area & Rate (Sq.ft.)', inputType: 'Numeric', required: true, rules: 'Auto-calculates estimated valuation helper.' },
          { label: 'Construction Area (Sq.ft.)', inputType: 'Numeric', required: false, rules: 'Optional for Plot.' },
          { label: 'Boundary Mismatch & Town Category', inputType: 'Yes/No + Dropdown', required: true, rules: 'Town Category: Metro / Urban / Rural.' },
          { label: 'Overall Recommendation & Vendor Remarks', inputType: 'Dropdown + Text', required: true, rules: 'Recommended / Not Recommended / Conditional + mandatory remarks.' }
        ]
      },
      {
        groupTitle: 'Legal Verification Fields (* Mandatory)',
        fields: [
          { label: 'Document Verification Date', inputType: 'Date', required: true, rules: 'Cannot be in future.' },
          { label: 'Title Clear & Chain of Title Verified', inputType: 'Dropdown + Yes/No', required: true, rules: 'Clear / Conditional / Not Clear; Yes / No.' },
          { label: 'Legal Opinion', inputType: 'Dropdown', required: true, rules: 'Clear & Marketable / Conditional / Adverse — Not Marketable.' },
          { label: 'Overall Recommendation & Legal Remarks', inputType: 'Dropdown + Text', required: true, rules: 'Warns if Title = Not Clear with Recommended; remarks mandatory.' }
        ]
      }
    ],
    popupAndActionRules: [
      { trigger: 'Click Approve / Send Back to Vendor / Send Back to Branch', opensOrAction: 'Confirmation Modal with Mandatory Remarks Box', systemReaction: 'Confirm button stays disabled until remarks are entered; saves to shared record immediately.' },
      { trigger: 'Click Mark as Completed (Branch only)', opensOrAction: 'Approval Gate Validation', systemReaction: 'Blocked unless Verification Status = Approved; stamps Completion Date when Approved.' }
    ],
    ifThenLogics: [
      { condition: 'If Vendor opens form while Status = In Progress or Sent Back to Vendor', reaction: 'Form fields & PDF upload enable cleanly; Attempt N badge shows if > 1.' },
      { condition: 'If Approver sends case Back to Vendor', reaction: 'Status -> Sent Back to Vendor, Attempt counter +1, prior submission preserved read-only in Case Timeline.' },
      { condition: 'If Branch attempts Mark as Completed before Status = Approved', reaction: 'System blocks completion with clear message: "Case must be Approved before marking Completed."' },
      { condition: 'If Branch user who initiated/forwarded opens as Approver', reaction: 'Two-person rule blocks self-approval cleanly.' }
    ]
  };

  const extraIfThen = extractIfThenFromNotes(notes);
  if (extraIfThen.length > 0 && screen3.ifThenLogics) {
    for (const row of extraIfThen.slice(0, 2)) {
      if (!screen3.ifThenLogics.some((r) => r.condition.toLowerCase() === row.condition.toLowerCase())) {
        screen3.ifThenLogics.push(row);
      }
    }
  }

  return {
    workflowEngineRule: 'One shared workflow & status engine drives Screens 1, 2, and 3 from a single underlying Verification record.',
    coreLogics: [
      'Keep Vendor Status, User Status, and Verification Status as 3 separate fields — Verification Status is the single approval truth mirrored on Screens 1, 2, and 3.',
      'Master Queue calculates stage-aware TAT per active owner (Vendor 48h, Branch 24h, Approver 24h) and flags breaches red ⚠.',
      'Approver actions (Approve, Send Back to Vendor, Send Back to Branch) require confirmation popups with mandatory remarks; Vendor rework increments Attempt N without overwriting prior history.',
      'Mark as Completed unlocks for Branch only after Status = Approved; dual-check loans require BOTH Legal and Technical Approved.'
    ],
    recommendedPreviewSections: selectRecommendedSections(notes, 'main-only'),
    screenSpecs: [screen1, screen2, screen3],
    roleColumnLabels: { actor1: 'Vendor Sees', actor2: 'Branch Sees', actor3: 'Approver Sees' },
    roleStatusMatrix: [
      { status: 'Not Initiated / In Progress', actor1View: 'Editable form + PDF upload + "Submit Report"', actor2View: 'Read-only, "Waiting on Vendor"', actor3View: 'Read-only, "Waiting on Vendor"' },
      { status: 'Report Submitted by Vendor', actor1View: 'Read-only, "Waiting on Branch"', actor2View: 'Read-only + "Submit for Approval"', actor3View: 'Read-only, "Waiting on Branch"' },
      { status: 'Submitted by Branch', actor1View: 'Read-only, "With Approver"', actor2View: 'Read-only, "Waiting on Approver"', actor3View: 'Read-only + Approve / Send Back to Branch / Send Back to Vendor' },
      { status: 'Sent Back to Vendor', actor1View: 'Editable form ("Attempt N") + "Submit Report"', actor2View: 'Read-only, "Waiting on Vendor"', actor3View: 'Read-only' },
      { status: 'Sent Back to Branch', actor1View: 'Read-only', actor2View: '"Send Back to Vendor" or "Resubmit to Approver"', actor3View: 'Read-only' },
      { status: 'Approved', actor1View: 'Read-only, locked', actor2View: '"Mark as Completed" button', actor3View: 'Read-only, "Awaiting Branch Close"' },
      { status: 'Completed', actor1View: 'Read-only, locked', actor2View: 'Read-only, closed', actor3View: 'Read-only, closed' }
    ],
    syncAndAuditRules: [
      'Verification Status, Vendor Status, User Status, and Remarks are stored once on the Verification record and referenced live across Screens 1, 2, and 3.',
      'Every status jump logs actor, role, attempt number, timestamp, and remarks into Case Timeline.',
      'Approvals, holds, and re-verification locks prevent duplicate clicks and block same-person maker-checker sign-off.'
    ],
    modifiedImprovements: [
      'Fixed numbering jumps and separated Scenarios & Suggestions cleanly outside the core BRD.',
      'Added Stage-Aware SLA timers (Vendor 48h, Branch 24h, Approver 24h), Multi-Verification Gate (Legal + Technical), and Two-Person Self-Approval protection.'
    ]
  };
}

export function synthesizeDeepBrdArchitecture(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  templateId: string,
  activePersonas: PersonaRole[],
  depth = 'main-only',
  screenTheme?: ScreenDesignTheme
): DeepBrdArchitecture {
  const combinedText = `${title} ${notes}`;
  const domainKey = detectDomainKey(combinedText, templateId);

  if (domainKey === 'vendor-verification') {
    const res = buildVendorVerificationDeep(notes);
    res.recommendedPreviewSections = selectRecommendedSections(notes, depth);
    return res;
  }

  const pack = DOMAIN_PACKS[domainKey];
  if (pack) {
    const screen1: ScreenBlueprintSpec = {
      id: createId('scrspec'),
      screenNumber: 'Screen 1 (Modify)',
      title: pack.screen1Title,
      changeKind: 'Modify',
      navigationPath: pack.screen1Nav,
      purpose: `Primary workspace tab showing live status, filters, and quick navigation into queue & review screens.`,
      filtersTable: pack.screen1Filters,
      elementsTable: pack.screen1Columns,
      popupAndActionRules: pack.screen1Popups,
      ifThenLogics: pack.screen1IfThen
    };
    const screen2: ScreenBlueprintSpec = {
      id: createId('scrspec'),
      screenNumber: 'Screen 2 (New)',
      title: pack.screen2Title,
      changeKind: 'New',
      navigationPath: pack.screen2Nav,
      purpose: `Central queue displaying filters, stage-aware SLA alerts, eye-preview popup, and role-aware actions.`,
      filtersTable: pack.screen2Filters,
      elementsTable: pack.screen2Columns,
      popupAndActionRules: pack.screen2Popups,
      ifThenLogics: pack.screen2IfThen
    };
    const screen3: ScreenBlueprintSpec = {
      id: createId('scrspec'),
      screenNumber: 'Screen 3 (New)',
      title: pack.screen3Title,
      changeKind: 'New',
      navigationPath: 'Opened from Screen 1 or Screen 2 action link',
      purpose: `Case workspace with read-only summary, editable submission form (while active/returned), and confirmation approval modals.`,
      elementsTable: [
        { element: 'Decision History & Case Timeline', type: 'Shared timeline feed', logic: 'Records every submit, return, and approval with actor and remarks — synced to Screen 1 Eye popup.' }
      ],
      fieldGroups: pack.screen3Fields,
      popupAndActionRules: [
        { trigger: 'Approve / Send Back / Reject', opensOrAction: 'Confirmation Modal', systemReaction: 'Send Back/Reject stays disabled until remarks are entered; updates all screens live.' }
      ],
      ifThenLogics: [
        { condition: 'If approver clicks Send Back with remarks', reaction: 'Status resets to Sent Back, Attempt counter increments, and requester receives notification.' },
        { condition: 'If Status reaches Approved', reaction: 'Only Operations/Branch can mark case Completed; form permanently locks read-only.' }
      ]
    };

    return {
      workflowEngineRule: 'One shared workflow engine drives Screens 1, 2, and 3 so status and remarks always match cleanly.',
      coreLogics: pack.coreLogics,
      recommendedPreviewSections: selectRecommendedSections(notes, depth),
      screenSpecs: [screen1, screen2, screen3],
      roleColumnLabels: { actor1: pack.actor1, actor2: pack.actor2, actor3: pack.actor3 },
      roleStatusMatrix: [
        { status: 'In Progress', actor1View: 'Editable form + Submit', actor2View: 'Read-only, Waiting', actor3View: 'Read-only' },
        { status: 'Submitted / Pending Check', actor1View: 'Read-only', actor2View: 'Verify + Forward for Approval', actor3View: 'Read-only' },
        { status: 'Pending Final Approval', actor1View: 'Read-only', actor2View: 'Read-only, Waiting Approver', actor3View: 'Review + Approve / Send Back' },
        { status: 'Sent Back for Rework', actor1View: 'Form re-opens (Attempt N) + Resubmit', actor2View: 'Tracking rework SLA', actor3View: 'Waiting' },
        { status: 'Approved / Completed', actor1View: 'Locked read-only', actor2View: 'Mark Completed / Closed', actor3View: 'Closed' }
      ],
      syncAndAuditRules: [
        'Status and remarks are stored once and referenced live across Screens 1, 2, and 3.',
        'Double-click locks and two-person approval guards apply across all submissions.',
        'Every transition records actor, timestamp, and before/after values into an immutable Case Timeline.'
      ],
      modifiedImprovements: [
        'Organized screen flow clearly: Filters -> Table Columns -> Eye Popups -> If-Then Logics.',
        'Separated What-If Scenarios & Suggestions outside the main BRD sheet.'
      ]
    };
  }

  // Adaptive Custom Screen-by-Screen Synthesis for ANY domain/requirement typed or uploaded
  const subject = inferSubjectNoun(title, notes);
  const customElements = extractProseTableElements(notes);
  const customPopups = extractProsePopups(notes);
  const customIfThen = extractIfThenFromNotes(notes);
  const customFilters = extractFiltersFromNotes(notes, subject);
  const visualHint = screenTheme?.inspiredByAttachmentName
    ? `Layout & zone hierarchy adapted from uploaded reference screenshot "${screenTheme.inspiredByAttachmentName}" (${screenTheme.detectedZones.slice(0, 3).join(', ')}).`
    : '';

  const coreLogics: string[] = [
    ...(frs.slice(0, 3).map((f) => f.description || f.title).filter(Boolean)),
    ...customIfThen.slice(0, 2).map((r) => `${r.condition} -> ${r.reaction}`)
  ];
  if (coreLogics.length === 0) {
    coreLogics.push(
      `Clean two-screen flow for "${subject}": filters & queue tracking on the Master screen, and detail view + decision controls on the Workspace screen.`,
      'One underlying status record drives both queue and detail screens live so remark history and status never drift out of sync.'
    );
  }
  if (visualHint) coreLogics.unshift(visualHint);

  const screen1Cols: ScreenBlueprintElement[] =
    customElements.length > 0
      ? customElements.slice(0, 7)
      : [
          { element: 'Reference ID & Subject', type: 'Text link', logic: `Unique ID and title for the "${subject}" request.` },
          { element: 'Owner / Team & Key Details', type: 'Read-only summary', logic: 'Pulled automatically from intake — never entered manually twice.' },
          { element: 'Active Stage TAT / SLA', type: 'Live timer + red ⚠ alert', logic: 'Highlights overdue items in red once the active stage SLA is breached.' },
          { element: 'Status (Single Source of Truth)', type: 'Read-only badge', logic: 'Draft / In Progress / Pending Review / Sent Back / Approved / Completed — synced live with Screen 2.' },
          { element: 'Quick Preview & Remarks', type: 'Eye icon', logic: 'Disabled ("No remarks yet") until a comment/decision exists; click opens read-only popup without leaving screen.' },
          { element: 'Action Button', type: 'Review & Approve / View', logic: 'Shows "Review & Approve" only when pending current Approver role; otherwise shows "View".' }
        ];

  const queueScreen: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 1 (Main Queue)',
    title: `${subject} — Filters & Tracking Queue`,
    changeKind: 'New',
    navigationPath: `Sidebar -> ${subject}`,
    purpose: `Lets teams filter, search, preview key details via Eye popup, and launch action screens in one click.`,
    filtersTable: customFilters,
    elementsTable: screen1Cols,
    popupAndActionRules:
      customPopups.length > 0
        ? [
            ...customPopups,
            {
              trigger: 'Click "+ Create New" or Row Action ("Review & Approve" / "View")',
              opensOrAction: 'Opens Screen 2 Workspace',
              systemReaction: 'Loads full details for that item (or opens blank guided form on "+ Create New").'
            }
          ]
        : [
            {
              trigger: 'Click Eye Icon on Row',
              opensOrAction: 'Lightweight Read-Only Summary Popup',
              systemReaction: 'Displays requester details, remarks history, and timestamp without losing current filters.'
            },
            {
              trigger: 'Click "+ Create New" or Row Action ("Review & Approve" / "View")',
              opensOrAction: 'Opens Screen 2 Workspace',
              systemReaction: 'Loads full details for that item (or opens blank guided form on "+ Create New").'
            }
          ],
    ifThenLogics:
      customIfThen.length > 0
        ? customIfThen
        : [
            { condition: 'If user selects a Status filter or types in Quick Search', reaction: 'Table updates instantly showing matching rows cleanly.' },
            { condition: 'If user clicks Eye icon on a row with no remarks yet', reaction: 'Tooltip informs "No remarks yet"; once reviewed, popup opens full remark + author + timestamp.' }
          ]
  };

  const detailScreen: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 2 (Workspace)',
    title: `${subject} — Details, Form & Decision Actions`,
    changeKind: 'New',
    navigationPath: 'Opened from Screen 1 Row Action / Create Button',
    purpose: 'Shows read-only context, role-locked editable fields, confirmation decision popups, and permanent Case Timeline.',
    elementsTable: [
      { element: 'Read-Only Context Banner', type: 'Summary cards', logic: 'Displays requester/item context so reviewers never switch tabs.' },
      { element: 'Guided Input Form & File Upload', type: 'Role-locked fields', logic: 'Editable only while In Progress or Sent Back; Attempt N preserves earlier drafts cleanly.' },
      { element: 'Activity & Remarks Timeline', type: 'Chronological log', logic: 'Appends every submit, send-back, and approval with actor, timestamp, and remarks.' }
    ],
    popupAndActionRules: [
      {
        trigger: 'Click Approve / Send Back / Reject',
        opensOrAction: 'Confirmation Modal with Mandatory Remarks Box',
        systemReaction: 'Action button stays disabled until remarks are entered; saves immediately to Screen 1 and Timeline.'
      }
    ],
    ifThenLogics: [
      { condition: 'If required fields are blank on Submit', reaction: 'Submit pauses and displays exact plain-English guidance inline without wiping inputs.' },
      { condition: 'If reviewer clicks Send Back', reaction: 'Status changes to Sent Back, Attempt counter increments, and requester can edit & resubmit without losing prior history.' },
      { condition: 'If Status = Approved', reaction: 'Form locks read-only and only authorized Ops can mark Completed.' }
    ]
  };

  const needsMultiRoleMatrix =
    activePersonas.includes('policy') ||
    activePersonas.includes('credit') ||
    activePersonas.includes('ops') ||
    /(approv|branch|vendor|manager|checker|reject|send back)/i.test(notes);

  return {
    workflowEngineRule: 'One central workflow state powers both Queue and Detail screens live with zero duplicate status copies.',
    coreLogics,
    recommendedPreviewSections: selectRecommendedSections(notes, depth),
    screenSpecs: [queueScreen, detailScreen],
    roleColumnLabels: { actor1: 'Requester Sees', actor2: 'Operations Sees', actor3: 'Approver Sees' },
    roleStatusMatrix: needsMultiRoleMatrix
      ? [
          { status: 'In Progress', actor1View: 'Editable form + Submit', actor2View: 'Read-only, Waiting', actor3View: 'Read-only' },
          { status: 'Pending Review', actor1View: 'Read-only', actor2View: 'Forward / Verify', actor3View: 'Approve / Send Back with Remarks' },
          { status: 'Sent Back', actor1View: 'Form re-opens (Attempt N)', actor2View: 'Tracking rework', actor3View: 'Waiting' },
          { status: 'Approved / Completed', actor1View: 'Closed — history viewable', actor2View: 'Mark Completed / Closed', actor3View: 'Closed' }
        ]
      : [],
    syncAndAuditRules: [
      'Status and remarks live on one underlying record and refresh automatically across all screens.',
      'Action popups block empty rejection remarks and lock double-click submissions cleanly.',
      'Every state transition writes a read-only audit entry showing actor, role, time, and reason.'
    ],
    modifiedImprovements: [
      'Built dynamic screen specs ordered cleanly: Filters -> Table Columns -> Eye Popups -> If-Then Logics.',
      'Removed unneeded sections so only required details appear in the BRD.'
    ]
  };
}
