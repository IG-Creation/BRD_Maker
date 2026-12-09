import { describe, expect, it, beforeEach } from 'vitest';
import { synthesizeDeepBrdArchitecture } from '../utils/deepBrdArchitect';
import { generateUrgentBrd } from '../utils/urgentGenerator';
import { hydrateBrdDocument } from '../utils/markdownImport';
import { loadStoredDocuments } from '../utils/storage';
import { exportBrdToDocxBytes } from '../utils/docxExport';

describe('Repository reliability, domain adaptability & clean separation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const domainPrompts = [
    {
      label: 'Warehouse Inventory Dispatch',
      prompt: 'Warehouse stock dispatch dashboard with batch filter, SKU table, barcode scan popup, and low stock alert trigger.',
      depth: 'main-only' as const
    },
    {
      label: 'Employee Attendance & Leave Portal',
      prompt: 'HR attendance regularization and leave approval portal with month filter, employee table, eye-view shift logs popup, and manager approve action.',
      depth: 'main-only' as const
    },
    {
      label: 'Clinic Patient Intake Desk',
      prompt: 'Outpatient clinic reception desk with doctor filter, token queue table, eye-view prescription modal, and emergency triage flag.',
      depth: 'full' as const
    },
    {
      label: 'Vendor Verification Workflow',
      prompt: 'Vendor verification approval queue with vendor code filter, verification table, eye-view bank docs modal, and hold/reject reason rule.',
      depth: 'main-only' as const
    },
    {
      label: 'Customer Refund Portal',
      prompt: 'E-commerce return and instant refund desk with order status filter, refund queue table, eye-view damaged photo popup, and bank reversal rule.',
      depth: 'one-pager' as const
    },
    {
      label: 'Credit Limit Increase Desk',
      prompt: 'Corporate credit limit enhancement workflow with risk band filter, account table, bureau score modal, and dual credit head approval.',
      depth: 'main-only' as const
    }
  ];

  it.each(domainPrompts)(
    'generates tailored Logics -> Filters -> Table -> Eye Popups -> If-Then structure for $label',
    ({ label, prompt, depth }) => {
      const arch = synthesizeDeepBrdArchitecture(
        label,
        prompt,
        [],
        'custom',
        ['product', 'uiux', 'ops'],
        depth
      );

      expect(arch.coreLogics.length).toBeGreaterThanOrEqual(2);
      expect(arch.screenSpecs.length).toBeGreaterThanOrEqual(1);
      // Primary queue/list screen always includes filter and table column specifications
      expect(arch.screenSpecs[0].filtersTable && arch.screenSpecs[0].filtersTable.length).toBeGreaterThan(0);
      expect(arch.screenSpecs[0].elementsTable.length).toBeGreaterThan(0);
      for (const spec of arch.screenSpecs) {
        const hasFieldsOrColumns =
          spec.elementsTable.length > 0 || (spec.fieldGroups && spec.fieldGroups.length > 0);
        expect(hasFieldsOrColumns).toBe(true);
        expect(spec.popupAndActionRules && spec.popupAndActionRules.length).toBeGreaterThan(0);
        expect(spec.ifThenLogics && spec.ifThenLogics.length).toBeGreaterThan(0);
      }
      // Scenarios and suggestions stay out of core BRD section selection
      expect(arch.recommendedPreviewSections).not.toContain('scenarios');
      expect(arch.recommendedPreviewSections).not.toContain('suggestions');
      expect(arch.recommendedPreviewSections).toContain('functionalRequirements');
    }
  );

  it('keeps Main-Only section set lighter and distinct from Full BRD', () => {
    const mainArch = synthesizeDeepBrdArchitecture(
      'Gate Pass Register',
      'Simple gate-pass visitor register with phone filter, visitor table, eye-view ID photo popup, and checkout trigger',
      [],
      'custom',
      ['product', 'uiux'],
      'main-only'
    );
    const fullArch = synthesizeDeepBrdArchitecture(
      'Enterprise Treasury Platform',
      'Enterprise treasury sweep compliance platform with SLA, audit risks, multi-phase rollout milestones, and maker-checker limits',
      [],
      'custom',
      ['product', 'uiux', 'compliance', 'credit'],
      'full'
    );

    expect(mainArch.recommendedPreviewSections.length).toBeLessThanOrEqual(
      fullArch.recommendedPreviewSections.length
    );
  });

  it('parses custom prose filters, table columns, eye-view popups, and if-then logics cleanly', () => {
    const brief =
      'Inventory Stock Dispatch Queue: Filters for Warehouse Code, Batch Status (Pending, Dispatched, Hold) and Date Range. Table showing SKU Code, Product Name, Available Qty, Reserved Qty, Status, and Eye View icon. Clicking Eye View opens a popup with batch serial numbers and barcode preview. Logics: If user clicks Dispatch without entering Vehicle Number or when Qty exceeds Available Qty, block submission and show inline error; on successful Dispatch, auto-deduct Available Qty and write a timeline log.';
    const doc = generateUrgentBrd({
      notes: brief,
      templateId: 'auto',
      depth: 'main-only'
    });

    expect(doc.metadata.title).toBe('Inventory Stock Dispatch Queue');
    const screen1 = doc.screenSpecs?.[0];
    expect(screen1).toBeDefined();
    expect(screen1?.filtersTable?.map((f) => f.filter)).toEqual([
      'Warehouse Code',
      'Batch Status',
      'Date Range'
    ]);
    expect(screen1?.filtersTable?.find((f) => f.filter === 'Batch Status')?.inputType).toBe(
      'Dropdown selector'
    );
    expect(screen1?.elementsTable.map((c) => c.element)).toContain('SKU Code');
    expect(screen1?.elementsTable.map((c) => c.element)).toContain('Available Qty');
    expect(screen1?.popupAndActionRules?.[0]?.systemReaction.toLowerCase()).toContain('barcode preview');
    expect(screen1?.ifThenLogics?.length).toBeGreaterThanOrEqual(2);
    expect(screen1?.ifThenLogics?.map((r) => r.reaction).join(' ')).toContain('auto-deduct Available Qty');
  });

  it('recovers safely from corrupted localStorage JSON without crashing', () => {
    localStorage.setItem('brd_maker_pro_v1_docs', '{not valid json!!!');
    const docs = loadStoredDocuments();
    expect(Array.isArray(docs)).toBe(true);
    expect(docs.length).toBeGreaterThanOrEqual(1);
    expect(docs[0].metadata.title.length).toBeGreaterThan(0);
  });

  it('hydrates partial/legacy document objects safely with defaults and coreLogics', () => {
    const partial = hydrateBrdDocument({
      id: 'partial-doc',
      metadata: {
        title: 'Partial Test BRD',
        docCode: 'BRD-TEST',
        owner: 'PM',
        version: '1.0',
        status: 'Draft'
      }
    } as never);

    expect(partial.metadata.title).toBe('Partial Test BRD');
    expect(Array.isArray(partial.functionalRequirements)).toBe(true);
    expect(Array.isArray(partial.coreLogics)).toBe(true);
    expect(Array.isArray(partial.recommendedPreviewSections)).toBe(true);
  });

  it('builds valid ZIP-backed Word .docx bytes for concise Main-Only BRDs', async () => {
    const conciseDoc = generateUrgentBrd({
      notes: 'Dealer discount approval screen with region filter, request table, margin popup, and CFO escalation above 15%',
      templateId: 'auto',
      depth: 'main-only'
    });
    const bytes = await exportBrdToDocxBytes(conciseDoc);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.byteLength).toBeGreaterThan(2000);
    // DOCX files are PKZIP archives starting with 'PK' (0x50, 0x4B)
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });
});
