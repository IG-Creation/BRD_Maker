import {
  BrdDepth,
  BrdDocument,
  BrdTemplate,
  NonFunctionalRequirement,
  PersonaRole,
  SectionId
} from '../types/brd';
import {
  detectActivePersonas,
  synthesizeGovernanceRules,
  synthesizeMissedSuggestions,
  synthesizePlainLanguageScenarios
} from '../utils/agenticEngine';
import { synthesizeDeepBrdArchitecture } from '../utils/deepBrdArchitect';
import { createId, futureIsoDate, todayIsoDate } from '../utils/id';
import { generateUiScreens } from '../utils/screenGenerator';

export const DEFAULT_SECTION_ORDER: SectionId[] = [
  'metadata',
  'executiveSummary',
  'objectives',
  'stakeholders',
  'scope',
  'personasFlows',
  'functionalRequirements',
  'scenarios',
  'governance',
  'screens',
  'suggestions',
  'attachments',
  'nonFunctionalRequirements',
  'assumptionsDependencies',
  'risks',
  'timeline',
  'approvals'
];

export const SECTION_META: Record<
  SectionId,
  { label: string; shortLabel: string; emoji: string; description: string; requiredForExpress?: boolean }
> = {
  metadata: {
    label: '1. Document Control & Metadata 📋',
    shortLabel: 'Metadata',
    emoji: '📋',
    description: 'Title, version, status, owner, launch date, and classification tags.',
    requiredForExpress: true
  },
  executiveSummary: {
    label: '2. Executive Summary 🎯',
    shortLabel: 'Exec Summary',
    emoji: '🎯',
    description: 'Simple plain-language problem, solution, value, and urgency.',
    requiredForExpress: true
  },
  objectives: {
    label: '3. Business Objectives & KPIs 📈',
    shortLabel: 'Objectives & KPIs',
    emoji: '📈',
    description: 'Measurable business outcomes with baseline, target, and timeframe.',
    requiredForExpress: true
  },
  stakeholders: {
    label: '4. Stakeholders & RACI Matrix 👥',
    shortLabel: 'Stakeholders',
    emoji: '👥',
    description: 'Cross-functional leads, RACI ownership, and sign-off status.',
    requiredForExpress: true
  },
  scope: {
    label: '5. Scope Boundaries (In vs. Out) 🧭',
    shortLabel: 'Scope',
    emoji: '🧭',
    description: 'Explicit In-Scope deliverables and Out-of-Scope exclusions to prevent creep.',
    requiredForExpress: true
  },
  personasFlows: {
    label: '6. User Personas & Core Flows 🚶',
    shortLabel: 'Personas & Flows',
    emoji: '🚶',
    description: 'Target users, key pain points, and primary end-to-end journeys.'
  },
  functionalRequirements: {
    label: '7. Functional Requirements ⚙️',
    shortLabel: 'Functional Reqs',
    emoji: '⚙️',
    description: 'Prioritized capabilities (MoSCoW) with testable Given/When/Then criteria.',
    requiredForExpress: true
  },
  scenarios: {
    label: '8. Scenarios & Edge Cases 🔍',
    shortLabel: 'Scenarios',
    emoji: '🔍',
    description: 'Happy paths, validation failures, retries, permissions, and edge cases in plain English.'
  },
  governance: {
    label: '9. Ops, Policy, Credit & Compliance Rules 🏛️',
    shortLabel: 'Governance Rules',
    emoji: '🏛️',
    description: 'Plain-language rules authored by Operations, Policy, Credit, and Compliance Heads.'
  },
  screens: {
    label: '10. High-Tech UI/UX Screen Studio 🖥️',
    shortLabel: 'UI/UX Screens',
    emoji: '🖥️',
    description: 'Interactive functional screens with live validation, states, icons, and business logic.'
  },
  suggestions: {
    label: '11. Missed Scenarios & Improvisations 💡',
    shortLabel: 'AI Suggestions',
    emoji: '💡',
    description: 'Smart gap finder highlighting scenarios you might have missed with 1-click apply.'
  },
  attachments: {
    label: '12. Reference Images & Mockups 🖼️',
    shortLabel: 'Images',
    emoji: '🖼️',
    description: 'Uploaded screenshots, wireframes, and visual notes compressed via Master_Compressor.'
  },
  nonFunctionalRequirements: {
    label: '13. Non-Functional Requirements ⚡',
    shortLabel: 'Non-Functional',
    emoji: '⚡',
    description: 'Performance, security, availability, accessibility, and compliance SLAs.'
  },
  assumptionsDependencies: {
    label: '14. Assumptions, Constraints & Dependencies 🔗',
    shortLabel: 'Dependencies',
    emoji: '🔗',
    description: 'External blockers, technical constraints, and working assumptions.'
  },
  risks: {
    label: '15. Risks & Mitigation Plan ⚠️',
    shortLabel: 'Risks',
    emoji: '⚠️',
    description: 'Delivery/business risks scored by likelihood & impact with owners.',
    requiredForExpress: true
  },
  timeline: {
    label: '16. Implementation Timeline & Milestones 📅',
    shortLabel: 'Timeline',
    emoji: '📅',
    description: 'Phased rollout deliverables, target dates, and milestone status.',
    requiredForExpress: true
  },
  approvals: {
    label: '17. Sign-Off & Revision History ✍️',
    shortLabel: 'Approvals',
    emoji: '✍️',
    description: 'Formal approval tracking and version change log.'
  }
};

export function enabledSectionsForDepth(depth: BrdDepth): Record<SectionId, boolean> {
  if (depth === 'one-pager' || depth === 'express') {
    return {
      metadata: true,
      executiveSummary: true,
      objectives: true,
      stakeholders: true,
      scope: true,
      personasFlows: false,
      functionalRequirements: true,
      scenarios: false,
      governance: false,
      screens: true,
      suggestions: false,
      attachments: false,
      nonFunctionalRequirements: false,
      assumptionsDependencies: false,
      risks: true,
      timeline: true,
      approvals: false
    };
  }
  if (depth === 'main-only') {
    return {
      metadata: true,
      executiveSummary: true,
      objectives: false,
      stakeholders: false,
      scope: true,
      personasFlows: false,
      functionalRequirements: true,
      scenarios: true,
      governance: true,
      screens: true,
      suggestions: true,
      attachments: true,
      nonFunctionalRequirements: false,
      assumptionsDependencies: false,
      risks: false,
      timeline: false,
      approvals: false
    };
  }
  return {
    metadata: true,
    executiveSummary: true,
    objectives: true,
    stakeholders: true,
    scope: true,
    personasFlows: true,
    functionalRequirements: true,
    scenarios: true,
    governance: true,
    screens: true,
    suggestions: true,
    attachments: true,
    nonFunctionalRequirements: true,
    assumptionsDependencies: true,
    risks: true,
    timeline: true,
    approvals: true
  };
}

