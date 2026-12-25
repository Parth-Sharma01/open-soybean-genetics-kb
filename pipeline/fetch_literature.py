"""Fetch and normalize soybean genetics literature from OpenAlex across multiple queries."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import requests

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

QUERIES = [
    "Glycine max soybean molecular biology gene regulation",
    "Glycine max soybean population genetics domestication",
    "Glycine max soybean QTL mapping yield protein oil",
    "Glycine max soybean GWAS genome-wide association",
    "Glycine max soybean nodulation symbiotic nitrogen fixation",
    "Glycine max soybean photoperiod flowering E1 E2 E3 E4",
    "Glycine max soybean pangenome structural variation",
]


def reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    """Reconstruct plain-text abstract from OpenAlex abstract_inverted_index."""
    if not inverted_index:
        return ""
    positions: dict[int, str] = {}
    for word, idxs in inverted_index.items():
        for idx in idxs:
            positions[idx] = word
    return " ".join(positions[i] for i in sorted(positions))


def fetch_query(query: str, per_page: int = 25) -> list[dict[str, Any]]:
    """Query OpenAlex for a single search string."""
    params = {
        "search": query,
        "per-page": per_page,
        "sort": "cited_by_count:desc",
    }
    resp = requests.get(OPENALEX_WORKS_URL, params=params, timeout=30)
    resp.raise_for_status()
    results = resp.json().get("results", [])

    papers: list[dict[str, Any]] = []
    for work in results:
        doi = (work.get("doi") or "").replace("https://doi.org/", "")
        authors = [
            a.get("author", {}).get("display_name", "")
            for a in work.get("authorships", [])
            if a.get("author", {}).get("display_name")
        ]
        source = (work.get("primary_location") or {}).get("source") or {}
        oa_url = (work.get("open_access") or {}).get("oa_url")
        abstract = reconstruct_abstract(work.get("abstract_inverted_index"))
        if not work.get("title") or not abstract:
            continue

        papers.append(
            {
                "id": f"doi:{doi}" if doi else work.get("id", ""),
                "title": work.get("title") or "",
                "authors": authors,
                "year": work.get("publication_year"),
                "journal": source.get("display_name") or "Unknown Journal",
                "doi": doi,
                "pmid": (work.get("ids") or {}).get("pmid"),
                "abstract": abstract,
                "topics": [
                    t.get("display_name", "")
                    for t in work.get("topics", [])[:4]
                    if t.get("display_name")
                ],
                "genes": [],
                "open_access_url": oa_url,
            }
        )
    return papers


def fetch_all() -> list[dict[str, Any]]:
    """Fetch across all queries and deduplicate by paper ID."""
    seen: dict[str, dict[str, Any]] = {}
    for q in QUERIES:
        for paper in fetch_query(q, per_page=25):
            if paper["id"] not in seen:
                seen[paper["id"]] = paper
    return sorted(seen.values(), key=lambda p: (p.get("year") or 0), reverse=True)


if __name__ == "__main__":
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    corpus = fetch_all()
    out_path = DATA_DIR / "literature.json"
    out_path.write_text(json.dumps(corpus, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(corpus)} unique records to {out_path}")
