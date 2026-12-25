<div align="center">

# Open Soybean Genetics Knowledge Base

*A searchable, open-source platform for **Glycine max** literature, QTL intervals, and GWAS loci.*

![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=flat-square&logo=python&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

**128 Curated Papers** · **22 Published QTLs** · **22 GWAS Loci** · **20 Soybean Chromosomes (`Gm01`–`Gm20`)**

[Explore Guide PDF](./Open_Soybean_Genetics_KB_Guide.pdf) · [Architecture](./docs/ARCHITECTURE.md) · [Maintainer Guide](./docs/MAINTAINER_GUIDE.md)

</div>

---

## Overview

The **Open Soybean Genetics Knowledge Base** brings two complementary soybean research resources together in one fast, static-hostable web application:

1. **Literature Archive** *(modeled on `openTALeffectors`)* — A searchable, filterable archive of *Glycine max* molecular biology, population genetics, nodulation, photoperiod (`E1`–`E4`), pangenome, QTL, and GWAS publications fetched from OpenAlex.
2. **QTL & GWAS Catalogue** *(modeled on `WheatQTLdb V3.0`)* — Structured, schema-validated catalogues of published soybean QTL mapping intervals and GWAS SNP associations indexed across chromosomes `Gm01`–`Gm20`.

---

## Key Features

| Module | Highlights |
| :--- | :--- |
| **Homepage** | Botanical hero with DNA/chromosome schematic, live coverage stats, discovery cards, 4 recently curated papers, `Gm01`–`Gm20` overview, workflow diagram, popular topics, and educational concept cards. |
| **Literature Archive (`128`)** | Full-text search; Year, Topic, Journal, Sort, and **Saved Only** filters; **Export/Import Saved JSON**; 10-column table with **Open DOI** links, Open Access indicators, **Copy BibTeX/RIS**, **Export BibTeX**, **+ Suggest Record**, and pagination. |
| **QTL Catalogue (`22`)** | Interactive `All` / `Gm01`–`Gm20` chromosome pills, Trait Category & Min LOD filters, visual LOD bars, **Side-by-Side Comparison**, and **Export CSV**. |
| **GWAS Catalogue (`22`)** | Chromosome & Trait Category filters, Min `-log₁₀(p)` filter, significance bars, clickable **SoyBase** candidate gene links, automatic **QTL Overlap** badges, **Side-by-Side Comparison**, and **Export CSV**. |
| **Soybean Genome Explorer** | Two-row `Gm01`–`Gm20` vertical chromosome ideograms displaying real QTL (green), GWAS (blue), and candidate-gene (orange) markers with a selected chromosome info card. |
| **SoyGene Assistant** | Compact floating bottom-right icon with a first-time welcome popup; answers QTL/GWAS/chromosome/paper queries using the local dataset and links directly to matching views. |
| **Light & Dark Theme** | Warm ivory / forest-green botanical light mode matching scientific publishing aesthetics, plus an integrated dark mode toggle. |

---

## Repository Structure

```text
open-soybean-genetics-kb/
├── web/                        # React + TypeScript + Vite + Tailwind CSS frontend
│   ├── public/                 # Botanical imagery (soybean-bg.jpg), creator photo, _redirects
│   └── src/
│       ├── components/         # HomeSection.tsx, SoyGeneAssistant.tsx, and shared UI
│       ├── data/               # Compiled JSON datasets (literature, qtl, gwas)
│       └── App.tsx             # Single-view navigation & catalogue logic
├── pipeline/                   # Python 3.13 ingestion & Pydantic validation scripts
│   ├── fetch_literature.py     # Multi-query OpenAlex fetcher & DOI deduplicator
│   ├── validate_qtl_gwas.py    # Strict schema validator for QTL/GWAS CSV tables
│   └── requirements.txt
├── data/                       # Canonical CSV/JSON datasets (source of truth)
├── docs/
│   ├── ARCHITECTURE.md         # Tech stack, schemas & 4-week roadmap
│   └── MAINTAINER_GUIDE.md     # How lab members add new records
└── Open_Soybean_Genetics_KB_Guide.pdf  # Annotated feature & architecture guide
```

---

## Quick Start

### 1. Run the Web App (`web/`)
```bash
cd web
npm install
npm run dev
```
Open **`http://localhost:5173/`** in your browser.

### 2. Update Datasets (`pipeline/`)
```bash
pip install -r pipeline/requirements.txt

# Refresh literature corpus from OpenAlex
python pipeline/fetch_literature.py

# Validate edited QTL / GWAS CSV files
python pipeline/validate_qtl_gwas.py

# Sync JSON datasets to the web app
Copy-Item data/literature.json, data/qtl.json, data/gwas.json web/src/data/ -Force
```

---

## Deployment (Zero Watermark)

Ready for **Cloudflare Pages** (includes `web/public/_redirects` for SPA routing):

| Setting | Value |
| :--- | :--- |
| **Production branch** | `master` |
| **Framework preset** | `Vite` |
| **Root directory** | `web` |
| **Build command** | `npm run build` |
| **Output directory** | `dist` |

---

## Acknowledgements

Developed by **Parth Sharma** (Intern / Project Developer) under the academic guidance of **Dr. Neeta Lohani**, Department of Biotechnology, **Thapar Institute of Engineering & Technology**, Patiala, Punjab, India.

Reference platforms:
- [`openTALeffectors`](https://kamounlab.dreamhosters.com/openTALeffectors/) — Literature knowledge base model
- [`WheatQTLdb V3.0`](https://wheatqtldbv3.org/) — QTL & GWAS catalogue model
