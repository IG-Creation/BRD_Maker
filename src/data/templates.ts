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
    requirement: 'Core user actions and API reads must respond within target p95 latency under peak load.',
    targetMetric: 'p95 < 300ms API / < 1.5s page load',
    priority: 'Must Have'
  },
  {
    category: 'Security',
    requirement: 'All data in transit and at rest encrypted; role-based access control and input sanitization enforced.',
    targetMetric: 'TLS 1.3 + AES-256 + OWASP Top 10 pass',
    priority: 'Must Have'
  },
  {
    category: 'Availability',
    requirement: 'Production service maintains high availability with automated health checks and graceful degradation.',
    targetMetric: '99.9% monthly uptime SLA',
    priority: 'Must Have'
  },
  {
    category: 'Accessibility',
    requirement: 'All interactive workflows support keyboard navigation, ARIA semantics, and sufficient color contrast.',
    targetMetric: 'WCAG 2.1 Level AA compliant',
    priority: 'Should Have'
  },
  {
    category: 'Observability',
    requirement: 'Structured logs, error tracking, and key funnel telemetry events emitted for all critical flows.',
    targetMetric: '100% critical path event coverage + alerts',
    priority: 'Should Have'
  },
  {
    category: 'Compliance',
    requirement: 'Audit trail records actor, timestamp, and before/after values for sensitive business changes.',
    targetMetric: 'Immutable audit log retained 365 days',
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
      tags: overrides.metadata?.tags || ['PRD/BRD', 'Agentic Studio']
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
        summary: 'Initial BRD draft created.'
      }
    ]
  };
}

