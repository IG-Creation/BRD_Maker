export type BrdStatus = 'Draft' | 'In Review' | 'Approved' | 'Urgent';

export type BrdDepth =
  | 'one-pager'
  | 'main-only'
  | 'full'
  | 'express'
  | 'standard'
  | 'enterprise';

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

export type PersonaRole =
  | 'product'
  | 'uiux'
  | 'ops'
  | 'policy'
  | 'credit'
  | 'compliance';

export type SectionId =
  | 'metadata'
  | 'executiveSummary'
  | 'objectives'
  | 'stakeholders'
  | 'scope'
  | 'personasFlows'
  | 'functionalRequirements'
  | 'scenarios'
  | 'governance'
  | 'screens'
  | 'suggestions'
  | 'attachments'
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

export type ScenarioCategory =
  | 'Happy Path'
  | 'Validation & Input'
  | 'Permission & Role'
  | 'Edge Case'
  | 'Failure & Retry'
  | 'Compliance & Audit';

export interface ScenarioCase {
  id: string;
  code: string;
  category: ScenarioCategory;
  title: string;
  trigger: string;
  expectedBehavior: string;
  nonTechSummary: string;
  ownerRole: PersonaRole;
}

export interface PersonaGovernanceRule {
  id: string;
  role: PersonaRole;
  ruleTitle: string;
  plainLanguageRule: string;
  exceptionHandling: string;
  slaOrThreshold: string;
}

export interface MissedSuggestion {
  id: string;
  role: PersonaRole;
  title: string;
  reasonWhyMissed: string;
  impact: 'High' | 'Medium';
  applied: boolean;
  targetKind: 'fr' | 'scenario' | 'governance' | 'nfr' | 'risk';
  payloadText: string;
}

export interface RequirementAttachment {
  id: string;
  name: string;
  mimeType: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
  width?: number;
  height?: number;
  sha256: string;
  dataUrl: string;
  storagePath?: string;
  purpose?: 'screen-inspiration' | 'brd-reference';
  notes: string;
}

export interface ScreenDesignTheme {
  primaryHex: string;
  accentHex: string;
  surfacePolarity: 'dark' | 'light';
  layoutArchetype: 'command-hub' | 'split-workbench' | 'wizard-card' | 'mobile-first';
  inspiredByAttachmentName?: string;
  detectedZones: string[];
  paletteSwatches: string[];
}

export interface UiFieldSpec {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'slider' | 'textarea' | 'toggle' | 'date';
  placeholder?: string;
  required?: boolean;
  validationRule?: string;
  options?: string[];
  defaultValue?: string;
}

export interface UiActionSpec {
  id: string;
  label: string;
  emoji: string;
  variant: 'primary' | 'secondary' | 'danger' | 'success';
  logicDescription: string;
}

export interface UiSampleRecord {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
  status: 'Pending' | 'Approved' | 'Flagged' | 'Rejected';
  owner: string;
}

export interface UiScreenSpec {
  id: string;
  code: string;
  name: string;
  emoji: string;
  screenType: 'dashboard' | 'form' | 'review' | 'audit' | 'flow';
  purpose: string;
  nonTechWalkthrough: string;
  fields: UiFieldSpec[];
  actions: UiActionSpec[];
  businessRules: string[];
  emptyStateText: string;
  errorStateText: string;
  sampleRecords: UiSampleRecord[];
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

export interface ScreenBlueprintElement {
  element: string;
  type: string;
  logic: string;
}

export interface ScreenFilterSpec {
  filter: string;
  inputType: string;
  defaultAndLogic: string;
}

export interface ScreenPopupActionSpec {
  trigger: string;
  opensOrAction: string;
  systemReaction: string;
}

export interface ScreenIfThenLogic {
  condition: string;
  reaction: string;
}

export interface ScreenFieldItem {
  label: string;
  inputType: string;
  required: boolean;
  rules: string;
}

export interface ScreenFieldGroup {
  groupTitle: string;
  fields: ScreenFieldItem[];
}

export interface ScreenStaticSection {
  title: string;
  details: string;
}

export interface ScreenBlueprintSpec {
  id: string;
  screenNumber: string;
  title: string;
  changeKind: 'Modify' | 'New';
  navigationPath: string;
  purpose: string;
  existingNote?: string;
  staticSections?: ScreenStaticSection[];
  filtersTable?: ScreenFilterSpec[];
  elementsTable: ScreenBlueprintElement[];
  popupAndActionRules?: ScreenPopupActionSpec[];
  editabilityRules?: Array<{ rule: string; detail: string }>;
  fieldGroups?: ScreenFieldGroup[];
  ifThenLogics?: ScreenIfThenLogic[];
  actionAndTimelineRules?: string[];
}

export interface RoleStatusMatrixRow {
  status: string;
  actor1View: string;
  actor2View: string;
  actor3View: string;
}

export interface BrdDocument {
  id: string;
  createdAt: string;
  updatedAt: string;
  templateId: string;
  depth: BrdDepth;
  activePersonas: PersonaRole[];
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
  scenarios: ScenarioCase[];
  governanceRules: PersonaGovernanceRule[];
  screens: UiScreenSpec[];
  screenTheme?: ScreenDesignTheme;
  suggestions: MissedSuggestion[];
  attachments: RequirementAttachment[];
  nonFunctionalRequirements: NonFunctionalRequirement[];
  assumptionsDependencies: AssumptionConstraintDependency[];
  risks: RiskItem[];
  timeline: TimelineMilestone[];
  approvals: ApprovalEntry[];
  revisions: RevisionEntry[];
  workflowEngineRule?: string;
  coreLogics?: string[];
  recommendedPreviewSections?: SectionId[];
  screenSpecs?: ScreenBlueprintSpec[];
  roleColumnLabels?: { actor1: string; actor2: string; actor3: string };
  roleStatusMatrix?: RoleStatusMatrixRow[];
  syncAndAuditRules?: string[];
  modifiedImprovements?: string[];
}

export interface BrdSnapshot {
  id: string;
  documentId: string;
  label: string;
  createdAt: string;
  version: string;
  data: BrdDocument;
}

export type AiProvider = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter' | 'ollama';

export interface AiSettings {
  provider: AiProvider;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  workspaceId: string;
  bucketName: string;
  autoSync: boolean;
}

export interface CompressionReport {
  algorithmId: number;
  algorithmName: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
  sha256Hex: string;
  verified: boolean;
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
    activePersonas?: PersonaRole[];
  }) => BrdDocument;
}

export type ViewMode = 'editor' | 'split' | 'preview' | 'insights' | 'screens';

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
