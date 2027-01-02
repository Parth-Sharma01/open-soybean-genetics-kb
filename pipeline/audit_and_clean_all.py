import html
import json
import os
import re
import shutil
from collections import Counter

SOYBEAN_SIGNAL = re.compile(
    r"\b(soybean|soybeans|glycine max|glycine soja|g\.\s*max|g\.\s*soja|williams\s*82|"
    r"soybean cyst nematode|scn|rhg1|rhg4|soyqtldb|soybase|gm[a-z]{2,}\d*)\b",
    re.I,
)

ANIMAL_OR_OTHER_CROP = re.compile(
    r"\b(animal genetics|broiler|piglet|cattle|sheep|goat|tilapia|zebrafish|mice|rats)\b",
    re.I,
)


def clean_text(s: str | None) -> str:
    if not s:
        return ""
    s = html.unescape(str(s))
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def main() -> None:
    with open("data/literature.json", encoding="utf-8") as f:
        recs = json.load(f)

    kept = []
    excluded = []
    fixes = Counter()

    for r in recs:
        old_title = r.get("title") or ""
        old_journal = r.get("journal") or ""
        r["title"] = clean_text(old_title).rstrip(".")
        r["journal"] = clean_text(old_journal)
        if r.get("abstract"):
            r["abstract"] = clean_text(r["abstract"])

        if r["title"] != old_title:
            fixes["cleaned_title_html_or_ws"] += 1
        if r["journal"] != old_journal:
            fixes["cleaned_journal_html_or_ws"] += 1

        # Fix missing journal on known preprint servers
        doi = (r.get("doi") or "").lower()
        if not r["journal"] or r["journal"].lower() == "journal not reported":
            if doi.startswith("10.1101/") or doi.startswith("10.64898/"):
                r["journal"] = "bioRxiv (Preprint)"
                fixes["preprint_journal_fixed"] += 1
            elif doi.startswith("10.21203/"):
                r["journal"] = "Research Square (Preprint)"
                fixes["preprint_journal_fixed"] += 1
            elif doi.startswith("10.20944/"):
                r["journal"] = "Preprints.org"
                fixes["preprint_journal_fixed"] += 1

        # Check genuine soybean relevance
        blob = " ".join([
            r.get("title") or "",
            r.get("abstract") or "",
            " ".join(r.get("keywords") or []),
        ])
        if ANIMAL_OR_OTHER_CROP.search(f"{r.get('journal','')} {r.get('title','')}") and not re.search(r"\b(soybean|glycine max)\b", r.get("title",""), re.I):
            r["exclusion_reason"] = f"Non-soybean/animal record ({r.get('journal')})"
            excluded.append(r)
            continue

        if not SOYBEAN_SIGNAL.search(blob):
            r["exclusion_reason"] = f"No soybean/Glycine max signal in title, abstract, or keywords ({r.get('journal')})"
            excluded.append(r)
            continue

        kept.append(r)

    os.makedirs("data/audit", exist_ok=True)
    with open("data/audit/excluded_non_soybean.json", "w", encoding="utf-8") as f:
        json.dump(
            {"reason": "Excluded non-soybean/animal/other-crop records found during full-dataset audit", "count": len(excluded), "records": excluded},
            f,
            indent=2,
            ensure_ascii=False,
        )

    with open("data/literature.json", "w", encoding="utf-8") as f:
        json.dump(kept, f, indent=2, ensure_ascii=False)
    shutil.copyfile("data/literature.json", "web/src/data/literature.json")
    shutil.copyfile("data/literature.json", "web/public/data/literature.json")

    print(f"Audited {len(recs)} records -> Kept {len(kept)} verified soybean records, Excluded {len(excluded)} non-soybean records.")
    print("Fixes applied:", dict(fixes))


if __name__ == "__main__":
    main()
