# BRD Maker — Rapid Product Requirements Studio

A fast, client-side Business Requirements Document (BRD) studio built for Product Managers who need to create executive-ready BRDs in minutes under urgent timelines and apply bulk or surgical modifications effortlessly.

## Live Deployment

Configured for GitHub Pages directly from `main` branch `/docs`:
`https://ig-creation.github.io/BRD_Maker/`

## Key Capabilities

- **60-Second Urgent BRD Generator**: Paste raw meeting notes, Slack/Teams threads, or a quick idea — auto-detects the domain blueprint (SaaS B2B, API/Webhooks, AI Copilot, E-Commerce Checkout, Mobile App, Internal Ops, or Blank) and synthesizes structured objectives, scope, functional requirements, acceptance criteria, and risks with zero API key required.
- **Rapid Modification Hub (`Ctrl+K`)**:
  - Global Find & Replace across all 12 BRD sections (with match case / whole word & live match count)
  - 1-click **Auto-Fill Missing Given/When/Then Acceptance Criteria**
  - 1-click **Renumber IDs** (`FR-001`, `NFR-001`, `RSK-001`)
  - 1-click **Inject Standard NFR SLA Pack** (Performance, Security, 99.9% Availability, WCAG 2.1 AA, Observability, Audit)
  - 1-click **Move Scope** (`In-Scope <-> Out-of-Scope` or defer an FR straight to Out-of-Scope)
  - Toggle **Express 1-Pager**, **Standard**, or **Enterprise Full** depth
- **Optional BYO AI Assistant**: Connect your own Gemini, OpenAI, or Anthropic API key (stored strictly in browser `localStorage`) for AI drafting and natural-language quick edits.
- **BRD Readiness Health Score**: Real-time 10-point PM quality audit with jump-to-section fixes.
- **Version Snapshots, Visual Diff & Undo/Redo**: Save named checkpoints before stakeholder reviews, compare changes, restore any version, or undo/redo edits.
- **Instant Multi-Format Exports**:
  - Formatted Microsoft Word (`.docx`)
  - Print / Save as PDF
  - Markdown (`.md`) & lossless JSON Backup (`.brd.json`)
  - 1-click copy for **Markdown**, **1-Page Slack/Teams Brief**, and **Jira / Confluence Wiki**
- **Resilient Import**: Import `.brd.json`, structured `.md`, or raw `.txt` notes.

## Development & Verification

```bash
npm install
npm run dev        # Start local dev server
npm run verify     # Typecheck + Vitest suite + production build to docs/
```
