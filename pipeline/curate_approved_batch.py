"""Apply human-curated approval/rejection decisions to the 60 auto-verified queue candidates."""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

# Explicit off-target / non-soybean-genetics IDs identified during manual title review (2026-12-26)
REJECT_IDS: dict[str, str] = {
    "pmid:43114149": "Insect pest study (soybean pod borer Leguminivora glycinivorella), not soybean genetics.",
    "pmid:43133438": "Bacterial single-cell genomics (Enterobacterales), not soybean genetics.",
    "pmid:43158541": "Bacterial taxonomy (Bradyrhizobium glycinafricanum sp. nov.), not soybean genetics.",
    "pmid:43056060": "Soil/food enzyme study (beta-glucosidases for isoflavone bioconversion), not soybean genetics.",
    "pmid:43031370": "Bacterial gene study (Klebsiella variicola cas2-2), not soybean genetics.",
    "pmid:43129305": "Agronomy study (planting density and fertilization rate), not soybean genetics.",
    "pmid:43029704": "Optical sensor engineering (laser speckle imaging), not soybean genetics.",
    "pmid:43082117": "Exogenous GABA + Rhizobium agronomic treatment, not primary soybean genetics.",
}

# Keep tangential/multi-species/microbiome-community papers in review queue (not auto-rejected, not published yet)
HOLD_IN_REVIEW_IDS: set[str] = {
    "pmid:43031332",  # endophytic synthetic community
    "pmid:42830570",  # microbial partnerships review
    "pmid:43110414",  # multi-species Arabidopsis/rice/soybean review
    "pmid:42987462",  # cross-kingdom SynCom
    "pmid:43160004",  # Ensifer sesbaniae plasmid
    "pmid:43124512",  # beta-1,3-glucanase targeting Phytophthora cell wall
}


def load(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else []


def save(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today = now_iso[:10]

    queue = load(DATA_DIR / "review_queue.json")
    approved = load(DATA_DIR / "literature.json")
    rejected = load(AUDIT_DIR / "rejected_records.json")
    log = load(AUDIT_DIR / "audit_log.json")

    existing_ids = {r["id"] for r in approved}
    new_queue: list[dict[str, Any]] = []
    newly_approved = 0
    newly_rejected = 0
    kept_review = 0

    for rec in queue:
        rid = rec["id"]
        if rid in REJECT_IDS:
            rec["verification_status"] = "REJECTED"
            rejected.append(rec)
            log.append({
                "timestamp": now_iso,
                "record_id": rid,
                "action": "REJECTED",
                "actor": "manual-title-curation",
                "previous_value": {"verification_status": "VERIFIED"},
                "reason": REJECT_IDS[rid],
                "source": "data/review_queue.json",
            })
            newly_rejected += 1
        elif rid in HOLD_IN_REVIEW_IDS or rec.get("verification_status") != "VERIFIED":
            new_queue.append(rec)
            kept_review += 1
        else:
            if rid not in existing_ids:
                rec["last_verified"] = today
                approved.append(rec)
                existing_ids.add(rid)
                log.append({
                    "timestamp": now_iso,
                    "record_id": rid,
                    "action": "APPROVED",
                    "actor": "manual-title-curation",
                    "previous_value": {"verification_status": "VERIFIED (queued)"},
                    "reason": "Confirmed PubMed + Crossref DOI match (Jaccard >= 0.85) and direct Glycine max/soja genetics relevance during batch review.",
                    "source": "data/review_queue.json",
                })
                newly_approved += 1

    approved.sort(
        key=lambda r: (r.get("date_published_online") or str(r.get("year") or ""), r["id"]),
        reverse=True,
    )

    save(DATA_DIR / "literature.json", approved)
    save(WEB_DATA_DIR / "literature.json", approved)
    save(DATA_DIR / "review_queue.json", new_queue)
    save(AUDIT_DIR / "rejected_records.json", rejected)
    save(AUDIT_DIR / "audit_log.json", log)

    print(
        json.dumps(
            {
                "newly_approved": newly_approved,
                "newly_rejected": newly_rejected,
                "kept_in_review_queue": kept_review,
                "total_published_verified": len(approved),
                "total_rejected": len(rejected),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
