import type { LiteraturePaper } from '../types';

export function toBibtex(paper: LiteraturePaper): string {
  const firstAuthorRaw = paper.authors[0] || 'Unknown';
  const lastName = firstAuthorRaw.split(/\s+/).pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'Unknown';
  const key = `${lastName}${paper.year ?? 'nd'}`;
  const lines = [
    `@article{${key},`,
    `  title = {${paper.title}},`,
    `  author = {${paper.authors.join(' and ') || 'Not reported'}},`,
    `  journal = {${paper.journal || 'Not reported'}},`,
    `  year = {${paper.year ?? ''}},`,
    paper.doi ? `  doi = {${paper.doi}},` : null,
    paper.open_access_url ? `  url = {${paper.open_access_url}},` : null,
    `}`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function toRis(paper: LiteraturePaper): string {
  const lines = [
    'TY  - JOUR',
    `TI  - ${paper.title}`,
    ...paper.authors.map((a) => `AU  - ${a}`),
    `JO  - ${paper.journal || 'Not reported'}`,
    paper.year ? `PY  - ${paper.year}` : null,
    paper.doi ? `DO  - ${paper.doi}` : null,
    paper.open_access_url ? `UR  - ${paper.open_access_url}` : null,
    paper.abstract ? `AB  - ${paper.abstract}` : null,
    'ER  - ',
  ].filter(Boolean);
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const raw = r[h];
          const val = Array.isArray(raw) ? raw.join('; ') : String(raw ?? '');
          return val.includes(',') || val.includes('"') || val.includes('\n')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(','),
    ),
  ].join('\n');
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
}

export function downloadJson(filename: string, data: unknown) {
  downloadTextFile(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8;');
}

export function formatBp(pos: number | null | undefined): string {
  if (pos === null || pos === undefined || !Number.isFinite(pos)) return 'Not reported';
  return `${pos.toLocaleString()} bp`;
}

export function formatMb(pos: number | null | undefined): string {
  if (pos === null || pos === undefined || !Number.isFinite(pos)) return 'Not reported';
  return `${(pos / 1_000_000).toFixed(2)} Mb`;
}

export function toAPA(p: {
  title: string;
  authors?: string[];
  year?: number | null;
  journal?: string;
  doi?: string | null;
}): string {
  const authors =
    p.authors && p.authors.length > 0
      ? p.authors.length > 3
        ? `${p.authors[0]} et al.`
        : p.authors.join(', ')
      : 'Unknown Author';
  const year = p.year ? `(${p.year})` : '(n.d.)';
  const cleanTitle = p.title.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const doiPart = p.doi ? ` https://doi.org/${p.doi}` : '';
  return `${authors} ${year}. ${cleanTitle}. ${p.journal || 'Unknown Journal'}.${doiPart}`;
}

const GENE_REGEX = /\b(Glyma\.\d{2}G\d{6}(?:\.\d+)?|Gm[A-Z]{2,}[A-Za-z0-9-]*|Rhg[1-4]|Dt[12]|E[1-4]\b|Sg-\d+|Wp\b)\b/g;

export function extractGeneMentions(title: string, abstract?: string | null): string[] {
  const clean = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const text = `${clean(title)} ${abstract ? clean(abstract) : ''}`;
  const matches = text.match(GENE_REGEX) || [];
  return Array.from(new Set(matches)).slice(0, 10);
}
