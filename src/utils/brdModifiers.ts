import { STANDARD_NFR_PRESETS, enabledSectionsForDepth } from '../data/templates';
import { BrdDepth, BrdDocument, FunctionalRequirement } from '../types/brd';
import { cloneBrd, createId, formatCode, todayIsoDate } from './id';

export interface FindReplaceOptions {
  matchCase?: boolean;
  wholeWord?: boolean;
}

function buildSearchRegex(query: string, options: FindReplaceOptions, global = true): RegExp | null {
  if (!query) return null;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = options.wholeWord ? `\\b${escaped}\\b` : escaped;
  const flags = `${global ? 'g' : ''}${options.matchCase ? '' : 'i'}`;
  return new RegExp(pattern, flags);
}

function visitStrings(
  node: unknown,
  transform: (val: string) => string,
  skipKeys = new Set(['id', 'createdAt', 'updatedAt', 'templateId', 'depth'])
): unknown {
  if (typeof node === 'string') {
    return transform(node);
  }
  if (Array.isArray(node)) {
    return node.map((item) => visitStrings(item, transform, skipKeys));
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      if (skipKeys.has(key)) {
        out[key] = val;
      } else {
        out[key] = visitStrings(val, transform, skipKeys);
      }
    }
    return out;
  }
  return node;
}

export function countOccurrencesInBrd(
  doc: BrdDocument,
  query: string,
  options: FindReplaceOptions = {}
): number {
  const regex = buildSearchRegex(query, options, true);
  if (!regex) return 0;
  let total = 0;
  visitStrings(doc, (str) => {
    const matches = str.match(regex);
    if (matches) total += matches.length;
    return str;
  });
  return total;
}

export function replaceAllInBrd(
  doc: BrdDocument,
  query: string,
  replacement: string,
  options: FindReplaceOptions = {}
): { doc: BrdDocument; replacements: number } {
  const regex = buildSearchRegex(query, options, true);
  if (!regex) {
    return { doc, replacements: 0 };
  }
  let replacements = 0;
  const next = visitStrings(cloneBrd(doc), (str) => {
    const matches = str.match(regex);
    if (!matches) return str;
    replacements += matches.length;
    return str.replace(regex, () => replacement);
  }) as BrdDocument;

  if (replacements > 0) {
    next.updatedAt = new Date().toISOString();
    next.metadata.lastUpdated = todayIsoDate();
  }
  return { doc: next, replacements };
}

export function renumberRequirementCodes(doc: BrdDocument): BrdDocument {
  const next = cloneBrd(doc);
  next.functionalRequirements = next.functionalRequirements.map((fr, idx) => ({
    ...fr,
    code: formatCode('FR', idx)
  }));
  next.nonFunctionalRequirements = next.nonFunctionalRequirements.map((nfr, idx) => ({
    ...nfr,
    code: formatCode('NFR', idx)
  }));
  next.risks = next.risks.map((risk, idx) => ({
    ...risk,
    code: formatCode('RSK', idx)
  }));
  next.updatedAt = new Date().toISOString();
  return next;
}

export function generateGivenWhenThen(req: FunctionalRequirement): string {
  const title = req.title.trim() || 'this action';
  const desc = req.description.trim() || title;
  return `Given an authorized team member in ${req.module || 'the workspace'}, when they complete "${title}" (${desc}), then the screen checks the details, saves the update cleanly, and shows clear confirmation.`;
}

export function fillMissingAcceptanceCriteria(doc: BrdDocument): {
  doc: BrdDocument;
  updatedCount: number;
} {
  const next = cloneBrd(doc);
  let updatedCount = 0;
  next.functionalRequirements = next.functionalRequirements.map((fr) => {
    if (fr.acceptanceCriteria.trim().length > 0) return fr;
    updatedCount += 1;
    return {
      ...fr,
      acceptanceCriteria: generateGivenWhenThen(fr)
    };
  });
  if (updatedCount > 0) {
    next.updatedAt = new Date().toISOString();
  }
  return { doc: next, updatedCount };
}

export function injectStandardNfrs(doc: BrdDocument): { doc: BrdDocument; addedCount: number } {
  const next = cloneBrd(doc);
  const existingCategories = new Set(next.nonFunctionalRequirements.map((n) => n.category));
  let addedCount = 0;

  for (const preset of STANDARD_NFR_PRESETS) {
    if (!existingCategories.has(preset.category)) {
      next.nonFunctionalRequirements.push({
        id: createId('nfr'),
        code: formatCode('NFR', next.nonFunctionalRequirements.length),
        ...preset
      });
      addedCount += 1;
    }
  }

  if (addedCount > 0) {
    next.enabledSections.nonFunctionalRequirements = true;
    next.updatedAt = new Date().toISOString();
  }
  return { doc: next, addedCount };
}

export function moveScopeItem(
  doc: BrdDocument,
  id: string,
  direction: 'toOut' | 'toIn'
): BrdDocument {
  const next = cloneBrd(doc);
  if (direction === 'toOut') {
    const idx = next.inScope.findIndex((i) => i.id === id);
    if (idx >= 0) {
      const [item] = next.inScope.splice(idx, 1);
      next.outOfScope.push({
        ...item,
        phase: item.phase === 'Phase 1 (GA)' || item.phase === 'Phase 1' ? 'Phase 2 / Backlog' : item.phase
      });
    }
  } else {
    const idx = next.outOfScope.findIndex((i) => i.id === id);
    if (idx >= 0) {
      const [item] = next.outOfScope.splice(idx, 1);
      next.inScope.push({
        ...item,
        phase: item.phase === 'Out of Scope' || item.phase === 'Backlog' ? 'Phase 1' : item.phase
      });
    }
  }
  next.updatedAt = new Date().toISOString();
  return next;
}

export function demoteRequirementToOutOfScope(doc: BrdDocument, frId: string): BrdDocument {
  const next = cloneBrd(doc);
  const idx = next.functionalRequirements.findIndex((fr) => fr.id === frId);
  if (idx < 0) return doc;
  const [removed] = next.functionalRequirements.splice(idx, 1);
  next.outOfScope.push({
    id: createId('out'),
    item: `${removed.code}: ${removed.title || removed.description}`,
    rationale: 'Deferred from urgent release scope to protect target launch date.',
    phase: 'Phase 2 / Backlog'
  });
  next.enabledSections.scope = true;
  next.functionalRequirements = next.functionalRequirements.map((fr, i) => ({
    ...fr,
    code: formatCode('FR', i)
  }));
  next.updatedAt = new Date().toISOString();
  return next;
}

export function applyDepthPreset(doc: BrdDocument, depth: BrdDepth): BrdDocument {
  const next = cloneBrd(doc);
  next.depth = depth;
  next.enabledSections = enabledSectionsForDepth(depth);
  next.updatedAt = new Date().toISOString();
  return next;
}

export function bumpVersionString(version: string, kind: 'minor' | 'major' = 'minor'): string {
  const match = version.trim().match(/^(\d+)(?:\.(\d+))?/);
  if (!match) return kind === 'major' ? '2.0' : '1.1';
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  if (kind === 'major') return `${major + 1}.0`;
  return `${major}.${minor + 1}`;
}
