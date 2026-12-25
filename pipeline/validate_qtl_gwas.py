"""Validate QTL and GWAS CSV files and export typed JSON for the web app."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Optional

import pandas as pd
from pydantic import BaseModel, Field

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


class QTLRecord(BaseModel):
    qtl_id: str
    trait: str
    trait_category: str
    chromosome: str = Field(pattern=r"^Gm(0[1-9]|1[0-9]|20)$")
    start_pos: Optional[int] = None
    end_pos: Optional[int] = None
    flanking_markers: str = ""
    lod_score: Optional[float] = None
    r2_percent: Optional[float] = None
    population: str = ""
    parents: str = ""
    environment: str = ""
    genome_build: str = "Wm82.a2.v1"
    doi: str = ""


class GWASRecord(BaseModel):
    gwas_id: str
    snp_id: str
    trait: str
    trait_category: str
    chromosome: str = Field(pattern=r"^Gm(0[1-9]|1[0-9]|20)$")
    position: int
    p_value: float
    minus_log10_p: float
    maf: Optional[float] = None
    effect_size: Optional[float] = None
    candidate_genes: str = ""
    panel_size: Optional[int] = None
    genome_build: str = "Wm82.a2.v1"
    doi: str = ""


def validate_csv(csv_path: Path, model: type[BaseModel], out_json: Path) -> int:
    """Validate rows of a CSV against a Pydantic model and write JSON."""
    if not csv_path.exists():
        print(f"Skipping missing file: {csv_path}")
        return 0
    df = pd.read_csv(csv_path).where(pd.notnull, None)
    records = [model(**row).model_dump() for row in df.to_dict(orient="records")]
    out_json.write_text(json.dumps(records, indent=2), encoding="utf-8")
    print(f"Validated {len(records)} records -> {out_json}")
    return len(records)


if __name__ == "__main__":
    validate_csv(DATA_DIR / "qtl.csv", QTLRecord, DATA_DIR / "qtl.json")
    validate_csv(DATA_DIR / "gwas.csv", GWASRecord, DATA_DIR / "gwas.json")
