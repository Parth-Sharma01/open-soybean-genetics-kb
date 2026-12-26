"""Cross-match verified, pending-review, and rejected literature records against
Lohani Lab's SoybeanQTLdb v1.0 publications.csv (strictly read-only).

Also generates Excel-ready CSV cross-check packets in data/audit/cross_check_packet/
and mirrors safe read-only audit/review JSONs to web/src/data/ so the UI can
transparently display what is VERIFIED vs. PENDING CROSS-CHECK vs. REJECTED.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import re
from pathlib import Path
from typing import Any
from urllib.parse import quote

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
PACKET_DIR = AUDIT_DIR / "cross_check_packet"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

SOYQTLDB_PUBS_URL = "https://raw.githubusercontent.com/lohanilab/soyQTLdb/main/public/data/publications.csv"
SOYQTLDB_BASE = "https://lohanilab.github.io/soyQTLdb"
USER_AGENT = "OpenSoybeanGeneticsKB/2.1 (academic-curation; https://github.com/Parth-Sharma01/open-soybean-genetics-kb)"

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})


def norm_doi(raw: str | None) -> str | None:
    if not raw:
        return None
    s = str(raw).strip().lower()
    s = re.sub(r"^https?://(dx\.)?doi\.org/", "", s)
    s = s.removeprefix("doi:").strip().rstrip(".")
    return s if re.match(r"^10\.\d{4,9}/[^\s]+$", s) else None


def is_ahead_of_print(rec: dict[str, Any]) -> bool:
    on = (rec.get("date_published_online") or "")[:4]
    iss = (rec.get("date_issue") or "")[:4]
    return bool(on.isdigit() and iss.isdigit() and int(iss) > int(on))


def strip_html(raw: str | None) -> str:
    if not raw:
        return ""
    return re.sub(r"\s+", " ", re.sub(r"</?[a-zA-Z][^>]*>", "", str(raw))).strip()


def humanize_reason(raw: str) -> str:
    s = raw or ""
    s = s.replace("Online publication date", "Online pub date")
    # Strip boilerplate date-difference prefix when paired with an off-target reason
    parts = [p.strip() for p in s.split(";") if p.strip()]
    cleaned: list[str] = []
    for p in parts:
        if "differs from issue date" in p or "year set to online publication year" in p:
            continue
        m = re.match(r"^(Off-target/non-primary|Editorial or tangential) topic pattern in title:\s*(.+)$", p)
        if m:
            label = m.group(1)
            term = m.group(2).replace(r"\b", "").replace("^", "").replace("$", "").strip().rstrip(":")
            cleaned.append(f'{label}: "{term}"')
        else:
            p2 = p.replace(r"\b", "").replace("^", "")
            cleaned.append(p2)
    return "; ".join(cleaned) if cleaned else raw


def review_reason_text(rec: dict[str, Any]) -> str:
    ev = rec.get("evidence") or {}
    notes = ev.get("notes") or []
    parts: list[str] = []
    if rec.get("verification_status") == "PARTIALLY VERIFIED":
        parts.append("Partially verified — metadata incomplete or DOI not matched in Crossref")
    if ev.get("relevance_passed") is False and ev.get("relevance_reason"):
        parts.append(humanize_reason(str(ev["relevance_reason"])))
    if ev.get("crossref_checked") and ev.get("crossref_status") != "ok":
        parts.append(f"Crossref status: {ev.get('crossref_status')}")
    if ev.get("crossref_title_match") is not None and ev["crossref_title_match"] < 0.72:
        parts.append(f"Low Crossref title match ({ev['crossref_title_match']})")
    for n in notes:
        hn = humanize_reason(str(n))
        if hn and hn not in parts and "differs from issue date" not in str(n):
            parts.append(hn)
    return "; ".join(parts) if parts else "Held for supervisor relevance & metadata cross-check"


def load_json(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else []


def write_csv(path: Path, rows: list[dict[str, Any]], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    print("Fetching read-only publications.csv from lohanilab/soyQTLdb...")
    resp = SESSION.get(SOYQTLDB_PUBS_URL, timeout=60)
    resp.raise_for_status()
    soy_pubs = list(csv.DictReader(io.StringIO(resp.text)))
    print(f"Loaded {len(soy_pubs)} publications from SoybeanQTLdb v1.0")

    by_doi: dict[str, dict[str, str]] = {}
    for row in soy_pubs:
        d = norm_doi(row.get("doi"))
        if d:
            by_doi[d] = row

    lit = load_json(DATA_DIR / "literature.json")
    queue = load_json(DATA_DIR / "review_queue.json")
    rejected = load_json(AUDIT_DIR / "rejected_records.json")
    audit_log = load_json(AUDIT_DIR / "audit_log.json")
    rej_reason_by_id: dict[str, str] = {}
    for entry in audit_log:
        if entry.get("action") == "REJECTED" and entry.get("record_id") and entry.get("reason"):
            rej_reason_by_id[str(entry["record_id"])] = humanize_reason(str(entry["reason"]))

    def annotate(rec: dict[str, Any]) -> dict[str, Any]:
        d = norm_doi(rec.get("doi"))
        hit = by_doi.get(d) if d else None
        if hit:
            n_rec = int(hit["records"]) if str(hit.get("records", "")).isdigit() else 0
            rec["soyqtldb_match"] = {
                "indexed": True,
                "soyqtldb_id": hit.get("id") or None,
                "records": n_rec,
                "record_types": (hit.get("record_types") or "").strip() or None,
                "url": f"{SOYQTLDB_BASE}/search?study={quote(d, safe='')}" if d and n_rec > 0 else f"{SOYQTLDB_BASE}/publications",
                "checked_at": today,
            }
        else:
            rec["soyqtldb_match"] = {
                "indexed": False,
                "soyqtldb_id": None,
                "records": 0,
                "record_types": None,
                "url": None,
                "checked_at": today,
            }
        return rec

    lit = [annotate(r) for r in lit]
    queue = [annotate(r) for r in queue]
    rejected = [annotate(r) for r in rejected]

    # Save enriched datasets cleanly (keeping verified archive strictly separated from queue/rejected)
    (DATA_DIR / "literature.json").write_text(json.dumps(lit, indent=2, ensure_ascii=False), encoding="utf-8")
    (WEB_DATA_DIR / "literature.json").write_text(json.dumps(lit, indent=2, ensure_ascii=False), encoding="utf-8")
    (DATA_DIR / "review_queue.json").write_text(json.dumps(queue, indent=2, ensure_ascii=False), encoding="utf-8")
    (WEB_DATA_DIR / "review_queue.json").write_text(json.dumps(queue, indent=2, ensure_ascii=False), encoding="utf-8")

    # Compact rejected records mirror (with exact audit_log rejection reasons for transparency)
    rejected_public = []
    for r in rejected:
        ev = r.get("evidence") or {}
        real_reason = rej_reason_by_id.get(r["id"]) or humanize_reason(
            str(ev.get("relevance_reason") or "Manually rejected during curation screening (off-target / non-soybean genetics)")
        )
        rejected_public.append({
            "id": r["id"],
            "title": strip_html(r["title"]),
            "authors": r.get("authors", []),
            "year": r.get("year"),
            "journal": r.get("journal", ""),
            "doi": r.get("doi"),
            "pmid": r.get("pmid"),
            "source_url": r.get("source_url"),
            "verification_status": "REJECTED",
            "reason": real_reason,
            "checked_at": today,
        })
    (WEB_DATA_DIR / "rejected_records.json").write_text(
        json.dumps(rejected_public, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Excel-ready cross-check CSV packets for Dr. Lohani
    lit_indexed = sum(1 for r in lit if r["soyqtldb_match"]["indexed"])
    write_csv(
        PACKET_DIR / "verified_literature_for_review.csv",
        [
            {
                "id": r["id"],
                "verification_status": r["verification_status"],
                "year_online": r.get("year"),
                "date_published_online": r.get("date_published_online") or "",
                "date_issue": r.get("date_issue") or "",
                "ahead_of_print": "Yes" if is_ahead_of_print(r) else "No",
                "title": r["title"],
                "authors": "; ".join(r.get("authors", [])[:5]) + ("..." if len(r.get("authors", [])) > 5 else ""),
                "journal": r.get("journal", ""),
                "doi": r.get("doi") or "",
                "pmid": r.get("pmid") or "",
                "pmcid": r.get("pmcid") or "",
                "open_access_verified": "Yes" if r.get("open_access_verified") else "No",
                "topics": "; ".join(r.get("topics", [])),
                "crossref_title_match": (r.get("evidence") or {}).get("crossref_title_match", ""),
                "in_soyqtldb": "Yes" if r["soyqtldb_match"]["indexed"] else "No",
                "soyqtldb_loci_count": r["soyqtldb_match"]["records"],
                "source_url": r.get("source_url") or "",
                "dr_lohani_decision": "",
                "reviewer_notes": "",
            }
            for r in lit
        ],
        [
            "id", "verification_status", "year_online", "date_published_online", "date_issue",
            "ahead_of_print", "title", "authors", "journal", "doi", "pmid", "pmcid",
            "open_access_verified", "topics", "crossref_title_match", "in_soyqtldb",
            "soyqtldb_loci_count", "source_url", "dr_lohani_decision", "reviewer_notes",
        ],
    )

    write_csv(
        PACKET_DIR / "pending_review_for_maam.csv",
        [
            {
                "id": r["id"],
                "verification_status": r["verification_status"],
                "why_pending": review_reason_text(r),
                "year_online": r.get("year"),
                "date_published_online": r.get("date_published_online") or "",
                "date_issue": r.get("date_issue") or "",
                "ahead_of_print": "Yes" if is_ahead_of_print(r) else "No",
                "title": r["title"],
                "authors": "; ".join(r.get("authors", [])[:5]) + ("..." if len(r.get("authors", [])) > 5 else ""),
                "journal": r.get("journal", ""),
                "doi": r.get("doi") or "",
                "pmid": r.get("pmid") or "",
                "crossref_status": (r.get("evidence") or {}).get("crossref_status") or "",
                "crossref_title_match": (r.get("evidence") or {}).get("crossref_title_match", ""),
                "in_soyqtldb": "Yes" if r["soyqtldb_match"]["indexed"] else "No",
                "source_url": r.get("source_url") or "",
                "dr_lohani_decision": "",
                "reviewer_notes": "",
            }
            for r in queue
        ],
        [
            "id", "verification_status", "why_pending", "year_online", "date_published_online",
            "date_issue", "ahead_of_print", "title", "authors", "journal", "doi", "pmid",
            "crossref_status", "crossref_title_match", "in_soyqtldb", "source_url",
            "dr_lohani_decision", "reviewer_notes",
        ],
    )

    write_csv(
        PACKET_DIR / "rejected_audit_log.csv",
        [
            {
                "id": r["id"],
                "verification_status": "REJECTED",
                "reason": r["reason"],
                "year": r.get("year") or "",
                "title": r["title"],
                "journal": r.get("journal", ""),
                "doi": r.get("doi") or "",
                "pmid": r.get("pmid") or "",
                "source_url": r.get("source_url") or "",
            }
            for r in rejected_public
        ],
        ["id", "verification_status", "reason", "year", "title", "journal", "doi", "pmid", "source_url"],
    )

    summary = {
        "checked_at": now_iso,
        "soyqtldb_publications_total": len(soy_pubs),
        "verified_literature_total": len(lit),
        "verified_indexed_in_soyqtldb": lit_indexed,
        "verified_new_not_in_soyqtldb": len(lit) - lit_indexed,
        "pending_review_total": len(queue),
        "pending_indexed_in_soyqtldb": sum(1 for r in queue if r["soyqtldb_match"]["indexed"]),
        "rejected_total": len(rejected_public),
    }
    (AUDIT_DIR / "soyqtldb_cross_match.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    (WEB_DATA_DIR / "audit_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("Cross-match summary:", json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
