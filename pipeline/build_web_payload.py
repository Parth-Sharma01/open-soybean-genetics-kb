"""Build compact web payloads from data/literature.json to cut initial wire transfer ~8x:

- web/public/data/literature_index.json : minified metadata + short fields (NO full abstracts)
- web/public/data/abstracts.json        : minified { id: full_abstract } map loaded on demand
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "literature.json"
OUT_DIR = ROOT / "web" / "public" / "data"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(SRC, encoding="utf-8") as f:
        recs = json.load(f)

    index = []
    abstracts: dict[str, str] = {}
    for r in recs:
        ab = r.get("abstract")
        if ab:
            abstracts[r["id"]] = ab
        item = {k: v for k, v in r.items() if k != "abstract"}
        # Set abstract to None in index; full abstract fetched lazily from abstracts.json
        item["abstract"] = None
        index.append(item)

    idx_path = OUT_DIR / "literature_index.json"
    ab_path = OUT_DIR / "abstracts.json"
    with open(idx_path, "w", encoding="utf-8") as f:
        json.dump(index, f, separators=(",", ":"), ensure_ascii=False)
    with open(ab_path, "w", encoding="utf-8") as f:
        json.dump(abstracts, f, separators=(",", ":"), ensure_ascii=False)

    print(
        f"Built web payloads: "
        f"literature_index.json={idx_path.stat().st_size / 1024:.0f} KB, "
        f"abstracts.json={ab_path.stat().st_size / 1024:.0f} KB, "
        f"(was {SRC.stat().st_size / 1024:.0f} KB)"
    )


if __name__ == "__main__":
    main()
