"""Expand verified soybean literature with:
  1. Key SoyBase / LegumeInfo datasource DOIs & cloned-gene references (via soyQTLdb read-only lists)
  2. Targeted PubMed queries (2010-2026) for sequencing resources, pangenomes, T2T genomes,
     validated/cloned soybean genes, CRISPR, and high-impact QTL/GWAS/population genetics.

Every single candidate is independently resolved through NCBI PubMed XML + Crossref REST API
(title overlap >= 0.72) and screened by strict Glycine max genetics rules.
"""

from __future__ import annotations

import concurrent.futures as cf
import csv
import datetime as dt
import io
import json
import re
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

from expand_2024_2026 import (  # noqa: E402
    check_crossref_one,
    load_json,
    norm_title,
    save_json,
    screen_strict,
    strip_html,
)
from ingest_literature import (  # noqa: E402
    ESEARCH_URL,
    USER_AGENT,
    assign_controlled_topics,
    efetch_pubmed,
    esearch_pubmed,
    title_similarity,
)
from schema import LiteratureRecord  # noqa: E402

DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

SOYQTLDB_PUBS = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/publications.csv"
SOYQTLDB_CLONED = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/cloned_genes.csv"


def norm_doi(raw: str | None) -> str | None:
    if not raw:
        return None
    s = re.sub(r"^https?://(dx\.)?doi\.org/", "", str(raw).strip().lower())
    s = s.removeprefix("doi:").strip().rstrip(".,;)")
    return s if re.match(r"^10\.\d{4,9}/[^\s]+$", s) else None


