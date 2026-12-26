"""Repeatable multi-source soybean genetics literature ingestion & verification pipeline.

Sources:
  - NCBI PubMed E-utilities (esearch + efetch XML)
  - Europe PMC REST API
  - Crossref REST API (independent DOI metadata verification)

Modes:
  --mode discover   (default, safe for scheduled CI): discovers candidate publications,
                    cross-checks against PubMed & Crossref, deduplicates against approved
                    records, routes NEW candidates into data/review_queue.json, rejected
                    candidates into data/audit/rejected_records.json, and writes an
                    ingestion report to data/reports/. Never auto-publishes unreviewed records.

  --mode rebuild-baseline: promotes ONLY the independently VERIFIED records from the
                    audited commit 541256d (no unreviewed records), quarantines legacy
                    unverified QTL/GWAS files, and populates the review queue & audit log.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

import requests

from schema import CONTROLLED_TOPICS, LiteratureRecord, VerificationEvidence

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
REPORTS_DIR = DATA_DIR / "reports"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
EUROPEPMC_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
CROSSREF_URL = "https://api.crossref.org/works/"

USER_AGENT = "OpenSoybeanGeneticsKB/2.0 (academic-curation; https://github.com/Parth-Sharma01/open-soybean-genetics-kb)"
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})

# Dynamic date window — never hardcode the current year!
def build_pubmed_queries(start_year: int, end_year: int) -> list[dict[str, str]]:
    date_filter = f'("{start_year}/01/01"[Date - Publication] : "{end_year}/12/31"[Date - Publication])'
    soy_title = '("Glycine max"[Title] OR "soybean"[Title] OR "Glycine soja"[Title])'
    return [
        {
            "name": "qtl_gwas_mapping",
            "query": f'{soy_title} AND ("QTL"[Title/Abstract] OR "GWAS"[Title/Abstract] OR "genome-wide association"[Title/Abstract] OR "genetic mapping"[Title/Abstract] OR "SNP"[Title/Abstract]) AND {date_filter}',
        },
        {
            "name": "molecular_population_genetics",
            "query": f'{soy_title} AND ("population genetics"[Title/Abstract] OR "genetic diversity"[Title/Abstract] OR "domestication"[Title/Abstract] OR "pangenome"[Title/Abstract] OR "molecular biology"[Title/Abstract] OR "functional genomics"[Title/Abstract]) AND {date_filter}',
        },
        {
            "name": "candidate_genes_breeding_stress",
            "query": f'{soy_title} AND ("candidate gene"[Title/Abstract] OR "molecular breeding"[Title/Abstract] OR "disease resistance"[Title/Abstract] OR "drought tolerance"[Title/Abstract] OR "salt tolerance"[Title/Abstract] OR "salinity"[Title/Abstract]) AND {date_filter}',
        },
        {
            "name": "seed_quality_yield_symbiosis",
            "query": f'{soy_title} AND ("seed protein"[Title/Abstract] OR "seed oil"[Title/Abstract] OR "yield"[Title/Abstract] OR "nodulation"[Title/Abstract] OR "nitrogen fixation"[Title/Abstract] OR "flowering time"[Title/Abstract]) AND ("gene"[Title/Abstract] OR "genetic"[Title/Abstract] OR "genomic"[Title/Abstract]) AND {date_filter}',
        },
    ]


def build_europepmc_queries(start_year: int, end_year: int) -> list[dict[str, str]]:
    yr = f'FIRST_PDATE:[{start_year}-01-01 TO {end_year}-12-31]'
    return [
        {
            "name": "epmc_soy_qtl_gwas",
            "query": f'(TITLE:"soybean" OR TITLE:"Glycine max" OR TITLE:"Glycine soja") AND (QTL OR GWAS OR "genome-wide association") AND {yr}',
        },
        {
            "name": "epmc_soy_popgen_genomics",
            "query": f'(TITLE:"soybean" OR TITLE:"Glycine max" OR TITLE:"Glycine soja") AND ("population genetics" OR "genetic diversity" OR pangenome OR "candidate gene") AND {yr}',
        },
    ]


TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("QTL Mapping", ("qtl", "quantitative trait loc", "linkage map", "fine mapping", "meta-qtl", "bsa-seq")),
    ("GWAS", ("gwas", "genome-wide association", "association mapping", "association study", "manhattan")),
    ("Population Genetics", ("population genetic", "domestication", "selection sweep", "evolutionary", "demographic", "phylogenomic", "introgression")),
    ("Genetic Diversity", ("genetic diversity", "germplasm", "landrace", "accession", "haplotype diversity", "variation")),
    ("Functional Genomics", ("functional analysis", "functional genomics", "crispr", "knockout", "overexpression", "rna-seq", "transcriptom", "proteom", "single-cell", "epigenet", "methylation", "gene family")),
    ("Molecular Breeding", ("molecular breeding", "marker-assisted", "genomic selection", "genomic prediction", "breeding", "molecular marker")),
    ("Disease Resistance", ("resistance", "nematode", "scn", "rhg1", "smv", "mosaic virus", "phytophthora", "rust", "fusarium", "pathogen", "defense", "defence", "sclerotinia", "blight", "anthracnose")),
    ("Abiotic Stress", ("drought", "salt", "salinit", "alkali", "waterlog", "flood", "heat stress", "cold stress", "chilling", "abiotic stress", "iron deficiency", "chlorosis", "cadmium", "aluminum", "heavy metal")),
    ("Seed Composition", ("protein", "oil", "fatty acid", "isoflavone", "vitamin e", "tocopherol", "sugar", "seed composition", "seed quality", "seed coat", "lipid", "amino acid")),
    ("Yield and Agronomic Traits", ("yield", "seed weight", "seed size", "pod", "shattering", "plant height", "branch", "lodging", "architecture", "flowering", "maturity", "photoperiod", "nodulat", "nitrogen fixation")),
    ("Genomics and Bioinformatics", ("pangenome", "genome assembly", "genome sequencing", "structural variation", "database", "bioinformatic", "multi-omics", "machine learning", "whole-genome", "reference genome")),
    ("Molecular Biology", ("transcription factor", "kinase", "promoter", "mirna", "lncrna", "signal", "circadian", "biosynthesis", "pathway", "gene expression", "regulation", "molecular mechanism", "cloning")),
]

OFF_TARGET_TITLE_PATTERNS = (
    r"\binsect pest\b",
    r"\bbroiler",
    r"\bpoultry\b",
    r"\bdietary\b",
    r"\bbioactive peptides.*antibiotic\b",
    r"\bcorrigendum\b",
    r"\berratum\b",
    r"\bretraction\b",
    r"\bhuman\b",
    r"\bpatient",
    r"\bclinical trial\b",
    r"\bmice\b",
    r"\bmouse\b",
    r"\brats?\b",
    r"\bsoy sauce\b",
    r"\btofu\b",
    r"\bsoymilk\b",
    r"\bpackaging film\b",
    r"\bbiodiesel\b",
    r"\bwastewater\b",
    r"\bfermented food\b",
)

REVIEW_FLAG_TITLE_PATTERNS = (
    r"^special issue:",
    r"^editorial:",
    r"\brhizosphere engineering\b",
    r"\bmicrobial consortia\b",
    r"\bbiochar\b",
    r"\bnanoparticle",
)

GENETICS_SIGNALS = (
    "gene", "genes", "genetic", "genetics", "genomic", "genomics", "genome",
    "qtl", "gwas", "snp", "marker", "allele", "locus", "loci", "haplotype",
    "transcriptom", "proteom", "metabolom", "expression", "crispr", "mutagenesis",
    "breeding", "yield", "protein", "oil", "isoflavone", "nodulat", "nitrogen fixation",
    "flowering", "maturity", "photoperiod", "architecture", "seed weight", "shattering",
    "drought", "salinit", "salt", "stress", "resistance", "nematode", "smv",
    "phytophthora", "rust", "fusarium", "diversity", "domestication", "pangenome",
    "transcription factor", "kinase", "cloning", "fine mapping", "association", "chlorosis",
)


def norm_text(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def title_similarity(a: str, b: str) -> float:
    ta = set(norm_text(a).split())
    tb = set(norm_text(b).split())
    if not ta or not tb:
        return 0.0
    return round(len(ta & tb) / len(ta | tb), 3)


def assign_controlled_topics(title: str, abstract: str, keywords: list[str]) -> list[str]:
    text = f"{title} {abstract} {' '.join(keywords)}".lower()
    matched = [topic for topic, cues in TOPIC_RULES if any(c in text for c in cues)]
    return matched or ["Molecular Biology"]


def evaluate_relevance(title: str, abstract: str) -> tuple[str, str]:
    """Return ('pass'|'review'|'reject', reason)."""
    tl = (title or "").lower().strip()
    al = (abstract or "").lower()
    has_soy_title = any(k in tl for k in ("soybean", "glycine max", "glycine soja"))
    has_soy_abs = any(k in al for k in ("soybean", "glycine max", "glycine soja"))

    for pat in OFF_TARGET_TITLE_PATTERNS:
        if re.search(pat, tl):
            return "reject", f"Off-target/non-primary pattern in title: {pat}"

    if not has_soy_title:
        if has_soy_abs:
            return "review", "Soybean not in title (possible multi-crop or tangential mention)"
        return "reject", "Neither title nor abstract mentions soybean / Glycine max / Glycine soja"

    for pat in REVIEW_FLAG_TITLE_PATTERNS:
        if re.search(pat, tl):
            return "review", f"Editorial or tangential topic pattern in title: {pat}"

    if not any(sig in f"{tl} {al}" for sig in GENETICS_SIGNALS):
        return "review", "Soybean in title, but lacks genetics/genomics/molecular biology keywords"

    return "pass", "Confirmed soybean genetics/genomics relevance"


def esearch_pubmed(query: str, retmax: int = 50) -> list[str]:
    r = SESSION.get(
        ESEARCH_URL,
        params={"db": "pubmed", "term": query, "retmax": retmax, "sort": "pub+date", "retmode": "json"},
        timeout=30,
    )
    r.raise_for_status()
    return r.json().get("esearchresult", {}).get("idlist", [])


def efetch_pubmed(pmids: list[str]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for i in range(0, len(pmids), 50):
        chunk = pmids[i : i + 50]
        r = SESSION.get(EFETCH_URL, params={"db": "pubmed", "id": ",".join(chunk), "retmode": "xml"}, timeout=45)
        r.raise_for_status()
        root = ET.fromstring(r.text)
        for art in root.findall(".//PubmedArticle"):
            pmid = (art.findtext(".//MedlineCitation/PMID") or "").strip()
            title_el = art.find(".//Article/ArticleTitle")
            title = "".join(title_el.itertext()).strip().rstrip(".") if title_el is not None else ""
            journal = (art.findtext(".//Article/Journal/Title") or "").strip()

            issue_raw = (
                art.findtext(".//Article/Journal/JournalIssue/PubDate/Year")
                or art.findtext(".//Article/Journal/JournalIssue/PubDate/MedlineDate")
                or ""
            )
            issue_year = None
            m = re.search(r"(19|20)\d{2}", issue_raw)
            if m:
                issue_year = int(m.group(0))
            issue_month = art.findtext(".//Article/Journal/JournalIssue/PubDate/Month") or ""
            date_issue = None
            if issue_year:
                month_map = {"jan": "01", "feb": "02", "mar": "03", "apr": "04", "may": "05", "jun": "06",
                             "jul": "07", "aug": "08", "sep": "09", "oct": "10", "nov": "11", "dec": "12"}
                mm = month_map.get(issue_month.lower()[:3]) or (issue_month.zfill(2) if issue_month.isdigit() else None)
                date_issue = f"{issue_year}-{mm}" if mm else str(issue_year)

            epub = None
            ad = art.find(".//Article/ArticleDate[@DateType='Electronic']")
            if ad is not None:
                y, mo, d = ad.findtext("Year"), ad.findtext("Month"), ad.findtext("Day")
                if y:
                    epub = f"{y}-{(mo or '01').zfill(2)}-{(d or '01').zfill(2)}"

            authors = []
            for au in art.findall(".//Article/AuthorList/Author"):
                last = (au.findtext("LastName") or "").strip()
                fore = (au.findtext("ForeName") or "").strip()
                if last or fore:
                    authors.append(f"{fore} {last}".strip())

            abs_parts = ["".join(ab.itertext()).strip() for ab in art.findall(".//Article/Abstract/AbstractText")]
            abstract = " ".join(p for p in abs_parts if p)

            doi = None
            pmcid = None
            for aid in art.findall(".//PubmedData/ArticleIdList/ArticleId"):
                t = aid.attrib.get("IdType")
                if t == "doi" and aid.text:
                    doi = aid.text.strip().lower()
                elif t == "pmc" and aid.text:
                    pmcid = aid.text.strip()

            keywords = [
                kw.text.strip()
                for kw in art.findall(".//MedlineCitation/KeywordList/Keyword")
                if kw.text and kw.text.strip()
            ][:10]

            records.append({
                "id": f"pmid:{pmid}",
                "source_database": "PubMed",
                "source_id": pmid,
                "source_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                "title": title,
                "authors": authors,
                "issue_year": issue_year,
                "date_issue": date_issue,
                "date_published_online": epub,
                "journal": journal,
                "doi": doi,
                "pmid": pmid,
                "pmcid": pmcid,
                "abstract": abstract or None,
                "keywords": keywords,
                "open_access_url": f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/" if pmcid else None,
                "open_access_verified": bool(pmcid),
            })
        time.sleep(0.35)
    return records


def search_europepmc(query: str, page_size: int = 35) -> list[dict[str, Any]]:
    r = SESSION.get(
        EUROPEPMC_URL,
        params={"query": query, "format": "json", "pageSize": page_size, "sort": "P_PDATE_D desc"},
        timeout=30,
    )
    r.raise_for_status()
    hits = r.json().get("resultList", {}).get("result", [])
    out = []
    for h in hits:
        pmid = h.get("pmid")
        epmc_id = h.get("id")
        src = h.get("source")
        doi = (h.get("doi") or "").strip().lower() or None
        pmcid = h.get("pmcid") or None
        title = (h.get("title") or "").strip().rstrip(".")
        authors = [a.strip() for a in (h.get("authorString") or "").split(",") if a.strip()]
        pub_year = int(h["pubYear"]) if str(h.get("pubYear", "")).isdigit() else None
        first_pdate = h.get("firstPublicationDate")
        is_oa = h.get("isOpenAccess") == "Y"
        out.append({
            "id": f"pmid:{pmid}" if pmid else f"epmc:{src}:{epmc_id}",
            "source_database": "PubMed" if pmid else "Europe PMC",
            "source_id": pmid or epmc_id,
            "source_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else f"https://europepmc.org/article/{src}/{epmc_id}",
            "title": title,
            "authors": authors,
            "issue_year": pub_year,
            "date_issue": str(pub_year) if pub_year else None,
            "date_published_online": first_pdate,
            "journal": h.get("journalTitle") or "",
            "doi": doi,
            "pmid": pmid,
            "pmcid": pmcid,
            "abstract": h.get("abstractText") or None,
            "keywords": [],
            "open_access_url": f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/" if (pmcid and is_oa) else None,
            "open_access_verified": bool(pmcid and is_oa),
            "europe_pmc_id": epmc_id,
        })
    return out


def verify_crossref(doi: str | None) -> dict[str, Any]:
    if not doi:
        return {"status": "missing_doi"}
    clean = doi.strip().lower().removeprefix("https://doi.org/").removeprefix("http://dx.doi.org/")
    try:
        r = SESSION.get(CROSSREF_URL + requests.utils.quote(clean, safe=""), timeout=20)
        if r.status_code == 404:
            return {"status": "not_found", "http_status": 404}
        if r.status_code != 200:
            return {"status": "http_error", "http_status": r.status_code}
        msg = r.json().get("message", {})
        titles = msg.get("title") or []
        containers = msg.get("container-title") or []

        def get_date(field: str) -> str | None:
            parts = (msg.get(field) or {}).get("date-parts") or []
            if not parts or not parts[0]:
                return None
            dp = parts[0]
            if len(dp) >= 3:
                return f"{dp[0]:04d}-{dp[1]:02d}-{dp[2]:02d}"
            if len(dp) == 2:
                return f"{dp[0]:04d}-{dp[1]:02d}"
            return f"{dp[0]:04d}"

        return {
            "status": "ok",
            "title": titles[0] if titles else "",
            "journal": containers[0] if containers else "",
            "date_online": get_date("published-online"),
            "date_print": get_date("published-print"),
            "date_issued": get_date("issued"),
        }
    except Exception as e:
        return {"status": "error", "error": str(e)}


def verify_candidate(cand: dict[str, Any], retrieved_at: str) -> tuple[LiteratureRecord, list[str]]:
    notes: list[str] = []
    cr = verify_crossref(cand.get("doi"))
    time.sleep(0.06)

    cr_sim = title_similarity(cand["title"], cr.get("title", "")) if cr.get("status") == "ok" else None
    rel_status, rel_reason = evaluate_relevance(cand["title"], cand.get("abstract") or "")

    # Prefer online publication date year when available (so Dec 2026 online / 2027 print issue is accurately dated!)
    date_online = cand.get("date_published_online") or (cr.get("date_online") if cr.get("status") == "ok" else None)
    date_issue = cand.get("date_issue") or (cr.get("date_print") if cr.get("status") == "ok" else None)

    year = cand.get("issue_year")
    if date_online:
        m = re.match(r"(\d{4})", date_online)
        if m:
            online_yr = int(m.group(1))
            if year and year > online_yr:
                notes.append(f"Ahead of Print: Online publication date ({date_online}) differs from issue date ({date_issue or year}); year set to online publication year {online_yr}.")
            elif year and year != online_yr:
                notes.append(f"Online publication date ({date_online}) differs from issue date ({date_issue or year}); year set to online publication year {online_yr}.")
            year = online_yr
    if not year:
        year = dt.datetime.now(dt.timezone.utc).year
        notes.append("Missing publication year in source; flagged for review.")

    if cr.get("status") == "ok":
        if cr_sim is not None and cr_sim < 0.72:
            notes.append(f"Crossref DOI title mismatch (Jaccard={cr_sim}): '{cr.get('title','')[:80]}'")
    elif cand.get("doi"):
        notes.append(f"Crossref status={cr.get('status')}")
    else:
        notes.append("No DOI available")

    if not cand.get("abstract"):
        notes.append("Abstract not provided by source")
    if not cand.get("authors"):
        notes.append("Authors list empty")

    # Classify strictly
    if rel_status == "reject":
        status = "REJECTED"
        notes.append(rel_reason)
    elif rel_status == "review":
        status = "REQUIRES REVIEW"
        notes.append(rel_reason)
    elif cr.get("status") == "not_found":
        status = "REQUIRES REVIEW"
        notes.append("DOI returned HTTP 404 in Crossref")
    elif cr_sim is not None and cr_sim < 0.72:
        status = "REQUIRES REVIEW"
    elif not cand.get("doi") or not cand.get("abstract") or not cand.get("authors") or cr.get("status") != "ok":
        status = "PARTIALLY VERIFIED"
    else:
        status = "VERIFIED"

    topics = assign_controlled_topics(cand["title"], cand.get("abstract") or "", cand.get("keywords") or [])
    evidence = VerificationEvidence(
        pubmed_checked=(cand["source_database"] == "PubMed"),
        pubmed_title_match=1.0 if cand["source_database"] == "PubMed" else None,
        crossref_checked=(cr.get("status") in {"ok", "not_found"}),
        crossref_status=cr.get("status"),
        crossref_title_match=cr_sim,
        europe_pmc_checked=bool(cand.get("europe_pmc_id")),
        europe_pmc_id=cand.get("europe_pmc_id"),
        relevance_passed=(rel_status == "pass"),
        relevance_reason=rel_reason,
        retrieved_at=retrieved_at,
        notes=notes,
    )

    rec = LiteratureRecord(
        id=cand["id"],
        title=cand["title"],
        authors=cand["authors"],
        year=year,
        date_published_online=date_online,
        date_issue=date_issue,
        journal=cand["journal"] or (cr.get("journal") if cr.get("status") == "ok" else "") or "Unknown Journal",
        doi=cand.get("doi"),
        pmid=cand.get("pmid"),
        pmcid=cand.get("pmcid"),
        abstract=cand.get("abstract"),
        topics=topics,
        keywords=cand.get("keywords") or [],
        source_database=cand["source_database"],
        source_id=cand["source_id"],
        source_url=cand["source_url"],
        open_access_url=cand.get("open_access_url"),
        open_access_verified=cand.get("open_access_verified", False),
        verification_status=status,
        last_verified=retrieved_at[:10] if status == "VERIFIED" else None,
        evidence=evidence,
        genes=[],
    )
    return rec, notes


def dedup_key(rec: LiteratureRecord) -> tuple[str | None, str | None, str]:
    return (rec.doi, rec.pmid, norm_text(rec.title))


def is_duplicate(rec: LiteratureRecord, existing_dois: set[str], existing_pmids: set[str], existing_titles: set[str]) -> bool:
    if rec.doi and rec.doi in existing_dois:
        return True
    if rec.pmid and rec.pmid in existing_pmids:
        return True
    if norm_text(rec.title) in existing_titles:
        return True
    return False


def load_json_list(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def append_audit_log(entries: list[dict[str, Any]]) -> None:
    path = AUDIT_DIR / "audit_log.json"
    existing = load_json_list(path)
    existing.extend(entries)
    save_json(path, existing)


def run_rebuild_baseline() -> None:
    """Quarantine unverified legacy QTL/GWAS rows and rebuild clean verified literature baseline from audited 541256d."""
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    # 1. Quarantine legacy fabricated QTL/GWAS files (keep history, never silently delete)
    quarantine_dir = AUDIT_DIR / "rejected_legacy_qtl_gwas"
    quarantine_dir.mkdir(parents=True, exist_ok=True)
    for fname in ("qtl.csv", "gwas.csv", "qtl.json", "gwas.json"):
        src = DATA_DIR / fname
        if src.exists():
            dst = quarantine_dir / fname
            if not dst.exists():
                shutil.copy2(src, dst)

    # Clear public web/src/data QTL & GWAS arrays (soyQTLdb is the authoritative lab DB!)
    save_json(DATA_DIR / "qtl.json", [])
    save_json(DATA_DIR / "gwas.json", [])
    save_json(WEB_DATA_DIR / "qtl.json", [])
    save_json(WEB_DATA_DIR / "gwas.json", [])

    # 2. Re-fetch live PubMed XML for the 76 audited records from 541256d and verify via Crossref
    raw_76 = json.loads(subprocess.check_output(["git", "show", "541256d:data/literature.json"]).decode("utf-8"))
    pmids = [r["id"].replace("pmid:", "") for r in raw_76 if r["id"].startswith("pmid:")]
    print(f"Re-fetching and cross-verifying {len(pmids)} PubMed records from commit 541256d...")
    fetched = efetch_pubmed(pmids)

    verified: list[dict[str, Any]] = []
    review_queue: list[dict[str, Any]] = []
    rejected: list[dict[str, Any]] = []
    audit_entries: list[dict[str, Any]] = [
        {
            "timestamp": now_iso,
            "record_id": "legacy:qtl.csv+gwas.csv",
            "action": "QUARANTINED",
            "actor": "automated-audit",
            "reason": "12/30 unique DOIs returned HTTP 404 and 16/30 resolved to unrelated non-soybean papers in Crossref. Quarantined to data/audit/rejected_legacy_qtl_gwas/. Use https://lohanilab.github.io/soyQTLdb/ as the authoritative QTL/GWAS resource.",
            "source": "data/audit/qtl_gwas_doi_audit.json",
        }
    ]

    seen_dois: set[str] = set()
    seen_pmids: set[str] = set()
    seen_titles: set[str] = set()
    dupes = 0

    for cand in fetched:
        rec, notes = verify_candidate(cand, now_iso)
        if is_duplicate(rec, seen_dois, seen_pmids, seen_titles):
            dupes += 1
            continue
        if rec.doi:
            seen_dois.add(rec.doi)
        if rec.pmid:
            seen_pmids.add(rec.pmid)
        seen_titles.add(norm_text(rec.title))

        dumped = rec.model_dump()
        if rec.verification_status == "VERIFIED":
            verified.append(dumped)
            audit_entries.append({
                "timestamp": now_iso,
                "record_id": rec.id,
                "action": "VERIFIED",
                "actor": "pubmed+crossref-audit",
                "reason": "Confirmed in NCBI PubMed XML + Crossref DOI title match + soybean genetics relevance check",
                "source": "541256d:data/literature.json",
            })
        elif rec.verification_status in ("PARTIALLY VERIFIED", "REQUIRES REVIEW"):
            review_queue.append(dumped)
            audit_entries.append({
                "timestamp": now_iso,
                "record_id": rec.id,
                "action": "REQUIRES_REVIEW",
                "actor": "pubmed+crossref-audit",
                "reason": "; ".join(notes),
                "source": "541256d:data/literature.json",
            })
        else:
            rejected.append(dumped)
            audit_entries.append({
                "timestamp": now_iso,
                "record_id": rec.id,
                "action": "REJECTED",
                "actor": "pubmed+crossref-audit",
                "reason": "; ".join(notes),
                "source": "541256d:data/literature.json",
            })

    verified.sort(key=lambda r: (r.get("date_published_online") or str(r.get("year") or ""), r["id"]), reverse=True)
    save_json(DATA_DIR / "literature.json", verified)
    save_json(WEB_DATA_DIR / "literature.json", verified)
    save_json(DATA_DIR / "review_queue.json", review_queue)
    save_json(AUDIT_DIR / "rejected_records.json", rejected)
    append_audit_log(audit_entries)

    report = {
        "run_at": now_iso,
        "mode": "rebuild-baseline",
        "sources_used": ["NCBI PubMed E-utilities", "Crossref REST API"],
        "records_discovered": len(fetched),
        "verified_published": len(verified),
        "requires_review_queued": len(review_queue),
        "rejected": len(rejected),
        "duplicates_skipped": dupes,
        "legacy_qtl_gwas_quarantined": 44,
        "errors": [],
    }
    save_json(REPORTS_DIR / f"ingestion_report_{today}_baseline.json", report)
    print("Baseline rebuild complete:", json.dumps(report, indent=2))


def run_discover() -> None:
    """Discover new soybean genetics candidates from PubMed + Europe PMC and place ONLY into review_queue.json."""
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]
    current_year = dt.datetime.now(dt.timezone.utc).year
    start_year = current_year - 1
    end_year = current_year + 1

    approved = load_json_list(DATA_DIR / "literature.json")
    queue = load_json_list(DATA_DIR / "review_queue.json")
    rejected = load_json_list(AUDIT_DIR / "rejected_records.json")

    seen_dois = {r["doi"] for r in approved + queue + rejected if r.get("doi")}
    seen_pmids = {r["pmid"] for r in approved + queue + rejected if r.get("pmid")}
    seen_titles = {norm_text(r.get("title", "")) for r in approved + queue + rejected if r.get("title")}

    candidates: list[dict[str, Any]] = []
    errors: list[str] = []
    pmids_to_fetch: list[str] = []
    seen_new_pmids: set[str] = set()

    for qdef in build_pubmed_queries(start_year, end_year):
        try:
            ids = esearch_pubmed(qdef["query"], retmax=35)
            for pmid in ids:
                if pmid not in seen_pmids and pmid not in seen_new_pmids:
                    seen_new_pmids.add(pmid)
                    pmids_to_fetch.append(pmid)
            time.sleep(0.35)
        except Exception as e:
            errors.append(f"PubMed query {qdef['name']}: {e}")

    if pmids_to_fetch:
        try:
            candidates.extend(efetch_pubmed(pmids_to_fetch))
        except Exception as e:
            errors.append(f"PubMed efetch: {e}")

    for qdef in build_europepmc_queries(start_year, end_year):
        try:
            candidates.extend(search_europepmc(qdef["query"], page_size=30))
            time.sleep(0.35)
        except Exception as e:
            errors.append(f"Europe PMC query {qdef['name']}: {e}")

    newly_queued = 0
    newly_rejected = 0
    dupes = 0
    audit_entries = []

    for cand in candidates:
        rec, notes = verify_candidate(cand, now_iso)
        if is_duplicate(rec, seen_dois, seen_pmids, seen_titles):
            dupes += 1
            continue
        if rec.doi:
            seen_dois.add(rec.doi)
        if rec.pmid:
            seen_pmids.add(rec.pmid)
        seen_titles.add(norm_text(rec.title))

        dumped = rec.model_dump()
        if rec.verification_status == "REJECTED":
            rejected.append(dumped)
            newly_rejected += 1
            audit_entries.append({
                "timestamp": now_iso,
                "record_id": rec.id,
                "action": "REJECTED",
                "actor": "discovery-pipeline",
                "reason": "; ".join(notes),
                "source": rec.source_database,
            })
        else:
            # Mandatory human review gate — never auto-publish newly discovered papers!
            queue.append(dumped)
            newly_queued += 1
            audit_entries.append({
                "timestamp": now_iso,
                "record_id": rec.id,
                "action": "REQUIRES_REVIEW",
                "actor": "discovery-pipeline",
                "reason": f"Auto-verification status={rec.verification_status}; held in human review queue before publishing.",
                "source": rec.source_database,
            })

    save_json(DATA_DIR / "review_queue.json", queue)
    save_json(AUDIT_DIR / "rejected_records.json", rejected)
    if audit_entries:
        append_audit_log(audit_entries)

    report = {
        "run_at": now_iso,
        "mode": "discover",
        "date_window": f"{start_year}..{end_year}",
        "sources_used": ["NCBI PubMed E-utilities", "Europe PMC REST API", "Crossref REST API"],
        "records_discovered": len(candidates),
        "newly_queued_for_review": newly_queued,
        "newly_rejected": newly_rejected,
        "duplicates_skipped": dupes,
        "total_verified_published": len(approved),
        "total_review_queue": len(queue),
        "newly_approved": 0,
        "updated_records": 0,
        "errors": errors,
    }
    save_json(REPORTS_DIR / f"ingestion_report_{today}_discover.json", report)
    print("Discovery complete:", json.dumps(report, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="Open Soybean Genetics KB literature ingestion pipeline")
    parser.add_argument("--mode", choices=["discover", "rebuild-baseline"], default="discover")
    args = parser.parse_args()
    if args.mode == "rebuild-baseline":
        run_rebuild_baseline()
    else:
        run_discover()


if __name__ == "__main__":
    main()
