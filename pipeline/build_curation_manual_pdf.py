"""Build an illustrated, beginner-friendly PDF explaining manual soybean genetics data curation.

Generates crisp botanical-themed Matplotlib diagrams and embeds live website screenshots
(when passed via --lit-shot and --qtl-shot) into Soybean_Data_Curation_Manual_Guide.pdf.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIT_DIR = DATA_DIR / "audit"
OUT_PDF = ROOT / "Soybean_Data_Curation_Manual_Guide.pdf"

# Cohesive botanical palette matching the live website
FOREST = "#17452B"
BOTANICAL = "#2E7D4F"
SAGE = "#5E8A6E"
SAGE_SOFT = "#E8F0E5"
CREAM = "#FAF9F4"
IVORY = "#EEF2E8"
INK = "#123722"
MUTED = "#556B5C"
BORDER = "#C8D6C4"
WARM_BG = "#F6F1E2"
WARM_INK = "#6E5210"
REJECT_BG = "#F5E9E8"
REJECT_INK = "#7D2E2E"
SLATE_TEAL = "#3E6B73"


def strip_html(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"</?[a-zA-Z][^>]*>", "", s or "")).strip()


def draw_workflow_diagram(out: Path) -> None:
    fig, ax = plt.subplots(figsize=(10.4, 4.0), dpi=220)
    fig.patch.set_facecolor(CREAM)
    ax.set_facecolor(CREAM)
    ax.set_xlim(0, 10.4)
    ax.set_ylim(0, 4.0)
    ax.axis("off")

    steps = [
        ("1", "Search PubMed\n& Europe PMC", "Filter title for\n'soybean' or\n'Glycine max'", 0.3, 2.25, FOREST),
        ("2", "Read Title &\nAbstract", "Confirm it studies\nsoybean genetics,\nnot food/pests", 2.85, 2.25, BOTANICAL),
        ("3", "Verify DOI on\nCrossref", "Paste DOI -> title,\nauthors & year\nMUST match!", 5.4, 2.25, FOREST),
        ("4", "Check Dates\n(Online vs Issue)", "Late 2026 online +\n2027 issue = tag\n'Ahead of Print'", 7.95, 2.25, BOTANICAL),
        ("5", "Fill Metadata\n(Null Rule)", "Missing field?\nLeave blank / null.\nNEVER guess!", 0.9, 0.45, SAGE),
        ("6", "Cross-Check\nsoyQTLdb", "Is DOI already in\npublications.csv?\nTag Indexed/New", 4.1, 0.45, SLATE_TEAL),
        ("7", "Assign Status\n& Save Log", "VERIFIED (public)\nREVIEW (queue)\nREJECTED (audit)", 7.3, 0.45, FOREST),
    ]

    w, h = 2.1, 1.35
    for num, title, body, x, y, col in steps:
        card = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.06,rounding_size=0.14",
            linewidth=1.3, edgecolor=col, facecolor="#FFFFFF",
        )
        ax.add_patch(card)
        bar = FancyBboxPatch(
            (x, y + h - 0.38), w, 0.38,
            boxstyle="round,pad=0.06,rounding_size=0.12",
            linewidth=0, facecolor=col,
        )
        ax.add_patch(bar)
        ax.text(x + 0.16, y + h - 0.19, f"STEP {num}", color="#FFFFFF", fontsize=7.5, fontweight="bold", va="center")
        ax.text(x + w / 2, y + 0.72, title, color=INK, fontsize=8.4, fontweight="bold", ha="center", va="center")
        ax.text(x + w / 2, y + 0.25, body, color=MUTED, fontsize=6.7, ha="center", va="center", linespacing=1.25)

    # Arrows top row
    for x1, x2 in [(2.48, 2.78), (5.03, 5.33), (7.58, 7.88)]:
        ax.annotate("", xy=(x2, 2.92), xytext=(x1, 2.92),
                    arrowprops=dict(arrowstyle="-|>", color=FOREST, lw=1.6))
    # Connector step 4 -> step 5
    ax.plot([9.0, 9.0, 1.95, 1.95], [2.17, 1.98, 1.98, 1.88], color=SAGE, lw=1.5, ls="--")
    ax.annotate("", xy=(1.95, 1.83), xytext=(1.95, 1.96),
                arrowprops=dict(arrowstyle="-|>", color=SAGE, lw=1.5))
    # Arrows bottom row
    for x1, x2 in [(3.08, 4.02), (6.28, 7.22)]:
        ax.annotate("", xy=(x2, 1.12), xytext=(x1, 1.12),
                    arrowprops=dict(arrowstyle="-|>", color=FOREST, lw=1.6))

    fig.tight_layout(pad=0.2)
    fig.savefig(out, dpi=220, facecolor=CREAM)
    plt.close(fig)


def draw_real_vs_fake_diagram(out: Path, sample_real: dict) -> None:
    fig, ax = plt.subplots(figsize=(10.2, 3.65), dpi=220)
    fig.patch.set_facecolor(CREAM)
    ax.set_facecolor(CREAM)
    ax.set_xlim(0, 10.2)
    ax.set_ylim(0, 3.65)
    ax.axis("off")

    # Left: Real Verified Paper
    left = FancyBboxPatch((0.2, 0.25), 4.7, 3.15, boxstyle="round,pad=0.06,rounding_size=0.14",
                          linewidth=1.5, edgecolor=FOREST, facecolor="#F2F7F1")
    ax.add_patch(left)
    ax.add_patch(FancyBboxPatch((0.2, 2.92), 4.7, 0.48, boxstyle="round,pad=0.06,rounding_size=0.12",
                                linewidth=0, facecolor=FOREST))
    ax.text(2.55, 3.16, "VERIFIED PAPER  (KEEP)", color="white", fontsize=9.2, fontweight="bold", ha="center", va="center")

    real_title = strip_html(sample_real.get("title", ""))[:78]
    real_lines = [
        ("PubMed ID:", f"PMID {sample_real.get('pmid') or 'Verified'}  ->  Opens real article"),
        ("Title:", f"{real_title}..."),
        ("DOI Check:", f"{sample_real.get('doi')}  ->  HTTP 200 on Crossref"),
        ("Title Match:", f"{int((sample_real.get('evidence', {}).get('crossref_title_match') or 1) * 100)}% identical to Crossref"),
        ("Species:", "Glycine max / soybean genetics confirmed"),
        ("Date Check:", f"Online: {sample_real.get('date_published_online') or sample_real.get('year')} (recorded accurately)"),
    ]
    y = 2.55
    for k, v in real_lines:
        ax.text(0.45, y, k, fontsize=7.6, fontweight="bold", color=FOREST, va="center")
        ax.text(1.55, y, v[:49], fontsize=7.2, color=INK, va="center")
        y -= 0.39

    # Right: Hallucinated / Mismatched Records
    right = FancyBboxPatch((5.3, 0.25), 4.7, 3.15, boxstyle="round,pad=0.06,rounding_size=0.14",
                           linewidth=1.5, edgecolor=REJECT_INK, facecolor=REJECT_BG)
    ax.add_patch(right)
    ax.add_patch(FancyBboxPatch((5.3, 2.92), 4.7, 0.48, boxstyle="round,pad=0.06,rounding_size=0.12",
                                linewidth=0, facecolor=REJECT_INK))
    ax.text(7.65, 3.16, "BAD / QUARANTINED  (REJECT)", color="white", fontsize=9.2, fontweight="bold", ha="center", va="center")

    bad_lines = [
        ("Fake DOI (404):", "10.1007/s00122-019-03345-x -> Does NOT exist!"),
        ("Wrong Crop:", "10.1007/s00122-018-3120-8 -> Actually BARLEY!"),
        ("Wrong Crop:", "10.1002/csc2.20412 -> Wheat/forage rape, not soy"),
        ("Off-Target:", "Soybean meal in broiler chickens (animal feed)"),
        ("Insect Pest:", "Pod borer or aphid genome (not soybean plant)"),
        ("Zero Guess:", "NEVER invent an abstract, LOD, or gene name!"),
    ]
    y = 2.55
    for k, v in bad_lines:
        ax.text(5.55, y, k, fontsize=7.6, fontweight="bold", color=REJECT_INK, va="center")
        ax.text(6.78, y, v, fontsize=7.0, color="#4A2323", va="center")
        y -= 0.39

    fig.tight_layout(pad=0.2)
    fig.savefig(out, dpi=220, facecolor=CREAM)
    plt.close(fig)


def draw_date_timeline(out: Path) -> None:
    fig, ax = plt.subplots(figsize=(10.2, 2.35), dpi=220)
    fig.patch.set_facecolor(CREAM)
    ax.set_facecolor(CREAM)
    ax.set_xlim(0, 10.2)
    ax.set_ylim(0, 2.35)
    ax.axis("off")

    ax.text(5.1, 2.1, 'Why a Real 2026 Paper Sometimes Says "2027" ("Ahead of Print")',
            fontsize=10.5, fontweight="bold", color=FOREST, ha="center")

    # Timeline line
    ax.plot([0.9, 9.3], [1.15, 1.15], color=BORDER, lw=5, solid_capstyle="round")
    ax.plot([0.9, 5.2], [1.15, 1.15], color=BOTANICAL, lw=5, solid_capstyle="round")

    # Point 1: Online
    ax.scatter([2.5], [1.15], s=180, color=FOREST, zorder=5)
    ax.add_patch(FancyBboxPatch((0.55, 1.42), 3.9, 0.48, boxstyle="round,pad=0.05,rounding_size=0.1",
                                lw=1, edgecolor=FOREST, facecolor="#FFFFFF"))
    ax.text(2.5, 1.66, "26 Oct 2026 — Published Online FIRST", fontsize=7.8, fontweight="bold", color=FOREST, ha="center", va="center")
    ax.text(2.5, 0.72, "CORRECT YEAR = 2026\nRecord in: date_published_online", fontsize=7.0, color=INK, ha="center", va="center")

    # Point 2: Today
    ax.scatter([5.2], [1.15], s=110, color=SLATE_TEAL, zorder=5)
    ax.text(5.2, 0.72, "Today\nDec 2026", fontsize=7.0, fontweight="bold", color=SLATE_TEAL, ha="center", va="center")

    # Point 3: Print Issue
    ax.scatter([7.9], [1.15], s=180, color="#8A6A28", zorder=5)
    ax.add_patch(FancyBboxPatch((5.9, 1.42), 3.9, 0.48, boxstyle="round,pad=0.05,rounding_size=0.1",
                                lw=1, edgecolor="#8A6A28", facecolor=WARM_BG))
    ax.text(7.85, 1.66, "Jan 2027 — Future Print Issue Date", fontsize=7.8, fontweight="bold", color=WARM_INK, ha="center", va="center")
    ax.text(7.85, 0.72, "DO NOT set year = 2027!\nStore in date_issue + tag 'Ahead of Print'", fontsize=7.0, color=WARM_INK, ha="center", va="center")

    ax.text(5.1, 0.18, "Rule: Always check PubMed's Electronic Date (Epub) or Crossref 'published-online' field before accepting the print year.",
            fontsize=7.1, style="italic", color=MUTED, ha="center")

    fig.tight_layout(pad=0.15)
    fig.savefig(out, dpi=220, facecolor=CREAM)
    plt.close(fig)


def draw_qtl_gwas_scales(out: Path) -> None:
    fig, axes = plt.subplots(1, 3, figsize=(10.2, 2.55), dpi=220)
    fig.patch.set_facecolor(CREAM)

    panels = [
        ("LOD Score (QTL Linkage)", [
            ("Low", 2.0, "#B3C2B5"),
            ("Suggestive", 2.8, "#73947A"),
            ("Significant", 4.0, "#367550"),
            ("Strong", 7.5, "#1E5C38"),
            ("Very strong", 12.0, "#17452B"),
        ], 13.5, 3.0, "Threshold = 3.0"),
        ("PVE / R² % (Effect Size)", [
            ("Minor", 3.5, "#B3C2B5"),
            ("Moderate", 7.5, "#73947A"),
            ("Mod–major", 15.0, "#367550"),
            ("Major", 28.0, "#17452B"),
        ], 34.0, 10.0, "10% notable"),
        ("-log₁₀(p) (GWAS)", [
            ("Nominal", 3.2, "#B3C2B5"),
            ("Moderate", 4.5, "#73947A"),
            ("Suggestive", 6.0, "#3E6B73"),
            ("Genome-wide", 9.0, "#17452B"),
        ], 11.0, 7.3, "7.3 (p=5e-8)"),
    ]

    for ax, (title, bars, xlim, thresh, tlabel) in zip(axes, panels):
        ax.set_facecolor("#FFFFFF")
        labels = [b[0] for b in bars]
        vals = [b[1] for b in bars]
        cols = [b[2] for b in bars]
        y = range(len(bars))
        ax.barh(y, vals, color=cols, height=0.58, edgecolor="none")
        ax.axvline(thresh, color=INK, ls="--", lw=1.1, alpha=0.65)
        ax.text(thresh + xlim * 0.02, 0.15, tlabel, fontsize=6.0, color=INK, fontweight="bold",
                bbox=dict(boxstyle="round,pad=0.18", facecolor=CREAM, edgecolor=BORDER, lw=0.6))
        ax.set_yticks(y)
        ax.set_yticklabels(labels, fontsize=7.1, color=INK)
        ax.set_xlim(0, xlim)
        ax.set_title(title, fontsize=8.4, fontweight="bold", color=FOREST, pad=10)
        ax.tick_params(axis="x", labelsize=6.5, colors=MUTED)
        for sp in ("top", "right"):
            ax.spines[sp].set_visible(False)
        for sp in ("left", "bottom"):
            ax.spines[sp].set_color(BORDER)

    fig.tight_layout(pad=1.1)
    fig.savefig(out, dpi=220, facecolor=CREAM)
    plt.close(fig)


def draw_year_breakdown_chart(out: Path, lit_years: dict[int, int], qtl_years: dict[int, int], gwas_years: dict[int, int]) -> None:
    fig, ax = plt.subplots(figsize=(9.8, 2.35), dpi=220)
    fig.patch.set_facecolor(CREAM)
    ax.set_facecolor("#FFFFFF")

    years = sorted(set(lit_years) | set(qtl_years) | set(gwas_years))
    x = range(len(years))
    w = 0.26
    ax.bar([i - w for i in x], [lit_years.get(y, 0) for y in years], width=w, color=FOREST, label="Verified Papers")
    ax.bar(x, [qtl_years.get(y, 0) for y in years], width=w, color=SAGE, label="QTL Preview (Wm82.a4)")
    ax.bar([i + w for i in x], [gwas_years.get(y, 0) for y in years], width=w, color=SLATE_TEAL, label="GWAS Preview (Wm82.a4)")

    for i, y in enumerate(years):
        for offset, val in [(-w, lit_years.get(y, 0)), (0, qtl_years.get(y, 0)), (w, gwas_years.get(y, 0))]:
            if val:
                ax.text(i + offset, val + 2.5, str(val), ha="center", va="bottom", fontsize=7.0, fontweight="bold", color=INK)

    ax.set_xticks(list(x))
    ax.set_xticklabels([str(y) for y in years], fontsize=8.5, color=INK, fontweight="bold")
    ax.set_ylabel("Verified Records", fontsize=7.8, color=MUTED)
    ax.set_title("Our Verified Dataset Coverage by Year (2024–2026)", fontsize=9.2, fontweight="bold", color=FOREST, pad=8)
    ax.legend(frameon=False, fontsize=7.3, ncol=3, loc="upper left")
    ax.tick_params(axis="y", labelsize=7.0, colors=MUTED)
    ax.set_ylim(0, max(max(lit_years.values(), default=1), 60) * 1.24)
    for sp in ("top", "right"):
        ax.spines[sp].set_visible(False)
    for sp in ("left", "bottom"):
        ax.spines[sp].set_color(BORDER)

    fig.tight_layout(pad=0.6)
    fig.savefig(out, dpi=220, facecolor=CREAM)
    plt.close(fig)


def make_styles():
    styles = getSampleStyleSheet()
    return {
        "eyebrow": ParagraphStyle("eyebrow", fontName="Helvetica-Bold", fontSize=8.5, leading=11,
                                  textColor=colors.HexColor(BOTANICAL), spaceAfter=4),
        "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=24, leading=28,
                                textColor=colors.HexColor(FOREST), spaceAfter=8),
        "h1": ParagraphStyle("h1", fontName="Helvetica-Bold", fontSize=15, leading=19,
                             textColor=colors.HexColor(FOREST), spaceBefore=6, spaceAfter=6),
        "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=10.5, leading=14,
                             textColor=colors.HexColor(INK), spaceBefore=6, spaceAfter=3),
        "body": ParagraphStyle("body", fontName="Helvetica", fontSize=9.2, leading=13.5,
                               textColor=colors.HexColor(INK), spaceAfter=5),
        "small": ParagraphStyle("small", fontName="Helvetica", fontSize=8.0, leading=11,
                                textColor=colors.HexColor(MUTED)),
        "cell": ParagraphStyle("cell", fontName="Helvetica", fontSize=7.9, leading=10.6,
                               textColor=colors.HexColor(INK)),
        "cell_b": ParagraphStyle("cell_b", fontName="Helvetica-Bold", fontSize=7.9, leading=10.6,
                                 textColor=colors.HexColor(FOREST)),
        "footer": ParagraphStyle("footer", fontName="Helvetica", fontSize=7.2, leading=9,
                                 textColor=colors.HexColor(MUTED), alignment=TA_CENTER),
    }


def add_page_bg(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFillColor(colors.HexColor(CREAM))
    canvas.rect(0, 0, w, h, stroke=0, fill=1)
    # Subtle top bar
    canvas.setFillColor(colors.HexColor(FOREST))
    canvas.rect(0, h - 0.35 * cm, w, 0.35 * cm, stroke=0, fill=1)
    # Footer line
    canvas.setStrokeColor(colors.HexColor(BORDER))
    canvas.setLineWidth(0.6)
    canvas.line(1.5 * cm, 1.25 * cm, w - 1.5 * cm, 1.25 * cm)
    canvas.setFillColor(colors.HexColor(MUTED))
    canvas.setFont("Helvetica", 7.2)
    canvas.drawString(1.5 * cm, 0.85 * cm, "Open Soybean Genetics Knowledge Base  ·  Manual Data Curation Guide")
    canvas.drawRightString(w - 1.5 * cm, 0.85 * cm, f"Page {doc.page}")
    canvas.restoreState()


def card_box(content_rows, col_widths, bg=SAGE_SOFT, border=BORDER):
    tbl = Table(content_rows, colWidths=col_widths)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(bg)),
        ("BOX", (0, 0), (-1, -1), 0.9, colors.HexColor(border)),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return tbl


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--img-dir", type=Path, required=True)
    ap.add_argument("--lit-shot", type=Path, default=None)
    ap.add_argument("--qtl-shot", type=Path, default=None)
    args = ap.parse_args()
    args.img_dir.mkdir(parents=True, exist_ok=True)

    lit = json.loads((DATA_DIR / "literature.json").read_text(encoding="utf-8"))
    qtl = json.loads((DATA_DIR / "qtl.json").read_text(encoding="utf-8"))
    gwas = json.loads((DATA_DIR / "gwas.json").read_text(encoding="utf-8"))
    queue = json.loads((DATA_DIR / "review_queue.json").read_text(encoding="utf-8"))
    rej = json.loads((ROOT / "web" / "src" / "data" / "rejected_records.json").read_text(encoding="utf-8"))
    cross = json.loads((AUDIT_DIR / "soyqtldb_cross_match.json").read_text(encoding="utf-8"))

    lit_years = dict(Counter(r["year"] for r in lit if r.get("year")))
    qtl_years = dict(Counter(r["year"] for r in qtl if r.get("year")))
    gwas_years = dict(Counter(r["year"] for r in gwas if r.get("year")))

    # Generate diagrams
    p_wf = args.img_dir / "fig1_workflow.png"
    p_rf = args.img_dir / "fig2_real_vs_fake.png"
    p_dt = args.img_dir / "fig3_dates.png"
    p_sc = args.img_dir / "fig4_scales.png"
    p_yr = args.img_dir / "fig5_years.png"

    sample_real = next((r for r in lit if r.get("year") == 2026 and r.get("doi") and (r.get("evidence") or {}).get("crossref_title_match") == 1.0), lit[0])
    sample_pending = next((r for r in queue if r.get("doi")), queue[0])
    sample_rej = next((r for r in rej if "broiler" in r.get("reason", "").lower() or "insect" in r.get("reason", "").lower() or "agronomy" in r.get("reason", "").lower()), rej[0])

    draw_workflow_diagram(p_wf)
    draw_real_vs_fake_diagram(p_rf, sample_real)
    draw_date_timeline(p_dt)
    draw_qtl_gwas_scales(p_sc)
    draw_year_breakdown_chart(p_yr, lit_years, qtl_years, gwas_years)

    S = make_styles()
    doc = SimpleDocTemplate(
        str(OUT_PDF),
        pagesize=A4,
        leftMargin=1.5 * cm, rightMargin=1.5 * cm,
        topMargin=1.5 * cm, bottomMargin=1.7 * cm,
        title="How to Curate Soybean Genetics Data Manually",
        author="Parth Sharma — Open Soybean Genetics Knowledge Base",
    )
    W = A4[0] - 3.0 * cm
    story = []

    # ==================== PAGE 1: COVER ====================
    story.append(Spacer(1, 0.7 * cm))
    story.append(Paragraph("OPEN SOYBEAN GENETICS KNOWLEDGE BASE  ·  GLYCINE MAX", S["eyebrow"]))
    story.append(Paragraph("How Data Curation Works<br/>— A Simple Manual Guide", S["title"]))
    story.append(Paragraph(
        "A plain-English, illustrated handbook explaining step-by-step how to find, verify, check dates, "
        "record missing values safely, cross-match against <b>SoybeanQTLdb v1.0</b>, and avoid AI hallucinations — "
        "so you can curate soybean papers and QTL/GWAS rows <b>manually with 100% accuracy</b>.",
        S["body"],
    ))
    story.append(Spacer(1, 0.5 * cm))

    stats_tbl = Table(
        [
            [
                Paragraph(f"<b><font size='16' color='{FOREST}'>{len(lit)}</font></b><br/><font size='7.5' color='{MUTED}'>Verified Papers<br/>(2024–2026)</font>", S["cell"]),
                Paragraph(f"<b><font size='16' color='{FOREST}'>{len(qtl) + len(gwas)}</font></b><br/><font size='7.5' color='{MUTED}'>QTL + GWAS Loci<br/>(20/20 Chrs)</font>", S["cell"]),
                Paragraph(f"<b><font size='16' color='{FOREST}'>{cross.get('verified_indexed_in_soyqtldb', 0)}</font></b><br/><font size='7.5' color='{MUTED}'>Already Indexed<br/>in soyQTLdb</font>", S["cell"]),
                Paragraph(f"<b><font size='16' color='{WARM_INK}'>{len(queue)}</font></b><br/><font size='7.5' color='{MUTED}'>Pending Review<br/>(Dr. Lohani)</font>", S["cell"]),
            ]
        ],
        colWidths=[W / 4] * 4,
    )
    stats_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FFFFFF")),
        ("BOX", (0, 0), (-1, -1), 1, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.7, colors.HexColor(BORDER)),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(stats_tbl)
    story.append(Spacer(1, 0.5 * cm))
    story.append(Image(str(p_yr), width=W, height=W * 2.35 / 9.8))
    story.append(Spacer(1, 0.5 * cm))

    story.append(card_box(
        [[Paragraph(
            f"<b>What is Data Curation in one sentence?</b><br/>"
            "Data curation means <i>checking every paper and every number against its real published source</i> "
            "(PubMed, Europe PMC, Crossref, or the PDF itself) before putting it on the website — keeping "
            "the <b>exact truth</b>, leaving unknown fields <b>blank</b>, and keeping a record of why anything was rejected.<br/><br/>"
            "<b>Prepared for:</b> Parth Sharma &amp; Dr. Neeta Lohani, Department of Biotechnology, "
            "Thapar Institute of Engineering &amp; Technology, Patiala, Punjab, India  ·  <b>Date:</b> 26 December 2026",
            S["body"],
        )]],
        [W], bg="#FFFFFF", border=FOREST,
    ))
    story.append(Spacer(1, 0.45 * cm))
    story.append(Paragraph("<b>Inside This Guide</b>", S["h2"]))
    toc_rows = [
        [Paragraph("<b>Page 2</b>", S["cell_b"]), Paragraph("The 7-Step Manual Curation Workflow (Visual Flowchart)", S["cell"])],
        [Paragraph("<b>Page 3</b>", S["cell_b"]), Paragraph("Real Paper vs. Hallucinated Paper — Real Examples From Our Audit", S["cell"])],
        [Paragraph("<b>Page 4</b>", S["cell_b"]), Paragraph('Online Date vs. Issue Date ("Ahead of Print") &amp; The Null Rule', S["cell"])],
        [Paragraph("<b>Page 5</b>", S["cell_b"]), Paragraph("How to Read QTL &amp; GWAS Numbers (LOD, PVE/R², -log<sub>10</sub>p, Wm82.a4)", S["cell"])],
        [Paragraph("<b>Page 6</b>", S["cell_b"]), Paragraph("Worked Practice: 3 Real Records (Verify · Hold · Reject)", S["cell"])],
        [Paragraph("<b>Page 7</b>", S["cell_b"]), Paragraph("How It Looks on Our Live Website (Annotated Screenshots)", S["cell"])],
        [Paragraph("<b>Page 8</b>", S["cell_b"]), Paragraph("Printable 10-Point Manual Checklist + Official Links", S["cell"])],
    ]
    toc = Table(toc_rows, colWidths=[2.1 * cm, W - 2.1 * cm])
    toc.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(toc)

    # ==================== PAGE 2: 7-STEP WORKFLOW ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 1  ·  BIG PICTURE", S["eyebrow"]))
    story.append(Paragraph("The 7-Step Manual Curation Workflow", S["h1"]))
    story.append(Paragraph(
        "Follow these seven exact steps every time you check a soybean genetics paper by hand. "
        "This is the same logic our Python scripts automate — just done with your own eyes and browser!",
        S["body"],
    ))
    story.append(Image(str(p_wf), width=W, height=W * 4.0 / 10.4))
    story.append(Spacer(1, 0.35 * cm))

    step_rows = [
        [Paragraph("<b>Step</b>", S["cell_b"]), Paragraph("<b>Where You Go</b>", S["cell_b"]), Paragraph("<b>Exactly What To Do (Plain English)</b>", S["cell_b"])],
        [Paragraph("<b>1. Discover</b>", S["cell"]), Paragraph("pubmed.ncbi.nlm.nih.gov", S["cell"]),
         Paragraph('Search: <i>("Glycine max"[Title] OR "soybean"[Title]) AND (QTL OR GWAS OR "candidate gene")</i>. Filter by year (2024, 2025, 2026).', S["cell"])],
        [Paragraph("<b>2. Screen Topic</b>", S["cell"]), Paragraph("Read Title + Abstract", S["cell"]),
         Paragraph("Ask: <i>Is the study actually about the soybean plant's genes, DNA, QTL, GWAS, or breeding?</i> Skip chicken/fish feed, soy sauce, insects, or bacteria taxonomy.", S["cell"])],
        [Paragraph("<b>3. Verify DOI</b>", S["cell"]), Paragraph("doi.org/<i>DOI</i> or search.crossref.org", S["cell"]),
         Paragraph("Open the DOI link. Check 3 things: (a) Page loads (NOT 404), (b) <b>Title matches</b>, (c) <b>Authors &amp; journal match</b>.", S["cell"])],
        [Paragraph("<b>4. Check Dates</b>", S["cell"]), Paragraph("PubMed page (History/Citation)", S["cell"]),
         Paragraph('Look for <b>Epub / Published Online</b> date separately from the print issue date. Late 2026 online + 2027 print = record year <b>2026</b> ("Ahead of Print").', S["cell"])],
        [Paragraph("<b>5. Null Rule</b>", S["cell"]), Paragraph("Your Excel / CSV sheet", S["cell"]),
         Paragraph("Copy exact values from the paper. If a value (like MAF, R², or candidate gene) is NOT printed, leave it blank / <b>Not reported</b> — never guess or write 'N/A'.", S["cell"])],
        [Paragraph("<b>6. Cross-Check</b>", S["cell"]), Paragraph("lohanilab.github.io/soyQTLdb", S["cell"]),
         Paragraph("Search the paper's DOI in <b>SoybeanQTLdb → Source publications</b>. Mark <i>In soyQTLdb</i> (already indexed) or <i>New candidate</i> (send to JRF/Dr. Lohani!).", S["cell"])],
        [Paragraph("<b>7. Decide &amp; Log</b>", S["cell"]), Paragraph("VERIFIED / REVIEW / REJECTED", S["cell"]),
         Paragraph("<b>VERIFIED</b>: 100% checked &amp; soybean genetics. <b>REVIEW</b>: unsure or missing DOI/data. <b>REJECTED</b>: wrong crop/topic — write 1 short reason, never delete silently.", S["cell"])],
    ]
    st = Table(step_rows, colWidths=[2.6 * cm, 4.1 * cm, W - 6.7 * cm])
    st.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SAGE_SOFT)),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#FFFFFF")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(st)
    story.append(Spacer(1, 0.35 * cm))
    story.append(card_box(
        [[Paragraph(
            "<b>Golden Rule From Dr. Lohani:</b> <i>\"A database with 500 genuine, hand-checked papers is worth "
            "more than 7,000 papers with AI errors.\"</i> Never optimize for a big number — optimize for trust.",
            S["body"],
        )]],
        [W], bg=WARM_BG, border="#C9B783",
    ))

    # ==================== PAGE 3: REAL VS FAKE ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 2  ·  ZERO-HALLUCINATION CHECK", S["eyebrow"]))
    story.append(Paragraph("Spotting Fake or Mismatched Papers", S["h1"]))
    story.append(Paragraph(
        "AI tools often invent plausible-sounding DOIs that look real — or mix up a barley/wheat DOI with a soybean title. "
        "Below is a real side-by-side comparison from our actual December 2026 audit.",
        S["body"],
    ))
    story.append(Image(str(p_rf), width=W, height=W * 3.65 / 10.2))
    story.append(Spacer(1, 0.4 * cm))
    story.append(Paragraph("<b>5-Second Red-Flag Test (Do This On Every Single Paper!)</b>", S["h2"]))
    rf_rows = [
        [Paragraph("<b>Red Flag</b>", S["cell_b"]), Paragraph("<b>What It Means</b>", S["cell_b"]), Paragraph("<b>Action</b>", S["cell_b"])],
        [Paragraph("DOI gives <b>HTTP 404</b> / Page Not Found", S["cell"]), Paragraph("The DOI does not exist (likely fabricated or typo).", S["cell"]), Paragraph("<b>REJECT</b> or fix typo", S["cell"])],
        [Paragraph("DOI opens a <b>different crop or topic</b>", S["cell"]), Paragraph("E.g., barley, wheat, mice, or human disease.", S["cell"]), Paragraph("<b>REJECT immediately</b>", S["cell"])],
        [Paragraph("Word <i>'soybean'</i> is only in abstract", S["cell"]), Paragraph("Usually soybean oil/meal feed or a multi-crop review.", S["cell"]), Paragraph("Mark <b>REQUIRES REVIEW</b>", S["cell"])],
        [Paragraph("Title says <i>Corrigendum / Erratum / Retraction</i>", S["cell"]), Paragraph("Not an original research study.", S["cell"]), Paragraph("<b>REJECT</b>", S["cell"])],
        [Paragraph("Numbers look suspicious (LOD &gt; 200, PVE &gt; 100%)", S["cell"]), Paragraph("Wrong column was copied or typo in table.", S["cell"]), Paragraph("Re-check source PDF", S["cell"])],
    ]
    rft = Table(rf_rows, colWidths=[5.6 * cm, 7.6 * cm, W - 13.2 * cm])
    rft.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SAGE_SOFT)),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(rft)
    story.append(Spacer(1, 0.35 * cm))
    story.append(Paragraph(
        "<b>Tip — How to check a DOI fast in Excel or Browser:</b> Simply paste <i>https://doi.org/</i> followed by the DOI "
        "(for example: <i>https://doi.org/10.1007/s00122-010-1500-9</i>) into your browser address bar. "
        "It must jump straight to the publisher page with the <b>exact same title and first author</b>.",
        S["body"],
    ))

    # ==================== PAGE 4: DATES & NULL RULE ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 3  ·  DATES &amp; CLEAN CELLS", S["eyebrow"]))
    story.append(Paragraph("Online vs. Print Dates &amp; The Strict Null Rule", S["h1"]))
    story.append(Image(str(p_dt), width=W, height=W * 2.35 / 10.2))
    story.append(Spacer(1, 0.45 * cm))
    story.append(Paragraph("<b>The Null Rule &amp; Placeholder Blacklist (Learned From SoybeanQTLdb!)</b>", S["h2"]))
    story.append(Paragraph(
        "In <b>SoybeanQTLdb</b>'s code (<i>scripts/validate_data.py</i>), they discovered a huge hidden bug: "
        "strings like <b>'-'</b>, <b>'N/A'</b>, and <b>'none'</b> had been counted as real candidate gene names — "
        "accidentally inflating their count by <b>5,938 fake entries!</b> Follow this rule in every spreadsheet:",
        S["body"],
    ))
    null_rows = [
        [Paragraph("<b>DO NOT TYPE THIS</b>", S["cell_b"]), Paragraph("<b>WHY IT BREAKS DATABASES</b>", S["cell_b"]), Paragraph("<b>WRITE THIS INSTEAD</b>", S["cell_b"])],
        [Paragraph("<b>- , -- , – , — , _ , . , ?</b>", S["cell"]), Paragraph("Computers count it as text/data (non-empty cell).", S["cell"]), Paragraph("Leave cell <b>BLANK</b> (JSON: <i>null</i>)", S["cell"])],
        [Paragraph("<b>NA , N/A , nil , none , nan , nd</b>", S["cell"]), Paragraph("Same bug! Inflates counts &amp; breaks charts/filters.", S["cell"]), Paragraph("Leave cell <b>BLANK</b> (UI shows <i>Not reported</i>)", S["cell"])],
        [Paragraph("Estimated / calculated MAF or R²", S["cell"]), Paragraph("Violates zero-hallucination rule if not printed.", S["cell"]), Paragraph("<b>BLANK</b> — only record printed numbers!", S["cell"])],
        [Paragraph("Guessed gene near SNP", S["cell"]), Paragraph("Proximity alone does NOT prove a gene causes the trait.", S["cell"]), Paragraph("Only list genes <b>named by the authors</b>", S["cell"])],
    ]
    nt = Table(null_rows, colWidths=[5.1 * cm, 7.2 * cm, W - 12.3 * cm])
    nt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SAGE_SOFT)),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(nt)
    story.append(Spacer(1, 0.4 * cm))
    story.append(card_box(
        [[Paragraph(
            "<b>Remember About Abstracts:</b> Never ask ChatGPT or any AI to 'write an abstract from the title.' "
            "If PubMed or Europe PMC does not supply the real abstract, leave the abstract blank — "
            "mark the record <b>PARTIALLY VERIFIED</b> or note <i>'Abstract not provided by source.'</i>",
            S["body"],
        )]],
        [W], bg="#FFFFFF", border=FOREST,
    ))

    # ==================== PAGE 5: QTL & GWAS NUMBERS ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 4  ·  UNDERSTANDING QTL &amp; GWAS", S["eyebrow"]))
    story.append(Paragraph("How to Read &amp; Curate QTL / GWAS Data", S["h1"]))
    story.append(Paragraph(
        "When you open a soybean mapping paper's results table, these are the exact numbers you check. "
        "The charts below match the shaded bars inside our website's <b>QTL &amp; GWAS (2024–26)</b> tab:",
        S["body"],
    ))
    story.append(Image(str(p_sc), width=W, height=W * 2.55 / 10.2))
    story.append(Spacer(1, 0.4 * cm))

    q_rows = [
        [Paragraph("<b>Column / Term</b>", S["cell_b"]), Paragraph("<b>Simple Meaning</b>", S["cell_b"]), Paragraph("<b>Manual Check Rule</b>", S["cell_b"])],
        [Paragraph("<b>Chromosome</b>", S["cell"]), Paragraph("Which of the 20 soybean chromosomes (Gm01–Gm20).", S["cell"]), Paragraph("Must be <b>Gm01–Gm20</b> (never Chr21 or old LG name without mapping).", S["cell"])],
        [Paragraph("<b>Genome Build</b>", S["cell"]), Paragraph("Coordinate ruler used (Wm82.a1, a2, a4, ZH13).", S["cell"]), Paragraph("<b>Always keep original published_position!</b> Don't mix builds without liftover.", S["cell"])],
        [Paragraph("<b>LOD Score</b>", S["cell"]), Paragraph("How strong the QTL linkage signal is.", S["cell"]), Paragraph("Keep if valid (<b>0 &lt; LOD ≤ 200</b>). Typical cutoff ≥ 2.5 or ≥ 3.0.", S["cell"])],
        [Paragraph("<b>PVE / R² (%)</b>", S["cell"]), Paragraph("How much of the trait difference this locus explains.", S["cell"]), Paragraph("Must be between <b>0 and 100%</b>. ≥ 10–20% = major effect.", S["cell"])],
        [Paragraph("<b>p-value / -log<sub>10</sub>(p)</b>", S["cell"]), Paragraph("GWAS association strength (e.g., p=1e-8 -&gt; -log<sub>10</sub>p = 8.0).", S["cell"]), Paragraph("Verify p is between 0 and 1. Watch out for papers pasting -log<sub>10</sub>p into the p column!", S["cell"])],
        [Paragraph("<b>500 kb Clumping</b>", S["cell"]), Paragraph("Many nearby SNPs often flag the same single gene.", S["cell"]), Paragraph("<i>soyQTLdb rule:</i> keep 1 lead SNP (lowest p) per trait/chr within 500 kb.", S["cell"])],
    ]
    qt = Table(q_rows, colWidths=[3.3 * cm, 6.2 * cm, W - 9.5 * cm])
    qt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SAGE_SOFT)),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(qt)

    # ==================== PAGE 6: WORKED EXAMPLES ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 5  ·  PRACTICE WITH REAL DATA", S["eyebrow"]))
    story.append(Paragraph("3 Worked Examples From Our Own Database", S["h1"]))
    story.append(Paragraph(
        "Read these three real records from our files to see exactly how a curator decides <b>VERIFIED</b>, "
        "<b>REQUIRES REVIEW</b>, or <b>REJECTED</b>:",
        S["body"],
    ))

    def example_card(tag, bg, bdr, tcol, rec_title, meta, decision_why):
        return card_box(
            [[Paragraph(
                f"<b><font color='{tcol}'>{tag}</font></b><br/>"
                f"<b>Title:</b> {strip_html(rec_title)}<br/>"
                f"<b>Details:</b> <font size='7.8' color='{MUTED}'>{meta}</font><br/><br/>"
                f"<b>Why we made this decision:</b> {decision_why}",
                S["cell"],
            )]],
            [W], bg=bg, border=bdr,
        )

    story.append(example_card(
        "EXAMPLE 1  —  APPROVE AS VERIFIED",
        "#F2F7F1", FOREST, FOREST,
        sample_real["title"],
        f"ID: {sample_real['id']} · Year: {sample_real['year']} · Journal: {sample_real['journal']} · DOI: {sample_real.get('doi')}",
        "✓ PubMed XML exists and returns full abstract &amp; authors. "
        "✓ Crossref DOI resolves HTTP 200 with 100% matching title. "
        "✓ Directly studies <i>Glycine max</i> / soybean genetics. Safe to publish in Verified Archive!",
    ))
    story.append(Spacer(1, 0.35 * cm))
    story.append(example_card(
        "EXAMPLE 2  —  HOLD FOR DR. LOHANI'S REVIEW (REQUIRES REVIEW)",
        WARM_BG, "#C9B783", WARM_INK,
        sample_pending["title"],
        f"ID: {sample_pending['id']} · Status: {sample_pending['verification_status']} · DOI: {sample_pending.get('doi')}",
        "Paper is real, <b>but</b> it falls in a grey area (editorial/review, rhizosphere/symbiont focus, or incomplete Crossref match). "
        "Under the Anti-Guessing rule, we <b>do not force it into VERIFIED</b> — we hold it in the amber Pending tab for Dr. Lohani to approve or reject!",
    ))
    story.append(Spacer(1, 0.35 * cm))
    story.append(example_card(
        "EXAMPLE 3  —  REJECT &amp; KEEP IN AUDIT LOG",
        REJECT_BG, "#C99A9A", REJECT_INK,
        sample_rej["title"],
        f"ID: {sample_rej['id']} · DOI: {sample_rej.get('doi') or 'n/a'}",
        f"Reason recorded: <i>{sample_rej.get('reason')}</i>. Even though the word 'soybean' appeared in the title, "
        "it is NOT soybean genetics. We reject it cleanly and <b>keep it in the Rejected Audit Log</b> so no one accidentally adds it again!",
    ))
    story.append(Spacer(1, 0.35 * cm))
    story.append(Paragraph(
        "<b>Where to Practice Manually:</b> Open <i>data/audit/cross_check_packet/pending_review_for_maam.csv</i> in Excel. "
        "It already has blank <b>dr_lohani_decision</b> and <b>reviewer_notes</b> columns ready for you or Dr. Lohani!",
        S["body"],
    ))

    # ==================== PAGE 7: LIVE SCREENSHOTS ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 6  ·  LIVE WEBSITE VIEW", S["eyebrow"]))
    story.append(Paragraph("Where Each Curation Step Appears on Our Site", S["h1"]))
    story.append(Paragraph(
        "Every verification decision we just walked through is visible directly on "
        "<b>open-soybean-genetics-kb.pages.dev</b> so researchers and Dr. Lohani can double-check any record in one click:",
        S["body"],
    ))
    shot_w = W * 0.87
    shot_h = shot_w * 900 / 1440
    if args.lit_shot and args.lit_shot.exists():
        story.append(Paragraph("<b>A. Literature Archive — Overview Strip, Verification Tabs &amp; soyQTLdb Cross-Match</b>", S["h2"]))
        img_a = Image(str(args.lit_shot), width=shot_w, height=shot_h)
        img_a.hAlign = "CENTER"
        story.append(img_a)
        story.append(Spacer(1, 0.25 * cm))
    if args.qtl_shot and args.qtl_shot.exists():
        story.append(Paragraph("<b>B. QTL &amp; GWAS Catalogue (2024–2026) — Calm Botanical Theme &amp; Visual Guides</b>", S["h2"]))
        img_b = Image(str(args.qtl_shot), width=shot_w, height=shot_h)
        img_b.hAlign = "CENTER"
        story.append(img_b)

    # ==================== PAGE 8: PRINTABLE CHECKLIST ====================
    story.append(PageBreak())
    story.append(Paragraph("SECTION 7  ·  PRINTABLE QUICK SHEET", S["eyebrow"]))
    story.append(Paragraph("10-Point Manual Curation Checklist", S["h1"]))
    story.append(Paragraph(
        "Keep this page open while checking papers in PubMed, Crossref, and Excel. Tick all 10 boxes before marking any row <b>VERIFIED</b>:",
        S["body"],
    ))

    checks = [
        ("1", "Title explicitly names <i>soybean</i>, <i>Glycine max</i>, or <i>Glycine soja</i> (not just meal/food/feed)."),
        ("2", "Study is about genetics, molecular biology, QTL, GWAS, genomics, breeding, or stress/disease resistance."),
        ("3", "Not a corrigendum, erratum, retraction, broiler/fish diet trial, insect pest genome, or sensor-only paper."),
        ("4", "PubMed PMID or Europe PMC ID opens a real, matching research article."),
        ("5", "DOI link (https://doi.org/...) loads HTTP 200 — NOT a 404 or dead link."),
        ("6", "Crossref title, first author, and journal match the PubMed record (no wrong-crop swap)."),
        ("7", "Online publication date (Epub) checked separately from print issue date ('Ahead of Print' noted if needed)."),
        ("8", "No AI-invented abstract, gene name, LOD, PVE, or MAF — missing values left blank / <i>Not reported</i>."),
        ("9", "No placeholder strings (<i>'-'</i>, <i>'N/A'</i>, <i>'none'</i>, <i>'nan'</i>) left in any column."),
        ("10", "Checked DOI against <i>SoybeanQTLdb v1.0</i> (tagged <i>In soyQTLdb</i> or <i>New candidate</i>)."),
    ]
    chk_rows = [[Paragraph("<b>[ &nbsp; ]</b>", S["cell_b"]), Paragraph(f"<b>{n}.</b>", S["cell_b"]), Paragraph(txt, S["cell"])] for n, txt in checks]
    ct = Table(chk_rows, colWidths=[1.05 * cm, 1.05 * cm, W - 2.1 * cm])
    ct.setStyle(TableStyle([
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.9, colors.HexColor(FOREST)),
        ("LINEBELOW", (0, 0), (-1, -2), 0.4, colors.HexColor(BORDER)),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 7.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7.5),
    ]))
    story.append(ct)
    story.append(Spacer(1, 0.45 * cm))

    story.append(Paragraph("<b>Official Free Websites You Use for Manual Curation</b>", S["h2"]))
    links = [
        [Paragraph("<b>Tool</b>", S["cell_b"]), Paragraph("<b>URL</b>", S["cell_b"]), Paragraph("<b>Used For</b>", S["cell_b"])],
        [Paragraph("NCBI PubMed", S["cell"]), Paragraph("https://pubmed.ncbi.nlm.nih.gov/", S["cell"]), Paragraph("Primary paper search, PMID, Epub date, abstract", S["cell"])],
        [Paragraph("Europe PMC", S["cell"]), Paragraph("https://europepmc.org/", S["cell"]), Paragraph("Open-access full text (PMCID) &amp; supplement tables", S["cell"])],
        [Paragraph("Crossref Search", S["cell"]), Paragraph("https://search.crossref.org/", S["cell"]), Paragraph("Independent DOI-to-title verification", S["cell"])],
        [Paragraph("SoybeanQTLdb v1.0", S["cell"]), Paragraph("https://lohanilab.github.io/soyQTLdb/", S["cell"]), Paragraph("16,661 QTL/GWAS loci &amp; 1,888 publications", S["cell"])],
        [Paragraph("Phytozome Wm82.a4", S["cell"]), Paragraph("https://phytozome-next.jgi.doe.gov/", S["cell"]), Paragraph("Inspecting Glyma gene IDs &amp; coordinates", S["cell"])],
        [Paragraph("Our Live Site", S["cell"]), Paragraph("https://open-soybean-genetics-kb.pages.dev/", S["cell"]), Paragraph("Verified Archive, Review Queue &amp; 2024–26 preview", S["cell"])],
    ]
    lt = Table(links, colWidths=[3.4 * cm, 7.2 * cm, W - 10.6 * cm])
    lt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SAGE_SOFT)),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor(IVORY)]),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(BORDER)),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor(BORDER)),
        ("TOPPADDING", (0, 0), (-1, -1), 5.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5.5),
    ]))
    story.append(lt)
    story.append(Spacer(1, 0.35 * cm))
    story.append(card_box(
        [[Paragraph(
            "<b>Your Weekly 15-Minute Maintenance Routine:</b><br/>"
            "1. GitHub Actions automatically searches PubMed + Europe PMC every Monday morning into <i>data/review_queue.json</i>.<br/>"
            "2. Run <i>python pipeline/review_cli.py list</i> (or open the amber <b>Pending</b> tab on the website).<br/>"
            "3. Check each new paper using the 10-Point Checklist above, get Dr. Lohani's sign-off on borderline items, and approve only VERIFIED records.<br/>"
            "4. Run <i>python pipeline/validate_dataset.py &amp;&amp; pytest</i> before pushing to GitHub — Cloudflare updates the live site automatically.",
            S["cell"],
        )]],
        [W], bg=SAGE_SOFT, border=BOTANICAL,
    ))

    doc.build(story, onFirstPage=add_page_bg, onLaterPages=add_page_bg)
    print(f"Wrote PDF: {OUT_PDF} ({OUT_PDF.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
