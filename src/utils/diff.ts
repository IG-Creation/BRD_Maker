import { BrdDocument } from '../types/brd';

export interface DiffChange {
  area: string;
  kind: 'added' | 'removed' | 'modified';
  summary: string;
}

function compareNamedArray<T extends { id: string }>(
  area: string,
  prev: T[],
  curr: T[],
  describe: (item: T) => string,
  matchKey?: (item: T) => string
): DiffChange[] {
  const changes: DiffChange[] = [];
  const getKey = matchKey ?? ((item: T) => item.id);

  const prevMap = new Map<string, T>();
  for (const item of prev) prevMap.set(getKey(item), item);

  const currMap = new Map<string, T>();
  for (const item of curr) currMap.set(getKey(item), item);

  for (const [key, item] of currMap.entries()) {
    const oldItem = prevMap.get(key);
    if (!oldItem) {
      changes.push({ area, kind: 'added', summary: `Added: ${describe(item)}` });
    } else if (JSON.stringify(oldItem) !== JSON.stringify(item)) {
      changes.push({ area, kind: 'modified', summary: `Updated: ${describe(item)}` });
    }
  }

  for (const [key, item] of prevMap.entries()) {
    if (!currMap.has(key)) {
      changes.push({ area, kind: 'removed', summary: `Removed: ${describe(item)}` });
    }
  }

  return changes;
}

export function compareBrdDocuments(prev: BrdDocument, curr: BrdDocument): DiffChange[] {
  const changes: DiffChange[] = [];

  const metaFields: Array<[keyof BrdDocument['metadata'], string]> = [
    ['title', 'Document Title'],
    ['projectName', 'Project Name'],
    ['version', 'Version'],
    ['status', 'Status'],
    ['owner', 'Owner'],
    ['department', 'Department'],
    ['targetLaunchDate', 'Target Launch Date']
  ];

  for (const [field, label] of metaFields) {
    if (prev.metadata[field] !== curr.metadata[field]) {
      changes.push({
        area: 'Metadata',
        kind: 'modified',
        summary: `${label}: "${String(prev.metadata[field])}" -> "${String(curr.metadata[field])}"`
      });
    }
  }

  const execFields: Array<[keyof BrdDocument['executiveSummary'], string]> = [
    ['problemStatement', 'Problem Statement'],
    ['proposedSolution', 'Proposed Solution'],
    ['businessValue', 'Business Value'],
    ['urgencyDriver', 'Urgency Driver']
  ];

  for (const [field, label] of execFields) {
    if (prev.executiveSummary[field] !== curr.executiveSummary[field]) {
      changes.push({
        area: 'Executive Summary',
        kind: 'modified',
        summary: `${label} updated`
      });
    }
  }

  changes.push(
    ...compareNamedArray(
      'Objectives & KPIs',
      prev.objectives,
      curr.objectives,
      (o) => o.objective || o.kpiMetric || 'Objective'
    )
  );
  changes.push(
    ...compareNamedArray(
      'Stakeholders',
      prev.stakeholders,
      curr.stakeholders,
      (s) => `${s.name || 'Unnamed'} (${s.raci})`
    )
  );
  changes.push(
    ...compareNamedArray('In-Scope', prev.inScope, curr.inScope, (i) => i.item || 'Scope item')
  );
  changes.push(
    ...compareNamedArray('Out-of-Scope', prev.outOfScope, curr.outOfScope, (i) => i.item || 'Excluded item')
  );
  changes.push(
    ...compareNamedArray(
      'Personas & Flows',
      prev.personasFlows,
      curr.personasFlows,
      (p) => p.personaName || 'Persona'
    )
  );
  changes.push(
    ...compareNamedArray(
      'Functional Requirements',
      prev.functionalRequirements,
      curr.functionalRequirements,
      (fr) => `${fr.code}: ${fr.title || 'Untitled requirement'}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Non-Functional Requirements',
      prev.nonFunctionalRequirements,
      curr.nonFunctionalRequirements,
      (nfr) => `${nfr.code} (${nfr.category})`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Assumptions & Dependencies',
      prev.assumptionsDependencies,
      curr.assumptionsDependencies,
      (d) => `${d.kind}: ${d.description.slice(0, 60)}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Scenarios & Edge Cases',
      prev.scenarios,
      curr.scenarios,
      (s) => `${s.code}: ${s.title}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Governance Rules',
      prev.governanceRules,
      curr.governanceRules,
      (g) => `${g.role}: ${g.ruleTitle}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'UI/UX Screens',
      prev.screens,
      curr.screens,
      (scr) => `${scr.code}: ${scr.name}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Risks',
      prev.risks,
      curr.risks,
      (r) => `${r.code}: ${r.description.slice(0, 60)}`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Timeline',
      prev.timeline,
      curr.timeline,
      (m) => `${m.phase} (${m.targetDate || 'TBD'})`
    )
  );
  changes.push(
    ...compareNamedArray(
      'Approvals',
      prev.approvals,
      curr.approvals,
      (a) => `${a.approver} (${a.status})`
    )
  );

  return changes;
}
