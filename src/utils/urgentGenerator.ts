import { BRD_TEMPLATES, enabledSectionsForDepth, getTemplateById } from '../data/templates';
import {
  BrdDepth,
  BrdDocument,
  BrdStatus,
  BusinessObjective,
  FunctionalRequirement,
  MoscowPriority,
  PersonaRole,
  RequirementAttachment,
  RiskItem,
  ScopeItem,
  ScreenDesignTheme,
  Stakeholder
} from '../types/brd';
import {
  detectActivePersonas,
  synthesizeGovernanceRules,
  synthesizeMissedSuggestions,
  synthesizePlainLanguageScenarios
} from './agenticEngine';
import { synthesizeDeepBrdArchitecture } from './deepBrdArchitect';
import { createId, formatCode, futureIsoDate, todayIsoDate } from './id';
import { defaultScreenTheme } from './imageAnalyzer';
import { generateUiScreens } from './screenGenerator';

export interface UrgentBriefInput {
  notes: string;
  templateId: string; // 'auto' or specific template ID
  depth: BrdDepth;
  title?: string;
  projectName?: string;
  owner?: string;
  targetLaunchDate?: string;
  status?: BrdStatus;
  activePersonas?: PersonaRole[];
  attachments?: RequirementAttachment[];
  screenTheme?: ScreenDesignTheme;
  includeAttachmentsInBrd?: boolean;
}

const DOMAIN_KEYWORDS: Array<{ templateId: string; keywords: string[] }> = [
  {
    templateId: 'vendor-verification',
    keywords: [
      'vendor verification',
      'legal verification',
      'technical verification',
      'loan origination',
      'circle rate',
      'chain of title',
      'sent back to vendor',
      'verification workspace'
    ]
  },
  {
    templateId: 'credit-lending',
    keywords: ['credit', 'loan', 'underwrit', 'emi', 'bnpl', 'lending', 'bureau', 'repayment', 'exposure', 'kyc', 'aml', 'nbfc']
  },
  {
    templateId: 'api-integration',
    keywords: ['api', 'webhook', 'endpoint', 'sync', 'erp', 'crm', 'integration', 'payload', 'oauth', 'rest', 'graphql']
  },
  {
    templateId: 'ai-copilot',
    keywords: ['ai', 'llm', 'copilot', 'gpt', 'gemini', 'prompt', 'rag', 'chatbot', 'summariz', 'hallucination', 'ml']
  },
  {
    templateId: 'ecommerce-checkout',
    keywords: ['checkout', 'cart', 'payment', 'stripe', 'wallet', 'apple pay', 'upi', 'order', 'ecommerce', 'promo', 'refund']
  },
  {
    templateId: 'mobile-app',
    keywords: ['mobile', 'ios', 'android', 'offline', 'push notification', 'app store', 'play store', 'tablet']
  },
  {
    templateId: 'internal-ops',
    keywords: ['internal', 'ops', 'operations', 'spreadsheet', 'manual', 'backoffice', 'admin console', 'provisioning']
  },
  {
    templateId: 'saas-feature',
    keywords: ['saas', 'workspace', 'rbac', 'approval', 'sso', 'tenant', 'b2b', 'dashboard', 'portal', 'enterprise']
  }
];

