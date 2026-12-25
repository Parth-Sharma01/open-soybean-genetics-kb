# Architecture & Tech Stack Plan

## Overview

This project is designed to be delivered within a 1-month remote internship and remain easy for a research lab to maintain and extend.

## Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React + TypeScript + Vite + Tailwind CSS | Fast build, static-hostable (GitHub Pages / Cloudflare Pages / Vercel), zero backend ops cost. |
| **Search & Tables** | Client-side indexing (Fuse.js / TanStack Table) | Instantaneous filtering across thousands of papers and QTL/GWAS records. |
| **Data Pipeline** | Python 3.13 (`requests`, `pydantic`, `pandas`) | Clean ingestion from OpenAlex/PubMed/EuropePMC and strict schema validation for QTL/GWAS tables. |
| **Data Format** | JSON (runtime) + CSV/TSV (curation) | Researchers can curate in Excel/Google Sheets (CSV) and compile to typed JSON for the web app. |

---

## Part 1: Literature Knowledge Base (Modeled on `openTALeffectors`)

### Core Features
- **Full-text & Faceted Search**: Search by title, abstract, authors, genes, traits, and keywords.
- **Filters**: Publication year, research area (Molecular Biology, Population Genetics, Genomics, etc.), journal, open-access status.
- **Paper Cards & Detail Modal**: Authors, year, journal, abstract, DOI link, PubMed/PMCID link, and one-click BibTeX/RIS citation export.
- **Automated Ingestion**: Python script querying OpenAlex / Europe PMC for *Glycine max* / soybean molecular biology & population genetics literature, deduplicating by DOI.

### Literature Record Schema (`data/literature.json`)
```json
{
  "id": "doi:10.1000/xyz",
  "title": "string",
  "authors": ["string"],
  "year": 2024,
  "journal": "string",
  "doi": "string",
  "pmid": "string | null",
  "abstract": "string",
  "topics": ["Molecular Biology", "Population Genetics"],
  "genes": ["GmFT2a"],
  "open_access_url": "string | null"
}
```

---

## Part 2: QTL & GWAS Catalogue (Modeled on `WheatQTLdb V3.0`)

### Core Features
- **Dual Catalogue Tabs**: Dedicated views for **QTL** and **GWAS** records.
- **Genomic & Trait Filtering**: Filter by chromosome (`Gm01`–`Gm20`), trait category (Yield, Seed Protein, Oil, Disease Resistance, Abiotic Stress), LOD / -log10(p) threshold, population/panel, and reference genome (`Wm82.a2.v1` / `Wm82.a4.v1`).
- **Export**: Download filtered subsets as CSV/TSV.
- **Cross-linking**: Each QTL/GWAS entry links back to its source paper in Part 1 via DOI/PMID.

### QTL Schema (`data/qtl.csv`)
`qtl_id, trait, trait_category, chromosome, start_pos, end_pos, flanking_markers, lod_score, r2_percent, population, parents, environment, genome_build, doi`

### GWAS Schema (`data/gwas.csv`)
`gwas_id, snp_id, trait, trait_category, chromosome, position, p_value, minus_log10_p, maf, effect_size, candidate_genes, panel_size, genome_build, doi`

---

## 4-Week Internship Roadmap

- **Week 1**: Finalize schemas, build Python literature fetcher (`OpenAlex`/`PubMed`), curate initial soybean paper corpus, scaffold Part 1 UI.
- **Week 2**: Complete Part 1 (search, facet filters, BibTeX export, responsive UI) and deploy preview.
- **Week 3**: Build Python QTL/GWAS validator, curate initial QTL & GWAS datasets, implement Part 2 tables & filters.
- **Week 4**: Cross-link Part 1 & Part 2, add CSV/TSV export, write maintainer documentation, final QA & deployment.
