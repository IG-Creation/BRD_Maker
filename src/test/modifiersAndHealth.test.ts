import { describe, expect, it } from 'vitest';
import { getTemplateById } from '../data/templates';
import { evaluateBrdHealth } from '../utils/brdHealth';
import {
  applyDepthPreset,
  bumpVersionString,
  countOccurrencesInBrd,
  demoteRequirementToOutOfScope,
  fillMissingAcceptanceCriteria,
  injectStandardNfrs,
  moveScopeItem,
  renumberRequirementCodes,
  replaceAllInBrd
} from '../utils/brdModifiers';

describe('BRD Modifiers & Health Scorer', () => {
  it('finds and replaces text across all sections with case and whole-word options', () => {
    const doc = getTemplateById('saas-feature').build({
      title: 'Acme Approval Portal',
      projectName: 'Acme Suite'
    });

    const insensitiveCount = countOccurrencesInBrd(doc, 'acme');
    expect(insensitiveCount).toBeGreaterThanOrEqual(2);

    const caseSensitiveZero = countOccurrencesInBrd(doc, 'acme', { matchCase: true });
    expect(caseSensitiveZero).toBe(0);

    const { doc: updated, replacements } = replaceAllInBrd(doc, 'Acme', 'Nova', {
      matchCase: true,
      wholeWord: true
    });
    expect(replacements).toBe(insensitiveCount);
    expect(updated.metadata.title).toBe('Nova Approval Portal');
    expect(updated.metadata.projectName).toBe('Nova Suite');
    // Original doc remains untouched
    expect(doc.metadata.title).toBe('Acme Approval Portal');
  });

  it('renumbers FR, NFR, and Risk codes sequentially', () => {
    const doc = getTemplateById('saas-feature').build();
    doc.functionalRequirements[0].code = 'FR-999';
    doc.functionalRequirements[1].code = 'FR-42';
    doc.risks[0].code = 'RSK-77';

    const renumbered = renumberRequirementCodes(doc);
    expect(renumbered.functionalRequirements[0].code).toBe('FR-001');
    expect(renumbered.functionalRequirements[1].code).toBe('FR-002');
    expect(renumbered.risks[0].code).toBe('RSK-001');
  });

  it('fills only missing acceptance criteria and preserves existing ones', () => {
    const doc = getTemplateById('saas-feature').build();
    const originalAc = doc.functionalRequirements[0].acceptanceCriteria;
    doc.functionalRequirements[1].acceptanceCriteria = '';

    const { doc: updated, updatedCount } = fillMissingAcceptanceCriteria(doc);
    expect(updatedCount).toBe(1);
    expect(updated.functionalRequirements[0].acceptanceCriteria).toBe(originalAc);
    expect(updated.functionalRequirements[1].acceptanceCriteria).toContain('Given');
  });

  it('injects missing standard NFRs without duplicating existing categories', () => {
    const doc = getTemplateById('saas-feature').build(); // already has Performance & Security
    const beforeCount = doc.nonFunctionalRequirements.length;
    const { doc: updated, addedCount } = injectStandardNfrs(doc);
    expect(addedCount).toBe(4); // Availability, Accessibility, Observability, Compliance
    expect(updated.nonFunctionalRequirements.length).toBe(beforeCount + 4);

    // Second run adds 0
    const second = injectStandardNfrs(updated);
    expect(second.addedCount).toBe(0);
  });

  it('moves scope items between In-Scope and Out-of-Scope and demotes FRs cleanly', () => {
    const doc = getTemplateById('saas-feature').build();
    const firstInId = doc.inScope[0].id;
    const initialIn = doc.inScope.length;
    const initialOut = doc.outOfScope.length;

    const movedOut = moveScopeItem(doc, firstInId, 'toOut');
    expect(movedOut.inScope.length).toBe(initialIn - 1);
    expect(movedOut.outOfScope.length).toBe(initialOut + 1);

    const movedBack = moveScopeItem(movedOut, firstInId, 'toIn');
    expect(movedBack.inScope.length).toBe(initialIn);
    expect(movedBack.outOfScope.length).toBe(initialOut);

    const frToCut = movedBack.functionalRequirements[1].id;
    const demoted = demoteRequirementToOutOfScope(movedBack, frToCut);
    expect(demoted.functionalRequirements.length).toBe(movedBack.functionalRequirements.length - 1);
    expect(demoted.outOfScope.length).toBe(movedBack.outOfScope.length + 1);
    expect(demoted.functionalRequirements[1].code).toBe('FR-002');
  });

  it('bumps version strings and switches depth presets', () => {
    expect(bumpVersionString('1.0', 'minor')).toBe('1.1');
    expect(bumpVersionString('1.9', 'minor')).toBe('1.10');
    expect(bumpVersionString('1.9', 'major')).toBe('2.0');
    expect(bumpVersionString('custom', 'minor')).toBe('1.1');

    const doc = getTemplateById('saas-feature').build();
    const express = applyDepthPreset(doc, 'express');
    expect(express.depth).toBe('express');
    expect(express.enabledSections.personasFlows).toBe(false);
    expect(express.enabledSections.functionalRequirements).toBe(true);
  });

  it('scores complete SaaS template as 100% Ready and catches gaps on blank/incomplete BRDs', () => {
    const complete = getTemplateById('saas-feature').build();
    const completeReport = evaluateBrdHealth(complete);
    expect(completeReport.score).toBe(100);
    expect(completeReport.grade).toBe('Ready');
    expect(completeReport.issues).toHaveLength(0);

    const blank = getTemplateById('blank').build();
    const blankReport = evaluateBrdHealth(blank);
    expect(blankReport.score).toBeLessThan(40);
    expect(blankReport.grade).toBe('Draft Early');
    expect(blankReport.issues.some((i) => i.severity === 'critical')).toBe(true);
  });
});
