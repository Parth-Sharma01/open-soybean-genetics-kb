"""Canonical Pydantic schemas and controlled vocabulary for Open Soybean Genetics KB."""

from __future__ import annotations

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

VerificationStatus = Literal[
    "VERIFIED",
    "PARTIALLY VERIFIED",
    "REQUIRES REVIEW",
    "REJECTED",
]

SourceDatabase = Literal["PubMed", "Europe PMC", "Crossref", "PMC"]

CONTROLLED_TOPICS: tuple[str, ...] = (
    "Molecular Biology",
    "Population Genetics",
    "Genetic Diversity",
    "Functional Genomics",
    "QTL Mapping",
    "GWAS",
    "Molecular Breeding",
    "Disease Resistance",
    "Abiotic Stress",
    "Seed Composition",
    "Yield and Agronomic Traits",
    "Genomics and Bioinformatics",
)

DOI_PATTERN = re.compile(r"^10\.\d{4,9}/[^\s]+$", re.IGNORECASE)
URL_PATTERN = re.compile(r"^https?://[^\s]+$", re.IGNORECASE)
DATE_PATTERN = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")


class VerificationEvidence(BaseModel):
    pubmed_checked: bool = False
    pubmed_title_match: Optional[float] = None
    crossref_checked: bool = False
    crossref_status: Optional[str] = None
    crossref_title_match: Optional[float] = None
    europe_pmc_checked: bool = False
    europe_pmc_id: Optional[str] = None
    relevance_passed: bool = False
    relevance_reason: str = ""
    retrieved_at: str
    notes: list[str] = Field(default_factory=list)


class SoyQtlDbMatch(BaseModel):
    indexed: bool = False
    soyqtldb_id: Optional[str] = None
    records: int = 0
    record_types: Optional[str] = None
    url: Optional[str] = None
    checked_at: str


class LiteratureRecord(BaseModel):
    """Schema for verified and candidate soybean genetics literature records."""

    id: str = Field(min_length=3)
    title: str = Field(min_length=5)
    authors: list[str] = Field(default_factory=list)
    year: int = Field(ge=1950, le=2100)
    date_published_online: Optional[str] = None
    date_issue: Optional[str] = None
    journal: str = Field(min_length=2)
    doi: Optional[str] = None
    pmid: Optional[str] = None
    pmcid: Optional[str] = None
    abstract: Optional[str] = None
    topics: list[str] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)
    source_database: SourceDatabase
    source_id: str = Field(min_length=1)
    source_url: str
    open_access_url: Optional[str] = None
    open_access_verified: bool = False
    verification_status: VerificationStatus
    last_verified: Optional[str] = None
    evidence: Optional[VerificationEvidence] = None
    soyqtldb_match: Optional[SoyQtlDbMatch] = None
    # Legacy compatibility field (kept empty unless sourced from verified QTL/GWAS links)
    genes: list[str] = Field(default_factory=list)

    @field_validator("doi")
    @classmethod
    def validate_doi(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        clean = v.strip().lower().removeprefix("https://doi.org/").removeprefix("http://dx.doi.org/")
        if not DOI_PATTERN.match(clean):
            raise ValueError(f"Invalid DOI format: {v!r}")
        return clean

    @field_validator("source_url", "open_access_url")
    @classmethod
    def validate_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        if not URL_PATTERN.match(v.strip()):
            raise ValueError(f"Invalid URL format: {v!r}")
        return v.strip()

    @field_validator("date_published_online", "date_issue", "last_verified")
    @classmethod
    def validate_date(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        if not DATE_PATTERN.match(v.strip()):
            raise ValueError(f"Invalid date format (expected YYYY[-MM[-DD]]): {v!r}")
        return v.strip()

    @field_validator("topics")
    @classmethod
    def validate_topics(cls, v: list[str]) -> list[str]:
        invalid = [t for t in v if t not in CONTROLLED_TOPICS]
        if invalid:
            raise ValueError(f"Unsupported controlled topic(s): {invalid}")
        return list(dict.fromkeys(v))


class AuditLogEntry(BaseModel):
    timestamp: str
    record_id: str
    action: Literal["VERIFIED", "REQUIRES_REVIEW", "PARTIALLY_VERIFIED", "REJECTED", "UPDATED", "APPROVED", "QUARANTINED"]
    actor: str
    previous_value: Optional[dict] = None
    reason: str
    source: str
