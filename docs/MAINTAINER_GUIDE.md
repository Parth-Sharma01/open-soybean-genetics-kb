# Maintainer Guide — Open Soybean Genetics Knowledge Base

This guide explains how lab members can update the literature archive, QTL catalogue, and GWAS catalogue.

## 1. Updating the Literature Archive
Run the OpenAlex fetcher from the project root:
```bash
python pipeline/fetch_literature.py
Copy-Item data/literature.json web/src/data/literature.json -Force
```

## 2. Adding New QTL or GWAS Records
1. Open `data/qtl.csv` or `data/gwas.csv` in Excel, Google Sheets, or a text editor.
2. Add new rows following the existing column headers (chromosomes must be formatted `Gm01`–`Gm20`).
3. Validate and compile to JSON:
```bash
python pipeline/validate_qtl_gwas.py
Copy-Item data/qtl.json, data/gwas.json web/src/data/ -Force
```

## 3. Building the Web App
```bash
cd web
npm install
npm run build
```
The production static bundle is output to `web/dist/`.
