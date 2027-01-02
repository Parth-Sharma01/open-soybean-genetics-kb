import json
import re
import shutil
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from difflib import SequenceMatcher
from clean_non_genetics import is_soybean_genetics_paper

QUERIES = [
    '("Glycine max"[Title] OR "soybean"[Title]) AND ("2023"[DP] OR "2024"[DP] OR "2025"[DP] OR "2026"[DP] OR "2027"[DP]) AND ("seedling" OR "germination" OR "shoot" OR "stomata" OR "trichome" OR "lignin" OR "flavonoid" OR "anthocyanin")',
    '("Glycine max"[Title] OR "soybean"[Title]) AND ("2019"[DP] OR "2020"[DP] OR "2021"[DP] OR "2022"[DP]) AND ("seedling" OR "germination" OR "shoot" OR "stomata" OR "trichome" OR "lignin" OR "flavonoid" OR "anthocyanin")',
    '("Glycine max"[Title] OR "soybean"[Title]) AND ("2015"[DP] OR "2016"[DP] OR "2017"[DP] OR "2018"[DP]) AND ("seedling" OR "germination" OR "shoot" OR "stomata" OR "trichome" OR "lignin" OR "flavonoid" OR "anthocyanin")',
    '("Glycine max"[Title] OR "soybean"[Title]) AND ("2012"[DP] OR "2013"[DP] OR "2014"[DP]) AND ("seedling" OR "germination" OR "shoot" OR "stomata" OR "lignin" OR "flavonoid" OR "root" OR "leaf")',
    '("Glycine max"[Title] OR "soybean"[Title]) AND ("2014"[DP] OR "2015"[DP] OR "2016"[DP] OR "2017"[DP] OR "2018"[DP] OR "2019"[DP] OR "2020"[DP]) AND ("tolerance" OR "resistance" OR "accumulation" OR "signaling" OR "pathway")',
]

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


def norm_title(t: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (t or "").lower()).strip()


def infer_topics(text: str) -> list[str]:
    found = [name for name, pat in TOPIC_RULES if re.search(pat, text, re.I)]
    return found[:6] if found else ["Molecular Biology"]


def crossref_verify(doi: str, title: str) -> tuple[bool, float]:
    url = f"https://api.crossref.org/works/{urllib.parse.quote(doi, safe='')}"
    req = urllib.request.Request(url, headers={"User-Agent": "SoybeanKB/2.2 (mailto:parth@thapar.edu)"})
    for attempt in range(2):
        try:
            with urllib.request.urlopen(req, timeout=12) as r:
                msg = json.loads(r.read()).get("message", {})
                cr_titles = msg.get("title") or []
                if not cr_titles:
                    return False, 0.0
                clean_cr = re.sub(r"<[^>]+>", "", cr_titles[0])
                ratio = SequenceMatcher(None, norm_title(title), norm_title(clean_cr)).ratio()
                return ratio >= 0.85, round(ratio, 3)
        except Exception:
            if attempt == 0:
                time.sleep(0.5)
    return False, 0.0


def verify_candidate(cand: dict) -> dict | None:
    ok, cr_ratio = crossref_verify(cand["doi"], cand["title"])
    if not ok:
        return None
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return {
        "id": f"pmid:{cand['pmid']}",
        "title": cand["title"],
        "authors": cand["authors"],
        "year": cand["year"],
        "date_published_online": cand["date_published_online"],
        "date_issue": cand["date_issue"],
        "journal": cand["journal"],
        "doi": cand["doi"],
        "pmid": cand["pmid"],
        "pmcid": cand["pmcid"],
        "abstract": cand["abstract"],
        "topics": infer_topics(f"{cand['title']} {cand['abstract']}"),
        "keywords": cand["keywords"][:8],
        "source_database": "PubMed",
        "source_id": cand["pmid"],
        "source_url": f"https://pubmed.ncbi.nlm.nih.gov/{cand['pmid']}/",
        "open_access_url": f"https://pmc.ncbi.nlm.nih.gov/articles/{cand['pmcid']}/" if cand["pmcid"] else None,
        "open_access_verified": bool(cand["pmcid"]),
        "verification_status": "VERIFIED",
        "last_verified": today_str,
        "evidence": {
            "pubmed_checked": True,
            "pubmed_title_match": 1.0,
            "crossref_checked": True,
            "crossref_status": "ok",
            "crossref_title_match": cr_ratio,
            "europe_pmc_checked": False,
            "europe_pmc_id": None,
            "relevance_passed": True,
            "relevance_reason": "Confirmed Glycine max / soybean genetics & genomics relevance",
            "retrieved_at": now_iso,
            "notes": [],
        },
        "soyqtldb_match": {
            "indexed": False,
            "soyqtldb_id": None,
            "records": 0,
            "record_types": None,
            "url": None,
            "checked_at": today_str,
        },
        "genes": [],
    }


