# BRD Maker — Agentic Product Head & UI/UX Studio

A fast, zero-credit-limit Business Requirements Document (BRD) & Interactive UI/UX Screen Studio for Product Managers — integrated with [`IG-Creation/Master_Compressor`](https://ig-creation.github.io/Master_Compressor/) (`LLP1` lossless binary compression + WebP image compression) and **Supabase** (`https://hqvecofxuxujgboxposc.supabase.co`).

## Live Deployment

Deployed directly via GitHub Pages from `main` branch `/docs`:
`https://ig-creation.github.io/BRD_Maker/`

## Key Capabilities

- **Unlimited Multi-Persona Agentic Engine (Zero Credit Limits)**: Acts simultaneously as **🎯 Senior Product Head**, **🎨 Senior UI/UX Designer**, **⚙️ Senior Operations Manager**, **📜 Policy Head**, **💳 Credit Head**, and **🛡️ Compliance Head** — writing in simple plain English with emojis & icons while covering 100% of business rules, failure retries, maker-checker controls, and edge cases.
- **3 BRD Output Formats**:
  - **📄 One-Pager BRD**: Crisp executive brief
  - **⚡ Main Content Only**: Core requirements, user flows, edge cases, multi-role rules, and UI screens only (strips out ceremonial Objectives/Stakeholders/Approvals)
  - **📚 Full Enterprise BRD**: Complete 17-section executive specification
- **🖥️ High-Tech Functional UI/UX Screen Studio**: Generates interactive, clickable prototypes (`📊 Command Hub`, `📝 Smart Intake Form`, `⚖️ Maker-Checker Review`, `🛡️ Audit Trail`) with live form validations, Policy/Credit threshold alerts, Desktop/Mobile viewports, business-rule specs, and downloadable standalone HTML blueprints.
- **💡 Missed Scenarios & Improvisations Finder**: Automatically spots gaps across every persona and lets you apply fixes to both the BRD and UI screens in 1 click.
- **🖼️ Multi-Modal Requirement Input + `Master_Compressor` (`LLP1`) + Supabase Sync**: Upload/compress screenshots & mockups (WebP + SHA-256) and sync compressed BRDs (`LLP1` gzip + CRC32 + SHA-256 `BYTEA`) directly to your Supabase project (`compressed_records` + `brd-assets`).
- **Optional External AI Copilot**: Optionally attach your own Gemini, Groq, OpenRouter, local Ollama, Claude, or OpenAI key (stored strictly in browser `localStorage`).
- **Rapid Modification & Enterprise Exports**: Global Find & Replace (`Ctrl+K`), Auto-Fill Given/When/Then ACs, Version Snapshots & Diff, Undo/Redo, plus `.docx`, Print/PDF, `.md`, `.brd.json`, Slack brief, and Jira/Confluence exports.

## Supabase Setup (`Master_Compressor` Schema)

1. Run [supabase/migrations/20261208000000_brd_maker_master_compressor.sql](supabase/migrations/20261208000000_brd_maker_master_compressor.sql) once in your Supabase SQL Editor (also copyable directly inside the **Supabase** modal in the app).
2. Open the **Supabase** button in the top bar and paste your project's Anon/Publishable Key to enable live `LLP1` compressed cloud sync & image bucket uploads.

## Verification

```bash
npm install
npm run verify     # tsc --noEmit + 39 Vitest tests + production build to docs/
```
