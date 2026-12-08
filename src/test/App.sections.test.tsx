import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('BRD Maker All 12 Sections & Edge Scenarios', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exercises Metadata version bump, Objectives, Stakeholders, Scope swap, and Personas', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Metadata: Bump +0.1 version
    await user.click(screen.getByRole('button', { name: /1\. Document Control/i }));
    await user.click(screen.getByRole('button', { name: /Bump \+0\.1/i }));
    expect(screen.getByDisplayValue('1.1')).toBeInTheDocument();

    // 3. Objectives & KPIs: Add and remove objective
    await user.click(screen.getByRole('button', { name: /3\. Business Objectives/i }));
    await user.click(screen.getByRole('button', { name: /Add Objective/i }));
    expect(screen.getByText('3 KPI(s)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete objective 3' }));
    expect(screen.getByText('2 KPI(s)')).toBeInTheDocument();

    // 4. Stakeholders: Add stakeholder
    await user.click(screen.getByRole('button', { name: /4\. Stakeholders/i }));
    await user.click(screen.getByRole('button', { name: /Add Stakeholder/i }));
    expect(screen.getByText('5 stakeholder(s)')).toBeInTheDocument();

    // 5. Scope: Move an In-Scope item to Out-of-Scope
    await user.click(screen.getByRole('button', { name: /5\. Scope Boundaries/i }));
    expect(screen.getByText('In-Scope (3)')).toBeInTheDocument();
    expect(screen.getByText('Out-of-Scope (2)')).toBeInTheDocument();
    const moveToOutBtns = screen.getAllByRole('button', { name: 'Move to Out-of-Scope' });
    await user.click(moveToOutBtns[0]);
    expect(screen.getByText('In-Scope (2)')).toBeInTheDocument();
    expect(screen.getByText('Out-of-Scope (3)')).toBeInTheDocument();

    // 6. Personas: Add persona
    await user.click(screen.getByRole('button', { name: /6\. User Personas/i }));
    await user.click(screen.getByRole('button', { name: /Add Persona/i }));
    expect(screen.getByText('Persona #3')).toBeInTheDocument();
  });

  it('exercises FR defer, NFR Pack, Dependencies, and Risks', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 7. Functional Requirements: Duplicate and Defer FR to Out-of-Scope
    await user.click(screen.getByRole('button', { name: /7\. Functional Requirements/i }));
    await user.click(screen.getByRole('button', { name: 'Duplicate FR-001' }));
    expect(screen.getByText('5 requirement(s)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Defer FR-002 to Out-of-Scope' }));
    expect(screen.getByText('4 requirement(s)')).toBeInTheDocument();

    // 8. Non-Functional Requirements: Inject Standard NFR SLA Pack
    await user.click(screen.getByRole('button', { name: /13\. Non-Functional/i }));
    await user.click(screen.getByRole('button', { name: /\+ Standard NFR SLA Pack/i }));
    expect(screen.getByText('6 NFR(s)')).toBeInTheDocument();

    // 9. Dependencies: Add entry
    await user.click(screen.getByRole('button', { name: /14\. Assumptions/i }));
    await user.click(screen.getByRole('button', { name: /Add Entry/i }));

    // 10. Risks: Add risk
    await user.click(screen.getByRole('button', { name: /15\. Risks/i }));
    await user.click(screen.getByRole('button', { name: /Add Risk/i }));
    expect(screen.getByDisplayValue('RSK-003')).toBeInTheDocument();
  });

  it('exercises Timeline, Approvals, View All Sections, and Outline filter/visibility', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 11. Timeline: Add milestone
    await user.click(screen.getByRole('button', { name: /16\. Implementation Timeline/i }));
    await user.click(screen.getByRole('button', { name: /Add Milestone/i }));
    expect(
      within(screen.getByLabelText('BRD Section Editor')).getByText('Phase 4')
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Live Executive Document Preview')).getByText('Phase 4')
    ).toBeInTheDocument();

    // 12. Approvals & Revision History: Add approver & log revision
    await user.click(screen.getByRole('button', { name: /17\. Sign-Off/i }));
    await user.click(screen.getByRole('button', { name: /Add Approver/i }));
    await user.click(screen.getByRole('button', { name: /Log Revision Entry/i }));
    expect(screen.getByText(/Revision History \(2\)/i)).toBeInTheDocument();

    // View All Sections & Sidebar Filter + Visibility Toggle
    await user.click(screen.getByRole('button', { name: /^All$/i }));
    const editor = screen.getByLabelText('BRD Section Editor');
    expect(within(editor).getByRole('heading', { name: /1\. Document Control/i })).toBeInTheDocument();
    expect(within(editor).getByRole('heading', { name: /17\. Sign-Off/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Hide Risks in document/i }));
    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(within(preview).queryByRole('heading', { name: /Risks & Mitigation Plan/i })).not.toBeInTheDocument();

    const filterInput = screen.getByLabelText(/Filter sections or requirements/i);
    await user.type(filterInput, 'Scope');
    expect(screen.getByRole('button', { name: /5\. Scope Boundaries/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /16\. Implementation Timeline/i })).not.toBeInTheDocument();
  });
});