export const BRD_TEMPLATES: BrdTemplate[] = [
  {
    id: 'saas-feature',
    name: 'SaaS B2B Feature Launch',
    category: 'B2B / SaaS',
    tagline: 'End-to-end feature specification with RBAC, telemetry, KPIs, and phased rollout.',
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
          tags: ['SaaS', 'Enterprise', 'High Priority']
        },
        executiveSummary: {
          problemStatement:
            'Mid-market and enterprise customers currently rely on manual email and Slack handoffs for multi-step approvals, causing 38% longer cycle times and lost audit history.',
          proposedSolution:
            'Deliver a configurable no-code approval rule builder with role-based approver routing, instant Slack/email notifications, and immutable audit logs inside the workspace.',
          businessValue:
            'Unblocks $420K in late-stage enterprise expansion pipeline and reduces customer onboarding support tickets by an estimated 30%.',
          urgencyDriver:
            'Required ahead of Q3 enterprise renewals for three flagship accounts.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Accelerate customer approval cycle duration',
            kpiMetric: 'Median time from request submission to final decision',
            baseline: '26 hours',
            target: '< 4 hours',
            timeframe: 'Within 60 days post-GA'
          },
          {
            id: createId('obj'),
            objective: 'Drive enterprise expansion adoption',
            kpiMetric: '% of Enterprise workspaces with >=1 active approval rule',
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
            name: 'Staff Platform Engineer',
            role: 'Tech Lead',
            department: 'Engineering',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Enterprise Security Lead',
            role: 'Security Reviewer',
            department: 'Security & Compliance',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'VP Customer Success',
            role: 'Go-to-Market Sponsor',
            department: 'Customer Success',
            raci: 'Informed',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Visual rule builder supporting single and sequential 2-step approver chains',
            rationale: 'Covers 90% of enterprise governance needs for launch',
            phase: 'Phase 1 (GA)'
          },
          {
            id: createId('in'),
            item: 'Email and in-app action notifications with one-click Approve/Reject',
            rationale: 'Eliminates context switching for executive approvers',
            phase: 'Phase 1 (GA)'
          },
          {
            id: createId('in'),
            item: 'Exportable CSV/JSON audit trail of every approval decision',
            rationale: 'Mandatory for SOC2 customer compliance',
            phase: 'Phase 1 (GA)'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Parallel conditional branching with custom JavaScript expressions',
            rationale: 'High complexity; deferred to Phase 2 based on adoption data',
            phase: 'Phase 2'
          },
          {
            id: createId('out'),
            item: 'Native Microsoft Teams interactive adaptive cards',
            rationale: 'API review pending; email/Slack covers initial launch accounts',
            phase: 'Backlog'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Workspace Admin (Maya)',
            roleDescription: 'IT / Operations Admin configuring organizational governance.',
            painPoints: 'Cannot enforce consistent approvals across teams without spreadsheets.',
            primaryFlow: '1. Open Settings -> Workflows -> 2. Select trigger event -> 3. Assign approver roles -> 4. Test & Activate.'
          },
          {
            id: createId('per'),
            personaName: 'Executive Approver (David)',
            roleDescription: 'Department head reviewing budget or publishing requests.',
            painPoints: 'Misses buried emails and dislikes logging in for routine sign-offs.',
            primaryFlow: '1. Receive notification summary -> 2. Inspect diff & requester context -> 3. Click Approve or Request Changes.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Rule Engine',
            title: 'Create and edit approval workflows',
            description:
              'Workspace Admins can create, enable, disable, and reorder approval rules scoped by workspace team or threshold.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an authenticated Workspace Admin, when they define a trigger and at least one valid approver and click Publish, then subsequent matching requests automatically enter Pending Approval state.',
            status: 'Approved'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Approvals UI',
            title: 'Approve or reject with mandatory reason on rejection',
            description:
              'Designated approvers can approve immediately or reject with a required comment explaining required edits.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a pending approval request, when an approver selects Reject without a comment, then submission is blocked with a validation message; when a comment is provided, status changes to Rejected and requester is notified.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-003',
            module: 'Notifications',
            title: 'Automated escalation reminder after SLA window',
            description:
              'Send a reminder notification after 24 hours of inactivity and allow fallback approver override by Admin.',
            priority: 'Should Have',
            acceptanceCriteria:
              'Given a request unanswered for 24h, when the scheduler runs, then a single reminder is dispatched to the current approver without duplicating prior reminders.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-004',
            module: 'Governance',
            title: 'Immutable approval audit log',
            description:
              'Record every submission, reassignment, approval, and rejection with UTC timestamp, actor ID, and rationale.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given any approval state transition, when saved, then an append-only audit event is persisted and exportable to CSV by Admins.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Performance',
            requirement: 'Approval queue load and state transition API latency.',
            targetMetric: 'p95 < 250ms under 500 concurrent requests',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Security',
            requirement: 'Prevent self-approval bypass and enforce strict tenant isolation.',
            targetMetric: 'Zero cross-tenant access; server-side RBAC check on all endpoints',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Existing Notification Service supports transactional email templates with signed action tokens.',
            owner: 'Platform Infra Team',
            impact: 'High'
          },
          {
            id: createId('dep'),
            kind: 'Assumption',
            description: 'Enterprise customers already maintain accurate user roles via SCIM or manual admin assignment.',
            owner: 'Product Management',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Approver leaves company or goes on PTO, stalling critical customer workflows.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Provide Workspace Admin emergency override and fallback delegate assignment.',
            owner: 'Lead Product Manager'
          },
          {
            id: createId('rsk'),
            code: 'RSK-002',
            description: 'Notification fatigue causes high-volume approvers to ignore pending items.',
            likelihood: 'Medium',
            impact: 'Medium',
            mitigation: 'Support batched daily digest option alongside urgent real-time alerts.',
            owner: 'UX Design'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Spec & Design Sign-off',
            deliverable: 'Approved BRD, Figma prototypes, and API contract',
            targetDate: futureIsoDate(7),
            owner: opts?.owner || 'Lead Product Manager',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Core Build & QA',
            deliverable: 'Rule engine, approval queue UI, audit log, and E2E tests',
            targetDate: futureIsoDate(21),
            owner: 'Engineering Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 3: Beta & GA Launch',
            deliverable: '3 design-partner pilot rollout followed by 100% Enterprise GA',
            targetDate: opts?.targetLaunchDate || futureIsoDate(28),
            owner: 'Product & CS',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'VP of Product',
            role: 'Executive Sponsor',
            status: 'Pending',
            date: '',
            comments: 'Pending scope alignment with Q3 enterprise commitments.'
          },
          {
            id: createId('app'),
            approver: 'Engineering Manager',
            role: 'Delivery Lead',
            status: 'Pending',
            date: '',
            comments: 'Reviewing notification service capacity.'
          }
        ]
      })
  },
  {
    id: 'api-integration',
    name: 'API & Webhook Integration',
    category: 'Platform / API',
    tagline: 'Partner or internal system integration covering schemas, auth, retries, and SLAs.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('api-integration', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-204',
          title: opts?.title || 'Real-Time CRM & ERP Webhook Synchronization',
          projectName: opts?.projectName || 'Unified Data Sync Bridge',
          version: '1.0',
          status: 'Urgent',
          owner: opts?.owner || 'Platform PM',
          department: 'Integrations & Core API',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(21),
          lastUpdated: todayIsoDate(),
          tags: ['API', 'Webhooks', 'Urgent']
        },
        executiveSummary: {
          problemStatement:
            'Nightly batch CSV imports introduce up to 24-hour data lag between CRM deals and billing ERP records, causing manual reconciliation errors.',
          proposedSolution:
            'Implement event-driven webhook ingestion with HMAC verification, idempotency keys, exponential backoff retries, and a dead-letter replay queue.',
          businessValue:
            'Eliminates ~15 hours/week of finance ops manual reconciliation and cuts invoice issuance delay from 24 hours to under 60 seconds.',
          urgencyDriver: 'Finance close automation target for month-end billing.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Near real-time synchronization latency',
            kpiMetric: 'Event publish to ERP acknowledgement time',
            baseline: '24 hours (batch)',
            target: '< 60 seconds (p99)',
            timeframe: 'At GA Launch'
          },
          {
            id: createId('obj'),
            objective: 'Zero silent event loss',
            kpiMetric: '% of failed events automatically retried or surfaced in DLQ',
            baseline: 'Unmonitored',
            target: '100% visibility & replay',
            timeframe: 'Ongoing'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'Platform PM',
            role: 'Product Lead',
            department: 'Product',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'Backend Integrations Lead',
            role: 'Architect',
            department: 'Engineering',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Finance Systems Manager',
            role: 'Business Owner',
            department: 'Finance Ops',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Signed HMAC-SHA256 webhook receiver for DealWon and AccountUpdated events',
            rationale: 'Primary revenue-impacting entities',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Idempotency store and automated exponential retry (up to 5 attempts)',
            rationale: 'Prevents duplicate invoices during transient outages',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Bi-directional sync of historical closed-lost opportunities older than 12 months',
            rationale: 'Low ROI; legacy records remain archived',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Ops Engineer (Priya)',
            roleDescription: 'Monitors sync health and replays failed payloads.',
            painPoints: 'No visibility when partner API throttles requests.',
            primaryFlow: '1. Receive Pager/Slack alert on DLQ spike -> 2. Inspect payload & error code -> 3. Click Replay after fix.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Webhook Ingestion',
            title: 'Signature & schema validation',
            description: 'Verify HMAC signature header and validate JSON payload against versioned schema.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a request with invalid HMAC signature or missing eventId, when received, then API rejects with HTTP 401/400 and logs security telemetry without mutating state.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Reliability',
            title: 'Idempotent processing & Dead Letter Queue',
            description: 'Deduplicate repeated deliveries using eventId and move exhausted retries to DLQ with replay UI.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an already processed eventId, when redelivered, then system returns HTTP 200 OK without creating duplicate ERP records.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Scalability',
            requirement: 'Handle burst webhook traffic during bulk CRM imports.',
            targetMetric: '200 events/sec sustained via queue buffering',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Security',
            requirement: 'Rotate webhook secrets with dual-key grace window.',
            targetMetric: 'Zero-downtime secret rotation',
            priority: 'Should Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Partner ERP sandbox environment credentials provisioned by Finance Ops.',
            owner: 'Finance Ops',
            impact: 'High'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Target ERP API rate limits drop sync requests during bulk updates.',
            likelihood: 'High',
            impact: 'Medium',
            mitigation: 'Implement token-bucket rate limiter on outbound worker queue.',
            owner: 'Backend Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Contract & Sandbox',
            deliverable: 'OpenAPI/Webhook schema freeze and sandbox handshake',
            targetDate: futureIsoDate(7),
            owner: 'Backend Lead',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Production Cutover',
            deliverable: 'Shadow run verification and full switch-over',
            targetDate: opts?.targetLaunchDate || futureIsoDate(21),
            owner: 'Platform PM',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'Director of Engineering',
            role: 'Technical Approver',
            status: 'Pending',
            date: '',
            comments: ''
          }
        ]
      })
  },
  {
    id: 'ai-copilot',
    name: 'AI / Copilot Feature',
    category: 'AI & Automation',
    tagline: 'LLM-powered capability with prompt guardrails, eval metrics, fallback, and cost SLAs.',
    estimatedMinutes: 3,
    build: (opts) =>
      baseDocument('ai-copilot', {
        ...opts,
        metadata: {
          docCode: 'BRD-2026-305',
          title: opts?.title || 'AI Support Ticket Triage & Draft Assistant',
          projectName: opts?.projectName || 'Agent Copilot v1',
          version: '1.0',
          status: 'Draft',
          owner: opts?.owner || 'AI Product Manager',
          department: 'AI Products',
          targetLaunchDate: opts?.targetLaunchDate || futureIsoDate(35),
          lastUpdated: todayIsoDate(),
          tags: ['AI', 'Copilot', 'Guardrails']
        },
        executiveSummary: {
          problemStatement:
            'Support agents spend 45% of handle time reading long customer threads and searching scattered KB articles before drafting responses.',
          proposedSolution:
            'Embed an in-context AI Copilot that summarizes ticket history, predicts urgency/category, and proposes citation-backed reply drafts with human-in-the-loop review.',
          businessValue:
            'Reduces Average Handle Time (AHT) by 30% and improves First Contact Resolution without compromising brand accuracy.',
          urgencyDriver: 'Peak seasonal ticket volume spike expected next month.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Improve support efficiency',
            kpiMetric: 'Average Handle Time (AHT) per Tier-1/2 ticket',
            baseline: '11.4 minutes',
            target: '< 8.0 minutes',
            timeframe: '45 days post-rollout'
          },
          {
            id: createId('obj'),
            objective: 'Ensure draft usefulness',
            kpiMetric: 'Agent acceptance rate (sent as-is or with minor edits)',
            baseline: 'N/A',
            target: '>= 70%',
            timeframe: 'First 30 days'
          }
        ],
        stakeholders: [
          {
            id: createId('stk'),
            name: opts?.owner || 'AI Product Manager',
            role: 'PM Lead',
            department: 'AI Products',
            raci: 'Accountable',
            signOffStatus: 'Approved'
          },
          {
            id: createId('stk'),
            name: 'ML / Applied AI Lead',
            role: 'Model & Eval Owner',
            department: 'Engineering',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          },
          {
            id: createId('stk'),
            name: 'Trust & Legal Counsel',
            role: 'Privacy & AI Policy',
            department: 'Legal',
            raci: 'Consulted',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Thread summarization + 1-click grounded draft reply with clickable KB citations',
            rationale: 'Highest ROI with human confirmation gate',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'PII redaction before model prompt dispatch',
            rationale: 'Mandatory enterprise privacy safeguard',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Fully autonomous auto-sending replies without agent approval',
            rationale: 'Brand & compliance risk requires human-in-the-loop in v1',
            phase: 'Phase 2'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Support Specialist (Alex)',
            roleDescription: 'Handles 40+ customer tickets daily across billing and technical issues.',
            painPoints: 'Re-reading 15-message escalations wastes critical SLA minutes.',
            primaryFlow: '1. Open ticket -> 2. View 3-bullet AI summary -> 3. Click Insert Draft -> 4. Verify citation & Send.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Copilot Panel',
            title: 'Grounded draft generation with citations',
            description: 'Generate editable draft replies strictly grounded in approved Help Center articles with source links.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a ticket with matching KB context, when agent clicks Generate Draft, then a draft with >=1 verified source link renders within 4s; if no KB match exists, Copilot explicitly states low confidence.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Safety & Fallback',
            title: 'Graceful manual fallback and feedback capture',
            description: 'Allow thumbs-up/down rating and seamless manual drafting if AI service times out.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an AI provider timeout (>6s), when generating a summary, then UI displays a non-blocking retry prompt and normal ticket composer remains 100% functional.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Performance',
            requirement: 'Streaming first token latency for interactive UX.',
            targetMetric: 'TTFT < 1.2s; total draft < 4.5s',
            priority: 'Must Have'
          },
          {
            id: createId('nfr'),
            code: 'NFR-002',
            category: 'Compliance',
            requirement: 'Zero customer data retention or model training by third-party LLM provider.',
            targetMetric: 'Signed DPA + zero-retention enterprise API tier',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Constraint',
            description: 'Per-ticket inference cost must stay below $0.015 average.',
            owner: 'AI Product Manager',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Model hallucinates refund policy terms not present in current documentation.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Enforce RAG grounding, golden eval suite (>95% faithfulness), and mandatory agent review.',
            owner: 'ML Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Offline Eval & Redaction',
            deliverable: '200-ticket benchmark eval passing >=90% accuracy',
            targetDate: futureIsoDate(14),
            owner: 'ML Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Pilot & Rollout',
            deliverable: '20-agent pilot followed by full Support team launch',
            targetDate: opts?.targetLaunchDate || futureIsoDate(35),
            owner: 'AI Product Manager',
            status: 'Not Started'
          }
        ],
        approvals: [
          {
            id: createId('app'),
            approver: 'Head of Support',
            role: 'Operational Sponsor',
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
    tagline: 'Conversion-focused checkout upgrade with multi-payment, promos, and PCI security.',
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
            'Our 4-step mobile checkout experiences a 64% cart abandonment rate, driven primarily by forced account creation and slow address entry.',
          proposedSolution:
            'Introduce a streamlined single-page guest checkout featuring Apple Pay / Google Pay / UPI express wallets and real-time address autocomplete.',
          businessValue:
            'Lifting mobile checkout completion by 6 percentage points generates an estimated $1.4M in incremental annualized GMV.',
          urgencyDriver: 'Must ship ahead of upcoming holiday promotional campaign.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Increase mobile checkout conversion',
            kpiMetric: 'Checkout initiation to completed order rate (Mobile)',
            baseline: '36%',
            target: '42%+',
            timeframe: '30 days post-launch'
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
            role: 'Gateway & PCI Owner',
            department: 'Engineering',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Guest single-page checkout with inline promo code validation',
            rationale: 'Removes forced login friction',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Express wallet buttons (Apple Pay, Google Pay) on cart & checkout top',
            rationale: 'Sub-15-second checkout on mobile devices',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Split multi-address shipping within a single cart',
            rationale: 'Represents <1.5% of orders; adds major tax/shipping complexity',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Mobile Impulse Shopper (Sara)',
            roleDescription: 'Browsing on smartphone from social ad.',
            painPoints: 'Abandons when asked to create a password or type billing details.',
            primaryFlow: '1. Tap Buy Now -> 2. Select Express Wallet -> 3. Biometric confirm -> 4. Order confirmed.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Checkout UI',
            title: 'Guest checkout without mandatory registration',
            description: 'Allow shoppers to complete purchase using email + shipping address without setting a password.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a non-logged-in shopper with >=1 item in cart, when they enter valid email, shipping address, and payment method, then order succeeds without account creation.',
            status: 'Proposed'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Payments',
            title: 'Idempotent payment authorization & inventory lock',
            description: 'Ensure double-taps on Pay never result in duplicate customer charges.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given a rapid double click on Pay Now, when submitted, then button disables immediately and server enforces a unique checkout idempotency key.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Compliance',
            requirement: 'Maintain PCI-DSS SAQ-A compliance via tokenized PSP elements.',
            targetMetric: 'Zero raw card PAN touching application servers',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Dependency',
            description: 'Payment Service Provider merchant domain verification complete for Apple Pay.',
            owner: 'Payments Lead',
            impact: 'High'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Third-party wallet SDK increases mobile page bundle weight and hurts LCP.',
            likelihood: 'Medium',
            impact: 'Medium',
            mitigation: 'Lazy-load wallet scripts only on cart/checkout routes with performance budget check.',
            owner: 'Frontend Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Checkout Build & Staging PSP Test',
            deliverable: 'Full sandbox card + wallet E2E checkout',
            targetDate: futureIsoDate(15),
            owner: 'Engineering',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: 10% -> 100% A/B Rollout',
            deliverable: 'Conversion & error rate telemetry verified in prod',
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
    tagline: 'Native/cross-platform mobile spec covering offline states, push notifications, and store release.',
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
          tags: ['iOS', 'Android', 'Offline-First']
        },
        executiveSummary: {
          problemStatement:
            'Field users frequently lose connectivity in transit or remote sites, causing unsaved form loss and failed task updates.',
          proposedSolution:
            'Add local encrypted draft caching with automatic background sync upon reconnect plus granular notification preferences.',
          businessValue:
            'Reduces field data loss complaints by 90% and improves daily active retention on mobile by 18%.',
          urgencyDriver: 'Key requirement for upcoming national field-ops rollout.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Eliminate offline submission failures',
            kpiMetric: '% of offline-created records synced successfully upon reconnect',
            baseline: '0% (blocked offline)',
            target: '99.5% auto-sync success',
            timeframe: '30 days post-release'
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
            department: 'Engineering',
            raci: 'Responsible',
            signOffStatus: 'Pending'
          }
        ],
        inScope: [
          {
            id: createId('in'),
            item: 'Local queue for pending mutations with visible Syncing/Offline banner',
            rationale: 'Clear user trust while disconnected',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Peer-to-peer Bluetooth sync between nearby devices',
            rationale: 'Not justified by field connectivity telemetry',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Field Inspector (Jordan)',
            roleDescription: 'Captures checklist inspections across low-signal facilities.',
            painPoints: 'App spinner hangs and loses 10 minutes of typed notes.',
            primaryFlow: '1. Complete checklist offline -> 2. See Saved Locally badge -> 3. Auto-sync when signal returns.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Offline Sync',
            title: 'Queue and auto-sync offline edits',
            description: 'Persist completed forms locally and replay queued mutations in order when network recovers.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given airplane mode enabled, when user submits a form, then entry displays Pending Sync locally and uploads automatically within 15s after network reconnects.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Security',
            requirement: 'Encrypt offline local database using OS keystore/keychain.',
            targetMetric: 'Encrypted SQLite / SecureStorage',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [
          {
            id: createId('dep'),
            kind: 'Constraint',
            description: 'App Store & Google Play review buffer requires minimum 5 business days before launch date.',
            owner: 'Mobile PM',
            impact: 'Medium'
          }
        ],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Merge conflict when two users edit the same record while offline.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Detect version mismatch on sync and present side-by-side conflict resolution.',
            owner: 'Mobile Lead'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: TestFlight / Internal Track',
            deliverable: 'Offline sync beta build tested on iOS & Android',
            targetDate: futureIsoDate(18),
            owner: 'Mobile Lead',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Staged Store Rollout',
            deliverable: '10% -> 100% store rollout',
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
    tagline: 'Streamlined operational dashboard or process automation focused on hours saved & accuracy.',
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
            'Operations specialists manually cross-check 5 internal spreadsheets to provision new accounts, leading to a 4-day SLA backlog.',
          proposedSolution:
            'Build a unified internal exception queue with automated pre-checks and one-click bulk provisioning actions.',
          businessValue:
            'Saves 40+ staff hours per week and reduces account provisioning SLA from 4 days to under 2 hours.',
          urgencyDriver: 'Hiring freeze requires handling 2x volume with current team.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Cut manual provisioning time',
            kpiMetric: 'Avg operations handling time per customer onboarding',
            baseline: '45 mins',
            target: '< 5 mins',
            timeframe: '2 weeks post-launch'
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
            item: 'Unified exception queue with inline validation & bulk approve',
            rationale: 'Eliminates manual spreadsheet tab switching',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Custom ad-hoc BI report builder',
            rationale: 'Existing Looker/Metabase dashboards already cover analytics',
            phase: 'Out of Scope'
          }
        ],
        personasFlows: [],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Ops Queue',
            title: 'Automated pre-flight validation & one-click provision',
            description: 'Flag missing tax/billing fields automatically and allow bulk provisioning for valid rows.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given 20 valid pending accounts selected, when operator clicks Bulk Provision, then all 20 accounts transition to Active with clear per-row success/error feedback.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Security',
            requirement: 'Restrict access via corporate SSO and log every operator action.',
            targetMetric: '100% SSO + audit log',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'Bulk action accidentally provisions incomplete test accounts.',
            likelihood: 'Low',
            impact: 'High',
            mitigation: 'Require confirmation summary dialog showing exact item count before execution.',
            owner: 'Internal Tools PM'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Sprint 1: MVP & Ops UAT',
            deliverable: 'Exception console live in staging for Ops UAT',
            targetDate: futureIsoDate(10),
            owner: 'Engineering',
            status: 'Not Started'
          },
          {
            id: createId('ms'),
            phase: 'Sprint 2: Production Cutover',
            deliverable: 'Spreadsheet deprecation and live usage',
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
    tagline: 'Credit underwriting, limit caps, KYC/AML, maker-checker policy exceptions, and ops SLAs.',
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
            'Credit officers review every small and mid-sized credit limit request manually across spreadsheets and PDF bank statements, delaying customer approvals by 3–5 days.',
          proposedSolution:
            'Launch an automated credit pre-check screen with instant KYC/bureau verification, clear policy limit tiers, and a Maker-Checker Exception Desk for borderline cases.',
          businessValue:
            'Cuts Tier-1 credit turnaround from 4 days to under 10 minutes while preventing policy breaches, duplicate PAN applications, and unauthorized limit overrides.',
          urgencyDriver: 'Urgent Q3 lending expansion with strict regulatory audit readiness.'
        },
        objectives: [
          {
            id: createId('obj'),
            objective: 'Speed up clean Tier-1 credit approvals',
            kpiMetric: 'Median decision time for clean applications',
            baseline: '96 hours',
            target: '< 10 minutes',
            timeframe: '30 days post-launch'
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
            item: 'Automated Tier-1 eligibility & exposure cap check up to $50,000',
            rationale: 'Handles 70% of clean cases immediately without manual ops touch',
            phase: 'Phase 1'
          },
          {
            id: createId('in'),
            item: 'Maker-Checker Credit Exception Console with mandatory rejection reasons',
            rationale: 'Protects credit quality and satisfies Policy & Audit rules',
            phase: 'Phase 1'
          }
        ],
        outOfScope: [
          {
            id: createId('out'),
            item: 'Custom collateral legal lien registration across international jurisdictions',
            rationale: 'Deferred to Phase 2 corporate lending release',
            phase: 'Phase 2'
          }
        ],
        personasFlows: [
          {
            id: createId('per'),
            personaName: 'Credit Underwriter (Rohan)',
            roleDescription: 'Reviews flagged high-limit or borderline bureau applications.',
            painPoints: 'Must switch across 4 tabs to verify KYC, exposure, and prior rejections.',
            primaryFlow: '1. Open Flagged Queue -> 2. Inspect KYC & Bureau Badges -> 3. Approve or Reject with clear reason.'
          }
        ],
        functionalRequirements: [
          {
            id: createId('fr'),
            code: 'FR-001',
            module: 'Credit Rules',
            title: 'Auto-check eligibility, exposure cap & 30-day cooling-off',
            description:
              'Before submitting an application, check if applicant was rejected in last 30 days or exceeds aggregate exposure limit.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an applicant rejected within 30 days or exceeding cap, when submitted, then system blocks auto-approval and routes clearly to Credit Exception Queue.',
            status: 'Approved'
          },
          {
            id: createId('fr'),
            code: 'FR-002',
            module: 'Maker-Checker',
            title: 'Enforce dual control and mandatory reason on rejection',
            description:
              'Creator of a limit override cannot approve their own request; rejecting any application requires a plain-English reason.',
            priority: 'Must Have',
            acceptanceCriteria:
              'Given an underwriter reviewing their own created case, when attempting to approve, then Approve is blocked; rejecting without comment shows validation prompt.',
            status: 'Proposed'
          }
        ],
        nonFunctionalRequirements: [
          {
            id: createId('nfr'),
            code: 'NFR-001',
            category: 'Compliance',
            requirement: 'Mask sensitive tax/bank numbers on screen and retain immutable audit trail.',
            targetMetric: '100% PII masked + 7-year audit retention',
            priority: 'Must Have'
          }
        ],
        assumptionsDependencies: [],
        risks: [
          {
            id: createId('rsk'),
            code: 'RSK-001',
            description: 'External credit bureau API slows down or times out during peak hours.',
            likelihood: 'Medium',
            impact: 'High',
            mitigation: 'Gracefully queue application as "Pending Bureau Retry" without losing customer data.',
            owner: 'Ops & Engineering'
          }
        ],
        timeline: [
          {
            id: createId('ms'),
            phase: 'Phase 1: Credit Policy & Screen Sign-Off',
            deliverable: 'Credit Head, Policy Head & Compliance sign-off',
            targetDate: futureIsoDate(7),
            owner: 'Credit & Product Lead',
            status: 'In Progress'
          },
          {
            id: createId('ms'),
            phase: 'Phase 2: Pilot Launch',
            deliverable: 'Live rollout for Tier-1 limits with audit log verified',
            targetDate: opts?.targetLaunchDate || futureIsoDate(21),
            owner: 'Operations & Credit',
            status: 'Not Started'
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
