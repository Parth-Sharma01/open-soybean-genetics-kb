"""Independent cross-verification audit for existing literature, QTL, and GWAS records.

Verifies every record in `541256d:data/literature.json` (76 records, superset of HEAD's 73),
summarizes `6cdf169:data/literature.json` (128 OpenAlex records from deployment 4f1ebc9a),
and independently checks every unique DOI in `data/qtl.csv` and `data/gwas.csv` via Crossref.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
AUDIT_DIR = ROOT / "data" / "audit"
AUDIT_DIR.mkdir(parents=True, exist_ok=True)

USER_AGENT = "OpenSoybeanGeneticsKB/2.0 (academic-curation; mailto:research@thapar.edu)"
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})

EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
CROSSREF_URL = "https://api.crossref.org/works/"

SOYBEAN_TERMS = (
    "soybean",
    "glycine max",
    "glycine soja",
    "soja",
    "bradyrhizobium",
)

OFF_TARGET_PATTERNS = (
    r"\binsect pest\b",
    r"\bcancer\b",
    r"\bpatient",
    r"\bclinical trial\b",
    r"\bmouse\b",
    r"\bmice\b",
    r"\brats\b",
    r"\bhuman\b",
    r"\bsoy sauce\b",
    r"\bfermented food\b",
    r"\btofu\b",
    r"\bsoymilk\b",
    r"\bsoybean oil biodiesel\b",
    r"\blivestock\b",
    r"\bbroiler",
    r"\bpoultry\b",
    r"\bdietary\b",
    r"\bmicroplastic",
    r"\bpackaging film\b",
)

GENETICS_TERMS = (
    "gene", "genes", "genetic", "genetics", "genomic", "genomics", "genome",
    "qtl", "gwas", "snp", "marker", "allele", "locus", "loci", "haplotype",
    "transcriptom", "proteom", "metabolom", "expression", "crispr", "mutagenesis",
    "breeding", "trait", "yield", "protein", "oil", "isoflavone", "nodulat",
    "nitrogen fixation", "symbio", "flowering", "maturity", "photoperiod",
    "architecture", "height", "seed weight", "shattering", "drought", "salinit",
    "salt", "flood", "waterlog", "heat", "cold", "stress", "resistance", "scn",
    "nematode", "smv", "mosaic virus", "phytophthora", "rust", "fusarium",
    "pathogen", "defense", "defence", "diversity", "domestication", "evolution",
    "population", "pangenome", "epigenet", "methylation", "mirna", "lncrna",
    "transcription factor", "kinase", "family", "cloning", "fine mapping",
    "association", "heritability", "chlorosis", "iron deficiency",
)


def norm_text(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def title_similarity(a: str, b: str) -> float:
    ta = set(norm_text(a).split())
    tb = set(norm_text(b).split())
    if not ta or not tb:
        return 0.0
    return round(len(ta & tb) / len(ta | tb), 3)


def check_soybean_relevance(title: str, abstract: str) -> tuple[bool, str]:
    tl = (title or "").lower()
    al = (abstract or "").lower()
    title_has_soy = any(t in tl for t in ("soybean", "glycine max", "glycine soja"))
    abs_has_soy = any(t in al for t in ("soybean", "glycine max", "glycine soja"))
    combined = f"{tl} {al}"

    for pat in OFF_TARGET_PATTERNS:
        if re.search(pat, tl):
            return False, f"Title matches off-target pattern: {pat}"

    if not title_has_soy:
        if abs_has_soy:
            return False, "Soybean not in title (possible indirect/multi-crop/pest mention); requires human review"
        return False, "Neither title nor abstract mentions soybean/Glycine max/Glycine soja"

    if not any(g in combined for g in GENETICS_TERMS):
        return False, "Contains soybean in title but lacks genetics/genomics/molecular biology terminology"

    # Flag pure rhizosphere/food/animal/chemical-processing studies for review
    if re.search(r"\b(rhizosphere engineering|microbial consortia|biochar|wastewater|nanoparticle synthesis|animal feed)\b", tl):
        return False, "Tangential agronomic/microbial/non-core genetics topic in title"

    return True, "Soybean and genetics/genomics terminology confirmed in title/abstract"


def fetch_pubmed_batch(pmids: list[str]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for i in range(0, len(pmids), 50):
        chunk = pmids[i : i + 50]
        r = SESSION.get(EFETCH_URL, params={"db": "pubmed", "id": ",".join(chunk), "retmode": "xml"}, timeout=45)
        r.raise_for_status()
        root = ET.fromstring(r.text)
        for art in root.findall(".//PubmedArticle"):
            pmid = art.findtext(".//MedlineCitation/PMID") or ""
            title_el = art.find(".//Article/ArticleTitle")
            title = "".join(title_el.itertext()).strip() if title_el is not None else ""
            journal = art.findtext(".//Article/Journal/Title") or ""

            # Issue / print year
            issue_year_raw = (
                art.findtext(".//Article/Journal/JournalIssue/PubDate/Year")
                or art.findtext(".//Article/Journal/JournalIssue/PubDate/MedlineDate")
                or ""
            )
            issue_year = None
            m = re.search(r"(19|20)\d{2}", issue_year_raw)
            if m:
                issue_year = int(m.group(0))

            # Electronic / ArticleDate (online publication date)
            epub_date = None
            ad = art.find(".//Article/ArticleDate[@DateType='Electronic']")
            if ad is not None:
                y, mo, d = ad.findtext("Year"), ad.findtext("Month"), ad.findtext("Day")
                if y:
                    epub_date = f"{y}-{(mo or '01').zfill(2)}-{(d or '01').zfill(2)}"

            authors = []
            for au in art.findall(".//Article/AuthorList/Author"):
                last = au.findtext("LastName") or ""
                fore = au.findtext("ForeName") or ""
                if last or fore:
                    authors.append(f"{fore} {last}".strip())

            abs_parts = ["".join(ab.itertext()).strip() for ab in art.findall(".//Article/Abstract/AbstractText")]
            abstract = " ".join(p for p in abs_parts if p)

            doi = ""
            pmcid = ""
            for aid in art.findall(".//PubmedData/ArticleIdList/ArticleId"):
                t = aid.attrib.get("IdType")
                if t == "doi" and aid.text:
                    doi = aid.text.strip().lower()
                elif t == "pmc" and aid.text:
                    pmcid = aid.text.strip()

            out[pmid] = {
                "pmid": pmid,
                "title": title,
                "authors": authors,
                "author_count": len(authors),
                "journal": journal,
                "issue_year": issue_year,
                "issue_date_raw": issue_year_raw,
                "epub_date": epub_date,
                "doi": doi,
                "pmcid": pmcid,
                "abstract": abstract,
                "has_abstract": bool(abstract),
            }
        time.sleep(0.35)
    return out


def fetch_crossref(doi: str) -> dict[str, Any]:
    doi_clean = (doi or "").strip().lower().removeprefix("https://doi.org/").removeprefix("http://dx.doi.org/")
    if not doi_clean:
        return {"status": "missing_doi"}
    try:
        r = SESSION.get(CROSSREF_URL + requests.utils.quote(doi_clean, safe=""), timeout=20)
        if r.status_code == 404:
            return {"status": "not_found", "http_status": 404, "doi": doi_clean}
        if r.status_code != 200:
            return {"status": "http_error", "http_status": r.status_code, "doi": doi_clean}
        msg = r.json().get("message", {})
        titles = msg.get("title") or []
        containers = msg.get("container-title") or []
        # Extract years from published-online, published-print, issued
        def get_year(field: str) -> int | None:
            parts = (msg.get(field) or {}).get("date-parts") or []
            if parts and parts[0]:
                return parts[0][0]
            return None

        authors = []
        for a in msg.get("author") or []:
            given = a.get("given") or ""
            family = a.get("family") or ""
            if given or family:
                authors.append(f"{given} {family}".strip())

        return {
            "status": "ok",
            "http_status": 200,
            "doi": (msg.get("DOI") or doi_clean).lower(),
            "title": titles[0] if titles else "",
            "journal": containers[0] if containers else "",
            "authors": authors,
            "author_count": len(authors),
            "year_issued": get_year("issued"),
            "year_online": get_year("published-online"),
            "year_print": get_year("published-print"),
            "url": msg.get("URL") or "",
            "type": msg.get("type") or "",
        }
    except Exception as e:
        return {"status": "error", "error": str(e), "doi": doi_clean}


def main():
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    # 1. Load 76 PubMed records from commit 541256d (superset of HEAD's 73)
    raw_76 = subprocess.check_output(["git", "show", "541256d:data/literature.json"])
    records_76: list[dict[str, Any]] = json.loads(raw_76.decode("utf-8"))
    raw_head = json.loads((ROOT / "data" / "literature.json").read_text(encoding="utf-8"))
    head_ids = {r["id"] for r in raw_head}

    print(f"Auditing {len(records_76)} records from 541256d (HEAD has {len(head_ids)} records)...")
    pmids = [r["id"].replace("pmid:", "") for r in records_76 if r["id"].startswith("pmid:")]
    pm_map = fetch_pubmed_batch(pmids)

    audit_results = []
    status_counts: dict[str, int] = {}

    for rec in records_76:
        pmid = rec["id"].replace("pmid:", "")
        in_head = rec["id"] in head_ids
        pm = pm_map.get(pmid)
        notes: list[str] = []

        if not pm:
            status = "REJECTED"
            notes.append("PMID not found in NCBI PubMed efetch XML")
            audit_results.append({
                "id": rec["id"], "in_head": in_head, "status": status, "notes": notes,
                "existing_title": rec.get("title"), "existing_doi": rec.get("doi"),
            })
            status_counts[status] = status_counts.get(status, 0) + 1
            continue

        # Cross-check with Crossref if DOI exists
        doi = (rec.get("doi") or pm.get("doi") or "").strip().lower()
        cr = fetch_crossref(doi) if doi else {"status": "missing_doi"}
        time.sleep(0.08)

        pm_sim_existing = title_similarity(rec.get("title", ""), pm["title"])
        cr_sim_pm = title_similarity(pm["title"], cr.get("title", "")) if cr.get("status") == "ok" else None
        rel_ok, rel_reason = check_soybean_relevance(pm["title"], pm["abstract"])

        # Year discrepancy check (2027 issue date vs 2026 online date!)
        year_conflict = False
        if cr.get("status") == "ok":
            if cr_sim_pm is not None and cr_sim_pm < 0.72:
                notes.append(f"DOI title mismatch vs Crossref (Jaccard={cr_sim_pm}): CR='{cr.get('title','')[:80]}'")
            if pm["issue_year"] and cr.get("year_online") and pm["issue_year"] != cr.get("year_online"):
                notes.append(f"Online year ({cr.get('year_online')}) differs from PubMed issue year ({pm['issue_year']})")
            if pm["epub_date"] and pm["issue_year"] and not pm["epub_date"].startswith(str(pm["issue_year"])):
                notes.append(f"PubMed epub_date={pm['epub_date']} vs issue_year={pm['issue_year']}")
        elif doi:
            notes.append(f"Crossref lookup status={cr.get('status')} (http={cr.get('http_status')})")
        else:
            notes.append("No DOI present in record or PubMed")

        if pm_sim_existing < 0.9:
            notes.append(f"Existing title differs from live PubMed (Jaccard={pm_sim_existing})")
        if not pm["has_abstract"]:
            notes.append("Abstract missing in PubMed XML")
        if not rel_ok:
            notes.append(f"Relevance flag: {rel_reason}")
        if not pm["authors"]:
            notes.append("Authors missing in PubMed XML")

        # Determine strict 4-tier verification status
        if not rel_ok:
            if "off-target" in rel_reason.lower() or "neither title nor abstract" in rel_reason.lower():
                status = "REJECTED"
            else:
                status = "REQUIRES REVIEW"
        elif cr.get("status") == "not_found":
            status = "REQUIRES REVIEW"
        elif cr.get("status") == "ok" and cr_sim_pm is not None and cr_sim_pm < 0.72:
            status = "REQUIRES REVIEW"
        elif not doi or not pm["has_abstract"] or not pm["authors"]:
            status = "PARTIALLY VERIFIED"
        elif cr.get("status") != "ok":
            status = "PARTIALLY VERIFIED"
        else:
            status = "VERIFIED"

        status_counts[status] = status_counts.get(status, 0) + 1
        audit_results.append({
            "id": rec["id"],
            "pmid": pmid,
            "in_head": in_head,
            "status": status,
            "title": pm["title"],
            "journal": pm["journal"],
            "author_count": pm["author_count"],
            "issue_year": pm["issue_year"],
            "epub_date": pm["epub_date"],
            "crossref_year_online": cr.get("year_online") if cr.get("status") == "ok" else None,
            "crossref_year_issued": cr.get("year_issued") if cr.get("status") == "ok" else None,
            "doi": doi,
            "pmcid": pm["pmcid"],
            "has_abstract": pm["has_abstract"],
            "pubmed_crossref_title_similarity": cr_sim_pm,
            "crossref_status": cr.get("status"),
            "relevance_ok": rel_ok,
            "relevance_reason": rel_reason,
            "notes": notes,
        })

    (AUDIT_DIR / "literature_audit_76.json").write_text(
        json.dumps({"audited_at": now_iso, "total": len(audit_results), "counts": status_counts, "records": audit_results}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print("76-record PubMed audit counts:", status_counts)

    # 2. Audit ALL unique DOIs in data/qtl.csv and data/gwas.csv
    qtl_rows = list(csv.DictReader((ROOT / "data" / "qtl.csv").open(encoding="utf-8")))
    gwas_rows = list(csv.DictReader((ROOT / "data" / "gwas.csv").open(encoding="utf-8")))
    unique_dois = sorted({(r.get("doi") or "").strip().lower() for r in qtl_rows + gwas_rows if r.get("doi")})
    print(f"Auditing {len(unique_dois)} unique DOIs from qtl.csv ({len(qtl_rows)} rows) and gwas.csv ({len(gwas_rows)} rows)...")

    doi_checks = []
    for doi in unique_dois:
        cr = fetch_crossref(doi)
        q_ids = [r["qtl_id"] + " (" + r["trait"] + ")" for r in qtl_rows if r.get("doi", "").strip().lower() == doi]
        g_ids = [r["gwas_id"] + " (" + r["trait"] + ")" for r in gwas_rows if r.get("doi", "").strip().lower() == doi]
        cr_title = cr.get("title", "") if cr.get("status") == "ok" else ""
        is_soy = any(t in cr_title.lower() for t in ("soybean", "glycine max", "glycine soja")) if cr_title else False
        doi_checks.append({
            "doi": doi,
            "crossref_status": cr.get("status"),
            "http_status": cr.get("http_status"),
            "crossref_title": cr_title,
            "crossref_journal": cr.get("journal", ""),
            "crossref_year": cr.get("year_issued"),
            "title_mentions_soybean": is_soy,
            "referenced_by_qtls": q_ids,
            "referenced_by_gwas": g_ids,
        })
        time.sleep(0.08)

    doi_summary = {
        "audited_at": now_iso,
        "total_unique_dois": len(doi_checks),
        "found_in_crossref": sum(1 for d in doi_checks if d["crossref_status"] == "ok"),
        "not_found_404": sum(1 for d in doi_checks if d["crossref_status"] == "not_found"),
        "found_but_not_soybean_title": sum(1 for d in doi_checks if d["crossref_status"] == "ok" and not d["title_mentions_soybean"]),
        "found_and_soybean_title": sum(1 for d in doi_checks if d["crossref_status"] == "ok" and d["title_mentions_soybean"]),
        "records": doi_checks,
    }
    (AUDIT_DIR / "qtl_gwas_doi_audit.json").write_text(json.dumps(doi_summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print("QTL/GWAS DOI audit summary:", {k: v for k, v in doi_summary.items() if k != "records"})

    # 3. Summarize the 128 OpenAlex records from 6cdf169 (live on 4f1ebc9a deployment)
    raw_128 = subprocess.check_output(["git", "show", "6cdf169:data/literature.json"])
    records_128: list[dict[str, Any]] = json.loads(raw_128.decode("utf-8"))
    soy_title_128 = sum(1 for r in records_128 if any(t in (r.get("title") or "").lower() for t in ("soybean", "glycine max", "glycine soja")))
    years_128 = [r.get("year") for r in records_128 if r.get("year")]
    summary_128 = {
        "commit": "6cdf169",
        "total": len(records_128),
        "title_mentions_soybean": soy_title_128,
        "title_missing_soybean": len(records_128) - soy_title_128,
        "year_min": min(years_128) if years_128 else None,
        "year_max": max(years_128) if years_128 else None,
        "papers_2025_or_newer": sum(1 for y in years_128 if y >= 2025),
        "has_pmid": sum(1 for r in records_128 if r.get("pmid")),
        "missing_doi": sum(1 for r in records_128 if not r.get("doi")),
        "sample_non_soybean_titles": [
            {"year": r.get("year"), "title": r.get("title"), "doi": r.get("doi")}
            for r in records_128
            if not any(t in (r.get("title") or "").lower() for t in ("soybean", "glycine max", "glycine soja"))
        ][:15],
    }
    (AUDIT_DIR / "openalex_128_summary.json").write_text(json.dumps(summary_128, indent=2, ensure_ascii=False), encoding="utf-8")
    print("6cdf169 OpenAlex 128 summary:", {k: v for k, v in summary_128.items() if k != "sample_non_soybean_titles"})


if __name__ == "__main__":
    main()
