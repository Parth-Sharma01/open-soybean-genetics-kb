"""Sync and independently Crossref-verify a recent (up to 2026), balanced preview
of real QTL & GWAS records across ALL 20 chromosomes (Gm01-Gm20) from Lohani Lab's
open SoybeanQTLdb v1.0 (https://github.com/lohanilab/soyQTLdb).

Read-only: never modifies the external repository. Applies SoybeanQTLdb's own data
hygiene rules (placeholder blacklist, sanity bounds, Wm82.a4 chromosome length bounds,
strict deduplication) AND verifies every unique DOI via the Crossref REST API.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import math
import re
import time
from collections import Counter
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"
AUDIT_DIR = DATA_DIR / "audit"
PACKET_DIR = AUDIT_DIR / "cross_check_packet"

SOYQTLDB_CSV_URL = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/qtl.csv"
SOYQTLDB_CHR_URL = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/data/curated/chromosomes.json"
CROSSREF_URL = "https://api.crossref.org/works/"
USER_AGENT = "OpenSoybeanGeneticsKB/2.1 (academic-curation; https://github.com/Parth-Sharma01/open-soybean-genetics-kb)"

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})

ALL_CHROMOSOMES = [f"Gm{i:02d}" for i in range(1, 21)]

# Placeholder blacklist adapted from lohanilab/soyQTLdb scripts/validate_data.py
PLACEHOLDERS = {
    "", "-", "--", "---", "_", "__", ".", "?", "na", "n/a", "nil", "none",
    "nan", "nd", "nothing", "not reported", "–", "—", "−", "－", "─", "╌",
}


def clean_str(raw: str | None) -> str | None:
    if raw is None:
        return None
    s = re.sub(r"\.\.+", ".", str(raw).strip())
    return None if s.lower() in PLACEHOLDERS else s


def clean_doi(raw: str | None) -> str | None:
    s = clean_str(raw)
    if not s:
        return None
    s = re.sub(r"^https?://(dx\.)?doi\.org/", "", s, flags=re.IGNORECASE)
    s = s.lower().removeprefix("doi:").strip().rstrip(".")
    return s if re.match(r"^10\.\d{4,9}/[^\s]+$", s) else None


def parse_interval(interval: str | None) -> tuple[int | None, int | None]:
    s = clean_str(interval)
    if not s:
        return None, None
    m = re.match(r"^\s*(\d+)\s*[-–]\s*(\d+)\s*$", s)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        return (a, b) if a <= b else (b, a)
    m2 = re.match(r"^\s*(\d+)\s*$", s)
    if m2:
        p = int(m2.group(1))
        return p, p
    return None, None


def to_float(raw: str | None) -> float | None:
    s = clean_str(raw)
    if not s:
        return None
    try:
        v = float(s.replace(",", ""))
        return v if math.isfinite(v) else None
    except ValueError:
        return None


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def crossref_verify(doi: str, ref_text: str, cache: dict[str, dict[str, Any]]) -> dict[str, Any]:
    if doi in cache:
        return cache[doi]
    try:
        r = SESSION.get(CROSSREF_URL + requests.utils.quote(doi, safe=""), timeout=20)
        time.sleep(0.05)
        if r.status_code != 200:
            res = {"ok": False, "http_status": r.status_code, "title": "", "overlap": 0.0, "reason": f"http_{r.status_code}"}
            cache[doi] = res
            return res
        msg = r.json().get("message", {})
        cr_title = (msg.get("title") or [""])[0]
        t_cr = set(norm(cr_title).split())
        t_ref = set(norm(ref_text).split())
        # Measure overlap against the shorter token set (handles abbreviated reference text)
        overlap = round(len(t_cr & t_ref) / max(1, min(len(t_cr), len(t_ref))), 3) if t_cr and t_ref else 0.0
        has_soy = any(w in cr_title.lower() for w in ("soybean", "glycine max", "glycine soja", "glycine"))
        is_ok = (overlap >= 0.40) and has_soy or (overlap >= 0.65)
        res = {
            "ok": is_ok,
            "http_status": 200,
            "title": cr_title[:160],
            "overlap": overlap,
            "has_soy": has_soy,
            "reason": "verified" if is_ok else f"low_match({overlap})_soy({has_soy})",
        }
        cache[doi] = res
        return res
    except Exception as e:
        res = {"ok": False, "http_status": None, "title": "", "overlap": 0.0, "reason": f"error:{e}"}
        cache[doi] = res
        return res


def candidate_score(row: dict[str, str], record_type: str) -> tuple[int, int, int]:
    yr = int(row["year"]) if str(row.get("year", "")).isdigit() else 0
    lod = to_float(row.get("lod"))
    pve = to_float(row.get("pve"))
    pv = to_float(row.get("p_value"))
    gene = clean_str(row.get("candidate_gene"))
    mrk = clean_str(row.get("associated_markers"))
    cross = clean_str(row.get("cross")) or clean_str(row.get("population"))

    # Strongly prioritize latest 2024-2026 research first!
    yr_score = 12 if yr >= 2026 else 10 if yr == 2025 else 8 if yr == 2024 else 4 if yr >= 2020 else 1
    stat_score = 0
    if record_type == "QTL":
        if lod is not None and 2.5 <= lod <= 200:
            stat_score += 5
        if pve is not None and 0 < pve <= 100:
            stat_score += 5
        if lod is not None and pve is not None:
            stat_score += 3  # both core visual metrics present
    else:
        if pv is not None and 0 < pv <= 1e-4:
            stat_score += 6
        if pve is not None and 0 < pve <= 100:
            stat_score += 5
        if pv is not None and 0 < pv <= 1e-5 and pve is not None:
            stat_score += 3
    if gene:
        stat_score += 3
    if mrk:
        stat_score += 2
    if cross:
        stat_score += 1
    return (yr_score + stat_score, yr, stat_score)


def select_recent_balanced(
    rows: list[dict[str, str]],
    record_type: str,
    chr_lengths: dict[str, int],
    per_chr_target: int = 10,
    max_per_doi_chr: int = 2,
) -> list[dict[str, str]]:
    """Scan ALL 16,661 rows and pick verified-ready recent (up to 2026) records across ALL 20 chromosomes."""
    pools: dict[str, list[tuple[tuple[int, int, int], dict[str, str]]]] = {c: [] for c in ALL_CHROMOSOMES}
    seen_sig: set[tuple[str, str, int, int, str]] = set()

    for r in rows:
        if (r.get("record_type") or "").strip().upper() != record_type:
            continue
        chr_id = (r.get("chromosome") or "").strip()
        if chr_id not in pools:
            continue
        doi = clean_doi(r.get("doi"))
        if not doi:
            continue
        yr = int(r["year"]) if str(r.get("year", "")).isdigit() else 0
        if yr < 2019:
            continue  # keep preview focused on recent 2019-2026 literature!
        s, e = parse_interval(r.get("position_interval"))
        if s is None or e is None:
            continue
        chr_len = chr_lengths.get(chr_id)
        if chr_len and (s < 0 or e > chr_len):
            continue
        # Sanity bounds adapted from soyQTLdb filter_literature_auto.py
        lod = to_float(r.get("lod"))
        pve = to_float(r.get("pve"))
        pv = to_float(r.get("p_value"))
        if lod is not None and not (0 < lod <= 200):
            continue
        if pve is not None and not (0 < pve <= 100):
            continue
        if pv is not None and not (0 < pv <= 1):
            continue
        trait = clean_str(r.get("parameter")) or clean_str(r.get("trait"))
        if not trait:
            continue
        # Require at least one real statistic to make visual indicators meaningful
        if record_type == "QTL" and lod is None and pve is None:
            continue
        if record_type == "GWAS" and pv is None and pve is None:
            continue

        sig = (doi, chr_id, s, e, trait.lower())
        if sig in seen_sig:
            continue
        seen_sig.add(sig)
        pools[chr_id].append((candidate_score(r, record_type), r))

    selected: list[dict[str, str]] = []
    # Keep a global DOI cap so no single paper floods the preview table
    global_doi_counts: Counter[str] = Counter()
    for c in ALL_CHROMOSOMES:
        ranked = sorted(pools[c], key=lambda t: t[0], reverse=True)
        chosen = 0
        doi_chr_counts: Counter[str] = Counter()
        for _, row in ranked:
            doi = clean_doi(row.get("doi")) or ""
            if doi_chr_counts[doi] >= max_per_doi_chr:
                continue
            if global_doi_counts[doi] >= 12:
                continue
            selected.append(row)
            doi_chr_counts[doi] += 1
            global_doi_counts[doi] += 1
            chosen += 1
            if chosen >= per_chr_target:
                break
        # Fallback if strict global cap prevented reaching target
        if chosen < per_chr_target:
            already = {x["id"] for x in selected}
            for _, row in ranked:
                if row["id"] in already:
                    continue
                selected.append(row)
                already.add(row["id"])
                chosen += 1
                if chosen >= per_chr_target:
                    break
    return selected


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    print("Fetching Wm82.a4 chromosome lengths from lohanilab/soyQTLdb...")
    chr_resp = SESSION.get(SOYQTLDB_CHR_URL, timeout=30)
    chr_resp.raise_for_status()
    chr_data = chr_resp.json()
    chr_lengths: dict[str, int] = chr_data["lengths"]
    for out_dir in (DATA_DIR, WEB_DATA_DIR):
        (out_dir / "chromosomes.json").write_text(json.dumps(chr_data, indent=2), encoding="utf-8")

    print("Downloading read-only qtl.csv from lohanilab/soyQTLdb...")
    resp = SESSION.get(SOYQTLDB_CSV_URL, timeout=60)
    resp.raise_for_status()
    rows = list(csv.DictReader(io.StringIO(resp.text)))
    print(f"Loaded {len(rows):,} total rows from SoybeanQTLdb v1.0")

    qtl_candidates = select_recent_balanced(rows, "QTL", chr_lengths, per_chr_target=10, max_per_doi_chr=2)
    gwas_candidates = select_recent_balanced(rows, "GWAS", chr_lengths, per_chr_target=10, max_per_doi_chr=2)
    print(f"Candidates selected: {len(qtl_candidates)} QTL across {len({r['chromosome'] for r in qtl_candidates})} chrs, {len(gwas_candidates)} GWAS across {len({r['chromosome'] for r in gwas_candidates})} chrs")

    cr_cache: dict[str, dict[str, Any]] = {}
    verified_qtls: list[dict[str, Any]] = []
    verified_gwas: list[dict[str, Any]] = []
    skipped_dois: list[dict[str, Any]] = []

    for row in qtl_candidates:
        doi = clean_doi(row.get("doi"))
        if not doi:
            continue
        cr = crossref_verify(doi, row.get("reference", ""), cr_cache)
        if not cr["ok"]:
            skipped_dois.append({"id": row["id"], "type": "QTL", "doi": doi, "reason": cr["reason"]})
            continue
        s, e = parse_interval(row.get("position_interval"))
        verified_qtls.append({
            "qtl_id": row["id"],
            "qtl_name": clean_str(row.get("qtl_name")) or row["id"],
            "trait": clean_str(row.get("parameter")) or clean_str(row.get("trait")) or "Not reported",
            "trait_category": clean_str(row.get("trait")) or "Not reported",
            "chromosome": row["chromosome"],
            "start_pos": s,
            "end_pos": e,
            "flanking_markers": clean_str(row.get("associated_markers")) or "Not reported",
            "lod_score": round(to_float(row.get("lod")), 2) if to_float(row.get("lod")) is not None else None,
            "r2_percent": round(to_float(row.get("pve")), 2) if to_float(row.get("pve")) is not None else None,
            "population": clean_str(row.get("population")) or clean_str(row.get("method")) or "Not reported",
            "parents": clean_str(row.get("cross")) or "Not reported",
            "environment": clean_str(row.get("treatment")) or "Not reported",
            "method": clean_str(row.get("method")) or "QTL mapping",
            "genome_build": "Wm82.a4",
            "placement": clean_str(row.get("placement")) or "Not reported",
            "published_position": clean_str(row.get("published_position")) or "Not reported",
            "candidate_gene": clean_str(row.get("candidate_gene")),
            "reference": clean_str(row.get("reference")) or "Not reported",
            "year": int(row["year"]) if str(row.get("year", "")).isdigit() else None,
            "doi": doi,
            "crossref_verified": True,
            "crossref_title": cr["title"],
            "source_database": "SoybeanQTLdb v1.0",
            "source_file": clean_str(row.get("source_file")) or "Not reported",
            "source_url": clean_str(row.get("source_url")) or "https://lohanilab.github.io/soyQTLdb/",
            "evidence": clean_str(row.get("evidence")),
            "verification_status": "VERIFIED",
            "last_verified": today,
        })

    for row in gwas_candidates:
        doi = clean_doi(row.get("doi"))
        if not doi:
            continue
        cr = crossref_verify(doi, row.get("reference", ""), cr_cache)
        if not cr["ok"]:
            skipped_dois.append({"id": row["id"], "type": "GWAS", "doi": doi, "reason": cr["reason"]})
            continue
        s, e = parse_interval(row.get("position_interval"))
        pv = to_float(row.get("p_value"))
        neg_log_p = round(-math.log10(pv), 2) if pv is not None and pv > 0 else None
        pve = to_float(row.get("pve"))
        eff = to_float(row.get("additive_effect"))
        verified_gwas.append({
            "gwas_id": row["id"],
            "snp_id": clean_str(row.get("associated_markers")) or clean_str(row.get("qtl_name")) or row["id"],
            "trait": clean_str(row.get("parameter")) or clean_str(row.get("trait")) or "Not reported",
            "trait_category": clean_str(row.get("trait")) or "Not reported",
            "chromosome": row["chromosome"],
            "position": s,
            "end_pos": e,
            "p_value": pv,
            "minus_log10_p": neg_log_p,
            "r2_percent": round(pve, 2) if pve is not None else None,
            "maf": None,
            "effect_size": round(eff, 4) if eff is not None else None,
            "candidate_genes": clean_str(row.get("candidate_gene")),
            "panel_size": clean_str(row.get("population")),
            "method": clean_str(row.get("method")) or "GWAS",
            "environment": clean_str(row.get("treatment")) or "Not reported",
            "genome_build": "Wm82.a4",
            "placement": clean_str(row.get("placement")) or "Not reported",
            "published_position": clean_str(row.get("published_position")) or "Not reported",
            "reference": clean_str(row.get("reference")) or "Not reported",
            "year": int(row["year"]) if str(row.get("year", "")).isdigit() else None,
            "doi": doi,
            "crossref_verified": True,
            "crossref_title": cr["title"],
            "source_database": "SoybeanQTLdb v1.0",
            "source_file": clean_str(row.get("source_file")) or "Not reported",
            "source_url": clean_str(row.get("source_url")) or "https://lohanilab.github.io/soyQTLdb/",
            "evidence": clean_str(row.get("evidence")),
            "verification_status": "VERIFIED",
            "last_verified": today,
        })

    # Sort newest year first, then chromosome
    verified_qtls.sort(key=lambda r: (-(r["year"] or 0), r["chromosome"], r["start_pos"] or 0))
    verified_gwas.sort(key=lambda r: (-(r["year"] or 0), r["chromosome"], r["position"] or 0))

    for out_dir in (DATA_DIR, WEB_DATA_DIR):
        (out_dir / "qtl.json").write_text(json.dumps(verified_qtls, indent=2, ensure_ascii=False), encoding="utf-8")
        (out_dir / "gwas.json").write_text(json.dumps(verified_gwas, indent=2, ensure_ascii=False), encoding="utf-8")

    write_csv(DATA_DIR / "qtl.csv", verified_qtls)
    write_csv(DATA_DIR / "gwas.csv", verified_gwas)
    write_csv(PACKET_DIR / "qtl_preview_for_maam.csv", verified_qtls)
    write_csv(PACKET_DIR / "gwas_preview_for_maam.csv", verified_gwas)

    report = {
        "synced_at": now_iso,
        "source_url": SOYQTLDB_CSV_URL,
        "total_rows_in_soyqtldb": len(rows),
        "verified_qtls_synced": len(verified_qtls),
        "verified_gwas_synced": len(verified_gwas),
        "qtl_chromosomes": sorted({r["chromosome"] for r in verified_qtls}),
        "gwas_chromosomes": sorted({r["chromosome"] for r in verified_gwas}),
        "qtl_years": dict(sorted(Counter(str(r["year"]) for r in verified_qtls).items())),
        "gwas_years": dict(sorted(Counter(str(r["year"]) for r in verified_gwas).items())),
        "skipped_failed_crossref": skipped_dois,
        "unique_dois_checked": len(cr_cache),
        "unique_dois_verified": sum(1 for v in cr_cache.values() if v["ok"]),
    }
    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    (AUDIT_DIR / "soyqtldb_sync_report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
