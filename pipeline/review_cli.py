"""Human-in-the-loop review CLI for approving or rejecting queued literature records."""

from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"


def load(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else []


def save(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def list_queue(limit: int = 25, status_filter: str | None = None) -> None:
    queue = load(DATA_DIR / "review_queue.json")
    if status_filter:
        queue = [r for r in queue if r.get("verification_status") == status_filter]
    print(f"Review queue contains {len(queue)} record(s):")
    for r in queue[:limit]:
        print(f"  [{r.get('verification_status')}] {r['id']} | {r.get('year')} | {r.get('title', '')[:85]}")
        notes = (r.get("evidence") or {}).get("notes") or []
        if notes:
            print(f"      notes: {notes}")


def decide(record_id: str, action: str, reviewer: str, note: str) -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    queue = load(DATA_DIR / "review_queue.json")
    approved = load(DATA_DIR / "literature.json")
    rejected = load(AUDIT_DIR / "rejected_records.json")
    log = load(AUDIT_DIR / "audit_log.json")

    match = next((r for r in queue if r["id"] == record_id), None)
    if not match:
        raise SystemExit(f"Record ID not found in review_queue.json: {record_id}")

    queue = [r for r in queue if r["id"] != record_id]
    prev = dict(match)

    if action == "approve":
        match["verification_status"] = "VERIFIED"
        match["last_verified"] = now_iso[:10]
        approved.append(match)
        approved.sort(key=lambda r: (r.get("date_published_online") or str(r.get("year") or ""), r["id"]), reverse=True)
        save(DATA_DIR / "literature.json", approved)
        save(WEB_DATA_DIR / "literature.json", approved)
        log.append({"timestamp": now_iso, "record_id": record_id, "action": "APPROVED", "actor": reviewer, "previous_value": {"verification_status": prev.get("verification_status")}, "reason": note, "source": "human-review-cli"})
    else:
        match["verification_status"] = "REJECTED"
        rejected.append(match)
        save(AUDIT_DIR / "rejected_records.json", rejected)
        log.append({"timestamp": now_iso, "record_id": record_id, "action": "REJECTED", "actor": reviewer, "previous_value": {"verification_status": prev.get("verification_status")}, "reason": note, "source": "human-review-cli"})

    save(DATA_DIR / "review_queue.json", queue)
    save(AUDIT_DIR / "audit_log.json", log)
    print(f"{action.upper()}D {record_id} by {reviewer}.")


def main() -> None:
    p = argparse.ArgumentParser(description="Review queued soybean literature records")
    sub = p.add_subparsers(dest="cmd", required=True)
    ls = sub.add_parser("list")
    ls.add_argument("--limit", type=int, default=25)
    ls.add_argument("--status", default=None)

    ap = sub.add_parser("approve")
    ap.add_argument("record_id")
    ap.add_argument("--reviewer", required=True)
    ap.add_argument("--note", default="Verified against primary source by curator")

    rj = sub.add_parser("reject")
    rj.add_argument("record_id")
    rj.add_argument("--reviewer", required=True)
    rj.add_argument("--note", required=True)

    args = p.parse_args()
    if args.cmd == "list":
        list_queue(args.limit, args.status)
    elif args.cmd == "approve":
        decide(args.record_id, "approve", args.reviewer, args.note)
    elif args.cmd == "reject":
        decide(args.record_id, "reject", args.reviewer, args.note)


if __name__ == "__main__":
    main()
