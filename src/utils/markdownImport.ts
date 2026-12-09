import { DEFAULT_SECTION_ORDER, enabledSectionsForDepth, getTemplateById } from '../data/templates';
import {
  BrdDocument,
  BusinessObjective,
  FunctionalRequirement,
  MoscowPriority,
  NfrCategory,
  NonFunctionalRequirement,
  RaciRole,
  RequirementStatus,
  RiskItem,
  RiskLevel,
  ScopeItem,
  Stakeholder,
  TimelineMilestone
} from '../types/brd';
import { createId, formatCode, todayIsoDate } from './id';
import { generateUrgentBrd } from './urgentGenerator';

function parseTableRows(lines: string[]): string[][] {
  const rows: string[][] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    // Skip separator row like | --- | --- |
    if (/^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(trimmed)) continue;
    const cells = trimmed
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.replace(/\\\|/g, '|').trim());
    rows.push(cells);
  }
  return rows;
}

function normalizePriority(val: string): MoscowPriority {
  const lower = val.toLowerCase();
  if (lower.includes('should')) return 'Should Have';
  if (lower.includes('could')) return 'Could Have';
  if (lower.includes('won')) return "Won't Have";
  return 'Must Have';
}

function normalizeStatus(val: string): RequirementStatus {
  const lower = val.toLowerCase();
  if (lower.includes('approv')) return 'Approved';
  if (lower.includes('progress')) return 'In Progress';
  if (lower.includes('verif')) return 'Verified';
  if (lower.includes('defer')) return 'Deferred';
  return 'Proposed';
}

function normalizeRaci(val: string): RaciRole {
  const lower = val.toLowerCase();
  if (lower.startsWith('a')) return 'Accountable';
  if (lower.startsWith('c')) return 'Consulted';
  if (lower.startsWith('i')) return 'Informed';
  return 'Responsible';
}

function normalizeRiskLevel(val: string): RiskLevel {
  const lower = val.toLowerCase();
  if (lower.includes('high')) return 'High';
  if (lower.includes('low')) return 'Low';
  return 'Medium';
}

function normalizeNfrCategory(val: string): NfrCategory {
  const lower = val.toLowerCase();
  if (lower.includes('sec')) return 'Security';
  if (lower.includes('scal')) return 'Scalability';
  if (lower.includes('avail')) return 'Availability';
  if (lower.includes('access')) return 'Accessibility';
  if (lower.includes('comp')) return 'Compliance';
  if (lower.includes('obs')) return 'Observability';
  return 'Performance';
}

export function isValidBrdJson(candidate: unknown): candidate is BrdDocument {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<BrdDocument>;
  return (
    typeof obj.metadata === 'object' &&
    obj.metadata !== null &&
    typeof obj.metadata.title === 'string' &&
    typeof obj.executiveSummary === 'object' &&
    Array.isArray(obj.functionalRequirements)
  );
}

export function hydrateBrdDocument(raw: Partial<BrdDocument>): BrdDocument {
  const base = getTemplateById('blank').build();
  const mergedOrder =
    Array.isArray(raw.sectionOrder) && raw.sectionOrder.length > 0
      ? [
          ...raw.sectionOrder,
          ...DEFAULT_SECTION_ORDER.filter((id) => !raw.sectionOrder!.includes(id))
        ]
      : [...DEFAULT_SECTION_ORDER];

  return {
    ...base,
    ...raw,
    id: raw.id || createId('brd'),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    depth: raw.depth || 'full',
    activePersonas:
      Array.isArray(raw.activePersonas) && raw.activePersonas.length > 0
        ? raw.activePersonas
        : base.activePersonas,
    sectionOrder: mergedOrder,
    enabledSections: {
      ...enabledSectionsForDepth(raw.depth || 'full'),
      ...(raw.enabledSections || {})
    },
    metadata: {
      ...base.metadata,
      ...(raw.metadata || {}),
      lastUpdated: todayIsoDate(),
      tags: Array.isArray(raw.metadata?.tags) ? raw.metadata.tags : base.metadata.tags
    },
    executiveSummary: {
      ...base.executiveSummary,
      ...(raw.executiveSummary || {})
    },
    objectives: Array.isArray(raw.objectives) ? raw.objectives : [],
    stakeholders: Array.isArray(raw.stakeholders) ? raw.stakeholders : [],
    inScope: Array.isArray(raw.inScope) ? raw.inScope : [],
    outOfScope: Array.isArray(raw.outOfScope) ? raw.outOfScope : [],
    personasFlows: Array.isArray(raw.personasFlows) ? raw.personasFlows : [],
    functionalRequirements: Array.isArray(raw.functionalRequirements) ? raw.functionalRequirements : [],
    scenarios: Array.isArray(raw.scenarios) ? raw.scenarios : base.scenarios,
    governanceRules: Array.isArray(raw.governanceRules) ? raw.governanceRules : base.governanceRules,
    screens: Array.isArray(raw.screens) ? raw.screens : base.screens,
    suggestions: Array.isArray(raw.suggestions) ? raw.suggestions : base.suggestions,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    nonFunctionalRequirements: Array.isArray(raw.nonFunctionalRequirements)
      ? raw.nonFunctionalRequirements
      : [],
    assumptionsDependencies: Array.isArray(raw.assumptionsDependencies)
      ? raw.assumptionsDependencies
      : [],
    risks: Array.isArray(raw.risks) ? raw.risks : [],
    timeline: Array.isArray(raw.timeline) ? raw.timeline : [],
    approvals: Array.isArray(raw.approvals) ? raw.approvals : [],
    revisions: Array.isArray(raw.revisions) && raw.revisions.length > 0 ? raw.revisions : base.revisions,
    workflowEngineRule: raw.workflowEngineRule ?? base.workflowEngineRule,
    coreLogics: Array.isArray(raw.coreLogics) ? raw.coreLogics : base.coreLogics ?? [],
    recommendedPreviewSections: Array.isArray(raw.recommendedPreviewSections)
      ? raw.recommendedPreviewSections
      : base.recommendedPreviewSections ?? ['executiveSummary', 'scope', 'functionalRequirements'],
    screenSpecs: Array.isArray(raw.screenSpecs) ? raw.screenSpecs : base.screenSpecs,
    roleColumnLabels: raw.roleColumnLabels ?? base.roleColumnLabels,
    roleStatusMatrix: Array.isArray(raw.roleStatusMatrix) ? raw.roleStatusMatrix : base.roleStatusMatrix,
    syncAndAuditRules: Array.isArray(raw.syncAndAuditRules) ? raw.syncAndAuditRules : base.syncAndAuditRules,
    modifiedImprovements: Array.isArray(raw.modifiedImprovements)
      ? raw.modifiedImprovements
      : base.modifiedImprovements
  };
}

