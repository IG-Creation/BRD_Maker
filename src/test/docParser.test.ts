import { describe, expect, it } from 'vitest';
import { getTemplateById } from '../data/templates';
import { exportBrdToDocxBytes } from '../utils/docxExport';
import { parseRequirementDocument } from '../utils/docParser';
import {
  buildVisualProcessSteps,
  formatHumanExample,
  formatImportanceLabel
} from '../utils/humanizeBrd';

describe('Requirement Document Parser & Human Narrative Helpers', () => {
  it('parses uploaded text/markdown/HTML requirement docs and improvises structured briefs', async () => {
    const txtFile = new File(
      [
        'Vendor Payout Approval Flow\nCheck invoice GST and bank details before paying\nAny payout over $25,000 requires Finance Head sign-off\nSave all decisions for audit'
      ],
      'vendor_payout_notes.txt',
      { type: 'text/plain' }
    );

    const parsedTxt = await parseRequirementDocument(txtFile);
    expect(parsedTxt.fileType).toBe('TXT');
    expect(parsedTxt.lineCount).toBe(4);
    expect(parsedTxt.improvisedBrief).toContain('Title: Vendor Payout Approval Flow');
    expect(parsedTxt.improvisedBrief).toContain('Finance Head sign-off');

    const htmlFile = new File(
      ['<html><body><h1>Customer Wallet Refund</h1><p>Credit instant wallet within 2 hours.</p></body></html>'],
      'wallet_spec.html',
      { type: 'text/html' }
    );
    const parsedHtml = await parseRequirementDocument(htmlFile);
    expect(parsedHtml.extractedText).toContain('Customer Wallet Refund');
    expect(parsedHtml.extractedText).toContain('Credit instant wallet within 2 hours.');
  });

  it('extracts text from real generated .docx archives cleanly', async () => {
    const sampleDoc = getTemplateById('credit-lending').build({
      title: 'Merchant Instant Credit Line'
    });
    const docxBytes = await exportBrdToDocxBytes(sampleDoc);
    const docxFile = new File([docxBytes as unknown as BlobPart], 'merchant_credit.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    const parsedDocx = await parseRequirementDocument(docxFile);
    expect(parsedDocx.fileType).toBe('DOCX');
    expect(parsedDocx.extractedText).toContain('Merchant Instant Credit Line');
    expect(parsedDocx.lineCount).toBeGreaterThan(5);
  });

  it('converts technical FR acceptance criteria into warm human examples and visual process steps', () => {
    const doc = getTemplateById('saas-feature').build();
    expect(formatImportanceLabel('Must Have')).toBe('Must Do');
    expect(formatImportanceLabel('Should Have')).toBe('Important');

    const example = formatHumanExample(doc.functionalRequirements[0]);
    expect(example).toMatch(/^For example:/);
    expect(example).not.toContain('Given an');

    const steps = buildVisualProcessSteps(doc);
    expect(steps).toHaveLength(4);
    expect(steps[0].title).toContain('1.');
    expect(steps[3].title).toContain('4.');
  });
});
