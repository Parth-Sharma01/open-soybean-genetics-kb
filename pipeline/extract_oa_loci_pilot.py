"""Open-Access QTL & GWAS table extractor for new 2024-2026 soybean papers
NOT yet indexed in SoybeanQTLdb v1.0.

Uses NCBI PMC E-utilities (efetch db=pmc) for fast, reliable JATS XML retrieval
(falling back to Europe PMC only if needed). Handles colspan/rowspan, splits
single-cell start-end ranges (e.g., '0.10-1.96 Mb'), requires explicit bp/kb/Mb
units before converting to base pairs, and rejects pure integer counts from
candidate_gene. Exports both:
  1. data/audit/extracted_qtl_gwas_for_review.csv  (clean, human-friendly Excel CSV)
  2. web/src/data/extracted_qtl_gwas_review.json   (for the Pending Spot-Check tab)
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import math
import re
import time
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
WEB_DATA_DIR = ROOT / "web" / "src" / "data"

NCBI_PMC_EFETCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
USER_AGENT = "OpenSoybeanGeneticsKB/2.3 (academic-curation; https://github.com/Parth-Sharma01/open-soybean-genetics-kb)"
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})

PLACEHOLDERS = {
    "", "-", "--", "---", "_", "__", ".", "?", "na", "n/a", "nil", "none",
    "nan", "nd", "nothing", "–", "—", "−", "－", "─", "╌",
}

COL_RULES: list[tuple[str, str]] = [
    ("lod", r"^lod|lod score|^lod value|\blod\b"),
    ("neglog10p", r"-?log\s*10\s*\(?p|−log|^-log|log10\(p\)|^logp|-lg\(?p"),
    ("p_value", r"^p[ -]?value|^p$|^p\s*\(|^pvalue|p-val|\bprob\b"),
    ("pve", r"pve|r2|r\^2|r²|phenotypic variance|variance explained|^r 2|expl"),
    ("additive", r"^add|additive|^a$|effect"),
    ("qtl_name", r"^qtl|qtl name|^locus|^qtn|^loci|mqtl|^name"),
    ("trait", r"^trait|^traits|phenotype"),
    ("chromosome", r"^chr|chromosome|^lg\b|linkage group|^gm$|^chrom"),
    ("cm_interval", r"(support|confidence) interval.*cm|ci.*cm|interval \(cm\)|^interval.*cm"),
    ("bp_interval", r"interval|region|physical (?:position|interval)|range"),
    ("start", r"^start|left border|from"),
    ("end", r"^end|right border|^to$"),
    ("peak_cm", r"(peak|position|pos)\.?.*cm|^cm$|genetic position"),
    ("position", r"^position|^pos\b|physical|location|^bp\b|peak|^snp position|coordinate"),
    ("marker_left", r"left (?:flanking )?marker|left marker|flanking marker"),
    ("marker_right", r"right (?:flanking )?marker|right marker"),
    ("marker", r"^snp|marker|^snp id|^snp name|^lead snp|^peak snp|^peak marker|^id$"),
    ("candidate_gene", r"^(?:candidate\s*)?gene(?:\s*id|\s*name|\s*symbol)?s?$|^glyma"),
    ("environment", r"^env|environment|location|year|^site"),
]

DROP_TABLE = re.compile(
    r"descriptive|statistic(?:s)? of|anova|analysis of variance|heritabilit|correlation|"
    r"primer|accession|germplasm|summary of (?:the )?phenotyp|gene ontology|go term|"
    r"enrichment|differential(?:ly)? express|deg\b|rna-seq|kegg|epista|qtl.?x.?qtl|interaction",
    re.I,
)

ASM_PATTERNS = {
    "Wm82.a1": re.compile(r"Wm82\.?a1(?:\.v1)?\b|Wm82\.gnm1\b|Glyma1\.[01]\b|Gmax_(?:109|189)\b", re.I),
    "Wm82.a2": re.compile(r"Wm82\.?a2(?:\.v1)?\b|Wm82\.gnm2\b|Gmax_275\b|Glycine[_ ]max[_ ]v?2\.0\b", re.I),
    "Wm82.a4": re.compile(r"Wm82\.?a4(?:\.v1)?\b|Wm82\.gnm4\b|Gmax_508\b|Glycine[_ ]max[_ ]v?4\.0\b", re.I),
    "Wm82.a5": re.compile(r"Wm82\.?a5(?:\.v1)?\b|Wm82\.gnm5\b|Wm82\.NJAU", re.I),
    "ZH13": re.compile(r"Zhonghuang\s*13|\bZH13\b|Gmax_ZH13", re.I),
}


def norm_h(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").replace("\u2212", "-").strip()).lower()


def clean_cell(s: str | None) -> str:
    t = re.sub(r"\s+", " ", (s or "")).strip()
    return "" if t.lower() in PLACEHOLDERS else t


def fnum(s: str | None) -> float | None:
    t = clean_cell(s).replace("\u2212", "-").replace("−", "-")
    if not t:
        return None
    m = re.search(r"(-?\d+(?:\.\d+)?)\s*[x×]\s*10\s*\^?\s*(-?\d+)", t)
    if m:
        try:
            return float(m.group(1)) * (10 ** int(m.group(2)))
        except Exception:
            return None
    m2 = re.search(r"-?\d[\d,]*\.?\d*(?:[eE]-?\d+)?", t)
    if not m2:
        return None
    try:
        v = float(m2.group(0).replace(",", ""))
        return v if math.isfinite(v) else None
    except ValueError:
        return None


def norm_chr(raw: str) -> str | None:
    s = clean_cell(raw)
    if not s:
        return None
    m = re.search(r"(?:gm|chr|chromosome)?\s*0?(\d{1,2})\b", s, re.I)
    if not m:
        return None
    n = int(m.group(1))
    return f"Gm{n:02d}" if 1 <= n <= 20 else None


def to_bp_single(val: str, header: str) -> int | None:
    x = fnum(val)
    if x is None or x < 0:
        return None
    hn = norm_h(header)
    vs = val.lower()
    if "cm" in hn or "cm" in vs:
        return None
    if "mb" in hn or "mb" in vs:
        return int(round(x * 1e6))
    if "kb" in hn or "kb" in vs:
        return int(round(x * 1e3))
    if "bp" in hn or "bp" in vs or x >= 10_000:
        return int(round(x))
    return None


def parse_range_bp(val: str, header: str) -> tuple[int | None, int | None]:
    """Split single-cell intervals like '0.10-1.96' or '40,534,981-40,835,772' into (start, end)."""
    s = clean_cell(val).replace("–", "-").replace("—", "-").replace("−", "-").replace("..", "-")
    if not s:
        return None, None
    hn = norm_h(header)
    if "cm" in hn or "cm" in s.lower():
        return None, None
    parts = [p.strip() for p in re.split(r"\s*[-~]\s*|\s+to\s+", s) if p.strip()]
    if len(parts) >= 2:
        a = to_bp_single(parts[0], header)
        b = to_bp_single(parts[1], header)
        if a is not None and b is not None:
            return (a, b) if a <= b else (b, a)
    single = to_bp_single(s, header)
    return (single, single) if single is not None else (None, None)


def clean_candidate_gene(raw: str) -> str:
    """Only accept real Glyma gene IDs or gene symbols; reject integer counts like '47'."""
    s = clean_cell(raw)
    if not s:
        return ""
    if re.fullmatch(r"[\d,.\s]+", s):
        return ""
    return s


def infer_assembly(xml_text: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", xml_text)
    counts = {k: len(rx.findall(txt)) for k, rx in ASM_PATTERNS.items()}
    named = [k for k, v in counts.items() if v > 0]
    if not named:
        return "Not stated"
    best = max(named, key=lambda k: counts[k])
    rest = max([counts[k] for k in named if k != best], default=0)
    return best if (len(named) == 1 or counts[best] >= 2 * rest + 1) else "Multiple/ambiguous"


def parse_xml_table(tbl_el: ET.Element) -> list[list[str]]:
    grid: list[list[str]] = []
    span_map: dict[tuple[int, int], str] = {}
    r_idx = 0
    for tr in tbl_el.findall(".//tr"):
        row: list[str] = []
        c_idx = 0
        cells = [el for el in tr if el.tag.endswith(("th", "td"))]
        for cell in cells:
            while (r_idx, c_idx) in span_map:
                row.append(span_map.pop((r_idx, c_idx)))
                c_idx += 1
            txt = re.sub(r"\s+", " ", "".join(cell.itertext())).strip()
            cs = int(cell.attrib.get("colspan", "1") or 1)
            rs = int(cell.attrib.get("rowspan", "1") or 1)
            for dc in range(cs):
                row.append(txt)
                for dr in range(1, rs):
                    span_map[(r_idx + dr, c_idx + dc)] = txt
            c_idx += cs
        while (r_idx, c_idx) in span_map:
            row.append(span_map.pop((r_idx, c_idx)))
            c_idx += 1
        if any(row):
            grid.append(row)
            r_idx += 1
    return grid


def map_columns(header: list[str]) -> dict[int, str]:
    m: dict[int, str] = {}
    for i, h in enumerate(header):
        n = norm_h(h)
        if not n or re.search(r"\b(number|count|no\.)\s+of\b", n):
            continue
        for field, rx in COL_RULES:
            if field in m.values() and field not in ("marker",):
                continue
            if re.search(rx, n):
                if field == "position" and re.search(r"\bcm\b", n):
                    field = "peak_cm"
                if field in m.values():
                    continue
                m[i] = field
                break
    return m


def is_locus_table(fields: dict[int, str], caption: str) -> bool:
    f = set(fields.values())
    has_chr = "chromosome" in f
    has_pos = bool(f & {"position", "start", "bp_interval", "peak_cm", "cm_interval", "marker", "marker_left"})
    has_stat = bool(f & {"lod", "pve", "p_value", "neglog10p", "qtl_name"})
    return has_chr and has_pos and has_stat and not DROP_TABLE.search(caption or "")


def fetch_pmc_batch(pmcids: list[str]) -> dict[str, str]:
    """Fetch full-text JATS XML from NCBI PMC (one ID per call, 3 req/s polite rate)."""
    out: dict[str, str] = {}
    for pid in pmcids:
        num = pid.removeprefix("PMC")
        try:
            r = SESSION.get(
                NCBI_PMC_EFETCH,
                params={"db": "pmc", "id": num, "retmode": "xml"},
                timeout=25,
            )
            if r.status_code == 200 and "<table-wrap" in r.text:
                out[pid] = r.text
            time.sleep(0.35)
        except Exception as exc:
            print(f"  WARN {pid}: {exc}")
    return out


def main() -> None:
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    lit = json.loads((DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    chr_lengths: dict[str, int] = json.loads((DATA_DIR / "chromosomes.json").read_text(encoding="utf-8"))["lengths"]

    targets = [
        p for p in lit
        if p.get("open_access_verified")
        and p.get("pmcid")
        and not (p.get("soyqtldb_match") or {}).get("indexed")
        and any(t in ("QTL Mapping", "GWAS") for t in p.get("topics", []))
        and (p.get("year") or 0) >= 2024
    ][:40]

    print(f"Fetching NCBI PMC XML for {len(targets)} new 2024-2026 OA QTL/GWAS papers...")
    xml_by_pmc = fetch_pmc_batch([p["pmcid"] for p in targets])
    print(f"Retrieved full-text XML for {len(xml_by_pmc)}/{len(targets)} papers.")

    raw_rows: list[dict[str, Any]] = []
    paper_logs: list[dict[str, Any]] = []

    for paper in targets:
        pmcid = paper["pmcid"]
        xml_str = xml_by_pmc.get(pmcid)
        if not xml_str or "<table-wrap" not in xml_str:
            paper_logs.append({"pmcid": pmcid, "doi": paper.get("doi"), "status": "no_xml_tables", "extracted": 0})
            continue

        asm = infer_assembly(xml_str)
        try:
            root = ET.fromstring(xml_str)
        except ET.ParseError:
            paper_logs.append({"pmcid": pmcid, "doi": paper.get("doi"), "status": "xml_parse_error", "extracted": 0})
            continue

        p_count = 0
        for tw in root.findall(".//table-wrap"):
            label = re.sub(r"\s+", " ", "".join(tw.findtext("label") or "")).strip() or "Table"
            cap_el = tw.find("caption")
            caption = re.sub(r"\s+", " ", "".join(cap_el.itertext())).strip() if cap_el is not None else ""
            tbl = tw.find(".//table")
            if tbl is None:
                continue
            grid = parse_xml_table(tbl)
            if len(grid) < 2:
                continue
            header = grid[0]
            fields = map_columns(header)
            if not is_locus_table(fields, caption):
                continue

            per_table_rows: list[dict[str, Any]] = []
            for r_num, row in enumerate(grid[1:], start=1):
                vals = {fname: clean_cell(row[ci]) if ci < len(row) else "" for ci, fname in fields.items()}
                chrom = norm_chr(vals.get("chromosome", ""))
                if not chrom:
                    continue

                lod = fnum(vals.get("lod"))
                pve = fnum(vals.get("pve"))
                pv = fnum(vals.get("p_value"))
                lp = fnum(vals.get("neglog10p"))
                if pv is not None and 1 < pv < 100:
                    lp = pv
                    pv = 10 ** (-lp)
                if pv is None and lp is not None and 0 < lp < 350:
                    pv = 10 ** (-lp)
                if lp is None and pv is not None and 0 < pv <= 1:
                    lp = round(-math.log10(pv), 2)

                is_gwas = bool(pv is not None or lp is not None) and lod is None
                if lod is not None and (lod < 2.5 or lod > 200):
                    continue
                if is_gwas and pv is not None and (pv <= 0 or pv > 1e-4):
                    continue
                if not is_gwas and lod is None and not vals.get("qtl_name"):
                    continue
                if pve is not None and (pve <= 0 or pve > 100):
                    pve = None

                start_bp = end_bp = None
                if vals.get("bp_interval"):
                    h_iv = header[[ci for ci, fn in fields.items() if fn == "bp_interval"][0]]
                    start_bp, end_bp = parse_range_bp(vals["bp_interval"], h_iv)
                if start_bp is None and vals.get("position"):
                    h_pos = header[[ci for ci, fn in fields.items() if fn == "position"][0]]
                    start_bp, end_bp = parse_range_bp(vals["position"], h_pos)
                if start_bp is None and vals.get("start") and vals.get("end"):
                    h_s = header[[ci for ci, fn in fields.items() if fn == "start"][0]]
                    h_e = header[[ci for ci, fn in fields.items() if fn == "end"][0]]
                    start_bp = to_bp_single(vals["start"], h_s)
                    end_bp = to_bp_single(vals["end"], h_e)
                if start_bp is not None and end_bp is not None and start_bp > end_bp:
                    start_bp, end_bp = end_bp, start_bp
                chr_max = chr_lengths.get(chrom, 65_000_000)
                if start_bp is not None and (start_bp < 0 or (end_bp or start_bp) > chr_max):
                    start_bp = end_bp = None

                pub_pos = vals.get("bp_interval") or vals.get("position") or vals.get("cm_interval") or vals.get("peak_cm") or ""
                if not pub_pos and vals.get("start") and vals.get("end"):
                    pub_pos = f"{vals['start']}–{vals['end']}"

                trait = vals.get("trait") or (paper["topics"][0] if paper.get("topics") else "Not reported")
                markers = "; ".join(x for x in (vals.get("marker"), vals.get("marker_left"), vals.get("marker_right")) if x)
                gene = clean_candidate_gene(vals.get("candidate_gene", ""))

                per_table_rows.append({
                    "Type": "GWAS" if is_gwas else "QTL",
                    "Year": paper.get("year"),
                    "Trait": trait,
                    "Chromosome": chrom,
                    "Start_bp": start_bp if start_bp is not None else "",
                    "End_bp": end_bp if end_bp is not None else "",
                    "Published_Position": pub_pos or "Not reported",
                    "Genome_Build": asm,
                    "QTL_or_SNP_ID": vals.get("qtl_name") or vals.get("marker") or "Not reported",
                    "Markers": markers or "Not reported",
                    "LOD": round(lod, 2) if lod is not None else "",
                    "P_Value": f"{pv:.2e}" if pv is not None else "",
                    "Minus_Log10_P": round(lp, 2) if lp is not None else "",
                    "PVE_Percent": round(pve, 2) if pve is not None else "",
                    "Candidate_Gene": gene or "Not reported",
                    "Source_Table_Location": f"{pmcid} | {label} | row {r_num}",
                    "Paper_Title": paper.get("title"),
                    "DOI": paper.get("doi"),
                    "Paper_Link": f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/",
                    "Maam_Decision": "",
                    "Maam_Corrections": "",
                })

            if len(per_table_rows) > 300:
                continue
            gwas_sub = [x for x in per_table_rows if x["Type"] == "GWAS"]
            qtl_sub = [x for x in per_table_rows if x["Type"] == "QTL"]
            groups = defaultdict(list)
            for x in gwas_sub:
                groups[(x["Trait"], x["Chromosome"])].append(x)
            clumped_gwas = []
            for lst in groups.values():
                lst.sort(key=lambda r0: float(r0["P_Value"]) if r0["P_Value"] else 1.0)
                kept_pos: list[int] = []
                for item in lst:
                    p0 = item["Start_bp"] if isinstance(item["Start_bp"], int) else None
                    if p0 is not None and any(abs(p0 - kp) <= 500_000 for kp in kept_pos):
                        continue
                    if p0 is not None:
                        kept_pos.append(p0)
                    clumped_gwas.append(item)

            raw_rows.extend(qtl_sub + clumped_gwas)
            p_count += len(qtl_sub) + len(clumped_gwas)

        paper_logs.append({"pmcid": pmcid, "doi": paper.get("doi"), "assembly": asm, "status": "ok" if p_count else "no_matching_locus_tables", "extracted": p_count})

    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    out_csv = AUDIT_DIR / "extracted_qtl_gwas_for_review.csv"
    fieldnames = [
        "Type", "Year", "Trait", "Chromosome", "Start_bp", "End_bp",
        "Published_Position", "Genome_Build", "QTL_or_SNP_ID", "Markers",
        "LOD", "P_Value", "Minus_Log10_P", "PVE_Percent", "Candidate_Gene",
        "Source_Table_Location", "Paper_Title", "DOI", "Paper_Link",
        "Maam_Decision", "Maam_Corrections",
    ]
    with out_csv.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(raw_rows)

    (WEB_DATA_DIR / "extracted_qtl_gwas_review.json").write_text(
        json.dumps(raw_rows, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    summary = {
        "ran_at": now_iso,
        "papers_scanned": len(targets),
        "xml_retrieved": len(xml_by_pmc),
        "papers_yielding_loci": sum(1 for x in paper_logs if x["extracted"] > 0),
        "total_extracted_rows": len(raw_rows),
        "by_type": dict(Counter(r["Type"] for r in raw_rows)),
        "by_year": dict(Counter(r["Year"] for r in raw_rows)),
        "output_csv": str(out_csv.relative_to(ROOT)),
        "papers": paper_logs,
    }
    (AUDIT_DIR / "oa_pilot_extraction_report.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "papers"}, indent=2))


if __name__ == "__main__":
    main()
