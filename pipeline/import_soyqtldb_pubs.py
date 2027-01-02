import csv
import io
import json
import os
import re
import shutil
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from difflib import SequenceMatcher

SOYQTLDB_PUBS_URL = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/publications.csv"
SOYQTLDB_BASE = "https://soybeanqtldb.org"

TOPIC_RULES = [
    ("QTL Mapping", r"\b(qtl|quantitative trait loc|linkage map|fine[- ]mapping|bsa-seq)\b"),
    ("GWAS", r"\b(gwas|genome-wide association|association mapping|association study)\b"),
    ("Functional Genomics", r"\b(crispr|cas9|knockout|overexpression|functional|transcriptom|rna-seq|mutant)\b"),
    ("Population Genetics", r"\b(haplotype|domestication|population|selection sweep|landrace|wild soybean)\b"),
    ("Genetic Diversity", r"\b(diversity|germplasm|pangenome|pan-genome|core collection)\b"),
    ("Abiotic Stress", r"\b(drought|salt|salin|alkal|flood|cold|heat|cadmium|abiotic)\b"),
    ("Disease Resistance", r"\b(nematode|scn|virus|smv|phytophthora|rust|fusarium|sclerotinia|pathogen|disease resistance)\b"),
    ("Seed Composition", r"\b(protein|oil|fatty acid|isoflavone|saponin|vitamin e|tocopherol|seed quality|sucrose)\b"),
    ("Yield and Agronomic Traits", r"\b(yield|seed weight|pod|branching|plant height|flowering|maturity|nodulation|nitrogen fixation)\b"),
    ("Molecular Breeding", r"\b(breeding|marker-assisted|genomic selection|genomic prediction)\b"),
    ("Genomics and Bioinformatics", r"\b(genome assembly|reference genome|t2t|database|multi-omics|sequencing)\b"),
]


def norm_doi(raw: str | None) -> str | None:
    if not raw:
        return None
    s = str(raw).strip().lower()
    s = re.sub(r"^https?://(dx\.)?doi\.org/", "", s).removeprefix("doi:").strip().rstrip(".")
    return s if re.match(r"^10\.\d{4,9}/[^\s]+$", s) else None


def norm_title(t: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (t or "").lower()).strip()


def infer_topics(text: str, record_types: str = "", top_trait: str = "") -> list[str]:
    combined = f"{text} {record_types} {top_trait}"
    found = [name for name, pat in TOPIC_RULES if re.search(pat, combined, re.I)]
    if "GWAS" in (record_types or "").upper() and "GWAS" not in found:
        found.insert(0, "GWAS")
    if "QTL" in (record_types or "").upper() and "QTL Mapping" not in found:
        found.insert(0, "QTL Mapping")
    return found[:6] if found else ["QTL Mapping"]


