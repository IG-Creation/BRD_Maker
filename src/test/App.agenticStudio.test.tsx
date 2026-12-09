import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('BRD Maker Agentic Studio, 3 Modes, Interactive Screens & Supabase UI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches to Main Only mode and applies missed-scenario suggestions into BRD & screens', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Switch to Main Content Only mode
    await user.click(screen.getByRole('button', { name: 'Main Only' }));
    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(within(preview).getByText(/Main Content Only/i)).toBeInTheDocument();
    expect(
      within(preview).queryByRole('heading', { name: /3\. Business Objectives/i })
    ).not.toBeInTheDocument();

    // Open Missed Scenarios & Improvisations and apply one suggestion
    await user.click(screen.getByRole('button', { name: /11\. Missed Scenarios/i }));
    const applyBtns = screen.getAllByRole('button', { name: /Add to BRD & Screens/i });
    expect(applyBtns.length).toBeGreaterThan(0);
    await user.click(applyBtns[0]);
    expect(screen.getByText(/to BRD & updated UI screens!/i)).toBeInTheDocument();
  });

  it('interacts with High-Tech UI/UX Screen Studio (Form validation, live submit, Maker-Checker review)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Enter Screens view mode
    await user.click(screen.getByRole('button', { name: /^Screens$/i }));
    const studio = screen.getByLabelText('High-Tech UI/UX Screen Studio');
    expect(within(studio).getByText(/SCR-01:/i)).toBeInTheDocument();

    // Toggle Mobile viewport
    await user.click(within(studio).getByRole('button', { name: 'Mobile screen viewport' }));

    // Open Smart Request Form (SCR-02) via "+ New Request"
    await user.click(within(studio).getByRole('button', { name: /New Request/i }));
    // Try submitting empty required fields -> shows validation error
    await user.click(within(studio).getByRole('button', { name: /Submit Request/i }));
    expect(within(studio).getByText(/cannot be left blank/i)).toBeInTheDocument();

    // Fill required name and submit
    const nameInput = within(studio).getByPlaceholderText(/Enter clear name/i);
    await user.type(nameInput, 'Enterprise Billing Approval');
    await user.click(within(studio).getByRole('button', { name: /Submit Request/i }));

    // Navigates back to Command Hub (SCR-01) with newly created record
    expect(within(studio).getByText('Enterprise Billing Approval')).toBeInTheDocument();

    // Go to Review screen (SCR-03) and test Policy Head mandatory rejection note
    const reviewButtons = within(studio).getAllByRole('button', { name: /Review/i });
    await user.click(reviewButtons[0]);
    await user.click(within(studio).getByRole('button', { name: /Reject with Reason/i }));
    expect(within(studio).getByText(/Policy Head Rule:/i)).toBeInTheDocument();

    await user.click(within(studio).getByRole('button', { name: /Approve & Proceed/i }));
    expect(within(studio).getByText('Approved')).toBeInTheDocument();

    // Test Edge-Case State Simulator & React TSX Code view
    await user.click(within(studio).getByRole('button', { name: /Loading/i }));
    expect(within(studio).getByLabelText('Loading skeleton state')).toBeInTheDocument();
    await user.click(within(studio).getByRole('button', { name: /Access Denied/i }));
    expect(within(studio).getByText(/Role Permission Guard/i)).toBeInTheDocument();
    await user.click(within(studio).getByRole('button', { name: /Return to Authorized View/i }));

    await user.click(within(studio).getByRole('button', { name: /React \/ HTML/i }));
    expect(within(studio).getByDisplayValue(/export function/i)).toBeInTheDocument();
  });

  it('uses AI Architect Bar to design screens from a 1-line prompt directly into Screen Studio', async () => {
    const user = userEvent.setup();
    render(<App />);

    const bar = screen.getByLabelText('Agentic AI Product & UI/UX Architect');
    const promptInput = within(bar).getByLabelText(/Describe product idea or paste screenshot/i);
    await user.type(promptInput, 'Instant BNPL credit approval with KYC check');
    await user.click(within(bar).getByRole('button', { name: /Design Screens Only/i }));

    const studio = await screen.findByLabelText('High-Tech UI/UX Screen Studio');
    expect(within(studio).getByText(/SCR-05:/i)).toBeInTheDocument();
  });

  it('opens Supabase + Master_Compressor modal prefilled with user project URL', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Supabase sync' }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByDisplayValue('https://hqvecofxuxujgboxposc.supabase.co')
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/First-Time Table Setup/i)).toBeInTheDocument();
  });

  it('renders clean, concise preview with Logics -> Filters -> Table -> Popups and separates Scenarios & Ideas', async () => {
    const user = userEvent.setup();
    render(<App />);

    const bar = screen.getByLabelText('Agentic AI Product & UI/UX Architect');
    expect(within(bar).getByText(/Upload Doc/i)).toBeInTheDocument();

    const preview = screen.getByLabelText('Live Executive Document Preview');
    expect(within(preview).getByText(/Core Business Logics & Screen-by-Screen Specification/i)).toBeInTheDocument();
    expect(within(preview).getAllByText(/Filters & Search Controls/i).length).toBeGreaterThanOrEqual(1);
    expect(within(preview).getAllByText(/Eye View, Popups & Action Buttons/i).length).toBeGreaterThanOrEqual(1);
    expect(within(preview).getAllByText(/^Screen 1\s*\(/i, { selector: '.screen-spec-header .spec-kind-badge' }).length).toBeGreaterThanOrEqual(1);
    expect(within(preview).getByText(/Roles & Permitted Actions/i)).toBeInTheDocument();
    expect(within(preview).queryByText(/Missed Scenarios & Improvisation Checklist/i)).not.toBeInTheDocument();
    expect(within(preview).queryByText('FR-001')).not.toBeInTheDocument();
    expect(within(preview).queryByText('Module')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Scenarios & Ideas/i }));
    const insights = await screen.findByLabelText('Scenarios and Suggestions Workspace');
    expect(within(insights).getAllByText(/What-If Scenarios/i).length).toBeGreaterThanOrEqual(1);
    expect(within(insights).getByText(/Missed Scenarios & Improvisation Checklist/i)).toBeInTheDocument();
  });
});
