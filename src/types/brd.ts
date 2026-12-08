export type BrdStatus = 'Draft' | 'In Review' | 'Approved' | 'Urgent';

export type BrdDepth = 'express' | 'standard' | 'enterprise';

export type MoscowPriority = 'Must Have' | 'Should Have' | 'Could Have' | "Won't Have";

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type RaciRole = 'Responsible' | 'Accountable' | 'Consulted' | 'Informed';

export type RequirementStatus = 'Proposed' | 'Approved' | 'In Progress' | 'Verified' | 'Deferred';

export type NfrCategory =
  | 'Performance'
  | 'Security'
  | 'Scalability'
  | 'Availability'
  | 'Accessibility'
  | 'Compliance'
  | 'Observability';

export type SectionId =
  | 'metadata'
  | 'executiveSummary'
  | 'objectives'
  | 'stakeholders'
  | 'scope'
  | 'personasFlows'
  | 'functionalRequirements'
  | 'nonFunctionalRequirements'
  | 'assumptionsDependencies'
  | 'risks'
  | 'timeline'
  | 'approvals';

export interface BrdMetadata {
  docCode: string;
  title: string;
  projectName: string;
  version: string;
  status: BrdStatus;
  owner: string;
  department: string;
  targetLaunchDate: string;
  lastUpdated: string;
  tags: string[];
}

export interface ExecutiveSummary {
  problemStatement: string;
  proposedSolution: string;
  businessValue: string;
  urgencyDriver: string;
}

export interface BusinessObjective {
  id: string;
  objective: string;
  kpiMetric: string;
  baseline: string;
  target: string;
  timeframe: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  role: string;
  department: string;
  raci: RaciRole;
  signOffStatus: 'Pending' | 'Approved' | 'Changes Requested';
}

export interface ScopeItem {
  id: string;
  item: string;
  rationale: string;
  phase: string;
}

export interface UserPersonaFlow {
  id: string;
  personaName: string;
  roleDescription: string;
  painPoints: string;
  primaryFlow: string;
}

export interface FunctionalRequirement {
  id: string;
  code: string;
  module: string;
  title: string;
  description: string;
  priority: MoscowPriority;
  acceptanceCriteria: string;
  status: RequirementStatus;
}

export interface NonFunctionalRequirement {
  id: string;
  code: string;
  category: NfrCategory;
  requirement: string;
  targetMetric: string;
  priority: MoscowPriority;
}

export interface AssumptionConstraintDependency {
  id: string;
  kind: 'Assumption' | 'Constraint' | 'Dependency';
  description: string;
  owner: string;
  impact: RiskLevel;
}

export interface RiskItem {
  id: string;
  code: string;
  description: string;
  likelihood: RiskLevel;
  impact: RiskLevel;
  mitigation: string;
  owner: string;
}

export interface TimelineMilestone {
  id: string;
  phase: string;
  deliverable: string;
  targetDate: string;
  owner: string;
  status: 'Not Started' | 'In Progress' | 'Completed' | 'At Risk';
}

export interface ApprovalEntry {
  id: string;
  approver: string;
  role: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  date: string;
  comments: string;
}

export interface RevisionEntry {
  id: string;
  version: string;
  date: string;
  author: string;
  summary: string;
}

export interface BrdDocument {
  id: string;
  createdAt: string;
  updatedAt: string;
  templateId: string;
  depth: BrdDepth;
  sectionOrder: SectionId[];
  enabledSections: Record<SectionId, boolean>;
  metadata: BrdMetadata;
  executiveSummary: ExecutiveSummary;
  objectives: BusinessObjective[];
  stakeholders: Stakeholder[];
  inScope: ScopeItem[];
  outOfScope: ScopeItem[];
  personasFlows: UserPersonaFlow[];
  functionalRequirements: FunctionalRequirement[];
  nonFunctionalRequirements: NonFunctionalRequirement[];
  assumptionsDependencies: AssumptionConstraintDependency[];
  risks: RiskItem[];
  timeline: TimelineMilestone[];
  approvals: ApprovalEntry[];
  revisions: RevisionEntry[];
}

export interface BrdSnapshot {
  id: string;
  documentId: string;
  label: string;
  createdAt: string;
  version: string;
  data: BrdDocument;
}

export type AiProvider = 'gemini' | 'openai' | 'anthropic';

export interface AiSettings {
  provider: AiProvider;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
}

export interface BrdTemplate {
  id: string;
  name: string;
  category: string;
  tagline: string;
  estimatedMinutes: number;
  build: (options?: {
    title?: string;
    projectName?: string;
    owner?: string;
    targetLaunchDate?: string;
    depth?: BrdDepth;
  }) => BrdDocument;
}

export type ViewMode = 'editor' | 'split' | 'preview';

export interface HealthIssue {
  id: string;
  section: SectionId;
  severity: 'critical' | 'warning' | 'tip';
  message: string;
  pointsLost: number;
}

export interface HealthReport {
  score: number;
  grade: 'Ready' | 'Needs Polish' | 'Draft Early';
  issues: HealthIssue[];
  completedChecks: number;
  totalChecks: number;
}
