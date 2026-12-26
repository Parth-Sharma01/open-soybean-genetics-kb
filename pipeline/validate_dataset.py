"""Comprehensive automated validation suite for Open Soybean Genetics KB datasets.

Incorporates strict hygiene checks adapted from lohanilab/soyQTLdb validate_data.py
(placeholder blacklist, sanity bounds, exact coordinate bounds on Wm82.a4, dedup)
alongside zero-hallucination literature provenance checks.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from schema import CONTROLLED_TOPICS, DOI_PATTERN, URL_PATTERN, LiteratureRecord

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

# Placeholder blacklist adapted from lohanilab/soyQTLdb scripts/validate_data.py
PLACEHOLDERS = {
    "-", "--", "---", "_", "__", ".", "?", "na", "n/a", "nil", "none",
    "nan", "nd", "nothing", "–", "—", "−", "－", "─", "╌",
}


def norm_title(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def load_chr_lengths() -> dict[str, int]:
    p = DATA_DIR / "chromosomes.json"
    if not p.exists():
        return {}
    return json.loads(p.read_text(encoding="utf-8")).get("lengths", {})


def validate_literature_records(records: list[dict[str, Any]], require_verified_only: bool = True) -> list[str]:
    errors: list[str] = []
    seen_ids: set[str] = set()
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()

    for idx, raw in enumerate(records):
        rid = raw.get("id", f"<row {idx}>")
        try:
            rec = LiteratureRecord(**raw)
        except ValidationError as exc:
            errors.append(f"{rid}: schema error -> {exc.errors()[0]['msg']}")
            continue

        if rec.id in seen_ids:
            errors.append(f"{rid}: duplicate id")
        seen_ids.add(rec.id)

        if not rec.authors:
            errors.append(f"{rid}: missing authors")

        if rec.doi:
            if not DOI_PATTERN.match(rec.doi):
                errors.append(f"{rid}: invalid DOI format {rec.doi!r}")
            if rec.doi in seen_dois:
                errors.append(f"{rid}: duplicate DOI {rec.doi!r}")
            seen_dois.add(rec.doi)

        nt = norm_title(rec.title)
        if nt in seen_titles:
            errors.append(f"{rid}: duplicate normalized title")
        seen_titles.add(nt)

        if not URL_PATTERN.match(rec.source_url):
            errors.append(f"{rid}: invalid source_url {rec.source_url!r}")

        if not rec.source_id:
            errors.append(f"{rid}: missing source_id")

        bad_topics = [t for t in rec.topics if t not in CONTROLLED_TOPICS]
        if bad_topics:
            errors.append(f"{rid}: unsupported topics {bad_topics}")

        if require_verified_only and rec.verification_status != "VERIFIED":
            errors.append(f"{rid}: non-VERIFIED record in public archive ({rec.verification_status})")

        if require_verified_only and rec.evidence and rec.evidence.crossref_title_match is not None:
            if rec.evidence.crossref_title_match < 0.72:
                errors.append(f"{rid}: DOI-title mismatch (score={rec.evidence.crossref_title_match})")

        # Placeholder hygiene check on shipped string fields
        for field_val, fname in ((rec.title, "title"), (rec.journal, "journal"), (rec.abstract, "abstract")):
            if field_val is not None and field_val.strip().lower() in PLACEHOLDERS:
                errors.append(f"{rid}: placeholder value survived into {fname}: {field_val!r}")

    return errors


def validate_qtl_gwas_public(
    qtl_path: Path,
    gwas_path: Path,
    chr_lengths: dict[str, int] | None = None,
) -> list[str]:
    errors: list[str] = []
    chr_re = re.compile(r"^Gm(0[1-9]|1[0-9]|20)$")
    lengths = chr_lengths if chr_lengths is not None else load_chr_lengths()

    if qtl_path.exists():
        qtls = json.loads(qtl_path.read_text(encoding="utf-8"))
        seen_ids: set[str] = set()
        for row in qtls:
            qid = row.get("qtl_id", "<missing>")
            if qid in seen_ids:
                errors.append(f"QTL {qid}: duplicate qtl_id")
            seen_ids.add(qid)
            c = row.get("chromosome", "")
            if not chr_re.match(c):
                errors.append(f"QTL {qid}: invalid chromosome {c!r}")
            s, e = row.get("start_pos"), row.get("end_pos")
            if s is not None and e is not None and s > e:
                errors.append(f"QTL {qid}: start_pos > end_pos ({s} > {e})")
            if lengths.get(c):
                if s is not None and (s < 0 or s > lengths[c]):
                    errors.append(f"QTL {qid}: start_pos out of {c} bounds ({s} > {lengths[c]})")
                if e is not None and (e < 0 or e > lengths[c]):
                    errors.append(f"QTL {qid}: end_pos out of {c} bounds ({e} > {lengths[c]})")
            lod = row.get("lod_score")
            if lod is not None and not (0 < lod <= 200):
                errors.append(f"QTL {qid}: implausible lod_score {lod}")
            r2 = row.get("r2_percent")
            if r2 is not None and not (0 < r2 <= 100):
                errors.append(f"QTL {qid}: implausible r2_percent {r2}")
            for field in ("candidate_gene", "flanking_markers", "trait", "trait_category"):
                v = row.get(field)
                if isinstance(v, str) and v.strip().lower() in PLACEHOLDERS:
                    errors.append(f"QTL {qid}: placeholder survived into {field}: {v!r}")
            doi = row.get("doi")
            if doi is not None and not DOI_PATTERN.match(str(doi)):
                errors.append(f"QTL {qid}: invalid DOI {doi!r}")

    if gwas_path.exists():
        gwas = json.loads(gwas_path.read_text(encoding="utf-8"))
        seen_ids = set()
        for row in gwas:
            gid = row.get("gwas_id", "<missing>")
            if gid in seen_ids:
                errors.append(f"GWAS {gid}: duplicate gwas_id")
            seen_ids.add(gid)
            c = row.get("chromosome", "")
            if not chr_re.match(c):
                errors.append(f"GWAS {gid}: invalid chromosome {c!r}")
            pos = row.get("position")
            if pos is not None and pos < 0:
                errors.append(f"GWAS {gid}: negative position {pos}")
            if lengths.get(c) and pos is not None and pos > lengths[c]:
                errors.append(f"GWAS {gid}: position out of {c} bounds ({pos} > {lengths[c]})")
            pv = row.get("p_value")
            if pv is not None and not (0 < pv <= 1):
                errors.append(f"GWAS {gid}: implausible p_value {pv}")
            r2 = row.get("r2_percent")
            if r2 is not None and not (0 < r2 <= 100):
                errors.append(f"GWAS {gid}: implausible r2_percent {r2}")
            for field in ("candidate_genes", "snp_id", "trait", "trait_category"):
                v = row.get(field)
                if isinstance(v, str) and v.strip().lower() in PLACEHOLDERS:
                    errors.append(f"GWAS {gid}: placeholder survived into {field}: {v!r}")
            doi = row.get("doi")
            if doi is not None and not DOI_PATTERN.match(str(doi)):
                errors.append(f"GWAS {gid}: invalid DOI {doi!r}")

    return errors


def run_all_checks() -> tuple[list[str], dict[str, Any]]:
    pub_data = json.loads((DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    web_data = json.loads((WEB_DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    errors = validate_literature_records(pub_data, require_verified_only=True)
    errors.extend([f"web:{e}" for e in validate_literature_records(web_data, require_verified_only=True)])
    errors.extend(validate_qtl_gwas_public(DATA_DIR / "qtl.json", DATA_DIR / "gwas.json"))
    if pub_data != web_data:
        errors.append("data/literature.json and web/src/data/literature.json are out of sync")
    for fname in ("qtl.json", "gwas.json", "review_queue.json", "chromosomes.json"):
        p1, p2 = DATA_DIR / fname, WEB_DATA_DIR / fname
        if p1.exists() and p2.exists() and json.loads(p1.read_text(encoding="utf-8")) != json.loads(p2.read_text(encoding="utf-8")):
            errors.append(f"data/{fname} and web/src/data/{fname} are out of sync")

    qtl_data = json.loads((DATA_DIR / "qtl.json").read_text(encoding="utf-8")) if (DATA_DIR / "qtl.json").exists() else []
    gwas_data = json.loads((DATA_DIR / "gwas.json").read_text(encoding="utf-8")) if (DATA_DIR / "gwas.json").exists() else []
    summary = {
        "public_literature_count": len(pub_data),
        "web_literature_count": len(web_data),
        "qtl_count": len(qtl_data),
        "gwas_count": len(gwas_data),
        "qtl_chromosomes": len({r["chromosome"] for r in qtl_data}),
        "gwas_chromosomes": len({r["chromosome"] for r in gwas_data}),
        "error_count": len(errors),
    }
    return errors, summary


if __name__ == "__main__":
    errs, info = run_all_checks()
    print("Validation summary:", info)
    if errs:
        for e in errs:
            print("ERROR:", e)
        raise SystemExit(1)
    print("All validation checks PASSED.")
