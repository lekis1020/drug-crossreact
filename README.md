# Drug Cross-Reactivity Graph

Interactive graph visualization of drug cross-reactivity relationships, designed for allergists and clinical immunologists. Covers antibiotic (beta-lactam), iodinated CT contrast media, and selected anticancer-drug hypersensitivity cross-signals.

![Tech](https://img.shields.io/badge/React-TypeScript-blue) ![Graph](https://img.shields.io/badge/Cytoscape.js-Graph-green) ![License](https://img.shields.io/badge/license-MIT-gray)

## Features

### Antibiotic Mode

- **Interactive force graph** — 61 antibiotics across 14 drug classes with Cytoscape.js cose-bilkent layout
- **R1 side-chain model** — Beta-lactam cross-reactivity based on 15 R1 structural groups
- **4 risk levels** — High / Disputed / Moderate / Low with distinct edge styling
- **Spectrum tags** — MRSA, Pseudomonas, Anaerobe, Atypical, ESBL coverage badges on nodes
- **Evidence-linked** — PMID/DOI links to PubMed for every cross-reactivity claim (24+ references)
- **Subgroup clustering** — Ceph 1G→5G, Penicillin subtypes, organized by clinical spectrum
- **Safe alternatives** — Shows drugs with no reported cross-reactivity for a selected drug
- **Class & risk filtering** — Toggle 14 drug classes and 4 risk levels independently

### CT Contrast Mode

- **10 iodinated contrast agents** across 4 formulation groups
- **8 reviewed agent pairs and 13 published observations** with immediate and non-immediate reaction filters
- **Evidence details** show the index agent, the agent tested or administered afterward, the study method, the result, and the source

### Oncology Mode

- **14 anticancer agents and formulations** across platinum compounds, taxanes, asparaginase products, and anthracyclines
- **10 reviewed pairs and 25 published observations** with separate filters for skin testing, drug administration, and enzyme activity
- **Directional evidence** with study outcomes, limitations, and links to the original papers
- **Brand-name search** includes Taxol, Taxotere, Abraxane, Erwinaze, and Rylaze

### Shared

- **Ingredient + brand-name search** — Product-name queries auto-resolve to active ingredient nodes
- **Top tab navigation** — Header tabs for `항생제 / 조영제 / 항암제` direct mode access
- **Glass-morphism dark UI** — Tailwind CSS v4 dark theme with blur/transparency
- **DB freshness display** — Header shows last database update and monitoring timestamps
- **GitHub Pages deployment** — Automated via GitHub Actions

## Data Sources

### Antibiotic Database (`crossreact_prediction_db.json`)

| Key | Count |
|-----|-------|
| `literature_confirmed_pairs` | 39 curated edges |
| `r1_groups` | 15 structural groups |
| `drug_r1_map` | 32 drugs mapped |
| `drug_structures` | 25 SMILES structures |
| `prediction_rules` | 7 model rules |
| `literature_monitoring.records` | 16 monitored entries |
| Referenced PMIDs | 24+ |

Key papers: Trubiano 2017, Stevenson 2026, Hutten 2025, Romano, Zagursky

### Contrast Database (`contrast_crossreact_db.json`)

- v0.2 covers intravascular iodinated contrast exposure. The graph describes study findings in selected patients. Formulation groups organize the nodes.
- Pairs without reviewed evidence have unknown risk in this database. The listed observations do not estimate an individual patient's risk with a different agent.
- Details and source locations are in the [CT contrast evidence review](docs/ct-contrast-evidence-review.md).

### Oncology Database (`oncology_crossreact_db.json`)

- v0.2 links agent pairs with published observations and uses groups to organize the graph. Each observation records the index agent, assessment method, result, study limitations, PMID, and source location.
- An edge may include positive or negative findings. Pairs without reviewed evidence have unknown risk in this database.
- See the [oncology evidence review](docs/oncology-evidence-review.md) for the search scope, source locations, and evidence gaps. Run the data and graph checks with `node --test scripts/oncology-data.test.mjs`.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`

## Deployment (GitHub Pages)

1. In GitHub → **Settings → Pages**, set **Source** to **GitHub Actions**.
2. Push to `main` or `master` (or run the workflow manually).
3. Workflow: `.github/workflows/deploy-pages.yml`

`vite.config.ts` automatically resolves the correct `base` path for both user/org pages and project pages.

## Scheduled Literature Monitoring

Two independent monitoring workflows watch PubMed for new cross-reactivity evidence:

| Workflow | Script | Schedule |
|----------|--------|----------|
| `.github/workflows/update-literature-monitoring.yml` | `scripts/update-literature-monitoring.mjs` | Weekly |
| `.github/workflows/update-contrast-literature-monitoring.yml` | `scripts/update-contrast-literature-monitoring.mjs` | Weekly |

Manual runs:

```bash
npm run update:literature           # antibiotic
npm run update:contrast:literature  # CT contrast
```

Each workflow updates its respective JSON database under `literature_monitoring.records` and opens an automated PR (`automation/literature-monitoring` or `automation/contrast-literature-monitoring`) for review.

For CT contrast, the search timestamp advances after a successful PubMed run. Database update and evidence review dates reflect curated changes. Run the CT contrast data and monitoring regression checks with `node --test scripts/contrast-data.test.mjs scripts/update-contrast-literature-monitoring.test.mjs`.

### GitHub setup for monitoring

1. Repository → **Settings → Actions → General**
   - Workflow permissions: **Read and write permissions**
   - Enable: **Allow GitHub Actions to create and approve pull requests**
2. Repository → **Actions** → run each monitor manually once to validate.
3. Review auto-created PRs — only merge clinically relevant updates.

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Cytoscape.js + cose-bilkent layout
- Tailwind CSS v4

## License

MIT
