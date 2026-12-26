"""Comprehensive automated validation suite for Open Soybean Genetics KB datasets."""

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


def norm_title(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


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

    return errors


def validate_qtl_gwas_public(qtl_path: Path, gwas_path: Path) -> list[str]:
    errors: list[str] = []
    chr_re = re.compile(r"^Gm(0[1-9]|1[0-9]|20)$")

    if qtl_path.exists():
        qtls = json.loads(qtl_path.read_text(encoding="utf-8"))
        for row in qtls:
            c = row.get("chromosome", "")
            if not chr_re.match(c):
                errors.append(f"QTL {row.get('qtl_id')}: invalid chromosome {c!r}")
            s, e = row.get("start_pos"), row.get("end_pos")
            if s is not None and e is not None and s > e:
                errors.append(f"QTL {row.get('qtl_id')}: start_pos > end_pos ({s} > {e})")

    if gwas_path.exists():
        gwas = json.loads(gwas_path.read_text(encoding="utf-8"))
        for row in gwas:
            c = row.get("chromosome", "")
            if not chr_re.match(c):
                errors.append(f"GWAS {row.get('gwas_id')}: invalid chromosome {c!r}")
            pos = row.get("position")
            if pos is not None and pos < 0:
                errors.append(f"GWAS {row.get('gwas_id')}: negative position {pos}")

    return errors


def run_all_checks() -> tuple[list[str], dict[str, Any]]:
    pub_data = json.loads((DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    web_data = json.loads((WEB_DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    errors = validate_literature_records(pub_data, require_verified_only=True)
    errors.extend([f"web:{e}" for e in validate_literature_records(web_data, require_verified_only=True)])
    errors.extend(validate_qtl_gwas_public(DATA_DIR / "qtl.json", DATA_DIR / "gwas.json"))
    if pub_data != web_data:
        errors.append("data/literature.json and web/src/data/literature.json are out of sync")
    summary = {
        "public_literature_count": len(pub_data),
        "web_literature_count": len(web_data),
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
