# My KDP Studio — Architecture & Pre-Coding Plan

See the complete technical architecture, folder structure, library rationale, IndexedDB schema, cross-device `.kdpstudio.zip` workflow, official KDP calculation/validation formulas, multi-font embedding architecture, and 5-phase sequence implemented in this repository.

## Running Locally
1. `npm install`
2. `npm run dev` (Desktop: `http://localhost:5173`, iPad on same Wi-Fi: `npm run dev -- --host`)
3. `npm run build` for production static bundle (deployable for $0 on any static host as an installable PWA).
