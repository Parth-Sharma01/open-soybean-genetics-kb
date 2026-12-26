# Methodology, Sources & Maintenance Guide

## 1. Zero-Hallucination Policy
AI is **never** treated as a scientific source. Every public record in `data/literature.json` and `web/src/data/literature.json` must trace back to an authoritative database accession ID (`PMID` or Europe PMC ID), resolve against **Crossref** where a DOI exists (title Jaccard similarity ≥ 0.72), pass soybean genetics relevance screening, and carry `verification_status: "VERIFIED"`.

## 2. Authoritative APIs Used
- **NCBI PubMed E-utilities** (`esearch.fcgi`, `efetch.fcgi` XML)
- **Europe PMC REST API** (`/europepmc/webservices/rest/search`)
- **Crossref REST API** (`/works/{doi}`)

Rate limiting pauses are enforced between requests, and a descriptive academic `User-Agent` header is sent.

## 3. Dynamic Search Strategy (No Hardcoded Years)
`pipeline/ingest_literature.py` computes `start_year = current_year - 1` and `end_year = current_year + 1` dynamically at runtime so `2026`, `2027`, and future years are automatically covered. Queries target soybean/Glycine max/Glycine soja titles combined with QTL/GWAS, population genetics, molecular biology, candidate genes, biotic/abiotic stress, seed composition, yield, and nodulation terms.

## 4. Controlled Vocabulary Topics (12)
One paper may carry multiple categories:
`Molecular Biology`, `Population Genetics`, `Genetic Diversity`, `Functional Genomics`, `QTL Mapping`, `GWAS`, `Molecular Breeding`, `Disease Resistance`, `Abiotic Stress`, `Seed Composition`, `Yield and Agronomic Traits`, `Genomics and Bioinformatics`.

## 5. Verification Statuses
| Status | Meaning | Public? |
| :--- | :--- | :--- |
| `VERIFIED` | PubMed/source confirmed, Crossref DOI title match ≥ 0.72, authors/abstract present, relevance passed. | Yes |
| `PARTIALLY VERIFIED` | Exists in primary source, but DOI, Crossref check, abstract, or authors incomplete. | No (review queue) |
| `REQUIRES REVIEW` | Date conflict, DOI mismatch, editorial notice, or tangential/multi-crop relevance. | No (review queue) |
| `REJECTED` | Nonexistent ID, off-target study (dietary/broiler/insect pest/corrigendum), or unverified. | No (`data/audit/rejected_records.json`) |

## 6. Human Review & Maintenance Workflow
```bash
# 1. Discover new candidates (does NOT auto-publish!)
python pipeline/ingest_literature.py --mode discover

# 2. Inspect queued candidates
python pipeline/review_cli.py list --limit 25

# 3. Approve or reject with curator attribution and rationale
python pipeline/review_cli.py approve pmid:XXXXXXXX --reviewer "Name" --note "Verified on publisher page"
python pipeline/review_cli.py reject  pmid:XXXXXXXX --reviewer "Name" --note "Not soybean genetics"

# 4. Run validation and unit tests before committing
python pipeline/validate_dataset.py
pytest tests/test_validation.py -v
```

## 7. Automated Scheduled Updates
`.github/workflows/update-literature.yml` runs weekly (Mondays 06:00 UTC) and on manual dispatch. It runs **only** `--mode discover`, validates the public archive, executes `pytest`, and commits updates strictly to `data/review_queue.json`, `data/audit/`, and `data/reports/`.
