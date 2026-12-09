import {
  FunctionalRequirement,
  PersonaRole,
  RoleStatusMatrixRow,
  ScreenBlueprintElement,
  ScreenBlueprintSpec,
  ScreenFieldGroup
} from '../types/brd';
import { createId } from './id';

export interface DeepBrdArchitecture {
  workflowEngineRule: string;
  screenSpecs: ScreenBlueprintSpec[];
  roleColumnLabels: { actor1: string; actor2: string; actor3: string };
  roleStatusMatrix: RoleStatusMatrixRow[];
  syncAndAuditRules: string[];
  modifiedImprovements: string[];
}

function parsePipeTableFromNotes(lines: string[]): ScreenBlueprintElement[] {
  const elements: ScreenBlueprintElement[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw.startsWith('|')) continue;
    if (/^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(raw)) continue;
    const cells = raw
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
    if (cells.length < 2) continue;
    const headerLike = /^(element|column|field|rule|status|verification status)$/i.test(cells[0]);
    if (headerLike) continue;
    elements.push({
      element: cells[0] || '',
      type: cells.length >= 3 ? cells[1] : 'Display / Action',
      logic: cells.length >= 3 ? cells.slice(2).join(' — ') : cells[1]
    });
  }
  return elements;
}

function buildVendorVerificationArchitecture(notes: string): DeepBrdArchitecture {
  const lower = notes.toLowerCase();
  const hasLegalTech =
    lower.includes('legal') || lower.includes('technical') || lower.includes('collateral');
  const titleContext = hasLegalTech ? 'Legal & Technical Verification' : 'Vendor Verification';

  const screen1: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 1 (Modify)',
    title: 'Loan Application -> Verification Tab',
    changeKind: 'Modify',
    navigationPath: 'Loan Application -> Verification Tab',
    purpose: `Shows live verification tracking on the application screen without duplicating status or forcing users to hunt for updates.`,
    existingNote:
      'Keep all existing columns (Verification Type, Select Vendor, Status, Initiated Date, Vendor Status, Vendor Result, Completion Date, User Status, Action) and add the controls below.',
    elementsTable: [
      {
        element: 'Verification Status (New Column)',
        type: 'Read-only status badge',
        logic:
          'System-controlled status with 9 clear values: Pending, Not Initiated, In Progress, Report Submitted by Vendor, Submitted by Branch, Sent Back to Vendor, Sent Back to Branch, Approved, Completed. Always mirrors Screen 3 live.'
      },
      {
        element: 'Remarks (New Column)',
        type: 'Eye icon button',
        logic:
          'Greyed out with tooltip "No remarks yet" until an Approve or Send Back action happens in Screen 3. Once clicked, opens a clean read-only popup showing full remark text, who wrote it, and exact date/time.'
      },
      {
        element: 'Action Menu ("⋮" Extended)',
        type: 'Dropdown menu options',
        logic:
          'Add 2 shortcuts: "Open Verification Case" (jumps straight to Screen 3 — shown only once a case/report exists) and "View in Verification Queue" (opens Screen 2 pre-filtered to this Application ID).'
      },
      {
        element: 'Status Field Separation Rule',
        type: 'Business guardrail',
        logic:
          'Vendor Status (vendor progress), User Status (did branch push forward), and Verification Status (the single official truth shown identically across Screens 1, 2, and 3) stay three separate fields and are never merged.'
      },
      {
        element: 'Combined Application Readiness Badge (Added Enhancement)',
        type: 'Summary header banner',
        logic: `When an application has both Legal and Technical checks, overall Loan Verification only turns "All Clear" once EVERY initiated check reaches Approved/Completed — if one is Approved and the other is Sent Back, the summary clearly shows "Partially Complete — Waiting on Rework".`
      }
    ]
  };

  const screen2: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 2 (New)',
    title: `${titleContext} Master Queue`,
    changeKind: 'New',
    navigationPath: 'Sidebar -> Loan Origination -> Vendor Verification',
    purpose:
      'One central queue showing every verification case (one row per Verification Type per Loan Application — so an application with Legal + Technical shows two clear rows) for Branch and Approver teams.',
    elementsTable: [
      {
        element: 'App ID & Type',
        type: 'Text + Type pill',
        logic: 'Shows Loan Application ID and Verification Type (Legal or Technical) as initiated from Screen 1.'
      },
      {
        element: 'Branch, Applicant & Requested Loan Amount',
        type: 'Read-only master fields',
        logic: 'Pulled directly from the Loan Application record — never re-typed manually.'
      },
      {
        element: 'Vendor, Initiated By & Initiated On',
        type: 'Assigned vendor + user timestamp',
        logic: 'Shows the Vendor selected on Screen 1, which branch user initiated it, and exact date/time.'
      },
      {
        element: 'Stage-Aware TAT / SLA Timer',
        type: 'Live countdown + red ⚠ alert',
        logic:
          'Calculates time against whichever stage is currently open: Vendor SLA (e.g., 48 hrs) while In Progress/Sent Back to Vendor, Branch SLA (24 hrs) while Report Submitted, Approver SLA (24 hrs) while Submitted by Branch. Flags ⚠ in red as soon as active SLA is crossed.'
      },
      {
        element: 'Verification Status',
        type: 'Live status badge',
        logic: 'Identical status shown on Screen 1 and Screen 3. Controls which action button label appears.'
      },
      {
        element: 'Applicant Eye Preview',
        type: 'Eye icon -> quick popup',
        logic:
          'Opens a lightweight read-only popup card for every Applicant & Co-Applicant showing: Name, Date of Birth, Father’s Name, Mobile Number (masked for non-ops roles), and Current Address — pulled from the Applicants tab with zero navigation.'
      },
      {
        element: 'Row Action Button',
        type: 'Smart button ("Review & Approve" vs "View")',
        logic:
          'Shows "Review & Approve" ONLY when Verification Status is "Submitted by Branch" and the signed-in user is an Approver. Shows "View" for all other statuses/roles. Both open Screen 3 for that exact App ID + Type.'
      }
    ]
  };

  const techFields: ScreenFieldGroup = {
    groupTitle: 'Technical Verification Report Fields',
    fields: [
      { label: 'Property Visit Date', inputType: 'Date picker', required: true, rules: 'Cannot be a future date.' },
      {
        label: 'Nature of Property / Property Usage',
        inputType: 'Dropdown',
        required: true,
        rules: 'Options: Residential / Commercial / Industrial / Mixed.'
      },
      {
        label: 'Property Unit Type',
        inputType: 'Dropdown',
        required: false,
        rules: 'Options: Independent House / Apartment / Plot.'
      },
      {
        label: 'Total Market Value & Circle Rate',
        inputType: 'Currency inputs',
        required: true,
        rules: 'Must be > 0; automatically flags a gentle warning note if Market Value is below Circle Rate or 2x higher than Loan Amount.'
      },
      {
        label: 'Property Area (Sq.ft.) & Rate (Sq.ft.)',
        inputType: 'Numeric inputs',
        required: true,
        rules: 'Positive numbers; auto-calculates estimated value helper on screen to avoid typing mistakes.'
      },
      {
        label: 'Construction Area (Sq.ft.)',
        inputType: 'Numeric input',
        required: false,
        rules: 'Optional (required only when Unit Type is Independent House or Commercial).'
      },
      { label: 'Boundary Mismatch', inputType: 'Yes / No selector', required: true, rules: 'If Yes, prompts Vendor to explain variance in Remarks.' },
      {
        label: 'Vendor Collateral Town Category',
        inputType: 'Dropdown',
        required: true,
        rules: 'Options: Metro / Urban / Rural.'
      },
      {
        label: 'Overall Recommendation',
        inputType: 'Dropdown',
        required: true,
        rules: 'Options: Recommended / Not Recommended / Recommended with Conditions.'
      },
      { label: 'Vendor Remarks', inputType: 'Text box', required: true, rules: 'Plain-English summary required before submitting.' }
    ]
  };

  const legalFields: ScreenFieldGroup = {
    groupTitle: 'Legal Verification Report Fields',
    fields: [
      { label: 'Document Verification Date', inputType: 'Date picker', required: true, rules: 'Cannot be a future date.' },
      { label: 'Title Clear', inputType: 'Dropdown', required: true, rules: 'Options: Clear / Conditional / Not Clear.' },
      { label: 'Chain of Title Verified', inputType: 'Yes / No toggle', required: true, rules: 'Must be selected before submitting.' },
      {
        label: 'Legal Opinion',
        inputType: 'Dropdown',
        required: true,
        rules: 'Options: Clear & Marketable / Conditional / Adverse — Not Marketable.'
      },
      {
        label: 'Overall Recommendation',
        inputType: 'Dropdown',
        required: true,
        rules: 'Options: Recommended / Not Recommended / Recommended with Conditions (auto-warns if Title = Not Clear while Recommended is picked).'
      },
      { label: 'Legal Remarks', inputType: 'Text box', required: true, rules: 'Clear legal reasoning required.' }
    ]
  };

  const screen3: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 3 (New)',
    title: 'Verification Case Workspace',
    changeKind: 'New',
    navigationPath: 'Opened from Screen 1 ("Open Verification Case") or Screen 2 ("Review & Approve" / "View")',
    purpose:
      'Shared workspace where the Vendor submits the report, Branch forwards or handles rework, and Approver records the final decision. Same clean layout for Legal and Technical except the report fields.',
    staticSections: [
      {
        title: 'Applicant & Co-Applicant Details (Read-Only)',
        details: 'One card per person showing Name, DOB, Father’s Name, Mobile Number, and Current Address.'
      },
      {
        title: 'Loan Details (Read-Only)',
        details: 'App ID, Product, Requested Loan Amount, Branch, Tenure, Purpose, plus Initiated By & Date/Time.'
      },
      {
        title: 'Attached Collateral Documents (View / Download Only)',
        details: 'Documents already uploaded in Loan Application -> Collateral / Documentation (Sale Deed, Khasra, EC, Property Tax Receipt, etc.).'
      }
    ],
    elementsTable: [
      {
        element: 'Verification Report Form',
        type: 'Role-locked section',
        logic: 'Editable ONLY for Vendor while status is In Progress or Sent Back to Vendor. Read-only for everyone else.'
      },
      {
        element: 'Remarks History Panel',
        type: 'Shared chronological cards',
        logic: 'Shows every Approve / Send Back remark, author, role, and timestamp — exact same record shown by Screen 1’s Remarks eye icon.'
      },
      {
        element: 'Approve / Send Back Action Modals',
        type: '3 distinct confirmation popups',
        logic: 'Each action ("Approve", "Send Back to Vendor", "Send Back to Branch") opens a confirmation modal with a mandatory Remarks box — Confirm stays disabled until text is entered.'
      },
      {
        element: 'Case Timeline',
        type: 'Bottom activity feed',
        logic: 'Appends every transition (who, role, what changed, attempt #, when, remarks). Nothing is ever deleted or overwritten.'
      }
    ],
    editabilityRules: [
      {
        rule: 'Who Can Edit Form',
        detail:
          'ONLY Vendor role, and ONLY when Verification Status is "In Progress" or "Sent Back to Vendor". All other statuses/roles show the form read-only.'
      },
      {
        rule: 'Mandatory Signed Report & Photos',
        detail:
          'Vendor must attach the signed PDF report (max 10 MB) and supporting site/document photos (PDF/JPG/PNG/WebP) before "Submit Report" activates.'
      },
      {
        rule: 'Non-Overwrite Attempt Counter ("Attempt N")',
        detail:
          'When sent back to Vendor, the form re-opens cleanly with an "Attempt 2" / "Attempt N" tag. Prior Attempt 1 files & answers stay safely archived in the Case Timeline.'
      },
      {
        rule: 'Two-Person Safety Guard (Added Enhancement)',
        detail:
          'The Branch user who initiated or submitted the case cannot also act as the final Approver on that same case.'
      }
    ],
    fieldGroups: [techFields, legalFields],
    actionAndTimelineRules: [
      'Approve -> Sets Verification Status = Approved, saves remarks to shared record (visible immediately on Screen 1 Eye popup & Screen 3 Remarks History), and logs Case Timeline.',
      'Send Back to Vendor -> Sets Verification Status = Sent Back to Vendor, increments Attempt counter (+1), and unlocks form for Vendor rework.',
      'Send Back to Branch -> Sets Verification Status = Sent Back to Branch so Branch can either Resubmit to Approver or Send Back to Vendor for Rework.',
      '"Mark as Completed" stays locked for Branch before Approval — clicking or calling completion early is blocked with a clear message: "Verification must be Approved before marking Completed."'
    ]
  };

  return {
    workflowEngineRule:
      'One central workflow & status engine drives Screens 1, 2, and 3. Any status change, attempt increment, report upload, or remark saved in Screen 3 appears immediately on Screens 1 and 2.',
    screenSpecs: [screen1, screen2, screen3],
    roleColumnLabels: {
      actor1: 'Vendor Sees',
      actor2: 'Branch Sees',
      actor3: 'Approver Sees'
    },
    roleStatusMatrix: [
      {
        status: 'Not Initiated / In Progress',
        actor1View: 'Editable report form + file upload + "Submit Report"',
        actor2View: 'Read-only form, badge: "Waiting on Vendor"',
        actor3View: 'Read-only form, badge: "Waiting on Vendor"'
      },
      {
        status: 'Report Submitted by Vendor',
        actor1View: 'Read-only form, badge: "Waiting on Branch"',
        actor2View: 'Read-only form + upload check + "Submit for Approval" (or Send Back to Vendor)',
        actor3View: 'Read-only form, badge: "Waiting on Branch"'
      },
      {
        status: 'Submitted by Branch',
        actor1View: 'Read-only form, badge: "With Approver"',
        actor2View: 'Read-only form, badge: "Waiting on Approver"',
        actor3View: 'Read-only form + "Approve" / "Send Back to Branch" / "Send Back to Vendor"'
      },
      {
        status: 'Sent Back to Vendor',
        actor1View: 'Editable form ("Attempt N" tag shown) + "Submit Report"',
        actor2View: 'Read-only form, badge: "Waiting on Vendor (Rework)"',
        actor3View: 'Read-only form, badge: "Returned to Vendor"'
      },
      {
        status: 'Sent Back to Branch',
        actor1View: 'Read-only form, badge: "With Branch"',
        actor2View: 'Read-only form + "Send Back to Vendor for Rework" or "Resubmit to Approver"',
        actor3View: 'Read-only form, badge: "Returned to Branch"'
      },
      {
        status: 'Approved',
        actor1View: 'Read-only, permanently locked',
        actor2View: 'Read-only form + "Mark as Completed" button active',
        actor3View: 'Read-only, badge: "Approved — Awaiting Branch Close"'
      },
      {
        status: 'Completed',
        actor1View: 'Read-only, closed',
        actor2View: 'Read-only, closed (Completion Date stamped)',
        actor3View: 'Read-only, closed'
      }
    ],
    syncAndAuditRules: [
      'Single Underlying Record: Verification Status, Vendor Status, User Status, Remarks, Uploaded Report, and Attempt Counter are stored once and referenced live by Screens 1, 2, and 3 (never copied separately).',
      'Clean Numbering & Zero Status Drift: Clicking "Submit Report" or "Approve" disables double-clicks automatically so duplicate timeline rows or Attempt jumps never happen.',
      'Upload Safety & Offline Protection: PDF reports (up to 10 MB) and photos (up to 5 MB) show upload progress clearly; if the network drops while filling Screen 3, unsent form notes stay drafted locally until connectivity returns.',
      'Parallel Case Gate: When both Legal and Technical verifications exist on a loan, closing/approving the overall loan verification requires BOTH cases to reach Approved/Completed.'
    ],
    modifiedImprovements: [
      'Fixed numbering consistency cleanly across Sections 1–6 (removing jumped sub-section numbers) so Ops, Legal, Credit, and Tech teams align faster.',
      'Added explicit Stage-Aware SLA timers (Vendor 48h, Branch 24h, Approver 24h) so red ⚠ breach flags have clear rules.',
      'Added Multi-Verification Application Gate: Legal Approved + Technical Sent Back keeps the loan marked "Pending Rework" rather than falsely showing Approved.',
      'Added Two-Person Separation check (Branch initiator cannot self-approve as Approver), Market Value vs Circle Rate mismatch alert, and PDF/image file validation.',
      'Added safe unsaved-draft protection & double-click lock so Vendors never lose field visit details on weak branch/field internet.'
    ]
  };
}

