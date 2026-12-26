"""Automated validation tests for Open Soybean Genetics Knowledge Base."""

from __future__ import annotations

import copy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

from validate_dataset import run_all_checks, validate_literature_records, validate_qtl_gwas_public  # noqa: E402


def make_valid_record(**overrides):
    base = {
        "id": "pmid:99999999",
        "title": "Genome-wide association study of soybean seed composition",
        "authors": ["Alice Example"],
        "year": 2026,
        "date_published_online": "2026-05-01",
        "date_issue": "2026-06",
        "journal": "Plant Journal",
        "doi": "10.1111/tpj.99999",
        "pmid": "99999999",
        "pmcid": None,
        "abstract": "Verified abstract text for unit testing.",
        "topics": ["GWAS", "Seed Composition"],
        "keywords": ["soybean"],
        "source_database": "PubMed",
        "source_id": "99999999",
        "source_url": "https://pubmed.ncbi.nlm.nih.gov/99999999/",
        "open_access_url": None,
        "open_access_verified": False,
        "verification_status": "VERIFIED",
        "last_verified": "2026-12-26",
        "evidence": {
            "pubmed_checked": True,
            "pubmed_title_match": 1.0,
            "crossref_checked": True,
            "crossref_status": "ok",
            "crossref_title_match": 0.98,
            "europe_pmc_checked": False,
            "europe_pmc_id": None,
            "relevance_passed": True,
            "relevance_reason": "test",
            "retrieved_at": "2026-12-26T00:00:00Z",
            "notes": [],
        },
        "genes": [],
    }
    base.update(overrides)
    return base


def test_live_public_dataset_passes_all_checks():
    errors, summary = run_all_checks()
    assert errors == [], f"Public dataset validation failed: {errors}"
    assert summary["public_literature_count"] > 0
    assert summary["public_literature_count"] == summary["web_literature_count"]


def test_missing_title_rejected():
    assert validate_literature_records([make_valid_record(title="")])


def test_missing_authors_rejected():
    assert validate_literature_records([make_valid_record(authors=[])])


def test_invalid_year_rejected():
    assert validate_literature_records([make_valid_record(year=1800)])


def test_invalid_doi_format_rejected():
    assert validate_literature_records([make_valid_record(doi="not-a-doi")])


def test_doi_title_mismatch_rejected():
    rec = make_valid_record()
    rec["evidence"]["crossref_title_match"] = 0.25
    assert validate_literature_records([rec], require_verified_only=True)


def test_duplicate_doi_rejected():
    a = make_valid_record(id="pmid:1", title="First distinct soybean study on protein", pmid="1")
    b = make_valid_record(id="pmid:2", title="Second distinct soybean study on oil", pmid="2")
    errs = validate_literature_records([a, b])
    assert any("duplicate DOI" in e for e in errs)


def test_duplicate_title_rejected():
    a = make_valid_record(id="pmid:1", doi="10.1111/a", pmid="1")
    b = make_valid_record(id="pmid:2", doi="10.1111/b", pmid="2")
    errs = validate_literature_records([a, b])
    assert any("duplicate normalized title" in e for e in errs)


def test_invalid_source_url_rejected():
    assert validate_literature_records([make_valid_record(source_url="ftp://bad.example")])


def test_missing_source_id_rejected():
    assert validate_literature_records([make_valid_record(source_id="")])


def test_unsupported_topic_rejected():
    assert validate_literature_records([make_valid_record(topics=["Astrology"])])


def test_unverified_record_blocked_from_public():
    for status in ("PARTIALLY VERIFIED", "REQUIRES REVIEW", "REJECTED"):
        rec = copy.deepcopy(make_valid_record(verification_status=status))
        errs = validate_literature_records([rec], require_verified_only=True)
        assert any("non-VERIFIED" in e for e in errs)


def test_invalid_chromosome_and_coordinates_caught(tmp_path):
    qtl = tmp_path / "qtl.json"
    gwas = tmp_path / "gwas.json"
    qtl.write_text('[{"qtl_id":"q1","chromosome":"Chr99","start_pos":500,"end_pos":100}]', encoding="utf-8")
    gwas.write_text('[{"gwas_id":"g1","chromosome":"Gm21","position":-5}]', encoding="utf-8")
    errs = validate_qtl_gwas_public(qtl, gwas, chr_lengths={})
    assert len(errs) == 4


def test_placeholder_and_sanity_bounds_caught(tmp_path):
    qtl = tmp_path / "qtl.json"
    gwas = tmp_path / "gwas.json"
    qtl.write_text(
        '[{"qtl_id":"q1","chromosome":"Gm01","start_pos":100,"end_pos":200,"lod_score":999,"r2_percent":120,"candidate_gene":"N/A","doi":"bad"}]',
        encoding="utf-8",
    )
    gwas.write_text(
        '[{"gwas_id":"g1","chromosome":"Gm01","position":99999999,"p_value":2.0,"r2_percent":-1,"candidate_genes":"-"}]',
        encoding="utf-8",
    )
    errs = validate_qtl_gwas_public(qtl, gwas, chr_lengths={"Gm01": 57932355})
    assert any("lod_score" in e for e in errs)
    assert any("r2_percent" in e for e in errs)
    assert any("placeholder" in e for e in errs)
    assert any("invalid DOI" in e for e in errs)
    assert any("out of Gm01 bounds" in e for e in errs)
    assert any("p_value" in e for e in errs)