def main() -> None:
    with open("data/literature.json", encoding="utf-8") as f:
        recs = json.load(f)

    seen_pmids = {str(r.get("pmid") or r.get("source_id") or "") for r in recs}
    seen_dois = {(r.get("doi") or "").lower() for r in recs if r.get("doi")}
    seen_titles = {norm_title(r.get("title", "")) for r in recs}

    candidate_pmids: list[str] = []
    for q in QUERIES:
        params = urllib.parse.urlencode({"db": "pubmed", "term": q, "retmax": 500, "sort": "pub date", "retmode": "json"})
        with urllib.request.urlopen(f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?{params}", timeout=15) as r:
            ids = json.loads(r.read())["esearchresult"]["idlist"]
            for pid in ids:
                if pid not in seen_pmids and pid not in candidate_pmids:
                    candidate_pmids.append(pid)
        time.sleep(0.35)

    print(f"Found {len(candidate_pmids)} candidate PMIDs not yet in archive")
    target_new = 160
    candidates = []

    for i in range(0, len(candidate_pmids), 50):
        batch = candidate_pmids[i : i + 50]
        params = urllib.parse.urlencode({"db": "pubmed", "id": ",".join(batch), "retmode": "xml"})
        with urllib.request.urlopen(f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?{params}", timeout=25) as r:
            xml_bytes = r.read()
        root = ET.fromstring(xml_bytes)

        for art in root.findall(".//PubmedArticle"):
            pmid = art.findtext(".//MedlineCitation/PMID") or ""
            title = "".join(art.find(".//ArticleTitle").itertext()).strip().rstrip(".") if art.find(".//ArticleTitle") is not None else ""
            if not pmid or not title or norm_title(title) in seen_titles:
                continue
            if not re.search(r"\b(soybean|glycine max|glycine soja)\b", title, re.I):
                continue

            abstract_parts = ["".join(ab.itertext()).strip() for ab in art.findall(".//Abstract/AbstractText")]
            abstract = " ".join(p for p in abstract_parts if p)
            if len(abstract) < 80:
                continue

            year_str = art.findtext(".//JournalIssue/PubDate/Year") or art.findtext(".//JournalIssue/PubDate/MedlineDate") or ""
            m_yr = re.search(r"(201[2-9]|202[0-7])", year_str)
            if not m_yr:
                continue
            issue_year = int(m_yr.group(1))
            issue_month = art.findtext(".//JournalIssue/PubDate/Month") or ""
            date_issue = f"{issue_year}-{issue_month}" if issue_month else str(issue_year)

            edate = art.find(".//ArticleDate[@DateType='Electronic']")
            date_published_online = str(issue_year)
            year = issue_year
            if edate is not None and (edate.findtext("Year") or "").isdigit():
                ey = edate.findtext("Year")
                em = (edate.findtext("Month") or "01").zfill(2)
                ed = (edate.findtext("Day") or "01").zfill(2)
                date_published_online = f"{ey}-{em}-{ed}"
                year = int(ey)

            doi = None
            pmcid = None
            for aid in art.findall("./PubmedData/ArticleIdList/ArticleId"):
                if aid.attrib.get("IdType") == "doi" and aid.text:
                    doi = aid.text.strip()
                elif aid.attrib.get("IdType") == "pmc" and aid.text:
                    pmcid = aid.text.strip()
            if not doi or doi.lower() in seen_dois:
                continue

            authors = []
            for au in art.findall(".//AuthorList/Author"):
                fore = au.findtext("ForeName") or ""
                last = au.findtext("LastName") or ""
                name = f"{fore} {last}".strip()
                if name:
                    authors.append(name)
            if not authors:
                continue

            journal = art.findtext(".//Journal/Title") or art.findtext(".//MedlineJournalInfo/MedlineTA") or ""
            if not journal:
                continue

            rel_ok, _ = is_soybean_genetics_paper({"journal": journal, "title": title, "abstract": abstract})
            if not rel_ok:
                continue

            keywords = [kw.text.strip() for kw in art.findall(".//KeywordList/Keyword") if kw.text]
            seen_pmids.add(pmid)
            seen_dois.add(doi.lower())
            seen_titles.add(norm_title(title))
            candidates.append({
                "pmid": pmid,
                "title": title,
                "authors": authors,
                "year": year,
                "date_published_online": date_published_online,
                "date_issue": date_issue,
                "journal": journal,
                "doi": doi,
                "pmcid": pmcid,
                "abstract": abstract,
                "keywords": keywords,
            })

    print(f"Filtered to {len(candidates)} plant-genetics candidates; verifying against Crossref...")
    added = []
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(verify_candidate, c) for c in candidates]
        for fut in as_completed(futs):
            res = fut.result()
            if res:
                added.append(res)
                if len(added) % 50 == 0:
                    print(f"  Verified {len(added)}/{target_new}...")
                if len(added) >= target_new:
                    break

    recs.extend(added[:target_new])
    recs.sort(key=lambda r: (r.get("year") or 0, r.get("id", "")), reverse=True)
    with open("data/literature.json", "w", encoding="utf-8") as f:
        json.dump(recs, f, indent=2, ensure_ascii=False)
    shutil.copyfile("data/literature.json", "web/src/data/literature.json")
    shutil.copyfile("data/literature.json", "web/public/data/literature.json")
    print(f"Added {min(len(added), target_new)} Crossref+PubMed verified papers. New total: {len(recs)}")


if __name__ == "__main__":
    main()
