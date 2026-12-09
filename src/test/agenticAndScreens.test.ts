import { describe, expect, it } from 'vitest';
import { BRD_TEMPLATES, enabledSectionsForDepth, getTemplateById } from '../data/templates';
import { buildDepartmentQuickChecks } from '../utils/departmentGuide';
import { exportBrdToDocxBytes } from '../utils/docxExport';
import { exportBrdToMarkdown } from '../utils/markdownExport';
import {
  applySuggestionToBrd,
  detectActivePersonas,
  synthesizeGovernanceRules,
  synthesizeMissedSuggestions,
  synthesizePlainLanguageScenarios
} from '../utils/agenticEngine';
import { analyzeUploadedReferenceImage } from '../utils/imageAnalyzer';
import {
  exportScreenToReactTsx,
  exportScreensToStandaloneHtml,
  generateUiScreens
} from '../utils/screenGenerator';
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
    expect(doc.screens.length).toBe(5);
    expect(doc.suggestions.length).toBeGreaterThan(0);
  });

  it('analyzes uploaded screen image for UI inspiration while keeping attachments hidden from BRD unless requested', async () => {
    const attachment = {
      id: 'img_test',
      name: 'mobile-checkout-ref.png',
      mimeType: 'image/png',
      originalBytes: 1024,
      compressedBytes: 320,
      savingsPct: 68.8,
      sha256: 'abc123',
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      purpose: 'screen-inspiration' as const,
      notes: 'Clean mobile checkout reference'
    };

    const theme = await analyzeUploadedReferenceImage(attachment, 'mobile payment');
    expect(theme.inspiredByAttachmentName).toBe('mobile-checkout-ref.png');
    expect(theme.layoutArchetype).toBe('mobile-first');

    const doc = generateUrgentBrd({
      notes: 'Quick mobile checkout',
      templateId: 'auto',
      depth: 'full',
      attachments: [attachment],
      screenTheme: theme,
      includeAttachmentsInBrd: false
    });
    expect(doc.enabledSections.attachments).toBe(false);
    expect(doc.screenTheme?.inspiredByAttachmentName).toBe('mobile-checkout-ref.png');
    expect(doc.screens[0].businessRules.some((r) => r.includes('mobile-checkout-ref.png'))).toBe(true);
    expect(exportScreenToReactTsx(doc.screens[0], doc)).toContain('export function');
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

  it('writes human-friendly, non-technical BRDs with Department Quick-Checks ready for multi-team approval', async () => {
    const jargonPattern = /\b(p95|OWASP|HMAC-SHA256|idempotency|AES-256|TLS 1\.3|WCAG|SCIM|TTFT|Agentic|Generated by BRD Maker)\b/i;

    for (const tpl of BRD_TEMPLATES) {
      const built = tpl.build();
      const md = exportBrdToMarkdown(built);
      expect(md).toContain('🤝 Department Quick-Check (Before Sign-Off)');
      expect(md).not.toMatch(jargonPattern);
    }

    const creditDoc = generateUrgentBrd({
      notes: 'Instant BNPL credit limit approval with KYC check and two-person approval',
      templateId: 'auto',
      depth: 'main-only'
    });

    const checks = buildDepartmentQuickChecks(creditDoc);
    expect(checks.map((c) => c.department)).toEqual(
      expect.arrayContaining([
        'Product & Design',
        'Operations Team',
        'Policy & Credit Head',
        'Compliance & Legal'
      ])
    );

    const creditMd = exportBrdToMarkdown(creditDoc);
    expect(creditMd).toContain('Policy & Credit Head');
    expect(creditMd).not.toMatch(jargonPattern);

    const docxBytes = await exportBrdToDocxBytes(creditDoc);
    expect(docxBytes.byteLength).toBeGreaterThan(2000);
  });
});
