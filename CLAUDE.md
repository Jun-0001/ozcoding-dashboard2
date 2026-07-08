# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page, static, client-side dashboard (`index.html`) that lets sales managers explore the
relationship between manufacturer payments to healthcare providers (HCPs) and those providers'
Medicare Part D prescribing volume. There is no backend, no build step, and no package manager —
everything (HTML, CSS, JS) lives in `index.html` and loads two CSV files directly in the browser.

The product requirements are in [PRD_HCP_Payment_Prescribing_Dashboard.md](PRD_HCP_Payment_Prescribing_Dashboard.md)
(Korean). Read it before making feature changes — it defines success criteria, in-scope/out-of-scope
features, and known data caveats that the UI must continue to surface.

## Running it

Because the app fetches CSVs via `fetch`/XHR (through PapaParse), opening `index.html` directly with
`file://` will fail (CORS blocks local file fetches). Serve the directory over HTTP instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

There is no lint/test/build tooling in this repo — verify changes by loading the page in a browser
and exercising the UI (filters, sorting, pagination, scatter chart, breakdown tabs, detail modal).

## Data files

- `open_payments.csv` (~36,565 rows) — Open Payments (Sunshine Act) records: manufacturer → HCP
  payments. Key columns: `covered_recipient_npi`, `recipient_first_name/last_name`,
  `recipient_city/state`, `recipient_specialty`, `payment_manufacturer`, `payment_amount_usd`,
  `date_of_payment`, `payment_count`, `payment_nature`, `product_1`..`product_5`, `program_year`.
- `part_d_prescriber.csv` (~4,097 rows) — CMS Medicare Part D prescribing data per HCP. Key columns:
  `Prscrbr_NPI`, `Prscrbr_Last_Org_Name/First_Name`, `Prscrbr_City/State_Abrvtn`, `Prscrbr_Type`,
  `Brnd_Name`, `Gnrc_Name`, `Tot_Clms`, `Tot_Drug_Cst`, `Tot_Benes`.
- `admissions.csv` — an unrelated diabetes-readmission dataset present in the repo but **not used**
  by `index.html`. Don't assume it's wired into the dashboard.

The two payment/prescriber datasets are joined client-side by NPI
(`covered_recipient_npi` == `Prscrbr_NPI`). Product-level joins between `product_1..5` and
`Brnd_Name` require uppercase normalization (done in code) since casing differs between sources
(e.g. `ENTRESTO` vs `Entresto`).

Known data caveats that the UI/footer must keep communicating (see PRD §5.4):
- Part D covers only Medicare Part D claims, not all prescribing.
- CMS suppresses beneficiary counts below 11 for privacy — small HCPs may show incomplete rx data.
- Payments tied to multiple products (`product_1..5`) are split evenly across those products when
  aggregating by-product totals — this is an estimate, not exact attribution.
- Correlation shown is not causation.

## Architecture of `index.html`

Everything lives in one file, structured as:

1. **Inline `<style>`** — CSS custom properties under `:root` define the theme; component styles
   follow (kpi cards, panels, filters, table, tabs, modal).
2. **Static HTML shell** — KPI grid, filter bar, two-column chart panels (scatter + breakdown tabs),
   ranking table with pager, and an empty `#modalRoot` for the HCP detail modal.
3. **Inline `<script>`**, organized around one global `state` object:
   - `state.npiMap: Map<npi, record>` is the central data store — one record per NPI, built by
     `getOrCreate(npi)` and populated by merging both CSVs during `init()`.
   - `init()` loads both CSVs via PapaParse (`download:true, header:true`), folds `open_payments.csv`
     rows into `npiMap` first, then folds `part_d_prescriber.csv` rows into the same map (matching by
     NPI, filling in name/city/state/specialty only if not already set by the other source).
   - Each record tracks `hasPayment`/`hasRx` flags plus per-product/per-brand sub-maps
     (`byProductPayment`, `byBrandRx`) used for the breakdown charts.
   - `applyFilters()` is the single re-render entrypoint: it filters `npiMap` values into
     `state.filtered` based on the search box + 4 selects, then calls `renderKpis()`,
     `renderScatter()`, `renderBreakdown()`, `renderTable()` in sequence. Any new filter or data
     transform should hook into this same pipeline rather than adding a parallel render path.
   - Charts (`scatterChart`, `breakdownChart`) are Chart.js instances stored on `state` and destroyed
     /recreated on every re-render rather than updated in place.
   - The ranking table is sorted client-side (`sortedFiltered()`) and paginated in-memory
     (`state.page`/`state.pageSize`); clicking a row opens `openDetail(npi)`, which renders a modal
     with up to 50 payment records and 50 rx records for that HCP.
4. Dependencies are loaded from CDN (`cdnjs`): PapaParse for CSV parsing, Chart.js for charts. No
   npm/package.json — adding a new dependency means adding another `<script>` tag.

## Open product decisions (from PRD §9)

The PRD flags these as unresolved — don't assume a direction without checking with the user:
- Whether to migrate off the static HTML file to a framework (Streamlit/Dash/Flask) is undecided.
- Data refresh cadence (manual vs. batch) is undecided.
- Access control scope (sales managers only vs. company-wide) is undecided; no auth exists today.
