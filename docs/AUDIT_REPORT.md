# Complete Audit Report — Open Soybean Genetics Knowledge Base

**Audit Date:** 2026-12-26  
**Branch:** `dev/scientific-curation`  
**Verification APIs Used:** NCBI PubMed E-utilities (`efetch` XML), Crossref REST API (`/works/{doi}`), Europe PMC REST API  
**Machine-readable evidence:** `data/audit/literature_audit_76.json`, `data/audit/qtl_gwas_doi_audit.json`, `data/audit/openalex_128_summary.json`, `data/audit/audit_log.json`

---

## 1. Summary of Legacy Datasets Audited

| Dataset | Source Commit | Records Audited | Finding | Action Taken |
| :--- | :--- | ---: | :--- | :--- |
| OpenAlex Literature (live on `4f1ebc9a`) | `6cdf169` | 128 | **102 / 128 (79.7%)** did not mention soybean / *Glycine max* / *Glycine soja* in title; year range **1968–2024** (**0 papers from 2025–2026**). | Replaced (historical summary saved in `data/audit/openalex_128_summary.json`). |
| PubMed Literature (superset of `HEAD`'s 73) | `541256d` | 76 | **68 `VERIFIED`**, **5 `REQUIRES REVIEW`**, **3 `REJECTED`** under strict PubMed + Crossref + relevance rules. | 68 published in `data/literature.json`; 5 queued in `data/review_queue.json`; 3 archived in `data/audit/rejected_records.json`. |
| Legacy `qtl.csv` (22) & `gwas.csv` (22) | `HEAD` | 44 rows (30 unique DOIs) | **12 DOIs returned HTTP 404**; **16 DOIs resolved to unrelated non-soybean papers** (e.g., human hematopoiesis, wild mice, durum wheat, *Euglena gracilis*); only **2 DOIs** mentioned soybean in Crossref title (numeric LOD/R²/position/p-value values unverified). | **All 44 rows quarantined** to `data/audit/rejected_legacy_qtl_gwas/`. Public `qtl.json`/`gwas.json` cleared (`[]`); UI now links to Lohani Lab's authoritative `SoybeanQTLdb v1.0`. |

---

## 2. Rejected PubMed Records (from 76-record audit)

| PMID | Title (truncated) | Reason |
| :--- | :--- | :--- |
| `pmid:42697802` | Corrigendum to "Dietary soybean or seaweed (*Kappaphycus* sp.) modulates taste-related gene..." | Off-target dietary corrigendum; abstract missing in PubMed XML. |
| `pmid:42945839` | Evaluation of soybean meal bioactive peptides and Spirulina powder as antibiotic alternatives on broiler... | Off-target poultry/broiler animal feed study. |
| `pmid:42703793` | Adaptation to Plant Defence in an Agricultural Insect Pest: Integrating Genome Scans... | Off-target insect pest study, not soybean genetics. |

---

## 3. Records Routed to Human Review Queue (from 76-record audit)

Exact records and automated verification notes are preserved in `data/review_queue.json`:
- `pmid:42966084`: *Quorum sensing-mediated rhizosphere engineering: Synthetic microbial consortia...* (tangential microbial/rhizosphere engineering review; 2026-10-28 epub vs. 2027 issue).
- `pmid:43091952`: *Special Issue: "Molecular Biology of Soybean".* (editorial notice, not a primary research study).
- `pmid:43176335`: *C1-2i Subclass ZAT Gene Family...* (soybean not in title; requires human relevance check).
- `pmid:42796907`: *MED Gene Family in Brassica napus...* (non-soybean primary organism).
- `pmid:43012680`: *Online Multimodal HILIC-ESI-HRMS/ICP-MS/MS Speciation...* (analytical nanoparticle chemistry study; flagged by `\bnanoparticle` filter).

---

## 4. Notable Date Reconciliation (2026 Online vs. 2027 Issue)

Several late-2026 online-ahead-of-print articles carry a `2027` print issue year in PubMed XML (e.g., `pmid:43207880`: online `2026-12-16` / issue `2027`; `pmid:42933500`: online `2026-10-26` / issue `2027`). The new schema stores `date_published_online` and `date_issue` separately and sets `year` to the online publication year when verified so recency is never misrepresented.

---

## 5. Legacy QTL/GWAS Crossref DOI Findings (30 Unique DOIs)

- **12 HTTP 404 (nonexistent):** `10.1007/s00122-019-03345-x`, `10.1007/s00122-019-03389-z`, `10.1007/s00122-020-03561-w`, `10.1007/s11032-019-0987-1`, `10.1094/phyto-05-18-0172-r`, `10.1186/s12870-020-02451-2`, `10.1270/jsbbs.17045`, `10.1534/genetics.110.114561`, `10.1534/genetics.118.301122`, `10.2135/cropsci2018.04.0211`, `10.3389/fpls.2021.654321`, `10.3389/fpls.2021.712345`.
- **16 Resolved to non-soybean/unrelated studies** (examples): `10.1038/s41588-020-0641-2` (*DNMT3A and TET2 mutations reshape hematopoiesis*), `10.1186/s12864-020-06911-5` (*Wild mice social network sizes*), `10.1093/pcp/pcu101` (*Euglena gracilis*), `10.1093/jxb/eraa123` (*Zygnema sp.*), `10.3389/fpls.2020.00891` (*Durum Wheat*).
- **2 Resolved to soybean papers** (`10.1093/nsr/nwaa110`, `10.1126/science.1228746`), but their row-level numeric values were not extracted from primary tables and remain quarantined until linked directly to `SoybeanQTLdb v1.0`.

Full per-DOI evidence is stored in `data/audit/qtl_gwas_doi_audit.json`.

---

## 6. Post-Audit Discovery Run (2025–2027)

Running `python pipeline/ingest_literature.py --mode discover` queried **PubMed + Europe PMC + Crossref** across 2025–2027 (dynamic window):
- **121** candidate records discovered
- **46** duplicates skipped
- **75** newly queued for human review in `data/review_queue.json` (total queue: **80** records)
- **0** automatically published (mandatory human-review gate enforced)
