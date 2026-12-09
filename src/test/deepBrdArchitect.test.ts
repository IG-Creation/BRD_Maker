import { describe, expect, it } from 'vitest';
import { getTemplateById } from '../data/templates';
import { exportBrdToDocxBytes } from '../utils/docxExport';
import { exportBrdToMarkdown } from '../utils/markdownExport';
import { generateUrgentBrd } from '../utils/urgentGenerator';

const SAMPLE_USER_SPEC = `Business Requirement Document
Vendor Verification Workflow — Legal & Technical Verification
1. Scope of Change
Screen 1 (Modify): Loan Application -> Verification tab — add Verification Status, Remarks, and navigation to the new queue/workspace.
Screen 2 (New): Vendor Verification Master Queue — under Loan Origination -> Vendor Verification.
Screen 3 (New): Verification Case Workspace — opened from Screen 1 or Screen 2, where the vendor fills the report and the branch/approver act on it.
| Element | Type | Logic / Notes |
| Verification Status | Read-only badge | System-computed across Screens 1, 2, 3. |
| Remarks | Eye icon | Greyed with "No remarks yet" until Approve/Send Back occurs. |`;

describe('Deep-Thinking Screen-by-Screen BRD Architect & Role-Status Matrix', () => {
  it('transforms pasted multi-screen spec into modified Screen 1/2/3 BRD with Role Matrix and safeguards', async () => {
    const doc = generateUrgentBrd({
      notes: SAMPLE_USER_SPEC,
      templateId: 'auto',
      depth: 'main-only'
    });

    expect(doc.metadata.title).toBe('Vendor Verification Workflow — Legal & Technical Verification');
    expect(doc.templateId).toBe('vendor-verification');
    expect(doc.workflowEngineRule).toContain('Screens 1, 2, and 3');
    expect(doc.screenSpecs).toHaveLength(3);
    expect(doc.screenSpecs![0].screenNumber).toBe('Screen 1 (Modify)');
    expect(doc.screenSpecs![1].screenNumber).toBe('Screen 2 (New)');
    expect(doc.screenSpecs![2].screenNumber).toBe('Screen 3 (New)');
    expect(doc.screenSpecs![2].fieldGroups?.some((g) => g.groupTitle.includes('Technical'))).toBe(true);
    expect(doc.screenSpecs![2].fieldGroups?.some((g) => g.groupTitle.includes('Legal'))).toBe(true);

    expect(doc.roleColumnLabels?.actor1).toBe('Vendor Sees');
    expect(doc.roleColumnLabels?.actor2).toBe('Branch Sees');
    expect(doc.roleColumnLabels?.actor3).toBe('Approver Sees');
    expect(doc.roleStatusMatrix?.length).toBeGreaterThanOrEqual(7);
    expect(doc.modifiedImprovements?.some((m) => /SLA|Multi-Verification/i.test(m))).toBe(true);

    const md = exportBrdToMarkdown(doc);
    expect(md).toContain('Screen-by-Screen Specifications');
    expect(md).toContain('Roles & Permitted Actions Matrix');
    expect(md).toContain('Sent Back to Vendor');

    const docxBytes = await exportBrdToDocxBytes(doc);
    expect(docxBytes.byteLength).toBeGreaterThan(3000);
  });

  it('builds a tailored 3-screen specification and role matrix even from a 1-line brief', () => {
    const doc = generateUrgentBrd({
      notes: 'Vendor payout approval workflow with dual control check',
      templateId: 'auto',
      depth: 'main-only'
    });

    expect(doc.screenSpecs).toHaveLength(3);
    expect(doc.roleStatusMatrix?.length).toBeGreaterThanOrEqual(5);
    expect(doc.syncAndAuditRules?.length).toBeGreaterThanOrEqual(3);

    const builtTemplate = getTemplateById('vendor-verification').build();
    expect(builtTemplate.screenSpecs).toHaveLength(3);
  });
});
