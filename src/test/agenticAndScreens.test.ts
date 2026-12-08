import { describe, expect, it } from 'vitest';
import { enabledSectionsForDepth, getTemplateById } from '../data/templates';
import {
  applySuggestionToBrd,
  detectActivePersonas,
  synthesizeGovernanceRules,
  synthesizeMissedSuggestions,
  synthesizePlainLanguageScenarios
} from '../utils/agenticEngine';
import { exportScreensToStandaloneHtml, generateUiScreens } from '../utils/screenGenerator';
import { generateUrgentBrd } from '../utils/urgentGenerator';

describe('Multi-Persona Agentic Engine, 3 BRD Modes & UI/UX Screen Designer', () => {
  it('supports One-Pager, Main-Content-Only, and Full BRD modes accurately', () => {
    const onePager = enabledSectionsForDepth('one-pager');
    expect(onePager.executiveSummary).toBe(true);
    expect(onePager.functionalRequirements).toBe(true);
    expect(onePager.screens).toBe(true);
    expect(onePager.governance).toBe(false);

    const mainOnly = enabledSectionsForDepth('main-only');
    expect(mainOnly.executiveSummary).toBe(true);
    expect(mainOnly.functionalRequirements).toBe(true);
    expect(mainOnly.scenarios).toBe(true);
    expect(mainOnly.governance).toBe(true);
    expect(mainOnly.screens).toBe(true);
    // Fluff / ceremonial sections excluded in Main Content Only
    expect(mainOnly.objectives).toBe(false);
    expect(mainOnly.stakeholders).toBe(false);
    expect(mainOnly.personasFlows).toBe(false);
    expect(mainOnly.approvals).toBe(false);
    expect(mainOnly.timeline).toBe(false);

    const full = enabledSectionsForDepth('full');
    expect(full.objectives).toBe(true);
    expect(full.approvals).toBe(true);
    expect(full.screens).toBe(true);
  });

  it('auto-activates Credit, Policy, Ops, and Compliance roles from short brief and generates plain-language outputs', () => {
    const brief = 'Instant BNPL credit limit approval with KYC check and maker-checker exceptions';
    const roles = detectActivePersonas(brief);
    expect(roles).toEqual(
      expect.arrayContaining(['product', 'uiux', 'policy', 'credit', 'compliance'])
    );

    const doc = generateUrgentBrd({
      notes: brief,
      templateId: 'auto',
      depth: 'main-only'
    });

    expect(doc.templateId).toBe('credit-lending');
    expect(doc.depth).toBe('main-only');
    expect(doc.scenarios.length).toBeGreaterThanOrEqual(6);
    expect(doc.scenarios.some((s) => s.title.includes('💳'))).toBe(true);
    expect(doc.governanceRules.some((g) => g.role === 'credit')).toBe(true);
    expect(doc.governanceRules.some((g) => g.role === 'compliance')).toBe(true);
    expect(doc.screens.length).toBe(4);
    expect(doc.suggestions.length).toBeGreaterThan(0);
  });

  it('applies missed-scenario suggestions directly to BRD and generates interactive UI/UX screens + HTML', () => {
    const base = getTemplateById('blank').build({ title: 'Vendor Payout Portal' });
    const scenarios = synthesizePlainLanguageScenarios(
      base.metadata.title,
      'Simple vendor payout approval',
      base.functionalRequirements,
      ['product', 'uiux', 'ops', 'policy', 'credit', 'compliance']
    );
    expect(scenarios.length).toBeGreaterThanOrEqual(7);

    const rules = synthesizeGovernanceRules(base.metadata.title, 'Vendor payout', [
      'ops',
      'policy',
      'compliance'
    ]);
    expect(rules.length).toBeGreaterThanOrEqual(3);

    const suggestions = synthesizeMissedSuggestions(
      base.metadata.title,
      'Vendor payout',
      base.functionalRequirements,
      ['product', 'uiux', 'ops', 'policy', 'credit', 'compliance']
    );
    base.suggestions = suggestions;
    const beforeFrs = base.functionalRequirements.length;
    const frSug = suggestions.find((s) => s.targetKind === 'fr');
    expect(frSug).toBeDefined();

    const { doc: appliedDoc, appliedSuggestion } = applySuggestionToBrd(base, frSug!.id);
    expect(appliedSuggestion?.applied).toBe(true);
    expect(appliedDoc.functionalRequirements.length).toBe(beforeFrs + 1);

    const screens = generateUiScreens(
      appliedDoc.metadata.title,
      'Credit vendor payout',
      appliedDoc.functionalRequirements,
      appliedDoc.governanceRules,
      ['product', 'uiux', 'credit', 'compliance']
    );
    expect(screens.some((s) => s.screenType === 'form')).toBe(true);
    expect(screens.some((s) => s.screenType === 'review')).toBe(true);

    appliedDoc.screens = screens;
    const html = exportScreensToStandaloneHtml(appliedDoc);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('SCR-01');
  });
});