function buildCustomOrDomainArchitecture(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  templateId: string,
  activePersonas: PersonaRole[]
): DeepBrdArchitecture {
  const lower = `${title} ${notes}`.toLowerCase();

  if (
    /(vendor verification|legal verification|technical verification|loan origination|loan application.*verification|sent back to vendor|circle rate|chain of title)/.test(
      lower
    )
  ) {
    const base = buildVendorVerificationArchitecture(notes);
    // If user supplied custom Screen 1/2/3 rows inside markdown tables, blend any extra custom rows gently
    const lines = notes.split(/\r?\n/);
    const extraElements = parsePipeTableFromNotes(lines);
    if (extraElements.length > 0 && base.screenSpecs[0]) {
      const existingNames = new Set(base.screenSpecs.flatMap((s) => s.elementsTable.map((e) => e.element.toLowerCase())));
      for (const item of extraElements) {
        if (
          item.element &&
          !existingNames.has(item.element.toLowerCase()) &&
          !/^(property|document|title|chain|legal|vendor remarks|overall|boundary|construction|nature|total market)/i.test(
            item.element
          ) &&
          item.logic.length > 12
        ) {
          base.screenSpecs[1].elementsTable.push(item);
          if (base.screenSpecs[1].elementsTable.length >= 10) break;
        }
      }
    }
    return base;
  }

  const isCredit =
    templateId === 'credit-lending' ||
    activePersonas.includes('credit') ||
    /\b(credit|loan|limit|bnpl|lending|underwrit\w*|exposure)\b/.test(lower);
  const isRefundOrCommerce =
    templateId === 'ecommerce-checkout' ||
    /\b(refund|order|checkout|cart|payment|wallet|payout)\b/.test(lower);
  const isSupport =
    templateId === 'ai-copilot' || /\b(support|ticket|customer service|helpdesk)\b/.test(lower);

  const actor1 = isRefundOrCommerce ? 'Customer / Submitter' : isCredit ? 'Sales / RM' : isSupport ? 'Support Agent' : 'Requester';
  const actor2 = isRefundOrCommerce ? 'Operations Desk' : isCredit ? 'Operations / KYC Team' : isSupport ? 'Team Lead' : 'Team Coordinator';
  const actor3 = isCredit ? 'Credit & Policy Head' : isRefundOrCommerce ? 'Finance / Policy Lead' : 'Approver / Manager';

  const domainSubject = title || 'Workflow Request';
  const fr1 = frs[0]?.description || `Create or trigger "${domainSubject}" with clear inputs and automatic upfront checks.`;
  const fr2 = frs[1]?.description || 'Route flagged or high-value cases for second-person review with mandatory rejection notes.';

  const formFields: ScreenFieldGroup = {
    groupTitle: `${domainSubject} — Required Form Fields`,
    fields: isCredit
      ? [
          { label: 'Applicant / Business Name', inputType: 'Text', required: true, rules: 'Matched against existing customer record to avoid duplicate entries.' },
          { label: 'Requested Limit / Amount', inputType: 'Currency input', required: true, rules: 'Auto-approved up to $50,000 if clean; higher amounts go automatically to Credit Head.' },
          { label: 'Customer Consent & KYC Check', inputType: 'Checkbox + status badge', required: true, rules: 'Must pass before submission; warns clearly if applicant was rejected in the last 30 days.' },
          { label: 'Supporting Notes / Documents', inputType: 'File upload + text', required: false, rules: 'PDF/image compressed cleanly before saving.' }
        ]
      : isRefundOrCommerce
        ? [
            { label: 'Order / Payout Reference', inputType: 'Search / Dropdown', required: true, rules: 'Auto-fills customer name, payment amount, and eligibility window.' },
            { label: 'Refund / Payout Amount', inputType: 'Currency input', required: true, rules: 'Cannot exceed original order/invoice balance; high values flag Finance Lead.' },
            { label: 'Reason & Proof Upload', inputType: 'Dropdown + attachment', required: true, rules: 'Required when item is damaged, disputed, or outside standard window.' }
          ]
        : [
            { label: 'Request Subject / Account', inputType: 'Text', required: true, rules: 'Minimum 3 characters; cannot be blank.' },
            { label: 'Priority / Category Level', inputType: 'Dropdown', required: true, rules: 'Options: Standard Flow / Urgent / Policy Exception.' },
            { label: 'Effective Date / SLA Target', inputType: 'Date', required: true, rules: 'Cannot be in the past.' },
            { label: 'Business Reason & Attachments', inputType: 'Text + file upload', required: true, rules: 'Saved permanently so approvers never ask via side emails.' }
          ]
  };

  const screen1: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 1 (Modify)',
    title: `${domainSubject} — Intake & Status Tab`,
    changeKind: 'Modify',
    navigationPath: `Main Workspace -> ${domainSubject}`,
    purpose: 'Lets requesters create items quickly while showing live official status, remarks history, and shortcuts into the tracking queue.',
    existingNote: 'Keep existing header fields and add clear read-only status, remarks preview, and duplicate protection.',
    elementsTable: [
      {
        element: 'Live Workflow Status',
        type: 'Read-only status badge',
        logic: 'Shows exact single source of truth (Draft, In Progress, Pending Review, Sent Back for Changes, Approved, Completed) synced live from Screen 3.'
      },
      {
        element: 'Remarks & History Icon',
        type: 'Eye icon -> read-only popup',
        logic: 'Disabled with tooltip "No remarks yet" until a reviewer acts on the case. Shows latest comment, author, and timestamp.'
      },
      {
        element: 'Guided Submit Action',
        type: 'Primary button with double-click lock',
        logic: fr1
      },
      {
        element: 'Quick Navigation Shortcuts ("⋮")',
        type: 'Menu links',
        logic: '"Open Review Case" (opens Screen 3) and "View in Master Queue" (opens Screen 2 filtered to this item).'
      }
    ]
  };

  const screen2: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 2 (New)',
    title: `${domainSubject} Master Queue`,
    changeKind: 'New',
    navigationPath: `Sidebar -> Operations -> ${domainSubject} Queue`,
    purpose: 'Single tracking view where Operations and Approvers see every open item, spot overdue SLA cases in red, and open cases in one click.',
    elementsTable: [
      {
        element: 'Case / Reference ID & Subject',
        type: 'Text + Category badge',
        logic: 'Unique reference shown alongside clean title and category.'
      },
      {
        element: 'Requester, Team & Key Amount',
        type: 'Read-only summary columns',
        logic: 'Pulled automatically from Screen 1 — never entered twice.'
      },
      {
        element: 'Stage-Aware SLA / TAT',
        type: 'Live timer + red ⚠ alert',
        logic: 'Tracks time left in whichever stage is currently active (Intake check 24h, Approver sign-off 24h). Flags ⚠ in red once overdue.'
      },
      {
        element: 'Details Quick Preview',
        type: 'Eye icon -> lightweight card',
        logic: 'Shows requester contact (sensitive IDs masked), amount, and history summary without leaving the queue.'
      },
      {
        element: 'Smart Action Button',
        type: 'Review & Approve / View',
        logic: 'Shows "Review & Approve" only when awaiting Approver action and logged-in user holds Approver role; shows "View" otherwise.'
      }
    ]
  };

  const screen3: ScreenBlueprintSpec = {
    id: createId('scrspec'),
    screenNumber: 'Screen 3 (New)',
    title: `${domainSubject} Review & Decision Workspace`,
    changeKind: 'New',
    navigationPath: 'Opened from Screen 1 or Screen 2 action link',
    purpose: 'Dedicated workspace displaying read-only customer context, editable submission form (while open/returned), and Two-Person Approval controls.',
    staticSections: [
      {
        title: 'Customer / Account Summary (Read-Only)',
        details: 'Key identity details with sensitive personal numbers masked on everyday screens.'
      },
      {
        title: 'Uploaded Documents & Evidence (View / Download)',
        details: 'Supporting files attached upfront so reviewers never chase attachments separately.'
      }
    ],
    elementsTable: [
      {
        element: 'Submission Form & Rework Attempt Tag',
        type: 'Role-locked section',
        logic: 'Editable only for submitter while In Progress or Sent Back; shows "Attempt 2" / "Attempt N" if returned so previous answers stay preserved.'
      },
      {
        element: 'Approve / Send Back / Complete Controls',
        type: 'Confirmation modals with mandatory remarks',
        logic: fr2
      },
      {
        element: 'Full Case Timeline',
        type: 'Permanent history feed',
        logic: 'Records every submission, return for rework, approval, and closure with user name, timestamp, and remarks.'
      }
    ],
    editabilityRules: [
      {
        rule: 'Two-Person (Maker-Checker) Separation',
        detail: `Whoever creates or submits the item as ${actor1} / ${actor2} cannot approve their own request as ${actor3}.`
      },
      {
        rule: 'Attempt Preservation',
        detail: 'Sending a case back opens Attempt N without overwriting prior Attempt 1 notes or uploaded proofs.'
      }
    ],
    fieldGroups: [formFields],
    actionAndTimelineRules: [
      'Approve -> Updates status to Approved across all screens immediately and notifies the requester.',
      'Send Back with Reason -> Blocks empty remarks (minimum 5 characters), increments Attempt counter, and highlights exact item to fix.',
      'Mark Completed -> Enabled only after Status = Approved so unapproved cases can never close by mistake.'
    ]
  };

  return {
    workflowEngineRule:
      'One workflow & status engine powers Screens 1, 2, and 3. Updates saved in Screen 3 immediately reflect across Screen 1 and the Screen 2 Master Queue without duplicate storage.',
    screenSpecs: [screen1, screen2, screen3],
    roleColumnLabels: {
      actor1: `${actor1} Sees`,
      actor2: `${actor2} Sees`,
      actor3: `${actor3} Sees`
    },
    roleStatusMatrix: [
      {
        status: 'In Progress',
        actor1View: 'Editable form + file upload + "Submit Request"',
        actor2View: 'Read-only, badge: "Being prepared"',
        actor3View: 'Read-only, waiting'
      },
      {
        status: 'Submitted / Pending Check',
        actor1View: 'Read-only, badge: "Submitted cleanly"',
        actor2View: 'Verify details + "Send for Approval" or "Return for Fix"',
        actor3View: 'Read-only until forwarded'
      },
      {
        status: 'Pending Final Approval',
        actor1View: 'Read-only, badge: "Under Review"',
        actor2View: 'Read-only, waiting on Approver SLA',
        actor3View: 'Review context + "Approve" or "Send Back with Reason"'
      },
      {
        status: 'Sent Back for Rework',
        actor1View: 'Form unlocked ("Attempt N") showing exact fix comment',
        actor2View: 'Read-only, tracking Vendor/Requester rework timer',
        actor3View: 'Read-only, waiting on resubmission'
      },
      {
        status: 'Approved',
        actor1View: 'Read-only, confirmation sent',
        actor2View: '"Mark as Completed" button active',
        actor3View: 'Read-only, locked'
      },
      {
        status: 'Completed',
        actor1View: 'Closed — full history viewable',
        actor2View: 'Closed — archive only',
        actor3View: 'Closed — archive only'
      }
    ],
    syncAndAuditRules: [
      'Single Source of Truth: Status, Remarks, and Attempt History are stored once against the case and shown identically on Screens 1, 2, and 3.',
      'No Self-Approval & Mandatory Remarks: Approvers cannot approve items they submitted, and rejections/send-backs require clear plain-English remarks.',
      'Safe Upload & Retry: Attachments and edits save cleanly with double-click protection and offline retry notices.'
    ],
    modifiedImprovements: [
      'Structured requirements into clear Screen 1 (Origin), Screen 2 (Master Queue), and Screen 3 (Workspace) specs instead of disconnected feature bullets.',
      'Added explicit Stage-Aware SLA timers and red ⚠ overdue alerts so bottlenecks never sit hidden.',
      'Added Two-Person Separation + "Attempt N" non-overwrite rework history + mandatory remarks popups.',
      'Added privacy masking for customer contact/ID numbers and blocked early completion before formal Approval.'
    ]
  };
}

export function synthesizeDeepBrdArchitecture(
  title: string,
  notes: string,
  frs: FunctionalRequirement[],
  templateId: string,
  activePersonas: PersonaRole[]
): DeepBrdArchitecture {
  return buildCustomOrDomainArchitecture(title, notes, frs, templateId, activePersonas);
}
