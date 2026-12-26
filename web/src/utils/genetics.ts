// Single-source genetics glossary, smart external link helpers (adapted from
// lohanilab/soyQTLdb externalLinks.ts), and visual metric interpreters.

export const GENETICS_GLOSSARY = {
  lod: 'LOD (Logarithm of Odds): measures statistical strength of genetic linkage at a locus. Typical significance threshold is ≥ 3.0; ≥ 5.0 indicates strong linkage evidence.',
  pve: 'PVE / R² (%): Phenotypic Variance Explained — the share of trait variation attributable to this locus. Measures effect size, not significance (≥ 10–20% is commonly treated as major-effect).',
  neglog10p: '-log₁₀(p): negative base-10 log of the GWAS association p-value. Higher is stronger: 5.0 = p ≤ 1e-5 (suggestive), 7.3 = p ≤ 5e-8 (genome-wide threshold).',
  interval: 'Interval / Position (Wm82.a4): unified physical coordinate on the Williams 82 (Wm82.a4) reference genome. Original published coordinates are preserved inside Details.',
  placement: 'Placement Method: how the locus was placed onto Wm82.a4 (e.g., anchored by marker on a4, published directly on a4, or lifted over from Wm82.a2 / ZH13). Never forced.',
  chromosome: 'Chromosome (Gm01–Gm20): one of the 20 haploid soybean chromosomes (2n = 40).',
  candidate_gene: 'Candidate Gene: gene proposed by the source study (not necessarily functionally cloned). Model IDs (Glyma.XXGXXXXXX) open in Phytozome; short symbols search NCBI.',
  marker: 'Flanking / Lead Marker: SSR, SNP, or other molecular marker closest to or flanking the mapped locus.',
  soyqtldb_match: 'SoybeanQTLdb Cross-Match: exact normalized-DOI comparison against Lohani Lab SoybeanQTLdb v1.0 (1,888 publications). Highlights which 2026 papers are already indexed vs. newly discovered.',
  verified: 'Verified: publication exists in NCBI PubMed and its DOI matches Crossref metadata (title overlap ≥ 0.72), screened for Glycine max genetics relevance.',
  pending: 'Pending Cross-Check: held back from the public archive due to incomplete metadata, unverified DOI match, or borderline topic relevance. Awaiting supervisor sign-off.',
} as const;

export type GeneKind = 'model' | 'symbol' | 'text';

export function geneKind(value: string): GeneKind {
  const g = (value || '').trim().replace(/^\((?:HC|LC)\)\s*/i, '');
  if (/^Glyma\.?\d{2}G\d{6}/i.test(g)) return 'model';
  if (/^[A-Za-z][\w.-]{1,17}$/.test(g) && /\d|-/.test(g) && !/^\d/.test(g)) return 'symbol';
  return 'text';
}

export function externalGeneUrl(raw: string): string | null {
  const token = (raw || '').trim().split(/[;,/]/)[0].trim();
  const kind = geneKind(token);
  if (kind === 'model') {
    const clean = token.match(/Glyma\.?\d{2}G\d{6}/i)?.[0] || token;
    return `https://phytozome-next.jgi.doe.gov/report/gene/Gmax_Wm82_a4_v1/${encodeURIComponent(clean)}`;
  }
  if (kind === 'symbol') {
    return `https://www.ncbi.nlm.nih.gov/search/all/?term=${encodeURIComponent(`${token} Glycine max`)}`;
  }
  return null;
}

export function phytozomeJBrowseUrl(chr: string, start: number | null, end: number | null): string | null {
  if (!/^Gm(0[1-9]|1[0-9]|20)$/.test(chr) || start === null) return null;
  const lo = Math.max(1, start - 250_000);
  const hi = Math.max(lo + 500_000, (end ?? start) + 250_000);
  return `https://phytozome-next.jgi.doe.gov/jbrowse/index.html?data=${encodeURIComponent(
    'genomes/Gmax_Wm82_a4_v1',
  )}&loc=${encodeURIComponent(`${chr}:${lo}..${hi}`)}`;
}

export type MetricTone = 'forest' | 'emerald' | 'blue' | 'amber' | 'muted';

export interface MetricVisual {
  label: string;
  pct: number;
  tone: MetricTone;
}

export function interpretLod(lod: number | null): MetricVisual | null {
  if (lod === null || !Number.isFinite(lod)) return null;
  if (lod >= 10) return { label: 'Very strong', pct: 100, tone: 'forest' };
  if (lod >= 5) return { label: 'Strong', pct: Math.min(92, 58 + ((lod - 5) / 5) * 34), tone: 'forest' };
  if (lod >= 3) return { label: 'Significant', pct: 38 + ((lod - 3) / 2) * 20, tone: 'emerald' };
  if (lod >= 2.5) return { label: 'Suggestive', pct: 24 + ((lod - 2.5) / 0.5) * 14, tone: 'amber' };
  return { label: 'Low (<2.5)', pct: Math.max(10, (lod / 2.5) * 24), tone: 'muted' };
}

