import { describe, expect, it } from 'vitest';
import { detectBestTemplateId, generateUrgentBrd } from '../utils/urgentGenerator';

describe('Urgent BRD Generator', () => {
  it('auto-detects domain blueprints accurately from brief keywords', () => {
    expect(detectBestTemplateId('Sync ERP invoices via REST API webhook payload')).toBe('api-integration');
    expect(detectBestTemplateId('Build LLM copilot with RAG grounding and prompt evals')).toBe('ai-copilot');
    expect(detectBestTemplateId('Optimize mobile cart checkout and Apple Pay wallet conversion')).toBe('ecommerce-checkout');
    expect(detectBestTemplateId('Support iOS and Android offline push notification sync')).toBe('mobile-app');
    expect(detectBestTemplateId('Replace internal operations spreadsheet with backoffice console')).toBe('internal-ops');
    expect(detectBestTemplateId('Add B2B SaaS tenant RBAC approval portal')).toBe('saas-feature');
  });

  it('extracts title, owner, urgency, KPIs, FR priorities, out-of-scope, risks, and stakeholders from raw notes', () => {
    const notes = `
      Title: Instant Merchant Payouts
      Owner: Priya Sharma
      Urgent deadline: Must ship before Q4 settlement window.
      Problem: Merchants currently wait 5 business days for manual batch transfers.
      - System must validate merchant bank token before transfer.
      - Users must see eligible orders within 30 days of delivery.
      - Should send webhook and email notification on payout completion.
      - Could support scheduled weekly payout cadence in future.
      - Out of scope: International multi-currency FX conversion (Phase 2).
      - KPI: Reduce payout settlement time by 85% within 30 days.
      - Risk: Fraudulent bank account swap attack before payout run.
      Stakeholder: Finance Risk Lead
    `;

    const doc = generateUrgentBrd({
      notes,
      templateId: 'auto',
      depth: 'standard'
    });

    expect(doc.metadata.title).toBe('Instant Merchant Payouts');
    expect(doc.metadata.owner).toBe('Priya Sharma');
    expect(doc.metadata.status).toBe('Urgent');
    expect(doc.executiveSummary.problemStatement).toContain('5 business days');
    expect(doc.executiveSummary.urgencyDriver).toContain('Q4 settlement');

    expect(doc.functionalRequirements.length).toBeGreaterThanOrEqual(4);
    expect(doc.functionalRequirements[0].priority).toBe('Must Have');
    expect(doc.functionalRequirements[0].acceptanceCriteria).toContain('Given');
    expect(doc.functionalRequirements[1].title).toContain('30 days');
    expect(doc.functionalRequirements[2].priority).toBe('Should Have');
    expect(doc.functionalRequirements[3].priority).toBe('Could Have');

    expect(doc.outOfScope.some((o) => o.item.includes('International multi-currency'))).toBe(true);
    expect(doc.objectives.some((k) => k.target.includes('85%'))).toBe(true);
    expect(doc.risks.some((r) => r.description.includes('Fraudulent bank account'))).toBe(true);
    expect(doc.stakeholders.some((s) => s.name === 'Finance Risk Lead')).toBe(true);
  });

  it('configures express 1-pager section visibility vs standard depth', () => {
    const expressDoc = generateUrgentBrd({
      notes: 'Quick executive brief for SSO launch',
      templateId: 'saas-feature',
      depth: 'express'
    });
    expect(expressDoc.depth).toBe('express');
    expect(expressDoc.enabledSections.executiveSummary).toBe(true);
    expect(expressDoc.enabledSections.functionalRequirements).toBe(true);
    expect(expressDoc.enabledSections.personasFlows).toBe(false);
    expect(expressDoc.enabledSections.nonFunctionalRequirements).toBe(false);

    const standardDoc = generateUrgentBrd({
      notes: '',
      templateId: 'api-integration',
      depth: 'standard',
      title: 'Partner Sync API',
      owner: 'Sam',
      targetLaunchDate: '2026-12-30'
    });
    expect(standardDoc.metadata.title).toBe('Partner Sync API');
    expect(standardDoc.metadata.owner).toBe('Sam');
    expect(standardDoc.metadata.targetLaunchDate).toBe('2026-12-30');
    expect(standardDoc.enabledSections.nonFunctionalRequirements).toBe(true);
    expect(standardDoc.functionalRequirements.length).toBeGreaterThan(0);
  });

  it('handles unknown template IDs and very long unstructured notes safely', () => {
    const longText = Array.from({ length: 40 }, (_, i) => `Requirement ${i + 1}: Support bulk export #${i + 1}.`).join('\n');
    const doc = generateUrgentBrd({
      notes: longText,
      templateId: 'non-existent-template',
      depth: 'enterprise'
    });
    expect(doc.metadata.title.length).toBeGreaterThan(5);
    expect(doc.functionalRequirements.length).toBeGreaterThan(5);
  });
});
