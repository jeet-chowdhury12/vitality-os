# Vitality-OS — Smart Hospital Cloud & Clinical Intelligence

An open-source, interconnected Smart Hospital Operating System built with React, TypeScript, Tailwind CSS, Vite, and an optional local Node.js backend (`server/index.mjs`). Designed for low-latency cross-departmental coordination across hospital reception, nursing wards, physician consultation, diagnostic labs, pharmacy, operations, and patient mobile care.

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)

---

## Core Architecture & Integrated Modules

All portals synchronize over a shared clinical state (`server/index.mjs` SSE + SQLite when running locally, or `BroadcastChannel` + `localStorage` in offline/static builds such as Vercel):

| Sector / Route | Portal Name | Key Capabilities |
| :--- | :--- | :--- |
| `/` (`Hub`) | **Vitality-OS Hub** | Department launchpad, Clinical / Operational / Mobile product pillars, quick ambulance & emergency routing |
| `/patient` & `/patient-portal-app/index.html` | **Vitality Care** | Mobile-first Patient SuperApp (EN/BN bilingual, light/dark themes), Health Locker (PHR), doctor booking, Med eCHAT, home lab collection, inpatient bedside requests |
| `/triage` (`Nurse Ward`) | **Vitality Nurse** | Live Smart Ward grid (`B-101` to `B-106`) with real-time **NEWS2** early warning scoring, anonymized privacy toggle, bedside task queue, triage & SBAR handover |
| `/doctor` (`Doctor`) | **Vitality MD** | Patient consultation EMR, Valerian AI clinical synthesis + deterministic drug-allergy/DDI checks, e-prescribing, lab ordering, clinical calculators & biomarker views |
| `/lab` (`Smart Lab`) | **Diagnostics & Blood Bank** | LIS/LIMS worklist, barcode tracking, automated abnormal/panic flagging, Levey-Jennings QC, reagent inventory, home phlebotomy, blood bank & pathologist e-signature |
| `/reception` (`Front Desk`) | **Front Desk & Billing** | Patient intake & MRIN registration, thermal queue slips, cashier advance deposits, visitor gate passes, OPD schedules, Code Red Emergency Ambulance Bay |
| `/pharmacy` (`Pharmacy`) | **Pharmacy & Supply** | Retail POS billing, prescription dispenser, emergency STAT ward orders, batch/expiry inventory, Narcotics & Schedule-H vault, cold-chain monitoring |
| `/ops` (`Ops`) | **Vitality Flow** | Bed allocation & ADT control (`ICU`, `CCU`, `HDU`, General Wards), Operation Theatre (OT) schedules, safety incident logs, emergency codes |
| `/hub` | **Patient Registry (EMR)** | Longitudinal patient directory, audit logs, and clinic master data view |

---

## Prerequisites

* **Node.js** `18.x` LTS or newer ([nodejs.org](https://nodejs.org/))
* **npm** `9+`

---

## Getting Started

### 1. Environment Configuration (Optional AI Key)

Vitality-OS works out of the box with deterministic clinical rule engines (NEWS2 scoring, drug-allergy cross-checks, and rule-based triage) even without external AI keys.

To enable live Google Gemini reasoning via the server proxy:

```bash
cp .env.example .env
```

Edit `.env` and set your own key under `GEMINI_API_KEY`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=4000
```

> **Security note:** Keep your API key in `GEMINI_API_KEY` (read server-side by `server/index.mjs` on `/api/ai/gemini`) or enter it at runtime inside the in-app **API Key** modal (stored only in your browser's `localStorage`). Avoid putting production secrets in `VITE_`-prefixed variables because Vite embeds `VITE_*` variables into client bundles.

### 2. Run Locally (Windows 1-Click)

Double-click **`start-vitality-os.bat`** in the repository root. It checks for Node.js, installs dependencies on first run, starts both the local backend (`http://localhost:4000`) and Vite frontend (`http://localhost:3000`), and opens your browser automatically.

### 3. Run via Command Line (macOS, Linux, Windows)

```bash
# Install dependencies
npm install

# Start both local backend (:4000) and Vite frontend (:3000)
npm run dev
```

Open **`http://localhost:3000/`** in your browser.

#### Available npm Scripts

* `npm run dev` — Starts both `server/index.mjs` (port `4000`) and Vite dev server (port `3000`)
* `npm run dev:vite` — Starts only the Vite frontend (uses client `BroadcastChannel` + `localStorage` persistence)
* `npm run server` — Starts only the local Node API & SSE server (`server/index.mjs`)
* `npm run build` — Type-checks (`tsc`) and builds the production bundle into `dist/`
* `npm run preview` — Previews the built `dist/` bundle locally
* `node scripts/bundle-singlefile.cjs` — Packages `dist/` into a standalone single-file HTML bundle (`vitality-os-standalone.html`) after `npm run build`

---

## Sandbox Demo Credentials

All credentials below use synthetic patient and clinician data bundled for demonstration and testing:

* **Hospital Staff Gates (`SectorAccessGate` & `DoctorChamberGate`):** Demo shift PIN `1234` (or use the top navigation tabs / sidebar switcher)
* **Patient App (`Vitality Care` at `/patient-portal-app/index.html`):** Demo PIN `0000` with any preloaded patient email or MRIN, such as:
  * `arthur@vitality.bd` / `MRIN-89210`
  * `rafiqul@vitality.bd` / `MRIN-50101`
  * `elena@vitality.bd` / `MRIN-44109`
* **Live Ward Distress Demo:** Click **`Demo: B-102 Distress`** in the top bar (or press `Alt+D`) to simulate a critical NEWS2 alert across Nurse Ward, Doctor, and Patient views.

---

## Clinical & Security Disclaimer

Vitality-OS is an **open-source educational and healthcare workflow prototype** containing synthetic demo data. Do not deploy directly for live patient diagnosis, clinical decision-making, or HIPAA/regulated health data storage without implementing organization-grade authentication, server-side RBAC, encrypted database storage, audit signing, and regulatory clinical validation.

---

## License

Released under the [MIT License](LICENSE) © 2026 Jeet Chowdhury.