export function detectBestTemplateId(notes: string): string {
  const lower = notes.toLowerCase();
  let bestId = 'saas-feature';
  let bestScore = 0;

  for (const entry of DOMAIN_KEYWORDS) {
    let score = 0;
    for (const kw of entry.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}`, 'i');
      if (regex.test(lower)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = entry.templateId;
    }
  }
  return bestId;
}

function cleanBullet(line: string): string {
  return line
    .replace(/^[\s\-*•‣▪–—]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .trim();
}

function inferPriority(text: string): MoscowPriority {
  const lower = text.toLowerCase();
  if (/(won't|wont|out of scope|exclude|defer|not in v1)/.test(lower)) return "Won't Have";
  if (/(nice to have|could|optional|phase 2|future)/.test(lower)) return 'Could Have';
  if (/(should|recommended|preferred)/.test(lower)) return 'Should Have';
  return 'Must Have';
}

function inferModule(text: string): string {
  const lower = text.toLowerCase();
  if (/(auth|sso|login|rbac|role|permission|security)/.test(lower)) return 'Access & Security';
  if (/(api|webhook|sync|integration|import|export)/.test(lower)) return 'Integrations';
  if (/(notify|notification|email|slack|alert|reminder)/.test(lower)) return 'Notifications';
  if (/(report|analytics|dashboard|metric|audit|log)/.test(lower)) return 'Reporting & Audit';
  if (/(pay|checkout|billing|invoice|cart|price)/.test(lower)) return 'Billing & Payments';
  if (/(ai|copilot|prompt|summary|draft)/.test(lower)) return 'AI Assistant';
  return 'Core Workflow';
}

function synthesizeAcceptanceCriteria(title: string, description: string): string {
  const action = (description || title).replace(/\.$/, '').trim();
  const lower = action.toLowerCase();
  const amountMatch = action.match(/(\$[\d,]+(?:\.\d+)?|\d+\s*(?:hours?|hrs?|days?|minutes?|mins?))/i);
  const threshold = amountMatch ? amountMatch[1] : '';

  if (/(approv|sign[- ]?off|two-person|maker|checker)/.test(lower)) {
    return `Given a submitted request${threshold ? ` meeting the ${threshold} rule` : ''}, when checked for ${action}, then a separate approver reviews it and records the final decision cleanly.`;
  }
  if (/(fail|missing|block|invalid|error|reject|hold)/.test(lower)) {
    return `Given an incomplete or flagged entry, when "${action}" runs, then the screen pauses progress, explains what needs fixing${threshold ? ` within ${threshold}` : ''}, and alerts the team.`;
  }
  if (/(verify|check|tax|kyc|bank|audit|history|log|save)/.test(lower)) {
    return `Given a new submission, when "${action}" runs, then the system verifies required details upfront, keeps sensitive IDs private, and records the result.`;
  }
  return `Given an authorized team member, when they complete "${action}", then the screen checks every required detail, saves cleanly, and confirms the next step.`;
}

function deriveTitleFromNotes(notes: string): string | null {
  const lines = notes
    .split(/\r?\n/)
    .map((l) => cleanBullet(l))
    .filter(Boolean);
  if (lines.length === 0) return null;

  const explicitTitle = lines.find((l) => /^(title|project|feature|initiative|subject)\s*:/i.test(l));
  if (explicitTitle) {
    return explicitTitle.replace(/^(title|project|feature|initiative|subject)\s*:/i, '').trim();
  }

  const genericHeading = /^(business requirement document|brd|product requirement document|prd|requirements?)$/i;
  const candidate =
    genericHeading.test(lines[0]) && lines.length > 1
      ? lines[1]
      : lines[0];

  const first = candidate.replace(/^urgent\s*[:-]?\s*/i, '').trim();
  if (first.length <= 72 && !/:\s*(filters?|table|logics?|queue)\b/i.test(first)) {
    return first.replace(/[.!?]+$/, '');
  }
  const cleanClause = first.split(/[:.;]\s+/)[0]?.trim() || first;
  if (cleanClause.length >= 8 && cleanClause.length <= 72) {
    return cleanClause.replace(/[.!?]+$/, '');
  }
  const trimmedAtWord = first.slice(0, 68).replace(/\s+\S*$/, '').trim();
  return trimmedAtWord || first.slice(0, 68).trim();
}

export function generateUrgentBrd(input: UrgentBriefInput): BrdDocument {
  const trimmedNotes = input.notes.trim();
  const resolvedTemplateId =
    input.templateId === 'auto'
      ? trimmedNotes
        ? detectBestTemplateId(trimmedNotes)
        : 'saas-feature'
      : BRD_TEMPLATES.some((t) => t.id === input.templateId)
        ? input.templateId
        : 'saas-feature';

  const template = getTemplateById(resolvedTemplateId);
  const derivedTitle = input.title?.trim() || deriveTitleFromNotes(trimmedNotes);
  const resolvedPersonas =
    input.activePersonas && input.activePersonas.length > 0
      ? input.activePersonas
      : detectActivePersonas(`${input.title || ''} ${trimmedNotes}`, resolvedTemplateId);

  const doc = template.build({
    title: derivedTitle || undefined,
    projectName: input.projectName?.trim() || undefined,
    owner: input.owner?.trim() || undefined,
    targetLaunchDate: input.targetLaunchDate?.trim() || undefined,
    depth: input.depth,
    activePersonas: resolvedPersonas
  });

  doc.depth = input.depth;
  doc.activePersonas = resolvedPersonas;
  doc.enabledSections = enabledSectionsForDepth(input.depth);
  doc.metadata.status = input.status ?? (trimmedNotes.toLowerCase().includes('urgent') ? 'Urgent' : doc.metadata.status);
  doc.metadata.lastUpdated = todayIsoDate();
  if (input.attachments && input.attachments.length > 0) {
    doc.attachments = [...input.attachments];
    if (!input.includeAttachmentsInBrd) {
      doc.enabledSections.attachments = false;
    }
  }
  const resolvedTheme =
    input.screenTheme || defaultScreenTheme(`${input.title || ''} ${trimmedNotes}`);
  doc.screenTheme = resolvedTheme;

  if (!trimmedNotes) {
    doc.screens = generateUiScreens(
      doc.metadata.title,
      '',
      doc.functionalRequirements,
      doc.governanceRules,
      resolvedPersonas,
      doc.attachments,
      resolvedTheme
    );
    return doc;
  }

  // Parse raw lines from notes/email/meeting dump cleanly (ignoring raw markdown table chrome)
  const rawLines = trimmedNotes
    .split(/\r?\n|(?<=[.!?])\s+(?=[A-Z])/)
    .map((line) => cleanBullet(line))
    .filter((line) => {
      if (line.length < 4) return false;
      if (line.startsWith('|')) return false;
      if (/^\|?[\s:-]+\|/.test(line)) return false;
      if (/^(business requirement document|brd|\d+(\.\d+)?\s+(scope|screen\s+\d|columns|static|verification report|roles|approve|cross-screen))/i.test(line)) {
        return false;
      }
      return true;
    });

  const extractedProblems: string[] = [];
  const extractedUrgency: string[] = [];
  const extractedValue: string[] = [];
  const extractedKpis: BusinessObjective[] = [];
  const extractedOutScope: ScopeItem[] = [];
  const extractedInScope: ScopeItem[] = [];
  const extractedRisks: RiskItem[] = [];
  const extractedFrs: FunctionalRequirement[] = [];
  const extractedStakeholders: Stakeholder[] = [];

  for (const line of rawLines) {
    const lower = line.toLowerCase();

    if (/^(title|project|feature|initiative|subject)\s*:/i.test(line)) {
      continue;
    }

    if (/^(owner|pm|author)\s*:/i.test(line)) {
      const ownerName = line.replace(/^(owner|pm|author)\s*:/i, '').trim();
      if (ownerName && !input.owner?.trim()) {
        doc.metadata.owner = ownerName;
      }
      continue;
    }

    if (/^(stakeholder|team|approver|reviewer)\s*:/i.test(line)) {
      const namePart = line.replace(/^(stakeholder|team|approver|reviewer)\s*[:-]?\s*/i, '').trim();
      if (namePart) {
        extractedStakeholders.push({
          id: createId('stk'),
          name: namePart,
          role: 'Key Stakeholder',
          department: 'Cross-Functional',
          raci: 'Consulted',
          signOffStatus: 'Pending'
        });
      }
      continue;
    }

    if (/(out of scope|out-of-scope|exclude|not included|won't do|wont do|defer to phase 2)/.test(lower)) {
      extractedOutScope.push({
        id: createId('out'),
        item: line.replace(/^(out of scope|out-of-scope|exclude|defer)\s*[:-]?\s*/i, '').trim(),
        rationale: 'Explicitly excluded from urgent release to protect timeline.',
        phase: 'Phase 2 / Backlog'
      });
      continue;
    }

    if (/(risk|concern|blocker|challenge|bottleneck|vulnerability)/.test(lower)) {
      extractedRisks.push({
        id: createId('rsk'),
        code: formatCode('RSK', extractedRisks.length),
        description: line.replace(/^(risk|concern|blocker)\s*[:-]?\s*/i, '').trim(),
        likelihood: 'Medium',
        impact: lower.includes('critical') || lower.includes('high') ? 'High' : 'Medium',
        mitigation: 'Assign owner during sprint kickoff and add monitoring/fallback guardrails.',
        owner: doc.metadata.owner
      });
      continue;
    }

    if (
      /^(kpi|metric|objective|target)\s*:/i.test(line) ||
      /(kpi|metric|increase|reduce|save|improve|conversion|adoption|revenue|%)/.test(lower)
    ) {
      const pctMatch = line.match(/(\d+(?:\.\d+)?%|\$[\d,.]+[kKmM]?|<\s*\d+\s*(?:ms|s|sec|mins|hours|days))/i);
      extractedKpis.push({
        id: createId('obj'),
        objective: line.replace(/^(kpi|metric|objective|target)\s*[:-]?\s*/i, '').trim(),
        kpiMetric: 'Measured product / business outcome',
        baseline: 'Current pre-launch baseline',
        target: pctMatch ? pctMatch[0] : 'Measurable improvement verified post-launch',
        timeframe: '30 days post-GA'
      });
      extractedValue.push(line);
      continue;
    }

    if (/(problem|pain|currently|manual|slow|broken|error|struggle|complaint|missing)/.test(lower)) {
      extractedProblems.push(line);
      continue;
    }

    if (/(urgent|asap|deadline|by q[1-4]|this week|next week|launch|due|renewal|compliance date)/.test(lower)) {
      extractedUrgency.push(line);
      if (/^(urgent|asap|deadline|timeline|due|launch|why now)\b/i.test(line)) {
        continue;
      }
    }

    // Functional requirement / capability detection
    if (
      /(must|shall|should|need|allow|enable|support|build|create|add|integrate|send|export|filter|track|dashboard|notify|validate|automate|user can|admin can|system)/.test(
        lower
      ) ||
      extractedFrs.length < 6
    ) {
      const cleanReq = line.replace(/^(req|fr|requirement|feature|must|should)\s*[:-]?\s*/i, '').trim();
      const shortTitle = cleanReq.length > 84 ? `${cleanReq.slice(0, 81).trim()}...` : cleanReq;
      extractedFrs.push({
        id: createId('fr'),
        code: formatCode('FR', extractedFrs.length),
        module: inferModule(cleanReq),
        title: shortTitle,
        description: cleanReq,
        priority: inferPriority(line),
        acceptanceCriteria: synthesizeAcceptanceCriteria(shortTitle, cleanReq),
        status: 'Proposed'
      });
      extractedInScope.push({
        id: createId('in'),
        item: shortTitle,
        rationale: 'Included in Day-1 launch scope.',
        phase: 'Phase 1 (Launch)'
      });
    }
  }

  // Merge extracted intelligence cleanly into document
  const isStructuredScreenSpec =
    /\|[^|]+\|/.test(trimmedNotes) && /(screen\s*1|screen\s*2|scope of change)/i.test(trimmedNotes);
  if (extractedProblems.length > 0) {
    doc.executiveSummary.problemStatement = extractedProblems.join(' ');
  } else if (!isStructuredScreenSpec) {
    doc.executiveSummary.problemStatement = `Teams need a clear, error-free, non-technical process for "${doc.metadata.title}" with transparent approvals, tracking, and full history.`;
  }

  if (extractedFrs.length > 0 && !(resolvedTemplateId === 'vendor-verification' && isStructuredScreenSpec)) {
    doc.functionalRequirements = extractedFrs.slice(0, 8);
    if (!isStructuredScreenSpec) {
      doc.executiveSummary.proposedSolution = `Introduce ${doc.metadata.title} so users can ${extractedFrs
        .slice(0, 3)
        .map((f) => f.title.toLowerCase())
        .join(', ')}${extractedFrs.length > 3 ? ` (along with ${extractedFrs.length - 3} supporting steps)` : ''}.`;
    }
  }

  if (extractedValue.length > 0) {
    doc.executiveSummary.businessValue = extractedValue.join(' ');
  }

  if (extractedUrgency.length > 0) {
    doc.executiveSummary.urgencyDriver = extractedUrgency.join(' ');
  }

  if (extractedKpis.length > 0) {
    doc.objectives = extractedKpis;
  }

  if (extractedInScope.length > 0) {
    doc.inScope = extractedInScope;
  }

  if (extractedOutScope.length > 0) {
    doc.outOfScope = extractedOutScope;
  }

  if (extractedRisks.length > 0) {
    doc.risks = extractedRisks;
  }

  if (extractedStakeholders.length > 0) {
    doc.stakeholders = [...doc.stakeholders.slice(0, 2), ...extractedStakeholders];
  }

  if (!doc.metadata.targetLaunchDate) {
    doc.metadata.targetLaunchDate = futureIsoDate(21);
  }

  const imageContext = doc.attachments.map((a) => `${a.name} ${a.notes}`).join(' ');
  const combinedBrief = `${trimmedNotes} ${imageContext}`.trim();
  doc.scenarios = synthesizePlainLanguageScenarios(
    doc.metadata.title,
    combinedBrief,
    doc.functionalRequirements,
    resolvedPersonas
  );
  doc.governanceRules = synthesizeGovernanceRules(
    doc.metadata.title,
    combinedBrief,
    resolvedPersonas
  );
  doc.suggestions = synthesizeMissedSuggestions(
    doc.metadata.title,
    combinedBrief,
    doc.functionalRequirements,
    resolvedPersonas
  );
  doc.screens = generateUiScreens(
    doc.metadata.title,
    combinedBrief,
    doc.functionalRequirements,
    doc.governanceRules,
    resolvedPersonas,
    doc.attachments,
    resolvedTheme
  );

  const deepArch = synthesizeDeepBrdArchitecture(
    doc.metadata.title,
    trimmedNotes,
    doc.functionalRequirements,
    resolvedTemplateId,
    resolvedPersonas,
    input.depth,
    resolvedTheme
  );
  doc.workflowEngineRule = deepArch.workflowEngineRule;
  doc.coreLogics = deepArch.coreLogics;
  doc.recommendedPreviewSections = deepArch.recommendedPreviewSections;
  doc.screenSpecs = deepArch.screenSpecs;
  doc.roleColumnLabels = deepArch.roleColumnLabels;
  doc.roleStatusMatrix = deepArch.roleStatusMatrix;
  doc.syncAndAuditRules = deepArch.syncAndAuditRules;
  doc.modifiedImprovements = deepArch.modifiedImprovements;

  doc.revisions = [
    {
      id: createId('rev'),
      version: doc.metadata.version,
      date: todayIsoDate(),
      author: doc.metadata.owner,
      summary: `Initial business requirements prepared for department review (${template.name}).`
    }
  ];

  return doc;
}
