import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('BRD Maker End-to-End UI Workflows', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders studio, edits executive summary, and syncs live preview + undo/redo', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('BRD Maker')).toBeInTheDocument();
    expect(screen.getByText(/100% Ready/i)).toBeInTheDocument();

    const problemInput = screen.getByLabelText(/Problem Statement/i);
    await user.clear(problemInput);
    await user.type(problemInput, 'Customers drop off during manual onboarding.');

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(within(preview).getByText('Customers drop off during manual onboarding.')).toBeInTheDocument();

    // Undo and Redo
    const undoBtn = screen.getByRole('button', { name: 'Undo' });
    expect(undoBtn).toBeEnabled();
    await user.click(undoBtn);
    expect(within(preview).queryByText('Customers drop off during manual onboarding.')).not.toBeInTheDocument();

    const redoBtn = screen.getByRole('button', { name: 'Redo' });
    await user.click(redoBtn);
    expect(within(preview).getByText('Customers drop off during manual onboarding.')).toBeInTheDocument();
  });

  it('creates a new 60-second urgent BRD from sample notes and switches drafts', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /60s Urgent BRD Generator/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Load Sample Urgent Notes/i }));
    await user.click(within(dialog).getByRole('button', { name: /Generate BRD Instantly/i }));

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(
      within(preview).getByRole('heading', { name: /Customer Self-Serve Refund & Credit Portal/i })
    ).toBeInTheDocument();

    // Saved BRDs now contains 2 documents
    const selector = screen.getByLabelText('Active BRD document') as HTMLSelectElement;
    expect(selector.options).toHaveLength(2);
  });

  it('adds functional requirements, generates ACs, defers scope, and runs global Find & Replace', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Jump to Functional Requirements
    await user.click(screen.getByRole('button', { name: /7\. Functional Requirements/i }));
    await user.click(screen.getByRole('button', { name: /Add Requirement/i }));

    expect(screen.getByText(/5 requirement\(s\)/i)).toBeInTheDocument();

    // Auto-fill missing ACs
    await user.click(screen.getByRole('button', { name: /Auto-Fill Missing ACs/i }));
    expect(
      screen.getByText(/Generated Given\/When\/Then criteria for 1 requirement\(s\)\./i)
    ).toBeInTheDocument();

    // Global Find & Replace via Quick Modify
    await user.click(screen.getByRole('button', { name: /Quick Modify/i }));
    const modifyDialog = screen.getByRole('dialog');
    await user.type(within(modifyDialog).getByLabelText(/Find across BRD/i), 'Workspace');
    await user.type(within(modifyDialog).getByLabelText(/Replace with/i), 'Organization');

    const replaceBtn = within(modifyDialog).getByRole('button', { name: /Replace All/i });
    expect(replaceBtn).toBeEnabled();
    await user.click(replaceBtn);
    expect(screen.getByText(/Replaced \d+ occurrence\(s\) across the entire BRD\./i)).toBeInTheDocument();
    await user.click(within(modifyDialog).getByRole('button', { name: 'Close modal' }));

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(
      within(preview).getByRole('heading', { name: /Self-Serve Organization Approval Workflows/i })
    ).toBeInTheDocument();
  });

  it('saves version snapshots, views diffs, and restores snapshot', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Versions and save snapshot
    await user.click(screen.getByRole('button', { name: /Versions/i }));
    let snapDialog = screen.getByRole('dialog');
    await user.type(within(snapDialog).getByPlaceholderText(/Snapshot label/i), 'Baseline v1.0');
    await user.click(within(snapDialog).getByRole('button', { name: /Save Snapshot/i }));
    await user.click(within(snapDialog).getByRole('button', { name: 'Close modal' }));

    // Modify metadata title
    await user.click(screen.getByRole('button', { name: /1\. Document Control/i }));
    const titleInput = screen.getByLabelText(/BRD Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Temporary Modified Title');

    // Reopen Versions, verify diff shows Modified, then Restore
    await user.click(screen.getByRole('button', { name: /Versions/i }));
    snapDialog = screen.getByRole('dialog');
    expect(within(snapDialog).getByText(/Temporary Modified Title/i)).toBeInTheDocument();

    await user.click(within(snapDialog).getByRole('button', { name: /^Restore Snapshot$/i }));

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(
      within(preview).getByRole('heading', { name: /Self-Serve Workspace Approval Workflows/i })
    ).toBeInTheDocument();
  });

  it('imports structured markdown BRD and exports all formats cleanly', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextSpy },
      configurable: true
    });

    render(<App />);

    // Import Markdown
    await user.click(screen.getByRole('button', { name: /^Import$/i }));
    const importDialog = screen.getByRole('dialog');
    const mdSample = `# Imported Urgent Payment BRD

## 2. Executive Summary

**Problem Statement:** Checkout fails intermittently.
**Proposed Solution:** Add retry gateway fallback.

## 7. Functional Requirements

| ID | Module | Title | Description | Priority | Acceptance Criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | Pay | Retry Gateway | Auto-retry failed payment once | Must Have | Given failure, when retried, then succeeds. | Approved |
`;
    fireEvent.change(
      within(importDialog).getByPlaceholderText(/Paste BRD Markdown/i),
      { target: { value: mdSample } }
    );
    await user.click(within(importDialog).getByRole('button', { name: /Import & Open Editor/i }));

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(
      within(preview).getByRole('heading', { name: 'Imported Urgent Payment BRD' })
    ).toBeInTheDocument();

    // Test Export menu actions
    await user.click(screen.getByRole('button', { name: /Export/i }));
    await user.click(screen.getByRole('menuitem', { name: /Print \/ Save as PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Export/i }));
    await user.click(screen.getByRole('menuitem', { name: /Copy 1-Page Slack/i }));
    expect(writeTextSpy).toHaveBeenCalledTimes(1);
    expect(writeTextSpy.mock.calls[0][0]).toContain('Imported Urgent Payment BRD');

    await user.click(screen.getByRole('button', { name: /Export/i }));
    await user.click(screen.getByRole('menuitem', { name: /Download Markdown/i }));
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Export/i }));
    await user.click(screen.getByRole('menuitem', { name: /Download Word/i }));
    expect(anchorClickSpy).toHaveBeenCalledTimes(2);
  });

  it('toggles view modes, 1-pager depth, dark theme, health modal, AI settings, and draft deletion protection', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Toggle theme
    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    // Switch view modes
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.queryByLabelText('BRD Section Editor')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('BRD Section Editor')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Split' }));

    // 1-Pager depth switch
    await user.click(screen.getByRole('button', { name: '1-Pager' }));
    expect(screen.getByText(/One-Pager Mode/i)).toBeInTheDocument();

    // Health modal
    await user.click(screen.getByRole('button', { name: /Ready|Needs Polish|Draft Early/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    // AI settings save and clear
    await user.click(screen.getByRole('button', { name: 'AI settings' }));
    const aiDialog = screen.getByRole('dialog');
    await user.type(within(aiDialog).getByPlaceholderText(/Paste your provider API key/i), 'test-ai-key');
    await user.click(within(aiDialog).getByRole('button', { name: /Save Settings/i }));
    expect(screen.getByRole('button', { name: 'AI settings' })).toHaveClass('ai-connected');

    // Clone & Delete protection
    const deleteBtns = screen.getAllByRole('button', { name: /^Delete /i });
    expect(deleteBtns[0]).toBeDisabled(); // Cannot delete only draft
    await user.click(screen.getByRole('button', { name: /^Duplicate /i }));
    const selector = screen.getByLabelText('Active BRD document') as HTMLSelectElement;
    expect(selector.options).toHaveLength(2);
    const deleteButtonsAfterClone = screen.getAllByRole('button', { name: /^Delete /i });
    await user.click(deleteButtonsAfterClone[0]);
    expect(selector.options).toHaveLength(1);
  });
});
