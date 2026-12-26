# Scientific Audit & Curation Report

**Database:** Open Soybean Genetics Knowledge Base (*Glycine max*)  
**Last Updated:** 2026-12-26  
**Supervisor:** Dr. Neeta Lohani, Thapar Institute of Engineering & Technology  
**Policy:** Zero-Hallucination Protocol (PubMed + Europe PMC + Crossref verification; strict Null Rule; read-only sync with `SoybeanQTLdb v1.0`).

---

## 1. Current Verified Inventory

| Dataset | Count | Verification Status | Coverage |
| :--- | ---: | :--- | :--- |
| **Verified Literature (`data/literature.json`)** | **388** | `VERIFIED` (PubMed XML + Crossref title match ≥ 0.72; 2024–2026) | **2024:** 125 · **2025:** 116 · **2026:** 147 (Ahead of Print labeled) |
| **Pending Cross-Check (`data/review_queue.json`)** | **38** | `REQUIRES REVIEW` / `PARTIALLY VERIFIED` (held off public archive) | Displayed transparently in dedicated Review tab |
| **Rejected Audit Log (`data/audit/rejected_records.json`)** | **20** | `REJECTED` (off-target / non-soybean / insect pests / corrigenda) | Preserved for full auditability |
| **QTL Preview (`data/qtl.json`, `data/qtl.csv`)** | **200** | `VERIFIED` (synced read-only from `SoybeanQTLdb v1.0` + Crossref checked) | **2020–2026** (2024: 65, 2025: 79, 2026: 17), **Gm01–Gm20** (20/20) |
| **GWAS Preview (`data/gwas.json`, `data/gwas.csv`)** | **200** | `VERIFIED` (synced read-only from `SoybeanQTLdb v1.0` + Crossref checked) | **2021–2026** (2024: 41, 2025: 61, 2026: 84), **Gm01–Gm20** (20/20) |
| **Unique QTL/GWAS DOIs Verified** | **57 / 57** | Crossref HTTP 200 + title/soybean overlap confirmed (`0` failures) | `data/audit/soyqtldb_sync_report.json` |

---

## 2. Bidirectional Cross-Match with `SoybeanQTLdb v1.0`

Read-only comparison against `https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/publications.csv` (**1,888 publications**):

- **153** of our 388 verified papers (2024–2026) are **already indexed** in `SoybeanQTLdb v1.0` (deep-linked with exact locus counts or screened status).
- **235** of our 388 verified papers are **newly discovered** and **not yet indexed** in `SoybeanQTLdb v1.0` (candidates for Dr. Lohani & the JRF).
- **3** of the 38 pending-review papers already appear in `SoybeanQTLdb v1.0`.

Excel-ready cross-check CSV files for supervisor sign-off are generated in `data/audit/cross_check_packet/`:
- `verified_literature_for_review.csv`
- `pending_review_for_maam.csv`
- `rejected_audit_log.csv`
- `qtl_preview_for_maam.csv`
- `gwas_preview_for_maam.csv`

---

## 3. Historical Audits Preserved

- **Legacy OpenAlex 128 (`6cdf169`):** 102/128 (79.7%) lacked soybean/*Glycine* in the title; covered 1968–2024 (zero 2025–2026 records). Replaced by PubMed + Europe PMC + Crossref pipeline (`pipeline/ingest_literature.py`).
- **Legacy QTL/GWAS 44 Prototype Rows:** Auditing 30 unique DOIs via Crossref (`data/audit/qtl_gwas_doi_audit.json`) found **12 HTTP 404 DOIs** and **16 unrelated non-soybean papers** (only 2 matched soybean titles, with unverified row values). Quarantined to `data/audit/rejected_legacy_qtl_gwas/` and replaced by Crossref-verified **2024–2026** `SoybeanQTLdb v1.0` records.
- **2027 Publication Date Fix:** Late-2026 online articles carrying 2027 print issue years are now stored with separate `date_published_online` and `date_issue` fields, dated to their online year (`2026`), and tagged `Ahead of Print (2027 issue)`.

---

## 4. Automated Hygiene & Validation Checks

Adapted from `lohanilab/soyQTLdb` (`scripts/validate_data.py`) and enforced in `pipeline/validate_dataset.py` + `tests/test_validation.py`:
- Pydantic schema validation, controlled topic vocabulary, URL/DOI regex checks, duplicate ID/DOI/title detection.
- Public archive gate blocking any non-`VERIFIED` record.
- Placeholder blacklist (`-`, `--`, `n/a`, `nil`, `none`, `nan`, `nd`, `–`, `—`, etc.).
- Real `Wm82.a4` chromosome length bounds (`data/chromosomes.json`) and numeric sanity caps (`0 < LOD <= 200`, `0 < PVE <= 100`, `0 < p_value <= 1`).
- Exact sync check between `data/` and `web/src/data/`.