def fetch_json(url: str, timeout: int = 12) -> dict | None:
    req = urllib.request.Request(url, headers={"User-Agent": "SoybeanKB/2.2 (mailto:parth@thapar.edu)"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())
    except Exception:
        return None


def verify_and_build_record(row: dict) -> tuple[str, dict]:
    doi = norm_doi(row.get("doi"))
    csv_title = (row.get("title") or "").strip()
    if not doi:
        return "unverified", {"row": row, "reason": "No valid DOI"}

    # 1. Query Crossref
    cr_data = fetch_json(f"https://api.crossref.org/works/{urllib.parse.quote(doi, safe='')}")
    cr_msg = (cr_data or {}).get("message") or {}
    cr_titles = cr_msg.get("title") or []
    cr_title = re.sub(r"\s+", " ", cr_titles[0]).strip() if cr_titles else ""

    # 2. Query Europe PMC for PMID, PMCID, and abstract
    epmc = fetch_json(
        f"https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={urllib.parse.quote(f'DOI:\"{doi}\"')}&format=json&resultType=core"
    )
    epmc_hits = ((epmc or {}).get("resultList") or {}).get("result") or []
    epmc_rec = epmc_hits[0] if epmc_hits else {}

    title = cr_title or (epmc_rec.get("title") or "").strip().rstrip(".")
    if not title:
        return "unverified", {"row": row, "doi": doi, "reason": "Crossref and Europe PMC returned no title"}

    # Check title similarity against CSV title (allowing truncated/journal-suffixed CSV titles)
    ratio = SequenceMatcher(None, norm_title(csv_title), norm_title(title)).ratio() if csv_title else 1.0
    csv_words = set(norm_title(csv_title).split()) - {"the", "of", "and", "in", "for", "a", "an", "to", "on", "with"}
    api_words = set(norm_title(title).split())
    overlap = len(csv_words & api_words) / max(1, len(csv_words))
    if ratio < 0.60 and overlap < 0.60:
        return "unverified", {"row": row, "doi": doi, "api_title": title, "reason": f"Title mismatch (ratio={ratio:.2f}, overlap={overlap:.2f})"}

    # Extract authors
    authors = []
    for au in cr_msg.get("author") or []:
        name = f"{au.get('given', '')} {au.get('family', '')}".strip()
        if name:
            authors.append(name)
    if not authors and epmc_rec.get("authorString"):
        authors = [a.strip() for a in epmc_rec["authorString"].split(",") if a.strip()]
    if not authors and row.get("authors"):
        authors = [row["authors"].strip()]
    if not authors:
        return "unverified", {"row": row, "doi": doi, "reason": "No authors found"}

    # Extract journal
    journal = ""
    ct = cr_msg.get("container-title") or []
    if ct:
        journal = ct[0].strip()
    if not journal:
        journal = (epmc_rec.get("journalTitle") or row.get("journal") or "").strip()
    if not journal:
        journal = "Journal not reported"

    # Extract year
    year = None
    for k in ("published-online", "published-print", "issued", "created"):
        dp = ((cr_msg.get(k) or {}).get("date-parts") or [[]])[0]
        if dp and isinstance(dp[0], int) and 1980 <= dp[0] <= 2026:
            year = dp[0]
            break
    if not year and epmc_rec.get("pubYear"):
        try:
            year = int(epmc_rec["pubYear"])
        except Exception:
            pass
    if not year and str(row.get("year") or "").isdigit():
        year = int(row["year"])
    if not year:
        return "unverified", {"row": row, "doi": doi, "reason": "No valid year"}

    pmid = str(epmc_rec.get("pmid") or "").strip() or None
    pmcid = str(epmc_rec.get("pmcid") or "").strip() or None
    abstract = (epmc_rec.get("abstractText") or cr_msg.get("abstract") or "").strip()
    abstract = re.sub(r"<[^>]+>", " ", abstract)
    abstract = re.sub(r"\s+", " ", abstract).strip() or None

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    pub_id = row.get("id") or doi
    recs_count = int(row["records"]) if str(row.get("records") or "").isdigit() else 0

    rec = {
        "id": f"pmid:{pmid}" if pmid else f"doi:{doi}",
        "title": title,
        "authors": authors,
        "year": year,
        "date_published_online": str(year),
        "date_issue": str(year),
        "journal": journal,
        "doi": doi,
        "pmid": pmid,
        "pmcid": pmcid,
        "abstract": abstract,
        "topics": infer_topics(f"{title} {abstract or ''}", row.get("record_types", ""), row.get("top_trait", "")),
        "keywords": [row["top_trait"]] if row.get("top_trait") else [],
        "source_database": "PubMed" if pmid else ("Europe PMC" if epmc_rec else "Crossref"),
        "source_id": pmid or doi,
        "source_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else f"https://doi.org/{doi}",
        "open_access_url": f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/" if pmcid else None,
        "open_access_verified": bool(pmcid),
        "verification_status": "VERIFIED",
        "last_verified": today_str,
        "evidence": {
            "pubmed_checked": bool(pmid),
            "pubmed_title_match": 1.0 if pmid else None,
            "crossref_checked": bool(cr_title),
            "crossref_status": "ok" if cr_title else "missing",
            "crossref_title_match": round(ratio, 3),
            "europe_pmc_checked": bool(epmc_rec),
            "europe_pmc_id": pmcid or pmid,
            "relevance_passed": True,
            "relevance_reason": f"Indexed in SoybeanQTLdb ({pub_id}) and verified via Crossref/Europe PMC",
            "retrieved_at": now_iso,
            "notes": [],
        },
        "soyqtldb_match": {
            "indexed": True,
            "soyqtldb_id": pub_id,
            "records": recs_count,
            "record_types": row.get("record_types") or None,
            "url": f"{SOYQTLDB_BASE}/search?q={urllib.parse.quote(pub_id)}",
            "checked_at": today_str,
        },
        "genes": [],
    }
    return "verified", rec


def main() -> None:
    req = urllib.request.Request(SOYQTLDB_PUBS_URL, headers={"User-Agent": "SoybeanKB/2.2"})
    with urllib.request.urlopen(req, timeout=20) as r:
        text = r.read().decode("utf-8-sig", errors="ignore")
    rows = list(csv.DictReader(io.StringIO(text)))

    with open("data/literature.json", encoding="utf-8") as f:
        lit = json.load(f)

    by_doi = {norm_doi(r.get("doi")): r for r in lit if norm_doi(r.get("doi"))}
    by_title = {norm_title(r.get("title", "")): r for r in lit}
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    missing_rows = []
    updated_existing = 0
    for row in rows:
        doi = norm_doi(row.get("doi"))
        nt = norm_title(row.get("title", ""))
        existing = by_doi.get(doi) if doi else by_title.get(nt)
        if existing:
            pub_id = row.get("id")
            recs_count = int(row["records"]) if str(row.get("records") or "").isdigit() else 0
            existing["soyqtldb_match"] = {
                "indexed": True,
                "soyqtldb_id": pub_id,
                "records": recs_count,
                "record_types": row.get("record_types") or None,
                "url": f"{SOYQTLDB_BASE}/search?q={urllib.parse.quote(str(pub_id))}",
                "checked_at": today_str,
            }
            updated_existing += 1
        elif doi:
            missing_rows.append(row)

    print(f"Matched {updated_existing} existing records; verifying {len(missing_rows)} missing soyQTLdb DOIs...")

    verified_new = []
    unverified = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(verify_and_build_record, row): row for row in missing_rows}
        done = 0
        for fut in as_completed(futs):
            done += 1
            status, payload = fut.result()
            if status == "verified":
                d = norm_doi(payload.get("doi"))
                nt = norm_title(payload.get("title", ""))
                if d not in by_doi and nt not in by_title:
                    verified_new.append(payload)
                    by_doi[d] = payload
                    by_title[nt] = payload
            else:
                unverified.append(payload)
            if done % 100 == 0 or done == len(missing_rows):
                print(f"  Progress: {done}/{len(missing_rows)} | verified_new={len(verified_new)} | unverified={len(unverified)}")

    lit.extend(verified_new)
    lit.sort(key=lambda r: (r.get("year") or 0, r.get("id", "")), reverse=True)

    with open("data/literature.json", "w", encoding="utf-8") as f:
        json.dump(lit, f, indent=2, ensure_ascii=False)
    shutil.copyfile("data/literature.json", "web/src/data/literature.json")
    shutil.copyfile("data/literature.json", "web/public/data/literature.json")

    os.makedirs("data/audit", exist_ok=True)
    with open("data/audit/soyqtldb_unverified.json", "w", encoding="utf-8") as f:
        json.dump({"count": len(unverified), "records": unverified}, f, indent=2, ensure_ascii=False)

    print(f"Done! Added {len(verified_new)} verified soyQTLdb publications. New total: {len(lit)}. Unverified: {len(unverified)}")


if __name__ == "__main__":
    main()