export const STANDARD_NFR_PRESETS: Omit<NonFunctionalRequirement, 'id' | 'code'>[] = [
  {
    category: 'Performance',
    requirement: 'Everyday actions and page loads must feel fast and responsive, even during busy peak hours.',
    targetMetric: 'Instant button response (under 1.5s page load)',
    priority: 'Must Have'
  },
  {
    category: 'Security',
    requirement: 'All customer information is kept private and protected so only authorized team members can view or change it.',
    targetMetric: 'Protected private data & strict role-based team access',
    priority: 'Must Have'
  },
  {
    category: 'Availability',
    requirement: 'The system must stay reliably open during business and peak hours with automatic backup protection.',
    targetMetric: '99.9% monthly uptime (under 45 mins downtime/month)',
    priority: 'Must Have'
  },
  {
    category: 'Accessibility',
    requirement: 'Clear readable text, high-contrast buttons, and easy keyboard navigation for every user.',
    targetMetric: 'Readable, clear, and accessible across desktop & mobile',
    priority: 'Should Have'
  },
  {
    category: 'Observability',
    requirement: 'Managers can see daily completion rates, drop-offs, and errors in a clear summary report.',
    targetMetric: '100% key step tracking & instant alert on failed submissions',
    priority: 'Should Have'
  },
  {
    category: 'Compliance',
    requirement: 'Every approval, rejection, or edit is saved with who did it, when, and why.',
    targetMetric: 'Complete 1-year history of every change & approval',
    priority: 'Should Have'
  }
];

function baseDocument(
  templateId: string,
  overrides: Partial<BrdDocument> & {
    title?: string;
    projectName?: string;
    owner?: string;
    targetLaunchDate?: string;
    depth?: BrdDepth;
    activePersonas?: PersonaRole[];
  }
): BrdDocument {
  const now = new Date().toISOString();
  const today = todayIsoDate();
  const depth = overrides.depth ?? 'full';
  const title =
    overrides.title || overrides.metadata?.title || 'Untitled Business Requirements Document';
  const execSummary = overrides.executiveSummary || {
    problemStatement: '',
    proposedSolution: '',
    businessValue: '',
    urgencyDriver: ''
  };
  const frs = overrides.functionalRequirements || [];
  const contextText = `${title} ${execSummary.problemStatement} ${execSummary.proposedSolution}`;
  const activePersonas =
    overrides.activePersonas || detectActivePersonas(contextText, templateId);
  const scenarios =
    overrides.scenarios ||
    synthesizePlainLanguageScenarios(title, contextText, frs, activePersonas);
  const governanceRules =
    overrides.governanceRules ||
    synthesizeGovernanceRules(title, contextText, activePersonas);
  const suggestions =
    overrides.suggestions ||
    synthesizeMissedSuggestions(title, contextText, frs, activePersonas);
  const attachments = overrides.attachments || [];
  const screens =
    overrides.screens ||
    generateUiScreens(title, contextText, frs, governanceRules, activePersonas, attachments);
  const deepArch =
    templateId === 'blank'
      ? null
      : synthesizeDeepBrdArchitecture(title, contextText, frs, templateId, activePersonas, depth);

  return {
    id: createId('brd'),
    createdAt: now,
    updatedAt: now,
    templateId,
    depth,
    activePersonas,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    enabledSections: enabledSectionsForDepth(depth),
    metadata: {
      docCode: `BRD-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`,
      title,
      projectName: overrides.projectName || overrides.metadata?.projectName || 'Core Product Initiative',
      version: overrides.metadata?.version || '1.0',
      status: overrides.metadata?.status || 'Draft',
      owner: overrides.owner || overrides.metadata?.owner || 'Product Manager',
      department: overrides.metadata?.department || 'Product Management',
      targetLaunchDate: overrides.targetLaunchDate || overrides.metadata?.targetLaunchDate || futureIsoDate(30),
      lastUpdated: today,
      tags: overrides.metadata?.tags || ['Business Spec', 'Ready for Review']
    },
    executiveSummary: execSummary,
    objectives: overrides.objectives || [],
    stakeholders: overrides.stakeholders || [],
    inScope: overrides.inScope || [],
    outOfScope: overrides.outOfScope || [],
    personasFlows: overrides.personasFlows || [],
    functionalRequirements: frs,
    scenarios,
    governanceRules,
    screens,
    suggestions,
    attachments,
    nonFunctionalRequirements: overrides.nonFunctionalRequirements || [],
    assumptionsDependencies: overrides.assumptionsDependencies || [],
    risks: overrides.risks || [],
    timeline: overrides.timeline || [],
    approvals: overrides.approvals || [],
    revisions: overrides.revisions || [
      {
        id: createId('rev'),
        version: '1.0',
        date: today,
        author: overrides.owner || 'Product Manager',
        summary: 'Initial draft prepared for cross-team review.'
      }
    ],
    workflowEngineRule: overrides.workflowEngineRule ?? deepArch?.workflowEngineRule,
    coreLogics: overrides.coreLogics ?? deepArch?.coreLogics,
    recommendedPreviewSections:
      overrides.recommendedPreviewSections ?? deepArch?.recommendedPreviewSections,
    screenSpecs: overrides.screenSpecs ?? deepArch?.screenSpecs,
    roleColumnLabels: overrides.roleColumnLabels ?? deepArch?.roleColumnLabels,
    roleStatusMatrix: overrides.roleStatusMatrix ?? deepArch?.roleStatusMatrix,
    syncAndAuditRules: overrides.syncAndAuditRules ?? deepArch?.syncAndAuditRules,
    modifiedImprovements: overrides.modifiedImprovements ?? deepArch?.modifiedImprovements
  };
}

