# Open Soybean Genetics Knowledge Base

An open-source, two-part platform for soybean (*Glycine max*) genetics research:

1. **Part 1 — Literature Knowledge Base**: A searchable, filterable archive of soybean molecular biology and population genetics papers (modeled on `openTALeffectors`).
2. **Part 2 — QTL & GWAS Catalogue**: Searchable catalogues of published soybean QTLs and GWAS results (modeled on `WheatQTLdb V3.0`).

## Repository Structure

```text
├── web/          # React + TypeScript + Vite + Tailwind CSS frontend
├── pipeline/     # Python 3.13 scripts for literature fetching & QTL/GWAS validation
├── data/         # Canonical JSON/CSV datasets
└── docs/         # Architecture & schema documentation
```

## Quick Start

### 1. Data Pipeline (`pipeline/`)
```bash
cd pipeline
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Web App (`web/`)
```bash
cd web
npm install
npm run dev
```