def pmids_from_dois(dois: list[str]) -> list[str]:
    """Batch-resolve DOIs to PMIDs via PubMed esearch (chunks of 20)."""
    pmids: list[str] = []
    seen: set[str] = set()
    for i in range(0, len(dois), 20):
        chunk = dois[i : i + 20]
        term = " OR ".join(f'"{d}"[DOI]' for d in chunk)
        try:
            r = requests.get(
                ESEARCH_URL,
                params={"db": "pubmed", "term": term, "retmax": 50, "retmode": "json"},
                headers={"User-Agent": USER_AGENT},
                timeout=25,
            )
            r.raise_for_status()
            for p in r.json().get("esearchresult", {}).get("idlist", []):
                if p not in seen:
                    seen.add(p)
                    pmids.append(p)
            time.sleep(0.35)
        except Exception as exc:
            print(f"  WARN DOI batch: {exc}")
    return pmids


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    approved = load_json(DATA_DIR / "literature.json")
    queue = load_json(DATA_DIR / "review_queue.json")
    rejected = load_json(AUDIT_DIR / "rejected_records.json")
    audit_log = load_json(AUDIT_DIR / "audit_log.json")

    seen_ids = {r["id"] for r in approved + queue + rejected}
    seen_dois = {r["doi"].lower() for r in approved + queue + rejected if r.get("doi")}
    seen_titles = {norm_title(r["title"]) for r in approved + queue + rejected if r.get("title")}

    # 1. Collect SoyBase/soyQTLdb key datasource DOIs & cloned-gene PMIDs/DOIs
    print("Fetching SoyBase datasource & cloned-gene references from lohanilab/soyQTLdb (read-only)...")
    r_pubs = requests.get(SOYQTLDB_PUBS, timeout=45)
    r_pubs.raise_for_status()
    pubs_rows = list(csv.DictReader(io.StringIO(r_pubs.text)))

    r_cg = requests.get(SOYQTLDB_CLONED, timeout=45)
    r_cg.raise_for_status()
    cg_rows = list(csv.DictReader(io.StringIO(r_cg.text)))

    target_dois: list[str] = []
    target_pmids: list[str] = []
    seen_td: set[str] = set()
    seen_tp: set[str] = set()

    # Cloned gene references (PMIDs or DOIs)
    for row in cg_rows:
        ref = row.get("references") or ""
        for pm in re.findall(r"(?:PMID[:\s]*|pubmed/)(\d{6,9})", ref, re.I):
            if f"pmid:{pm}" not in seen_ids and pm not in seen_tp:
                seen_tp.add(pm)
                target_pmids.append(pm)
        for dm in re.findall(r"(10\.\d{4,9}/[^\s,;)\]]+)", ref):
            d = norm_doi(dm)
            if d and d not in seen_dois and d not in seen_td:
                seen_td.add(d)
                target_dois.append(d)

    # Top 260 SoyBase/Curated/GWAS/QTL datasource papers sorted by record contribution
    pubs_sorted = sorted(
        pubs_rows,
        key=lambda r: (int(r["records"]) if str(r.get("records", "")).isdigit() else 0, str(r.get("year") or "")),
        reverse=True,
    )
    for row in pubs_sorted:
        d = norm_doi(row.get("doi"))
        if d and d not in seen_dois and d not in seen_td:
            seen_td.add(d)
            target_dois.append(d)
            if len(target_dois) >= 280:
                break

    print(f"Collected {len(target_dois)} SoyBase/cloned-gene DOIs and {len(target_pmids)} direct PMIDs.")
    resolved_doi_pmids = pmids_from_dois(target_dois)
    for p in resolved_doi_pmids:
        if f"pmid:{p}" not in seen_ids and p not in seen_tp:
            seen_tp.add(p)
            target_pmids.append(p)
    print(f"Resolved {len(resolved_doi_pmids)} DOIs to PubMed PMIDs.")

    # 2. Targeted PubMed queries (2010-2026) for sequencing resources, validated genes, CRISPR & 2020-2024 QTL/GWAS
    soy = '("Glycine max"[Title] OR "soybean"[Title] OR "Glycine soja"[Title])'
    queries = [
        ("seq_pangenome_t2t", f'{soy} AND ("reference genome"[Title/Abstract] OR "pangenome"[Title/Abstract] OR "pan-genome"[Title/Abstract] OR "telomere-to-telomere"[Title/Abstract] OR "whole-genome resequencing"[Title/Abstract] OR "Williams 82"[Title/Abstract] OR "SoyBase"[Title/Abstract]) AND ("2010/01/01"[PDAT] : "2026/12/31"[PDAT])', 80),
        ("cloned_validated_genes", f'{soy} AND ("map-based cloning"[Title/Abstract] OR "positional cloning"[Title/Abstract] OR "functionally validated"[Title/Abstract] OR "cloned gene"[Title/Abstract] OR "complementation"[Title/Abstract] OR "knockout"[Title/Abstract]) AND ("2015/01/01"[PDAT] : "2026/12/31"[PDAT])', 80),
        ("crispr_editing_all", f'{soy} AND ("CRISPR"[Title/Abstract] OR "Cas9"[Title/Abstract] OR "genome editing"[Title/Abstract] OR "base editing"[Title/Abstract]) AND ("2018/01/01"[PDAT] : "2026/12/31"[PDAT])', 70),
        ("qtl_gwas_2022_2023", f'{soy} AND ("QTL"[Title/Abstract] OR "GWAS"[Title/Abstract] OR "genome-wide association"[Title/Abstract]) AND ("2022/01/01"[PDAT] : "2023/12/31"[PDAT])', 90),
        ("popgen_2018_2023", f'{soy} AND ("population genetics"[Title/Abstract] OR "domestication"[Title/Abstract] OR "genetic diversity"[Title/Abstract] OR "selective sweep"[Title/Abstract]) AND ("2018/01/01"[PDAT] : "2023/12/31"[PDAT])', 70),
    ]
    for qname, qstr, rmax in queries:
        try:
            ids = esearch_pubmed(qstr, retmax=rmax)
            new_ids = [p for p in ids if f"pmid:{p}" not in seen_ids and p not in seen_tp]
            for p in new_ids:
                seen_tp.add(p)
                target_pmids.append(p)
            print(f"  {qname}: {len(ids)} hits ({len(new_ids)} new)")
            time.sleep(0.25)
        except Exception as exc:
            print(f"  WARN {qname}: {exc}")

    print(f"Total new PMIDs to fetch: {len(target_pmids)}")
    raw_records = efetch_pubmed(target_pmids)
    print(f"Fetched PubMed XML for {len(raw_records)} records. Screening...")

    candidates: list[dict[str, Any]] = []
    newly_rejected = 0
    for c in raw_records:
        c["title"] = strip_html(c.get("title", ""))
        nt = norm_title(c["title"])
        doi = (c.get("doi") or "").strip().lower() or None
        if not c["title"] or len(c["title"]) < 8:
            continue
        if c["id"] in seen_ids or nt in seen_titles or (doi and doi in seen_dois):
            continue
        rel_status, rel_reason = screen_strict(c["title"], c.get("abstract") or "")
        if rel_status != "pass":
            if rel_status == "reject" and any(k in c["title"].lower() for k in ("soybean", "glycine max", "glycine soja")):
                seen_ids.add(c["id"])
                seen_titles.add(nt)
                if doi:
                    seen_dois.add(doi)
                rejected.append({
                    "id": c["id"],
                    "title": c["title"],
                    "authors": c.get("authors", []),
                    "year": c.get("issue_year") or 2024,
                    "date_published_online": c.get("date_published_online"),
                    "date_issue": c.get("date_issue"),
                    "journal": c.get("journal") or "Not reported",
                    "doi": doi,
                    "pmid": c.get("pmid"),
                    "pmcid": c.get("pmcid"),
                    "abstract": None,
                    "topics": assign_controlled_topics(c["title"], "", c.get("keywords", [])),
                    "keywords": c.get("keywords", []),
                    "source_database": "PubMed",
                    "source_id": c["source_id"],
                    "source_url": c["source_url"],
                    "open_access_url": c.get("open_access_url"),
                    "open_access_verified": c.get("open_access_verified", False),
                    "verification_status": "REJECTED",
                    "last_verified": None,
                    "evidence": {
                        "pubmed_checked": True,
                        "pubmed_title_match": 1.0,
                        "crossref_checked": False,
                        "crossref_status": None,
                        "crossref_title_match": None,
                        "europe_pmc_checked": False,
                        "europe_pmc_id": None,
                        "relevance_passed": False,
                        "relevance_reason": rel_reason,
                        "retrieved_at": now_iso,
                        "notes": [rel_reason],
                    },
                    "genes": [],
                })
                audit_log.append({
                    "timestamp": now_iso,
                    "record_id": c["id"],
                    "action": "REJECTED",
                    "actor": "expand_landmark_and_soybase",
                    "previous_value": None,
                    "reason": rel_reason,
                    "source": "PubMed",
                })
                newly_rejected += 1
            continue

        if not doi or not c.get("authors") or not c.get("abstract") or not c.get("journal"):
            continue
        candidates.append(c)

    print(f"Crossref verifying {len(candidates)} screened candidates...")
    cr_results: dict[str, dict[str, Any]] = {}
    with cf.ThreadPoolExecutor(max_workers=4) as ex:
        fut_map = {ex.submit(check_crossref_one, c["doi"]): c["id"] for c in candidates}
        for fut in cf.as_completed(fut_map):
            cr_results[fut_map[fut]] = fut.result()

    newly_approved = 0
    cr_failed = 0
    added_years: Counter[int] = Counter()

    for c in candidates:
        cr = cr_results.get(c["id"], {})
        if cr.get("status") != "ok":
            cr_failed += 1
            continue
        sim = title_similarity(c["title"], cr.get("title", ""))
        if sim < 0.72:
            cr_failed += 1
            continue

        date_online = c.get("date_published_online") or cr.get("date_online")
        date_issue = c.get("date_issue") or cr.get("date_print")
        year = c.get("issue_year")
        notes: list[str] = []
        if date_online:
            m = re.match(r"(\d{4})", date_online)
            if m:
                oy = int(m.group(1))
                if year and year > oy:
                    notes.append(f"Ahead of Print: online {date_online}, issue {date_issue or year}.")
                year = oy
        if not year or year < 1990 or year > 2026:
            continue

        nt = norm_title(c["title"])
        doi = c["doi"].strip().lower()
        if c["id"] in seen_ids or nt in seen_titles or doi in seen_dois:
            continue

        rec_dict = {
            "id": c["id"],
            "title": c["title"],
            "authors": c["authors"],
            "year": year,
            "date_published_online": date_online,
            "date_issue": date_issue,
            "journal": c["journal"],
            "doi": doi,
            "pmid": c.get("pmid"),
            "pmcid": c.get("pmcid"),
            "abstract": strip_html(c.get("abstract") or ""),
            "topics": assign_controlled_topics(c["title"], c.get("abstract") or "", c.get("keywords", [])),
            "keywords": [strip_html(k) for k in c.get("keywords", []) if strip_html(k)],
            "source_database": "PubMed",
            "source_id": c["source_id"],
            "source_url": c["source_url"],
            "open_access_url": c.get("open_access_url"),
            "open_access_verified": bool(c.get("open_access_verified")),
            "verification_status": "VERIFIED",
            "last_verified": today,
            "evidence": {
                "pubmed_checked": True,
                "pubmed_title_match": 1.0,
                "crossref_checked": True,
                "crossref_status": "ok",
                "crossref_title_match": sim,
                "europe_pmc_checked": False,
                "europe_pmc_id": None,
                "relevance_passed": True,
                "relevance_reason": "Confirmed Glycine max / soja genetics & genomics relevance",
                "retrieved_at": now_iso,
                "notes": notes,
            },
            "genes": [],
        }
        try:
            validated = LiteratureRecord(**rec_dict).model_dump()
        except Exception:
            continue

        approved.append(validated)
        seen_ids.add(c["id"])
        seen_titles.add(nt)
        seen_dois.add(doi)
        newly_approved += 1
        added_years[year] += 1
        audit_log.append({
            "timestamp": now_iso,
            "record_id": c["id"],
            "action": "VERIFIED",
            "actor": "expand_landmark_and_soybase",
            "previous_value": None,
            "reason": f"PubMed XML + Crossref DOI verified (title match={sim}) from SoyBase/landmark expansion.",
            "source": "PubMed+Crossref",
        })

    approved.sort(
        key=lambda r: (r.get("date_published_online") or str(r.get("year") or ""), r["id"]),
        reverse=True,
    )
    save_json(DATA_DIR / "literature.json", approved)
    save_json(WEB_DATA_DIR / "literature.json", approved)
    save_json(AUDIT_DIR / "rejected_records.json", rejected)
    save_json(AUDIT_DIR / "audit_log.json", audit_log)

    print(json.dumps({
        "newly_approved": newly_approved,
        "added_year_span": f"{min(added_years)}-{max(added_years)}" if added_years else "none",
        "total_verified": len(approved),
        "newly_rejected": newly_rejected,
        "crossref_failed_or_low_match": cr_failed,
    }, indent=2))


if __name__ == "__main__":
    main()