export function importBrdFromText(rawText: string): {
  doc: BrdDocument;
  sourceFormat: 'json' | 'markdown' | 'notes';
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Cannot import empty content.');
  }

  // 1. Try JSON first
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (isValidBrdJson(parsed)) {
        return {
          doc: hydrateBrdDocument({
            ...parsed,
            id: createId('brd')
          }),
          sourceFormat: 'json'
        };
      }
    } catch {
      // Fall through to markdown/notes parsing
    }
  }

  // 2. Check if structured Markdown with headings (`#` / `##`)
  const hasMarkdownSections = /^##\s+/m.test(trimmed);
  if (!hasMarkdownSections) {
    const generated = generateUrgentBrd({
      notes: trimmed,
      templateId: 'auto',
      depth: 'standard'
    });
    return { doc: generated, sourceFormat: 'notes' };
  }

  const doc = getTemplateById('blank').build();
  doc.objectives = [];
  doc.stakeholders = [];
  doc.functionalRequirements = [];

  const lines = trimmed.split(/\r?\n/);
  const h1 = lines.find((l) => /^#\s+/.test(l));
  if (h1) {
    doc.metadata.title = h1.replace(/^#\s+/, '').trim();
  }

  // Group lines by ## heading
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let currentHeading = '';
  let buffer: string[] = [];

  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      if (currentHeading || buffer.length > 0) {
        sections.push({ heading: currentHeading, lines: buffer });
      }
      currentHeading = line.replace(/^##\s+/, '').trim();
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  if (currentHeading || buffer.length > 0) {
    sections.push({ heading: currentHeading, lines: buffer });
  }

  for (const sec of sections) {
    const h = sec.heading.toLowerCase();
    const rows = parseTableRows(sec.lines);

    if (h.includes('metadata') || h.includes('document control')) {
      for (const row of rows.slice(1)) {
        const key = (row[0] || '').toLowerCase();
        const val = row[1] || '';
        if (key.includes('document id')) doc.metadata.docCode = val;
        else if (key.includes('project')) doc.metadata.projectName = val;
        else if (key.includes('version')) doc.metadata.version = val;
        else if (key.includes('status') && (val === 'Draft' || val === 'In Review' || val === 'Approved' || val === 'Urgent')) {
          doc.metadata.status = val;
        } else if (key.includes('owner')) doc.metadata.owner = val;
        else if (key.includes('department')) doc.metadata.department = val;
        else if (key.includes('launch')) doc.metadata.targetLaunchDate = val === 'TBD' ? '' : val;
        else if (key.includes('tags')) {
          doc.metadata.tags = val
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
        }
      }
    } else if (h.includes('executive summary')) {
      for (const line of sec.lines) {
        const cleaned = line.trim();
        if (/^\*\*Problem Statement:\*\*/i.test(cleaned)) {
          doc.executiveSummary.problemStatement = cleaned.replace(/^\*\*Problem Statement:\*\*\s*/i, '');
        } else if (/^\*\*Proposed Solution:\*\*/i.test(cleaned)) {
          doc.executiveSummary.proposedSolution = cleaned.replace(/^\*\*Proposed Solution:\*\*\s*/i, '');
        } else if (/^\*\*Business Value:\*\*/i.test(cleaned)) {
          doc.executiveSummary.businessValue = cleaned.replace(/^\*\*Business Value:\*\*\s*/i, '');
        } else if (/^\*\*Urgency Driver:\*\*/i.test(cleaned)) {
          doc.executiveSummary.urgencyDriver = cleaned.replace(/^\*\*Urgency Driver:\*\*\s*/i, '');
        }
      }
    } else if (h.includes('objective') || h.includes('kpi')) {
      const items: BusinessObjective[] = rows.slice(1).map((r) => ({
        id: createId('obj'),
        objective: r[0] || '',
        kpiMetric: r[1] || '',
        baseline: r[2] || '',
        target: r[3] || '',
        timeframe: r[4] || ''
      }));
      doc.objectives.push(...items.filter((i) => i.objective || i.kpiMetric));
    } else if (h.includes('stakeholder')) {
      const items: Stakeholder[] = rows.slice(1).map((r) => ({
        id: createId('stk'),
        name: r[0] || '',
        role: r[1] || '',
        department: r[2] || '',
        raci: normalizeRaci(r[3] || 'R'),
        signOffStatus:
          r[4] === 'Approved' || r[4] === 'Changes Requested' ? r[4] : 'Pending'
      }));
      doc.stakeholders.push(...items.filter((i) => i.name));
    } else if (h.includes('scope')) {
      let target: 'in' | 'out' = 'in';
      for (const line of sec.lines) {
        const lower = line.toLowerCase();
        if (lower.includes('out-of-scope') || lower.includes('out of scope')) {
          target = 'out';
          continue;
        }
        if (lower.includes('in-scope') || lower.includes('in scope')) {
          target = 'in';
          continue;
        }
        if (/^\s*[-*]\s+/.test(line) && !line.includes('_None specified')) {
          const text = line.replace(/^\s*[-*]\s+/, '').replace(/\*\*/g, '').trim();
          const [mainPart, rationalePart] = text.split(' — ');
          const entry: ScopeItem = {
            id: createId(target),
            item: mainPart.replace(/\s*\([^)]*\)\s*$/, '').trim(),
            rationale: rationalePart?.trim() || '',
            phase: target === 'in' ? 'Phase 1' : 'Phase 2'
          };
          if (target === 'in') doc.inScope.push(entry);
          else doc.outOfScope.push(entry);
        }
      }
    } else if (h.includes('functional requirement') && !h.includes('non-functional')) {
      const items: FunctionalRequirement[] = rows.slice(1).map((r, idx) => ({
        id: createId('fr'),
        code: r[0] || formatCode('FR', idx),
        module: r[1] || 'Core',
        title: r[2] || '',
        description: r[3] || '',
        priority: normalizePriority(r[4] || ''),
        acceptanceCriteria: r[5] || '',
        status: normalizeStatus(r[6] || '')
      }));
      doc.functionalRequirements.push(...items.filter((i) => i.title || i.description));
    } else if (h.includes('non-functional')) {
      const items: NonFunctionalRequirement[] = rows.slice(1).map((r, idx) => ({
        id: createId('nfr'),
        code: r[0] || formatCode('NFR', idx),
        category: normalizeNfrCategory(r[1] || ''),
        requirement: r[2] || '',
        targetMetric: r[3] || '',
        priority: normalizePriority(r[4] || '')
      }));
      doc.nonFunctionalRequirements.push(...items.filter((i) => i.requirement));
    } else if (h.includes('risk')) {
      const items: RiskItem[] = rows.slice(1).map((r, idx) => ({
        id: createId('rsk'),
        code: r[0] || formatCode('RSK', idx),
        description: r[1] || '',
        likelihood: normalizeRiskLevel(r[2] || ''),
        impact: normalizeRiskLevel(r[3] || ''),
        mitigation: r[4] || '',
        owner: r[5] || doc.metadata.owner
      }));
      doc.risks.push(...items.filter((i) => i.description));
    } else if (h.includes('timeline') || h.includes('milestone')) {
      const items: TimelineMilestone[] = rows.slice(1).map((r) => ({
        id: createId('ms'),
        phase: r[0] || '',
        deliverable: r[1] || '',
        targetDate: r[2] || '',
        owner: r[3] || '',
        status:
          r[4] === 'In Progress' || r[4] === 'Completed' || r[4] === 'At Risk'
            ? r[4]
            : 'Not Started'
      }));
      doc.timeline.push(...items.filter((i) => i.phase || i.deliverable));
    }
  }

  return { doc: hydrateBrdDocument(doc), sourceFormat: 'markdown' };
}
