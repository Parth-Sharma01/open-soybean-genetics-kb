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