export const BRD_TEMPLATES: BrdTemplate[] = [
  {
    id: 'saas-feature',
    name: 'SaaS B2B Feature Launch',
    category: 'B2B / SaaS',
    tagline: 'Simple approval setup with clear team roles, alerts, and business goals.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('saas-feature', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-101',
          title: opts?.title || 'Self-Serve Workspace Approval Workflows',
          projectName: opts?.projectName || 'Enterprise Workflow Suite',
          version: '1.0',
          status: 'In Review',
          owner: opts?.owner || 'Lead Product Manager',
          department: 'Product & Platform',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(28),
          lastUpdated: todayIsoDate(),
          tags: ['SaaS', 'Approvals', 'High Priority']
        },
        executiveSummary: {
          problemStatement:
            'Right now, teams approve requests over messy email threads and chat messages. Approvals take 38% longer than needed, and no one can easily see who approved what.',
          proposedSolution:
            'Give team admins a simple screen to set approval rules by role or amount, send instant email/Slack reminders, and keep a clean record of every approval.',
          businessValue:
            'Helps close $420K in upcoming enterprise deals and cuts customer support follow-up questions by roughly 30%.',
          urgencyDriver:
            'Needed before Q3 contract renewals for three key enterprise clients.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Speed up approval turnaround time',
            kpiMetric: 'Typical time from submitting a request to final decision',
            baseline: '26 hours',
            target: 'Under 4 hours',
            timeframe: 'Within 60 days after launch'
          },
          {
            id: createId('obj'),
            objective: 'Increase adoption across large accounts',
            kpiMetric: 'Share of Enterprise workspaces with at least 1 active rule',
            baseline: '0%',
            target: '65% adoption',
            timeframe: 'End of Quarter'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Lead Product Manager',
            role: 'Product Owner',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Delivery Lead',
            role: 'Build & Delivery Lead',
            department: 'Product Delivery',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Compliance & Risk Head',
            role: 'Policy & Safety Reviewer',
            department: 'Risk & Compliance',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'VP Customer Success',
            role: 'Customer Launch Sponsor',
            department: 'Customer Success',
            raci: 'Informed',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Easy visual setup for 1-step or 2-step team approval rules',
            rationale: 'Covers 90% of everyday company sign-off needs at launch',
            phase: 'Phase 1 (GA)'
          },
          {
            id: createId('in'),
            item: 'Instant email and app alerts with one-click Approve or Reject',
            rationale: 'Lets busy managers approve in seconds without digging through emails',
            phase: 'Phase 1 (GA)'
          },
          {
            id: createId('in'),
            item: 'Downloadable spreadsheet record of every approval decision',
            rationale: 'Needed for client audits and internal compliance checks',
            phase: 'Phase 1 (GA)'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Complex multi-branch custom formula rules',
            rationale: 'Too complex for Day 1; planned for Phase 2 once simple rules are live',
            phase: 'Phase 2'
          },
          {
            id: createId('out'),
            item: 'Interactive approval cards inside Microsoft Teams',
            rationale: 'Email and Slack already cover our launch customers',
            phase: 'Backlog'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Workspace Admin (Maya)',
            roleDescription: 'Operations or IT Admin who sets up team approval policies.',
            painPoints: 'Cannot enforce consistent approvals across teams without manual spreadsheets.',
            primaryFlow: '1. Open Settings -> Workflows -> 2. Pick when approval is needed -> 3. Assign approver roles -> 4. Test & Turn On.'
          },
          {
            id: createId('per'),
            personaName: 'Executive Approver (David)',
            roleDescription: 'Department head reviewing budget or launch requests.',
            painPoints: 'Misses buried emails and dislikes extra steps for simple approvals.',
            primaryFlow: '1. Open reminder alert -> 2. Check amount & requester details -> 3. Click Approve or Reject with reason.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Rule Engine',
            title: 'Create and edit approval workflows',
            description:
              'Workspace Admins can create, turn on/off, and reorder approval rules by team or request amount.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an authorized Workspace Admin, when they set a rule trigger, pick at least one approver, and click Publish, then new matching requests automatically go to Pending Approval.',
            status: 'Approved'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Approvals UI',
            title: 'Approve or reject with mandatory reason on rejection',
            description:
              'Assigned approvers can approve right away or reject with a required note explaining what needs to change.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a pending request, when an approver clicks Reject without typing a reason, then the screen asks for a reason first; once a reason is added, it marks Rejected and notifies the requester.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-003',
            module: 'Notifications',
            title: 'Automatic follow-up reminder after 24 hours',
            description:
              'Send a polite reminder after 24 hours of waiting and let an Admin step in with a backup approver if someone is on leave.',
            priority: 'Should Have',
            acceptanceCriteria:
              'Given a request waiting over 24 hours, when the daily check runs, then one reminder is sent to the current approver without flooding their inbox.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-004',
            module: 'Governance',
            title: 'Permanent approval history log',
            description:
              'Save every submission, reassignment, approval, and rejection with exact date/time, person, and note.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given any approval decision, when saved, then a tamper-proof history line is kept and Admins can download it to Excel/CSV anytime.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Performance',
            requirement: 'Approval inbox opens quickly and decisions save right away, even at peak times.',
            targetMetric: 'Page opens in under 1.5s and saves within 1 click',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Security',
            requirement: 'Requesters cannot approve their own requests, and each company only sees its own data.',
            targetMetric: '100% separate approver check & strict company privacy',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Existing email alert setup supports one-click approval links securely.',
            owner: 'Operations Systems Team',
            impact: 'High'
          },
          {
            id: createId('dep'),
            kind: 'Assumption',
            description: 'Team managers and admins keep user roles up to date in Workspace Settings.',
            owner: 'Product Management',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'An approver leaves or goes on leave, which could hold up urgent requests.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Let Admins assign a backup approver or step in with an emergency approval.',
            owner: 'Lead Product Manager'
          },
          {
            id: createId('rsk'),
            code: 'RSK-002',
            description: 'Too many alerts make busy managers ignore incoming approval reminders.',
            likelihood: 'Medium',
            impact: 'Medium',
            mitigation: 'Offer a clean daily summary email option alongside urgent one-off alerts.',
            owner: 'UX Design'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Business & Screen Sign-off',
            deliverable: 'Approved BRD and interactive screen walkthrough with Ops & Compliance',
            targetDate: futureIsoDate(7),
            owner: opts?.owner || 'Lead Product Manager',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Build & Team Testing',
            deliverable: 'Working rule setup, approval inbox, history export, and full QA',
            targetDate: futureIsoDate(21),
            owner: 'Delivery Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 3: Pilot & Full Launch',
            deliverable: 'Early trial with 3 customer teams followed by full rollout',
            targetDate: opts?.targetLaunchDate || futureIsoDate(28),
            owner: 'Product & Customer Success',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'VP of Product',
            role: 'Business Sponsor',
            status: 'Pending',
            date: '',
            comments: 'Reviewing launch timing for key Q3 client accounts.'
          },
          {
            id: createId('app'),
            approver: 'Delivery Manager',
            role: 'Operations & Build Lead',
            status: 'Pending',
            date: '',
            comments: 'Checking email alert volume capacity.'
          }
        ]
      })
  },
  {
    id: 'api-integration',
    name: 'Partner & System Auto-Sync',
    category: 'System Sync',
    tagline: 'Automatic real-time updates between partner, sales, and finance billing tools.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('api-integration', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-204',
          title: opts?.title || 'Real-Time Sales & Finance Billing Auto-Sync',
          projectName: opts?.projectName || 'Unified Data Sync Bridge',
          version: '1.0',
          status: 'Urgent',
          owner: opts?.owner || 'Operations Product Manager',
          department: 'Finance & Operations Systems',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(21),
          lastUpdated: todayIsoDate(),
          tags: ['Auto-Sync', 'Finance Ops', 'Urgent']
        },
        executiveSummary: {
          problemStatement:
            'Right now, teams upload spreadsheets once every night, so billing records sit up to 24 hours behind closed sales deals and Finance has to fix mismatches by hand.',
          proposedSolution:
            'Connect our sales system and finance billing tool so updates flow across automatically within seconds, with built-in duplicate protection and a simple Retry Desk if a transfer ever fails.',
          businessValue:
            'Saves roughly 15 hours a week of manual Finance checking and sends customer invoices within 1 minute instead of the next day.',
          urgencyDriver: 'Needed to automate month-end billing close on time.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Keep sales and billing updated in real time',
            kpiMetric: 'Time from closing a deal to creating the invoice record',
            baseline: '24 hours (overnight upload)',
            target: 'Under 60 seconds',
            timeframe: 'At Launch'
          },
          {
            id: createId('obj'),
            objective: 'Never lose or silently miss a deal update',
            kpiMetric: 'Share of failed updates automatically retried or shown in Retry Desk',
            baseline: 'Not tracked',
            target: '100% visible & recoverable',
            timeframe: 'Ongoing'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Operations Product Manager',
            role: 'Product Lead',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Systems Delivery Lead',
            role: 'Integration Lead',
            department: 'Product Delivery',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Finance Systems Manager',
            role: 'Finance Approver',
            department: 'Finance Ops',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Verified automatic updates whenever a deal is won or account details change',
            rationale: 'Covers all updates that directly affect customer invoices',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Duplicate-safe saving and up to 5 automatic retries if partner system is busy',
            rationale: 'Stops duplicate invoices even if a message is sent twice',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Two-way sync of lost deals older than 12 months',
            rationale: 'Low business need; older records stay safely archived',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Finance Ops Specialist (Priya)',
            roleDescription: 'Watches daily billing sync health and clears any stuck updates.',
            painPoints: 'Currently finds out days later when an account fails to copy over.',
            primaryFlow: '1. Receive alert if an update stalls -> 2. Check simple error reason -> 3. Click Retry Now once fixed.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Security & Verification',
            title: 'Verify sender identity and check required fields',
            description: 'Only accept trusted partner updates that include valid deal ID, amount, and customer name.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an unverified request or missing deal ID, when received, then it is safely blocked, logged for review, and never changes billing records.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Reliability',
            title: 'Stop duplicate invoices & show Failed Updates Retry Desk',
            description: 'Ignore repeat copies of the same update and list any unresolved items on an Ops Retry screen.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given the same deal update arriving twice, when checked, then the system keeps the single existing invoice cleanly without creating a duplicate.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Scalability',
            requirement: 'Handle sudden spikes during end-of-month bulk deal closings without slowing down.',
            targetMetric: 'Up to 200 updates/sec processed smoothly in queue order',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Security',
            requirement: 'Allow seamless update of partner access keys without pausing live sync.',
            targetMetric: 'Zero downtime when rotating partner credentials',
            priority: 'Should Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Test access to our Finance billing test environment ready from Finance Ops.',
            owner: 'Finance Ops',
            impact: 'High'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Partner billing tool slows down when many updates are sent at once.',
            likelihood: 'High',
            impact: 'Medium',
            mitigation: 'Send updates at a steady controlled pace and auto-retry any busy responses.',
            owner: 'Systems Delivery Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Rules & Test Setup',
            deliverable: 'Field mapping signed off by Finance Ops and live test connection working',
            targetDate: futureIsoDate(7),
            owner: 'Systems Delivery Lead',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Live Switch-Over',
            deliverable: 'Full real-time sync checked against 3 days of real deals before launch',
            targetDate: opts?.targetLaunchDate || futureIsoDate(21),
            owner: 'Operations Product Manager',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'Head of Finance Operations',
            role: 'Business Approver',
            status: 'Pending',
            date: '',
            comments: ''
          }
        ]
      })
  },
  {
    id: 'ai-copilot',
    name: 'Smart Support Draft Helper',
    category: 'Customer Experience',
    tagline: 'Helps support teams read long tickets faster and draft policy-accurate replies.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('ai-copilot', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-305',
          title: opts?.title || 'Smart Support Summary & Reply Helper',
          projectName: opts?.projectName || 'Agent Helper Desk v1',
          version: '1.0',
          status: 'Draft',
          owner: opts?.owner || 'Customer Experience PM',
          department: 'Customer Support',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(35),
          lastUpdated: todayIsoDate(),
          tags: ['Support', 'Productivity', 'Policy Guardrails']
        },
        executiveSummary: {
          problemStatement:
            'Support agents spend almost half their time reading long back-and-forth customer messages and hunting through policy docs before writing a reply.',
          proposedSolution:
            'Add a clean side helper inside the support screen that summarizes the customer issue in 3 bullets and suggests a policy-checked draft reply for the agent to review and send.',
          businessValue:
            'Cuts average ticket handling time by 30% and helps more customers get the right answer on their very first reply.',
          urgencyDriver: 'Seasonal surge in support messages expected next month.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Help agents resolve customer questions faster',
            kpiMetric: 'Average handling time per customer ticket',
            baseline: '11.4 minutes',
            target: 'Under 8.0 minutes',
            timeframe: '45 days after launch'
          },
          {
            id: createId('obj'),
            objective: 'Make suggested drafts genuinely helpful',
            kpiMetric: 'Share of suggested replies agents use as-is or with light edits',
            baseline: 'New feature',
            target: '70% or higher',
            timeframe: 'First 30 days'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Customer Experience PM',
            role: 'Product Lead',
            department: 'Customer Experience',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Quality & Policy Lead',
            role: 'Accuracy Reviewer',
            department: 'Support Operations',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Legal & Privacy Lead',
            role: 'Data Privacy Reviewer',
            department: 'Legal & Compliance',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: '3-bullet ticket summary + one-click suggested reply linked to official Help articles',
            rationale: 'Saves agent reading time while keeping humans in full control',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Automatic hiding of sensitive personal details before generating drafts',
            rationale: 'Mandatory customer privacy rule from Legal & Compliance',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Sending replies to customers automatically without a human clicking Send',
            rationale: 'Brand tone and refund compliance require agent review in Version 1',
            phase: 'Phase 2'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Support Specialist (Alex)',
            roleDescription: 'Handles 40+ customer tickets daily across billing and account questions.',
            painPoints: 'Reading 15-message threads wastes precious response time.',
            primaryFlow: '1. Open ticket -> 2. Read 3-bullet summary -> 3. Click Use Draft -> 4. Check linked policy & Send.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Helper Panel',
            title: 'Suggested replies backed by approved policy links',
            description: 'Show a draft reply only from approved company help pages and highlight which rule was used.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a ticket matching an approved help policy, when the agent clicks Suggest Reply, then a clean editable draft with the policy link appears quickly; if no policy matches, it clearly says manual review needed.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Safety & Fallback',
            title: 'Never block normal replying + capture helpful/unhelpful vote',
            description: 'Let agents type manually anytime if the helper is slow, and rate drafts with a quick thumbs-up/down.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a slow connection or helper pause, when loading takes too long, then the normal reply box stays ready right away without interrupting the agent.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Performance',
            requirement: 'Suggested summary and reply load smoothly without making agents wait.',
            targetMetric: 'First text appears in under 1.5s; full draft ready in under 5s',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Compliance',
            requirement: 'Customer messages are never saved outside our company or used to train external systems.',
            targetMetric: 'Signed privacy agreement with zero external data retention',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Constraint',
            description: 'Average helper running cost stays under $0.015 per support ticket.',
            owner: 'Customer Experience PM',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Draft reply mentions an outdated refund rule or wrong exception.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Only pull from approved policy pages, test on 200 past tickets first, and always require agent review.',
            owner: 'Quality & Policy Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Accuracy & Privacy Check',
            deliverable: '200 past-ticket quality review scoring 90%+ approved by Policy Lead',
            targetDate: futureIsoDate(14),
            owner: 'Quality & Policy Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Pilot & Full Launch',
            deliverable: '20-agent trial followed by full Support team rollout',
            targetDate: opts?.targetLaunchDate || futureIsoDate(35),
            owner: 'Customer Experience PM',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'Head of Support',
            role: 'Operations Sponsor',
            status: 'Pending',
            date: '',
            comments: ''
          }
        ]
      })
  },
  {
    id: 'ecommerce-checkout',
    name: 'E-Commerce & Checkout',
    category: 'Commerce',
    tagline: 'Simple 1-page checkout upgrade with quick wallet payments, promo checks, and card safety.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('ecommerce-checkout', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-402',
          title: opts?.title || 'Express One-Page Checkout & Wallet Pay',
          projectName: opts?.projectName || 'Checkout Conversion Initiative',
          version: '1.0',
          status: 'Urgent',
          owner: opts?.owner || 'Commerce PM',
          department: 'Growth & Checkout',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(25),
          lastUpdated: todayIsoDate(),
          tags: ['Checkout', 'Conversion', 'Payments']
        },
        executiveSummary: {
          problemStatement:
            'Over 64% of mobile shoppers leave our 4-step checkout without buying because it forces them to create an account and type out their full address.',
          proposedSolution:
            'Launch a fast single-page guest checkout with Apple Pay, Google Pay, and UPI express buttons plus automatic address suggestions.',
          businessValue:
            'Turning just 6% more mobile visitors into completed orders adds roughly $1.4M in yearly sales.',
          urgencyDriver: 'Needs to go live before the upcoming holiday sale campaign.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Complete more mobile checkout orders',
            kpiMetric: 'Share of shoppers starting checkout who complete their order',
            baseline: '36%',
            target: '42% or higher',
            timeframe: '30 days after launch'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Commerce PM',
            role: 'Product Manager',
            department: 'Growth',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Payments Lead',
            role: 'Payments & Safety Owner',
            department: 'Finance & Payments',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Single-page guest checkout with instant promo code check',
            rationale: 'Lets shoppers pay right away without creating a password',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'One-tap Apple Pay, Google Pay & UPI wallet buttons at top of checkout',
            rationale: 'Lets mobile shoppers finish buying in under 15 seconds',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Splitting one cart across multiple delivery addresses',
            rationale: 'Under 1.5% of orders need this; adds heavy tax and shipping rules',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Mobile Shopper (Sara)',
            roleDescription: 'Tap-and-buy customer visiting from an Instagram or Google ad.',
            painPoints: 'Drops off whenever asked to set a password or type long billing details.',
            primaryFlow: '1. Tap Buy Now -> 2. Pick Express Wallet -> 3. Confirm with Face/Touch ID -> 4. Order placed.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Checkout UI',
            title: 'Guest checkout without forced account creation',
            description: 'Let shoppers finish buying using just their email, delivery address, and payment method.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a shopper who is not signed in with items in cart, when they enter a valid email, address, and payment method, then the order completes smoothly without asking for a password.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Payments',
            title: 'Protect against accidental double charges',
            description: 'Ensure double-tapping Pay Now never charges a customer twice for the same cart.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a rapid double tap on Pay Now, when submitted, then the button locks immediately and the system only processes one single payment.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Compliance',
            requirement: 'All card details are handled safely through our certified payment partner.',
            targetMetric: 'Zero raw card numbers ever stored on our company screens or records',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Payment partner merchant approval completed for Apple Pay & Google Pay.',
            owner: 'Payments Lead',
            impact: 'High'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Extra wallet buttons slow down mobile page loading on weaker connections.',
            likelihood: 'Medium',
            impact: 'Medium',
            mitigation: 'Only load express wallet options once the shopper reaches the cart or checkout page.',
            owner: 'UX & Frontend Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Build & Test Orders',
            deliverable: 'End-to-end test orders passing for cards, wallets, and promo codes',
            targetDate: futureIsoDate(15),
            owner: 'Delivery Team',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: 10% -> 100% Gradual Rollout',
            deliverable: 'Conversion lift and payment success rate verified live',
            targetDate: opts?.targetLaunchDate || futureIsoDate(25),
            owner: 'Commerce PM',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'Head of Commerce',
            role: 'Business Sponsor',
            status: 'Pending',
            date: '',
            comments: ''
          }
        ]
      })
  },
  {
    id: 'mobile-app',
    name: 'Mobile App Feature',
    category: 'Mobile (iOS / Android)',
    tagline: 'Simple mobile app spec covering offline saving, smart alerts, and app store launch.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('mobile-app', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-501',
          title: opts?.title || 'Offline Mode & Smart Push Notifications',
          projectName: opts?.projectName || 'Mobile Companion 3.0',
          version: '1.0',
          status: 'Draft',
          owner: opts?.owner || 'Mobile Product Manager',
          department: 'Mobile Apps',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(30),
          lastUpdated: todayIsoDate(),
          tags: ['iOS', 'Android', 'Offline-Ready']
        },
        executiveSummary: {
          problemStatement:
            'Field staff often lose mobile signal inside warehouses or on the road, causing forms to freeze and typed updates to disappear.',
          proposedSolution:
            'Save work safely on the phone while offline and send it automatically once signal returns, paired with cleaner notification settings.',
          businessValue:
            'Cuts lost field work complaints by 90% and boosts daily mobile app usage by 18%.',
          urgencyDriver: 'Needed ahead of the nationwide field-operations rollout.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Stop losing work when mobile signal drops',
            kpiMetric: 'Share of offline-saved updates synced properly once online',
            baseline: '0% (blocked offline)',
            target: '99.5% auto-saved & synced',
            timeframe: '30 days after release'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Mobile Product Manager',
            role: 'PM',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'iOS & Android Lead',
            role: 'Mobile Lead',
            department: 'Product Delivery',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Save offline updates on the device with a clear "Saved on Phone / Syncing" badge',
            rationale: 'Gives field teams confidence that their work is safe',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Direct phone-to-phone Bluetooth sharing between staff nearby',
            rationale: 'Not needed based on current field usage feedback',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Field Inspector (Jordan)',
            roleDescription: 'Fills out site checklists inside basements and remote locations.',
            painPoints: 'Loading spinner hangs forever and wipes out 10 minutes of notes.',
            primaryFlow: '1. Complete checklist offline -> 2. See Saved Locally badge -> 3. Auto-uploads when signal returns.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Offline Sync',
            title: 'Save and auto-upload offline forms',
            description: 'Keep completed checklists safely on the device and upload them in order as soon as internet returns.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a phone with no internet connection, when staff tap Submit, then the record shows Pending Sync on screen and uploads automatically within 15 seconds of reconnecting.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Security',
            requirement: 'Keep offline saved forms locked safely behind the phone passcode or biometrics.',
            targetMetric: 'Protected device storage requiring unlocked phone',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Constraint',
            description: 'Apple App Store & Google Play approval typically takes at least 5 business days before launch.',
            owner: 'Mobile PM',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Two staff members edit the same record while offline.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Spot conflicting edits on upload and show a simple side-by-side screen to pick the right version.',
            owner: 'Mobile Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Field Team Beta Test',
            deliverable: 'Offline saving tested by field team on iPhone and Android',
            targetDate: futureIsoDate(18),
            owner: 'Mobile Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: App Store Launch',
            deliverable: 'Gradual rollout from 10% to 100% of users',
            targetDate: opts?.targetLaunchDate || futureIsoDate(30),
            owner: 'Mobile PM',
            status: 'Not Started'
          }
        ],
        approvals: []
      })
  },
  {
    id: 'internal-ops',
    name: 'Internal Ops & Automation',
    category: 'Internal Tools',
    tagline: 'Streamlined team work queue focused on saving hours and cutting manual errors.',
    estimatedMinutes: 2,
    build: (opts) =>
      baseDocument('internal-ops', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-601',
          title: opts?.title || 'Automated Onboarding & Exception Console',
          projectName: opts?.projectName || 'Ops Efficiency Sprint',
          version: '1.0',
          status: 'Urgent',
          owner: opts?.owner || 'Internal Tools PM',
          department: 'Operations',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(14),
          lastUpdated: todayIsoDate(),
          tags: ['Internal Ops', 'Automation', 'Fast-Track']
        },
        executiveSummary: {
          problemStatement:
            'Operations specialists currently cross-check 5 separate spreadsheets by hand to activate each new customer account, creating a 4-day backlog.',
          proposedSolution:
            'Give Operations one clean Exception Desk that automatically checks required details and lets staff approve clean batches in a single click.',
          businessValue:
            'Saves over 40 staff hours every week and cuts customer setup time from 4 days down to under 2 hours.',
          urgencyDriver: 'Team must handle double the volume without adding headcount.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Cut manual customer setup time',
            kpiMetric: 'Average Ops handling time per customer onboarding',
            baseline: '45 mins',
            target: 'Under 5 mins',
            timeframe: '2 weeks after launch'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Internal Tools PM',
            role: 'Owner',
            department: 'Operations',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Single exception queue with instant field checks & bulk approve button',
            rationale: 'Replaces switching across 5 manual spreadsheets',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Custom chart & report builder inside this tool',
            rationale: 'Company analytics reports already cover monthly management charts',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Ops Queue',
            title: 'Auto-check missing fields & one-click batch activation',
            description: 'Highlight missing tax or billing items automatically and allow bulk activation for verified accounts.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given 20 ready accounts selected in the queue, when Ops clicks Activate Selected, then all 20 become Active with a clear line-by-line confirmation summary.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Security',
            requirement: 'Only signed-in company staff can open the desk, and every batch action is saved in history.',
            targetMetric: '100% staff sign-in check + complete action history',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Staff accidentally include test or incomplete accounts in a batch activation.',
            likelihood: 'Low',
            impact: 'High',
            mitigation: 'Show a clear confirmation pop-up listing exact count and account names before running.',
            owner: 'Internal Tools PM'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Sprint 1: Ops Desk Pilot Test',
            deliverable: 'Exception Desk ready for Operations team user testing',
            targetDate: futureIsoDate(10),
            owner: 'Delivery Team',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Sprint 2: Go Live',
            deliverable: 'Retire old spreadsheets and switch team to the new queue',
            targetDate: opts?.targetLaunchDate || futureIsoDate(14),
            owner: 'Operations',
            status: 'Not Started'
          }
        ],
        approvals: []
      })
  },
  {
    id: 'credit-lending',
    name: 'Credit, Policy & Compliance Workflow',
    category: 'Fintech / Lending',
    tagline: 'Credit checks, policy limits, KYC rules, two-person approvals, and Ops SLAs in plain English.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('credit-lending', {
        ...opts,
        activePersonas: opts?.activePersonas || ['product', 'uiux', 'ops', 'policy', 'credit', 'compliance'],
        metadata: {
          docCode: 'BRD-2026-701',
          title: opts?.title || 'Instant Credit Line Underwriting & Policy Exception Desk',
          projectName: opts?.projectName || 'Credit Decisioning Studio',
          version: '1.0',
          status: 'Urgent',
          owner: opts?.owner || 'Credit & Product Lead',
          department: 'Credit, Risk & Policy',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(21),
          lastUpdated: todayIsoDate(),
          tags: ['Credit Head', 'Policy Head', 'Compliance', 'KYC']
        },
        executiveSummary: {
          problemStatement:
            'Credit officers currently check every small and mid-sized limit request by hand across spreadsheets and bank PDFs, taking 3–5 days per decision.',
          proposedSolution:
            'Launch a clean credit review screen that automatically runs KYC & bureau checks against policy caps, approves clean low-risk cases in minutes, and sends exceptions to a Two-Person (Maker-Checker) Approval Desk.',
          businessValue:
            'Cuts clean Tier-1 credit approvals from 4 days to under 10 minutes while strictly preventing policy overrides, repeat rejected applications, or self-approvals.',
          urgencyDriver: 'Needed for Q3 lending growth while staying 100% ready for regulatory compliance audits.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Approve clean Tier-1 credit cases in minutes',
            kpiMetric: 'Typical decision time for clean applications',
            baseline: '96 hours',
            target: 'Under 10 minutes',
            timeframe: '30 days after launch'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Credit & Product Lead',
            role: 'Product & Credit Owner',
            department: 'Credit',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Head of Compliance & KYC',
            role: 'Compliance Reviewer',
            department: 'Compliance',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Automatic Tier-1 policy & limit check up to $50,000',
            rationale: 'Clears 70% of standard cases right away without extra Ops work',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Two-Person (Maker-Checker) Exception Desk with required rejection notes',
            rationale: 'Protects portfolio quality and satisfies Policy & Audit standards',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Cross-border legal collateral registration for overseas clients',
            rationale: 'Planned for Phase 2 corporate lending expansion',
            phase: 'Phase 2'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Credit Underwriter (Rohan)',
            roleDescription: 'Reviews flagged high-limit or borderline credit applications.',
            painPoints: 'Must open 4 different tools just to check KYC, exposure, and past rejections.',
            primaryFlow: '1. Open Flagged Desk -> 2. Check KYC & Credit Score summary -> 3. Approve or Reject with clear reason.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Credit Rules',
            title: 'Auto-check eligibility, exposure cap & 30-day cooling-off rule',
            description:
              'Before advancing an application, check whether the customer was rejected in the last 30 days or exceeds their total allowed limit.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an applicant rejected within 30 days or above the limit cap, when submitted, then automatic approval is blocked and the case moves clearly to the Credit Exception Desk.',
            status: 'Approved'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Maker-Checker',
            title: 'Enforce two-person approval and required rejection reason',
            description:
              'Whoever raises or edits an exception request cannot approve it themselves; rejecting any case requires a plain-English reason.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an officer opening a case they created or edited, when they try to approve it, then Approve is locked; clicking Reject without a note asks for the reason first.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Compliance',
            requirement: 'Hide sensitive tax and bank numbers on everyday screens and keep every decision recorded.',
            targetMetric: '100% private ID masking + 7-year compliance decision history',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'External credit bureau service responds slowly during peak afternoon hours.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Safely hold the application in "Waiting for Bureau Check" without losing any customer details.',
            owner: 'Operations & Credit Systems'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Credit Policy & Screen Sign-Off',
            deliverable: 'Credit Head, Policy Head & Compliance approval on rules and screens',
            targetDate: futureIsoDate(7),
            owner: 'Credit & Product Lead',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Pilot Launch',
            deliverable: 'Live rollout for Tier-1 limits with complete decision history verified',
            targetDate: opts?.targetLaunchDate || futureIsoDate(21),
            owner: 'Operations & Credit',
            status: 'Not Started'
          }
        ],
        approvals: []
      })
  },
  {
    id: 'vendor-verification',
    name: 'Vendor Verification Workflow (Legal & Technical)',
    category: 'Loan Origination / Ops',
    tagline: 'Screen-by-screen workflow across Loan Verification Tab, Master Queue, and Case Workspace with Status x Role Matrix.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('vendor-verification', {
        ...opts,
        activePersonas: opts?.activePersonas || ['product', 'uiux', 'ops', 'policy', 'credit', 'compliance'],
        metadata: {
          docCode: 'BRD-2026-801',
          title: opts?.title || 'Vendor Verification Workflow — Legal & Technical Verification',
          projectName: opts?.projectName || 'Loan Origination Verification Suite',
          version: '1.0',
          status: 'In Review',
          owner: opts?.owner || 'Loan Origination Product Lead',
          department: 'Loan Origination, Legal & Operations',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(21),
          lastUpdated: todayIsoDate(),
          tags: ['Loan Origination', 'Legal', 'Technical', 'Master Queue']
        },
        executiveSummary: {
          problemStatement:
            'Right now, Legal and Technical vendor checks live in disconnected tabs and offline follow-ups. Branch staff and Approvers cannot track stage-wise delays cleanly, see remarks in one place, or prevent unapproved cases from being closed early.',
          proposedSolution:
            'Connect three synchronized screens powered by one central status engine: update the Loan Application -> Verification tab with live status and remarks popup, launch a new Vendor Verification Master Queue, and provide a shared Verification Case Workspace for Vendor submission, Branch forwarding, and Approver sign-off.',
          businessValue:
            'Cuts Legal & Technical verification turnaround by 40%, keeps every Attempt history preserved without overwrites, and stops accidental early case closure.',
          urgencyDriver: 'Priority rollout for Branch Operations, Credit, and Legal Compliance approval.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Eliminate status mismatches across teams',
            kpiMetric: 'Cases where Application tab, Queue, and Case screen show identical live status',
            baseline: 'Manual reconciliation',
            target: '100% live sync',
            timeframe: 'At Launch'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Loan Origination Product Lead',
            role: 'Product Lead',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Head of Branch Operations',
            role: 'Operations Approver',
            department: 'Operations',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Chief Legal & Credit Approver',
            role: 'Final Decision Owner',
            department: 'Legal & Credit',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Screen 1 (Modify): Loan Application -> Verification tab with Verification Status, Remarks Eye Popup, and Case/Queue shortcuts',
            rationale: 'Gives instant visibility right inside the loan file',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Screen 2 (New): Vendor Verification Master Queue with Stage-Aware TAT alerts and Applicant Eye Preview',
            rationale: 'One central place to track Legal & Technical queues without missing SLA delays',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Screen 3 (New): Shared Verification Case Workspace with Technical/Legal report forms, Attempt N history, Role-Status Matrix & Case Timeline',
            rationale: 'Single source of truth for Vendor submission, Branch review, and Approver sign-off',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Automated vendor invoice billing and GST payout settlement',
            rationale: 'Handled separately in Phase 2 Finance automation',
            phase: 'Phase 2'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'External Vendor (Legal / Technical)',
            roleDescription: 'Visits property or verifies legal title deeds and uploads signed report.',
            painPoints: 'Rework feedback often gets lost over phone calls and overwrites prior submissions.',
            primaryFlow: '1. Open assigned case -> 2. Fill Technical or Legal fields + upload signed PDF -> 3. Submit Report (or Attempt N on rework).'
          },
          {
            id: createId('per'),
            personaName: 'Branch User & Approver',
            roleDescription: 'Branch verifies submission and forwards to Approver; Approver gives final decision.',
            painPoints: 'Must open multiple tools to inspect applicant details, collateral files, and prior remarks.',
            primaryFlow: '1. Track in Master Queue -> 2. Open Case Workspace -> 3. Approve or Send Back with mandatory remarks -> 4. Branch marks Completed.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Screen 1 & Sync',
            title: 'Screen 1: Keep Vendor Status, User Status & Verification Status separate and synced',
            description:
              'Add read-only Verification Status badge (9 official states matching Screen 3), Remarks eye icon (greyed out with "No remarks yet" until Approve/Send Back occurs), and Open Verification Case / View in Queue menu actions.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an Approver records Send Back to Vendor with remarks in Screen 3, when opening Screen 1, then Verification Status shows Sent Back to Vendor and the Remarks eye icon opens the exact comment, author, and timestamp.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Screen 2',
            title: 'Screen 2: Vendor Verification Master Queue with Stage-Aware TAT & Eye Preview',
            description:
              'Show one row per Verification Type per Loan Application with App ID, Type (Legal/Technical), Branch, Applicant, Amount, Vendor, Initiated By/On, stage-aware red TAT breach alerts, read-only Applicant eye popup, and Review & Approve vs View actions.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a case in Submitted by Branch exceeding Approver SLA while an Approver opens the queue, when viewing Screen 2, then red warning icon flags the overdue stage and action button shows Review & Approve.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-003',
            module: 'Screen 3',
            title: 'Screen 3: Role-locked Technical/Legal report form, Attempt counter & mandatory approval remarks',
            description:
              'Show read-only Applicant, Loan, and Collateral sections; allow only Vendor to edit form while In Progress or Sent Back to Vendor (requiring signed PDF upload and Attempt N archival); enforce Approve / Send Back confirmation modals with required remarks and block Mark as Completed before Approved.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given Branch clicks Mark as Completed before Verification Status reaches Approved, when submitted, then completion is blocked with clear message while Attempt history and Case Timeline preserve every prior action.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Compliance',
            requirement: 'Every transition across Screen 1, 2, and 3 writes to one single record with permanent Case Timeline history.',
            targetMetric: 'Zero duplicate status copies + complete who/what/when log',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Legal passes while Technical is sent back, risking accidental early loan approval.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Gate overall loan verification readiness so BOTH Legal and Technical must be Approved/Completed before closing.',
            owner: 'Loan Origination Product Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Ops, Legal & Credit Sign-Off',
            deliverable: 'Sign-off on Screen 1/2/3 layout, SLA timers & Status x Role matrix',
            targetDate: futureIsoDate(7),
            owner: 'Loan Origination Product Lead',
            status: 'In Progress'
          }
        ],
        approvals: []
      })
  },
  {
    id: 'blank',
    name: 'Clean Blank BRD',
    category: 'Custom',
    tagline: 'Minimal clean structure when you want full manual control from scratch.',
    estimatedMinutes: 1,
    build: (opts) =>
      baseDocument('blank', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-001',
          title: opts?.title || 'New Business Requirements Document',
          projectName: opts?.projectName || 'New Initiative',
          version: '1.0',
          status: 'Draft',
          owner: opts?.owner || 'Product Manager',
          department: 'Product',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(30),
          lastUpdated: todayIsoDate(),
          tags: ['Draft']
        },
        executiveSummary: {
          problemStatement: '',
          proposedSolution: '',
          businessValue: '',
          urgencyDriver: ''
        },
        objectives: [
          {
            id: createId('obj'),
            objective: '',
            kpiMetric: '',
            baseline: '',
            target: '',
            timeframe: ''
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Product Manager',
            role: 'Owner',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [],
        outOfScope: [],
        personasFlows: [],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Core',
            title: '',
            description: '',
            priority: 'Must Have',
            acceptanceCriteria: '',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [],
        assumptionsDependencies: [],
        risks: [],
        timeline: [],
        approvals: []
      })
  }
];

export function getTemplateById(templateId: string): BrdTemplate {
  return BRD_TEMPLATES.find((t) => t.id === templateId) ?? BRD_TEMPLATES[0];
}
