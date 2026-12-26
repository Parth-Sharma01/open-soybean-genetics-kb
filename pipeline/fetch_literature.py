"""Fetch and verify soybean (Glycine max) genetics literature directly from NCBI PubMed."""

from __future__ import annotations

import json
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

import requests

ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

PUBMED_QUERIES = [
    '("Glycine max"[Title/Abstract] OR "soybean"[Title]) AND ("QTL"[Title/Abstract] OR "GWAS"[Title/Abstract] OR "genome-wide association"[Title/Abstract]) AND ("2025/01/01"[Date - Publication] : "2026/12/31"[Date - Publication])',
    '("Glycine max"[Title/Abstract] OR "soybean"[Title]) AND ("population genetics"[Title/Abstract] OR "molecular biology"[Title/Abstract] OR "gene"[Title]) AND ("2025/01/01"[Date - Publication] : "2026/12/31"[Date - Publication])',
]


def esearch_pmids(query: str, retmax: int = 40) -> list[str]:
    """Search PubMed sorted by most recent publication date."""
    params = {
        "db": "pubmed",
        "term": query,
        "retmax": retmax,
        "sort": "pub+date",
        "retmode": "json",
    }
    resp = requests.get(ESEARCH_URL, params=params, timeout=30)
    resp.raise_for_status()
    return resp.json().get("esearchresult", {}).get("idlist", [])


def efetch_details(pmids: list[str]) -> list[dict[str, Any]]:
    """Fetch full verified metadata from PubMed XML for a list of PMIDs."""
    if not pmids:
        return []
    params = {
        "db": "pubmed",
        "id": ",".join(pmids),
        "retmode": "xml",
    }
    resp = requests.get(EFETCH_URL, params=params, timeout=45)
    resp.raise_for_status()

    root = ET.fromstring(resp.text)
    papers: list[dict[str, Any]] = []

    for article in root.findall(".//PubmedArticle"):
        pmid = article.findtext(".//MedlineCitation/PMID") or ""
        title_el = article.find(".//Article/ArticleTitle")
        title = "".join(title_el.itertext()).strip() if title_el is not None else ""
        title_lower = title.lower()
        if "soybean" not in title_lower and "glycine max" not in title_lower:
            continue

        # Year
        year_text = (
            article.findtext(".//Article/Journal/JournalIssue/PubDate/Year")
            or article.findtext(".//Article/Journal/JournalIssue/PubDate/MedlineDate")
            or ""
        )
        year = None
        for token in year_text.split():
            if token[:4].isdigit():
                year = int(token[:4])
                break

        journal = article.findtext(".//Article/Journal/Title") or ""

        # Authors
        authors: list[str] = []
        for au in article.findall(".//Article/AuthorList/Author"):
            last = au.findtext("LastName") or ""
            fore = au.findtext("ForeName") or ""
            full = f"{fore} {last}".strip()
            if full:
                authors.append(full)

        # Abstract
        abs_parts = [
            "".join(ab.itertext()).strip()
            for ab in article.findall(".//Article/Abstract/AbstractText")
        ]
        abstract = " ".join(p for p in abs_parts if p)

        # DOI & PMCID
        doi = ""
        pmcid = ""
        for aid in article.findall(".//PubmedData/ArticleIdList/ArticleId"):
            id_type = aid.attrib.get("IdType")
            if id_type == "doi" and aid.text:
                doi = aid.text.strip()
            elif id_type == "pmc" and aid.text:
                pmcid = aid.text.strip()

        if not doi or not abstract:
            continue

        # MeSH / Keywords as topics
        topics: list[str] = []
        for kw in article.findall(".//MedlineCitation/KeywordList/Keyword"):
            if kw.text and kw.text.strip():
                topics.append(kw.text.strip())
        if not topics:
            for mh in article.findall(".//MedlineCitation/MeshHeadingList/MeshHeading/DescriptorName"):
                if mh.text and mh.text.strip():
                    topics.append(mh.text.strip())

        oa_url = f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/" if pmcid else None

        papers.append(
            {
                "id": f"pmid:{pmid}",
                "title": title,
                "authors": authors,
                "year": year,
                "journal": journal,
                "doi": doi,
                "pmid": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                "abstract": abstract,
                "topics": topics[:5],
                "genes": [],
                "open_access_url": oa_url,
            }
        )

    return papers


def fetch_all() -> list[dict[str, Any]]:
    """Fetch and deduplicate verified PubMed records sorted newest first."""
    all_pmids: list[str] = []
    seen_pmids: set[str] = set()
    for q in PUBMED_QUERIES:
        for pmid in esearch_pmids(q, retmax=40):
            if pmid not in seen_pmids:
                seen_pmids.add(pmid)
                all_pmids.append(pmid)

    papers = efetch_details(all_pmids)
    return sorted(papers, key=lambda p: (p.get("year") or 0), reverse=True)


if __name__ == "__main__":
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    corpus = fetch_all()
    out_path = DATA_DIR / "literature.json"
    out_path.write_text(json.dumps(corpus, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(corpus)} PubMed-verified records to {out_path}")
