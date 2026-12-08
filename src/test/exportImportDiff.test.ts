import { beforeEach, describe, expect, it } from 'vitest';
import { getTemplateById } from '../data/templates';
import { compareBrdDocuments } from '../utils/diff';
import { exportBrdToDocxBytes } from '../utils/docxExport';
import {
  exportBrdToJiraWiki,
  exportBrdToMarkdown,
  exportBrdToSlackSummary
} from '../utils/markdownExport';
import { importBrdFromText } from '../utils/markdownImport';
import { cloneBrd } from '../utils/id';
import {
  loadActiveDocId,
  loadAiSettings,
  loadAllSnapshots,
  loadStoredDocuments,
  loadTheme,
  saveActiveDocId,
  saveAiSettings,
  saveAllSnapshots,
  saveStoredDocuments,
  saveTheme
} from '../utils/storage';

describe('Exports, Imports, Diff Engine, and Storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('performs full Markdown export and import round-trip fidelity', () => {
    const original = getTemplateById('saas-feature').build({
      title: 'Roundtrip Enterprise Billing BRD',
      owner: 'Elena Vance'
    });
    const md = exportBrdToMarkdown(original);

    expect(md).toContain('# Roundtrip Enterprise Billing BRD');
    expect(md).toContain('| FR-001 |');
    expect(md).toContain('### In-Scope');

    const { doc: reimported, sourceFormat } = importBrdFromText(md);
    expect(sourceFormat).toBe('markdown');
    expect(reimported.metadata.title).toBe('Roundtrip Enterprise Billing BRD');
    expect(reimported.metadata.owner).toBe('Elena Vance');
    expect(reimported.functionalRequirements.length).toBe(original.functionalRequirements.length);
    expect(reimported.objectives.length).toBe(original.objectives.length);
    expect(reimported.inScope.length).toBe(original.inScope.length);
    expect(reimported.outOfScope.length).toBe(original.outOfScope.length);
    expect(reimported.risks.length).toBe(original.risks.length);
  });

  it('imports JSON backups and raw plain-text notes cleanly, and rejects empty text', () => {
    const original = getTemplateById('api-integration').build();
    const jsonImport = importBrdFromText(JSON.stringify(original));
    expect(jsonImport.sourceFormat).toBe('json');
    expect(jsonImport.doc.metadata.title).toBe(original.metadata.title);
    expect(jsonImport.doc.id).not.toBe(original.id);

    const rawNotesImport = importBrdFromText(
      'Build real-time warehouse inventory sync API with retry dead-letter queue.'
    );
    expect(rawNotesImport.sourceFormat).toBe('notes');
    expect(rawNotesImport.doc.templateId).toBe('api-integration');

    expect(() => importBrdFromText('   ')).toThrow(/empty/i);
  });

  it('generates Slack summary and Jira wiki formats', () => {
    const doc = getTemplateById('ecommerce-checkout').build();
    const slack = exportBrdToSlackSummary(doc);
    expect(slack).toContain('*BRD Brief:');
    expect(slack).toContain('FR-001');

    const jira = exportBrdToJiraWiki(doc);
    expect(jira).toContain('h1.');
    expect(jira).toContain('||ID||Module||Title||');
  });

  it('produces valid non-empty DOCX PKZip bytes for populated and blank documents', async () => {
    const populated = getTemplateById('saas-feature').build();
    const bytes = await exportBrdToDocxBytes(populated);
    expect(bytes.byteLength).toBeGreaterThan(3000);
    // DOCX is a ZIP archive starting with 'PK'
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const blank = getTemplateById('blank').build();
    blank.enabledSections.approvals = false;
    const blankBytes = await exportBrdToDocxBytes(blank);
    expect(blankBytes.byteLength).toBeGreaterThan(2000);
    expect(blankBytes[0]).toBe(0x50);
    expect(blankBytes[1]).toBe(0x4b);
  });

  it('detects added, modified, and removed changes in diff engine', () => {
    const base = getTemplateById('saas-feature').build();
    expect(compareBrdDocuments(base, cloneBrd(base))).toHaveLength(0);

    const modified = cloneBrd(base);
    modified.metadata.version = '1.2';
    modified.executiveSummary.problemStatement = 'Updated problem statement';
    modified.functionalRequirements[0].title = 'Modified title';
    modified.risks.pop();

    const diffs = compareBrdDocuments(base, modified);
    expect(diffs.some((d) => d.area === 'Metadata' && d.kind === 'modified')).toBe(true);
    expect(diffs.some((d) => d.area === 'Executive Summary' && d.kind === 'modified')).toBe(true);
    expect(diffs.some((d) => d.area === 'Functional Requirements' && d.kind === 'modified')).toBe(true);
    expect(diffs.some((d) => d.area === 'Risks' && d.kind === 'removed')).toBe(true);
  });

  it('recovers gracefully from corrupted localStorage and persists valid state', () => {
    localStorage.setItem('brd_maker_v1_docs', '{bad-json');
    localStorage.setItem('brd_maker_v1_snapshots', 'not-array');
    localStorage.setItem('brd_maker_v1_ai_settings', '{corrupt');

    const docs = loadStoredDocuments();
    expect(docs).toHaveLength(1);
    expect(loadAllSnapshots()).toEqual([]);
    expect(loadAiSettings().provider).toBe('gemini');

    const custom = getTemplateById('mobile-app').build();
    saveStoredDocuments([custom]);
    saveActiveDocId(custom.id);
    saveTheme('dark');
    saveAiSettings({ provider: 'openai', apiKey: 'sk-test', model: 'gpt-4.1-mini' });
    saveAllSnapshots([
      {
        id: 'snap_1',
        documentId: custom.id,
        label: 'Initial',
        createdAt: new Date().toISOString(),
        version: '1.0',
        data: custom
      }
    ]);

    expect(loadStoredDocuments()[0].id).toBe(custom.id);
    expect(loadActiveDocId('fallback')).toBe(custom.id);
    expect(loadTheme()).toBe('dark');
    expect(loadAiSettings().provider).toBe('openai');
    expect(loadAllSnapshots()).toHaveLength(1);
  });
});
