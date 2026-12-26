# SoybeanQTLdb Integration Assessment

**Inspected Repository (read-only):** `https://github.com/lohanilab/soyQTLdb`  
**Live Database:** `https://lohanilab.github.io/soyQTLdb/`  
**Lab Website:** `https://lohanilab.com`  
**Last inspected:** 2026-12-26 (repo `updated_at: 2026-12-26T02:24:08Z`)

---

## 1. Existing Architecture (No Modifications Made)
`SoybeanQTLdb v1.0` is a static React + TypeScript + Vite + Tailwind application hosted on GitHub Pages, reading CSV/JSON datasets directly from `public/data/`.

### Coverage Documented in `lohanilab/soyQTLdb` README
- **16,661 QTL & GWAS records** (7,674 QTL + 8,987 GWAS associations)
- **1,888** screened or linked publications
- **457** meta-QTL & **49** QTL hotspots
- **269** cloned soybean genes
- **26** genetic maps (8,685 marker positions)
- **16** trait categories covering **1990–2026**
- Unified on **Williams 82 (`Wm82.a4`)** with assembly liftover metadata

### Key `public/data/` Files Observed
`qtl.csv` (8.3 MB), `publications.csv` (648 KB), `metaqtl.csv`, `hotspots.csv`, `cloned_genes.csv`, `candidate_genes.csv`, `putative_candidates.json`, `maps.csv`, `map_loci.csv`, `gene_expression_atlas.csv.gz`, `bad_dois.json`, `position_flags.json`.

---

## 2. Coordination Strategy (Zero Duplication)
- **Do not duplicate or overwrite `soyQTLdb`.** All 44 legacy prototype rows in this repository's `qtl.csv` and `gwas.csv` were quarantined after Crossref auditing.
- **Role of this repository:** Serve as the **verified, continuously discovered 2025–2026+ Soybean Literature Knowledge Base** (inspired by `openTALeffectors`) that complements `soyQTLdb`'s historical locus database.
- **Proposed next integration step (requires coordination with JRF / Dr. Lohani):**
  1. Cross-match our `VERIFIED` `doi`/`pmid` list against `soyQTLdb/public/data/publications.csv` (read-only) to identify which newly published 2025–2026 papers are not yet indexed in `soyQTLdb`.
  2. Export a clean `unindexed_qtl_gwas_candidates.csv` report flagging newly verified QTL/GWAS papers for the JRF to extract verified locus tables into `soyQTLdb`.
  3. Add exact DOI-matched outbound deep links from verified papers in this Literature Archive to `soyQTLdb` search pages once matched IDs are confirmed (never inferred by keywords alone).
