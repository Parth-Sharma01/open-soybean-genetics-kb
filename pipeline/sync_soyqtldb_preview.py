"""Sync and independently Crossref-verify a balanced preview of real QTL & GWAS records
from Lohani Lab's open SoybeanQTLdb v1.0 (https://github.com/lohanilab/soyQTLdb).

Read-only: never modifies the external repository, preserves exact SQ IDs, original DOIs,
source URLs, Wm82.a4 coordinates, and skips any row whose DOI fails Crossref verification.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import re
import time
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"
AUDIT_DIR = DATA_DIR / "audit"

SOYQTLDB_CSV_URL = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/qtl.csv"
CROSSREF_URL = "https://api.crossref.org/works/"
USER_AGENT = "OpenSoybeanGeneticsKB/2.0 (academic-curation; https://github.com/Parth-Sharma01/open-soybean-genetics-kb)"

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})

ALL_CHROMOSOMES = [f"Gm{i:02d}" for i in range(1, 21)]


def clean_doi(raw: str) -> str | None:
    if not raw:
        return None
    s = raw.strip().lower().removeprefix("https://doi.org/").removeprefix("http://dx.doi.org/").removeprefix("doi:")
    s = s.strip()
    return s if re.match(r"^10\.\d{4,9}/[^\s]+$", s) else None


def parse_interval(interval: str) -> tuple[int | None, int | None]:
    if not interval:
        return None, None
    m = re.match(r"^\s*(\d+)\s*[-–]\s*(\d+)\s*$", interval.strip())
    if m:
        return int(m.group(1)), int(m.group(2))
    m2 = re.match(r"^\s*(\d+)\s*$", interval.strip())
    if m2:
        p = int(m2.group(1))
        return p, p
    return None, None


def to_float(raw: str) -> float | None:
    if not raw:
        return None
    try:
        return float(raw.strip())
    except ValueError:
        return None


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def crossref_ok(doi: str, ref_text: str, cache: dict[str, tuple[bool, str]]) -> tuple[bool, str]:
    if doi in cache:
        return cache[doi]
    try:
        r = SESSION.get(CROSSREF_URL + requests.utils.quote(doi, safe=""), timeout=15)
        time.sleep(0.06)
        if r.status_code != 200:
            cache[doi] = (False, f"http_{r.status_code}")
            return cache[doi]
        msg = r.json().get("message", {})
        cr_title = (msg.get("title") or [""])[0]
        # Check token overlap against soybeanQTLdb reference text (or confirm soybean/glycine in Crossref title)
        t_cr = set(norm(cr_title).split())
        t_ref = set(norm(ref_text).split())
        overlap = len(t_cr & t_ref) / max(1, min(len(t_cr), len(t_ref)))
        is_ok = overlap >= 0.45 or any(w in cr_title.lower() for w in ("soybean", "glycine max", "glycine soja"))
        cache[doi] = (is_ok, cr_title[:100])
        return cache[doi]
    except Exception as e:
        cache[doi] = (False, f"error:{e}")
        return cache[doi]


def select_balanced(rows: list[dict[str, str]], record_type: str, target: int = 36) -> list[dict[str, str]]:
    """Pick a diverse, high-completeness subset across Gm01-Gm20 (max ~2 per chromosome)."""
    per_chr: dict[str, list[dict[str, str]]] = {c: [] for c in ALL_CHROMOSOMES}
    for r in rows:
        if (r.get("record_type") or "").strip().upper() != record_type:
            continue
        chr_id = (r.get("chromosome") or "").strip()
        if chr_id not in per_chr:
            continue
        doi = clean_doi(r.get("doi", ""))
        if not doi:
            continue
        s, e = parse_interval(r.get("position_interval", ""))
        if s is None:
            continue
        # Score completeness so we pick the richest curated rows
        score = 0
        if r.get("lod"):
            score += 2
        if r.get("pve"):
            score += 2
        if r.get("p_value"):
            score += 2
        if r.get("candidate_gene"):
            score += 3
        if r.get("associated_markers"):
            score += 1
        if r.get("cross") or r.get("population"):
            score += 1
        yr = int(r["year"]) if str(r.get("year", "")).isdigit() else 0
        if yr >= 2020:
            score += 2
        elif yr >= 2015:
            score += 1
        if len(per_chr[chr_id]) < 20:
            per_chr[chr_id].append((score, yr, r))  # type: ignore[arg-type]

    selected: list[dict[str, str]] = []
    # Pass 1: best 2 per chromosome across all 20 chromosomes
    for c in ALL_CHROMOSOMES:
        ranked = sorted(per_chr[c], key=lambda t: (t[0], t[1]), reverse=True)
        for _, _, row in ranked[:2]:
            selected.append(row)
            if len(selected) >= target:
                return selected
    return selected


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    print("Downloading read-only CSV from lohanilab/soyQTLdb...")
    resp = SESSION.get(SOYQTLDB_CSV_URL, timeout=60)
    resp.raise_for_status()
    rows = list(csv.DictReader(io.StringIO(resp.text)))
    print(f"Loaded {len(rows)} total rows from SoybeanQTLdb v1.0 qtl.csv")

    qtl_candidates = select_balanced(rows, "QTL", target=36)
    gwas_candidates = select_balanced(rows, "GWAS", target=36)

    cr_cache: dict[str, tuple[bool, str]] = {}
    verified_qtls: list[dict[str, Any]] = []
    verified_gwas: list[dict[str, Any]] = []
    skipped_dois: list[dict[str, str]] = []

    for row in qtl_candidates:
        doi = clean_doi(row.get("doi", ""))
        if not doi:
            continue
        ok, info = crossref_ok(doi, row.get("reference", ""), cr_cache)
        if not ok:
            skipped_dois.append({"id": row["id"], "doi": doi, "reason": info})
            continue
        s, e = parse_interval(row.get("position_interval", ""))
        verified_qtls.append({
            "qtl_id": row["id"],
            "qtl_name": row.get("qtl_name") or row["id"],
            "trait": row.get("parameter") or row.get("trait") or "Not reported",
            "trait_category": row.get("trait") or "Not reported",
            "chromosome": row["chromosome"],
            "start_pos": s,
            "end_pos": e,
            "flanking_markers": row.get("associated_markers") or "Not reported",
            "lod_score": to_float(row.get("lod", "")),
            "r2_percent": to_float(row.get("pve", "")),
            "population": row.get("population") or row.get("method") or "Not reported",
            "parents": row.get("cross") or "Not reported",
            "environment": row.get("treatment") or "Not reported",
            "genome_build": "Wm82.a4",
            "published_position": row.get("published_position") or "Not reported",
            "candidate_gene": row.get("candidate_gene") or None,
            "reference": row.get("reference") or "Not reported",
            "year": int(row["year"]) if str(row.get("year", "")).isdigit() else None,
            "doi": doi,
            "source_database": "SoybeanQTLdb v1.0",
            "source_file": row.get("source_file") or "Not reported",
            "source_url": row.get("source_url") or "https://lohanilab.github.io/soyQTLdb/",
            "verification_status": "VERIFIED",
            "last_verified": today,
        })

    for row in gwas_candidates:
        doi = clean_doi(row.get("doi", ""))
        if not doi:
            continue
        ok, info = crossref_ok(doi, row.get("reference", ""), cr_cache)
        if not ok:
            skipped_dois.append({"id": row["id"], "doi": doi, "reason": info})
            continue
        s, e = parse_interval(row.get("position_interval", ""))
        pv = to_float(row.get("p_value", ""))
        import math
        neg_log_p = round(-math.log10(pv), 2) if pv and pv > 0 else None
        verified_gwas.append({
            "gwas_id": row["id"],
            "snp_id": row.get("associated_markers") or row.get("qtl_name") or row["id"],
            "trait": row.get("parameter") or row.get("trait") or "Not reported",
            "trait_category": row.get("trait") or "Not reported",
            "chromosome": row["chromosome"],
            "position": s,
            "end_pos": e,
            "p_value": pv,
            "minus_log10_p": neg_log_p,
            "maf": None,
            "effect_size": to_float(row.get("additive_effect", "")),
            "candidate_genes": row.get("candidate_gene") or None,
            "panel_size": None,
            "genome_build": "Wm82.a4",
            "published_position": row.get("published_position") or "Not reported",
            "reference": row.get("reference") or "Not reported",
            "year": int(row["year"]) if str(row.get("year", "")).isdigit() else None,
            "doi": doi,
            "source_database": "SoybeanQTLdb v1.0",
            "source_file": row.get("source_file") or "Not reported",
            "source_url": row.get("source_url") or "https://lohanilab.github.io/soyQTLdb/",
            "verification_status": "VERIFIED",
            "last_verified": today,
        })

    for out_dir in (DATA_DIR, WEB_DATA_DIR):
        (out_dir / "qtl.json").write_text(json.dumps(verified_qtls, indent=2, ensure_ascii=False), encoding="utf-8")
        (out_dir / "gwas.json").write_text(json.dumps(verified_gwas, indent=2, ensure_ascii=False), encoding="utf-8")

    # Save CSV copies matching exact verified records
    if verified_qtls:
        with (DATA_DIR / "qtl.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(verified_qtls[0].keys()))
            w.writeheader()
            w.writerows(verified_qtls)
    if verified_gwas:
        with (DATA_DIR / "gwas.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(verified_gwas[0].keys()))
            w.writeheader()
            w.writerows(verified_gwas)

    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    (AUDIT_DIR / "soyqtldb_sync_report.json").write_text(
        json.dumps(
            {
                "synced_at": now_iso,
                "source_url": SOYQTLDB_CSV_URL,
                "total_rows_in_soyqtldb": len(rows),
                "verified_qtls_synced": len(verified_qtls),
                "verified_gwas_synced": len(verified_gwas),
                "skipped_failed_crossref": skipped_dois,
                "unique_dois_checked": len(cr_cache),
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"Synced {len(verified_qtls)} verified QTLs and {len(verified_gwas)} verified GWAS loci (skipped {len(skipped_dois)} failing Crossref check).")


if __name__ == "__main__":
    main()