export function interpretPve(pve: number | null | undefined): MetricVisual | null {
  if (pve === null || pve === undefined || !Number.isFinite(pve)) return null;
  if (pve >= 20) return { label: 'Major effect', pct: Math.min(100, 68 + ((pve - 20) / 40) * 32), tone: 'forest' };
  if (pve >= 10) return { label: 'Mod–major', pct: 46 + ((pve - 10) / 10) * 22, tone: 'emerald' };
  if (pve >= 5) return { label: 'Moderate', pct: 26 + ((pve - 5) / 5) * 20, tone: 'amber' };
  return { label: 'Minor (<5%)', pct: Math.max(8, (pve / 5) * 26), tone: 'muted' };
}

export function interpretNegLogP(lp: number | null): MetricVisual | null {
  if (lp === null || !Number.isFinite(lp)) return null;
  if (lp >= 7.3) return { label: 'Genome-wide', pct: Math.min(100, 68 + ((lp - 7.3) / 12) * 32), tone: 'forest' };
  if (lp >= 5) return { label: 'Suggestive', pct: 44 + ((lp - 5) / 2.3) * 24, tone: 'blue' };
  if (lp >= 4) return { label: 'Moderate', pct: 28 + ((lp - 4) / 1) * 16, tone: 'amber' };
  return { label: 'Nominal', pct: Math.max(10, (lp / 4) * 28), tone: 'muted' };
}

export function interpretSpan(
  start: number | null,
  end: number | null,
): { label: string; sizeText: string; tone: MetricTone } | null {
  if (start === null) return null;
  const hi = end ?? start;
  const span = Math.max(0, hi - start);
  if (span === 0) {
    return { label: 'Point / SNP', sizeText: `${(start / 1e6).toFixed(2)} Mb`, tone: 'blue' };
  }
  if (span < 1_000_000) {
    return { label: 'Fine (<1 Mb)', sizeText: `${Math.round(span / 1000).toLocaleString()} kb`, tone: 'forest' };
  }
  if (span < 5_000_000) {
    return { label: 'Narrow', sizeText: `${(span / 1e6).toFixed(2)} Mb`, tone: 'emerald' };
  }
  if (span < 15_000_000) {
    return { label: 'Moderate', sizeText: `${(span / 1e6).toFixed(1)} Mb`, tone: 'amber' };
  }
  return { label: 'Broad (>15 Mb)', sizeText: `${(span / 1e6).toFixed(1)} Mb`, tone: 'muted' };
}

// Unified, calm botanical color ramp (forest -> botanical -> sage -> stone) so tables feel natural and editorial.
export function toneBarClass(tone: MetricTone): string {
  switch (tone) {
    case 'forest':
      return 'bg-[#17452B] dark:bg-[#5cc185]';
    case 'emerald':
      return 'bg-[#367550] dark:bg-[#49a36f]';
    case 'blue':
      return 'bg-[#3e6b73] dark:bg-[#6da0a9]';
    case 'amber':
      return 'bg-[#73947a] dark:bg-[#6c9274]';
    default:
      return 'bg-[#b3c2b5] dark:bg-[#4a6352]';
  }
}

export function toneTextClass(tone: MetricTone): string {
  switch (tone) {
    case 'forest':
      return 'text-[#17452B] dark:text-[#8fd9ac] font-semibold';
    case 'emerald':
      return 'text-[#2c6242] dark:text-[#7bc298] font-medium';
    case 'blue':
      return 'text-[#31585f] dark:text-[#89bcc5] font-medium';
    case 'amber':
      return 'text-[#526d59] dark:text-[#a2bda7]';
    default:
      return 'text-[var(--text-muted)]';
  }
}

export function tonePillClass(tone: MetricTone): string {
  switch (tone) {
    case 'forest':
      return 'bg-[#eaf2ea] text-[#17452B] border border-[#c3d6c4] dark:bg-[#1c3827] dark:text-[#9de0b5] dark:border-[#2e5940]';
    case 'emerald':
      return 'bg-[#f0f5ef] text-[#285a3b] border border-[#cfe0d0] dark:bg-[#193022] dark:text-[#86d2a3] dark:border-[#294d37]';
    case 'blue':
      return 'bg-[#edf3f4] text-[#2f545b] border border-[#c7d6d8] dark:bg-[#192f33] dark:text-[#96c4cc] dark:border-[#2c4e54]';
    case 'amber':
      return 'bg-[#f5f4ec] text-[#5c5a3e] border border-[#dddcc8] dark:bg-[#2a2d21] dark:text-[#cfccaa] dark:border-[#424634]';
    default:
      return 'bg-[var(--surface-soft)] text-[var(--text-muted)] border border-[var(--border)]';
  }
}

export function formatPValue(pv: number | null): string {
  if (pv === null || !Number.isFinite(pv)) return '—';
  if (pv < 0.001) return pv.toExponential(1);
  return pv.toPrecision(2);
}

export function formatMb(bp: number | null): string {
  if (bp === null || !Number.isFinite(bp)) return '—';
  return `${(bp / 1e6).toFixed(2)}`;
}
