import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  HelpCircle,
  Link2,
  Search,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ExtractedLocusReview, GWASRecord, QTLRecord } from '../types';
import chrData from '../data/chromosomes.json';
import {
  externalGeneUrl,
  formatMb,
  formatPValue,
  GENETICS_GLOSSARY,
  interpretLod,
  interpretNegLogP,
  interpretPve,
  interpretSpan,
  phytozomeJBrowseUrl,
  toneBarClass,
  toneTextClass,
} from '../utils/genetics';

const SOYQTLDB_URL = 'https://lohanilab.github.io/soyQTLdb/';
const ALL_CHROMOSOMES = Array.from({ length: 20 }, (_, i) => `Gm${String(i + 1).padStart(2, '0')}`);
const CHR_LENGTHS: Record<string, number> = chrData.lengths;
const MAX_CHR_LEN = Math.max(...Object.values(CHR_LENGTHS));
const ROWS_PER_PAGE = 15;

interface QtlGwasSectionProps {
  qtls: QTLRecord[];
  gwasList: GWASRecord[];
  pendingLoci: ExtractedLocusReview[];
  onDownloadCsv: (filename: string, rows: Record<string, unknown>[]) => void;
}

const TOOL_LINKS = [
  { label: 'Meta-QTL (457)', path: 'data/metaqtl', desc: 'Consensus loci across studies' },
  { label: 'QTL Hotspots (49)', path: 'hotspots', desc: '1-Mb permutation-tested clusters' },
  { label: 'Manhattan Plot', path: 'manhattan', desc: 'Interactive 8,987-locus GWAS view' },
  { label: 'Expression Atlas', path: 'expression', desc: '29-tissue Wm82.a4 expression' },
  { label: 'Cloned Genes (269)', path: 'data/cloned-genes', desc: 'Functionally validated genes' },
  { label: 'Assembly Converter', path: 'convert', desc: 'Wm82.a1 / a2 / a4 / ZH13 liftover' },
];

function HeaderTooltip({ label, tip }: { label: string; tip: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span>{label}</span>
      <span
        title={tip}
        className="text-[var(--text-muted)] cursor-help hover:text-[var(--botanical)]"
        aria-label={tip}
      >
        <HelpCircle className="h-3 w-3" />
      </span>
    </span>
  );
}

function YearNote({ year }: { year?: number | null }) {
  if (!year) return <span className="text-[10.5px] text-[var(--text-muted)]">Year n.r.</span>;
  if (year >= 2026) {
    return (
      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--forest)] dark:text-[#8fd9ac]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--botanical)]" />
        {year} · Latest
      </span>
    );
  }
  return <span className="text-[10.5px] text-[var(--text-muted)]">{year}</span>;
}

export function MetricCell({
  valueText,
  subText,
  visual,
  thresholdPct,
}: {
  valueText: string;
  subText?: string;
  visual: { label: string; pct: number; tone: 'forest' | 'emerald' | 'ochre' | 'amber' | 'muted' } | null;
  thresholdPct?: number;
}) {
  if (!visual) {
    return <span className="font-mono text-[11px] text-[var(--text-muted)]">Not reported</span>;
  }
  return (
    <div className="min-w-[108px] space-y-1">
      <div className="flex items-baseline justify-between gap-1.5">
        <span className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">{valueText}</span>
        {subText && <span className="font-mono text-[9.5px] text-[var(--text-muted)]">{subText}</span>}
      </div>
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-[var(--border)]/70">
        <div
          className={`h-full rounded-full transition-all ${toneBarClass(visual.tone)}`}
          style={{ width: `${Math.max(8, Math.min(100, visual.pct))}%` }}
        />
        {thresholdPct !== undefined && (
          <div
            className="absolute inset-y-0 w-[1.5px] bg-[var(--panel-bg)]"
            style={{ left: `${thresholdPct}%` }}
            title="Typical significance threshold"
          />
        )}
      </div>
      <div className={`text-[10px] leading-tight ${toneTextClass(visual.tone)}`}>{visual.label}</div>
    </div>
  );
}

function readInitialQtlParams() {
  try {
    const sp = new URLSearchParams(window.location.search);
    const t = sp.get('cat');
    return {
      catTab: (t === 'gwas' ? 'gwas' : t === 'spotcheck' ? 'spotcheck' : 'qtl') as 'qtl' | 'gwas' | 'spotcheck',
      chr: sp.get('chr') || 'all',
      year: sp.get('year') || 'all',
      q: sp.get('q') || '',
    };
  } catch {
    return { catTab: 'qtl' as const, chr: 'all', year: 'all', q: '' };
  }
}

export function QtlGwasSection({ qtls, gwasList, pendingLoci, onDownloadCsv }: QtlGwasSectionProps) {
  const init = useMemo(() => readInitialQtlParams(), []);
  const [catTab, setCatTab] = useState<'qtl' | 'gwas' | 'spotcheck'>(init.catTab);
  const [query, setQuery] = useState(init.q);
  const [selectedChr, setSelectedChr] = useState(init.chr);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedYear, setSelectedYear] = useState(init.year);
  const [minScore, setMinScore] = useState('');
  const [page, setPage] = useState(1);
  const [genomeChr, setGenomeChr] = useState(init.chr !== 'all' ? init.chr : 'Gm19');
  const [activeQtl, setActiveQtl] = useState<QTLRecord | null>(null);
  const [activeGwas, setActiveGwas] = useState<GWASRecord | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // Sync filter state to URL for shareable links (inspired by SoybeanQTLdb)
  useEffect(() => {
    try {
      const sp = new URLSearchParams();
      sp.set('view', 'soyqtldb');
      if (catTab !== 'qtl') sp.set('cat', catTab);
      if (selectedChr !== 'all') sp.set('chr', selectedChr);
      if (selectedYear !== 'all') sp.set('year', selectedYear);
      if (query.trim()) sp.set('q', query.trim());
      window.history.replaceState({}, '', `${window.location.pathname}?${sp.toString()}`);
    } catch {
      // ignore history errors
    }
  }, [catTab, selectedChr, selectedYear, query]);

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const years = useMemo(
    () =>
      Array.from(
        new Set([
          ...qtls.map((q) => q.year).filter((y): y is number => y !== null && y !== undefined),
          ...gwasList.map((g) => g.year).filter((y): y is number => y !== null && y !== undefined),
        ]),
      ).sort((a, b) => b - a),
    [qtls, gwasList],
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set([...qtls.map((q) => q.trait_category), ...gwasList.map((g) => g.trait_category)]),
      ).sort(),
    [qtls, gwasList],
  );

  const uniqueStudies = useMemo(
    () => new Set([...qtls.map((q) => q.doi), ...gwasList.map((g) => g.doi)]).size,
    [qtls, gwasList],
  );

  const filteredQtls = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minScore ? parseFloat(minScore) : null;
    return qtls.filter((r) => {
      if (selectedChr !== 'all' && r.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && r.trait_category !== selectedCategory) return false;
      if (selectedYear !== 'all' && String(r.year) !== selectedYear) return false;
      if (min !== null && !Number.isNaN(min) && (r.lod_score ?? -1) < min) return false;
      if (!q) return true;
      return (
        r.qtl_id.toLowerCase().includes(q) ||
        (r.qtl_name ?? '').toLowerCase().includes(q) ||
        r.trait.toLowerCase().includes(q) ||
        r.trait_category.toLowerCase().includes(q) ||
        r.chromosome.toLowerCase().includes(q) ||
        r.flanking_markers.toLowerCase().includes(q) ||
        (r.candidate_gene ?? '').toLowerCase().includes(q) ||
        (r.reference ?? '').toLowerCase().includes(q) ||
        r.doi.toLowerCase().includes(q)
      );
    });
  }, [qtls, query, selectedChr, selectedCategory, selectedYear, minScore]);

  const filteredGwas = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minScore ? parseFloat(minScore) : null;
    return gwasList.filter((r) => {
      if (selectedChr !== 'all' && r.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && r.trait_category !== selectedCategory) return false;
      if (selectedYear !== 'all' && String(r.year) !== selectedYear) return false;
      if (min !== null && !Number.isNaN(min) && (r.minus_log10_p ?? -1) < min) return false;
      if (!q) return true;
      return (
        r.gwas_id.toLowerCase().includes(q) ||
        r.snp_id.toLowerCase().includes(q) ||
        r.trait.toLowerCase().includes(q) ||
        r.trait_category.toLowerCase().includes(q) ||
        r.chromosome.toLowerCase().includes(q) ||
        (r.candidate_genes ?? '').toLowerCase().includes(q) ||
        (r.reference ?? '').toLowerCase().includes(q) ||
        r.doi.toLowerCase().includes(q)
      );
    });
  }, [gwasList, query, selectedChr, selectedCategory, selectedYear, minScore]);

  const activeRows = catTab === 'qtl' ? filteredQtls : filteredGwas;
  const totalPages = Math.max(1, Math.ceil(activeRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageQtls = filteredQtls.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE);
  const pageGwas = filteredGwas.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE);

  const hasFilters =
    query !== '' || selectedChr !== 'all' || selectedCategory !== 'all' || selectedYear !== 'all' || minScore !== '';

  const genomeQtls = useMemo(() => qtls.filter((q) => q.chromosome === genomeChr), [qtls, genomeChr]);
  const genomeGwas = useMemo(() => gwasList.filter((g) => g.chromosome === genomeChr), [gwasList, genomeChr]);
  const genomeLen = CHR_LENGTHS[genomeChr] ?? 50_000_000;

  return (
    <div className="space-y-4">
      <section className="panel-card overflow-hidden rounded-2xl">
        <div className="botanical-bg px-5 pt-6 pb-5 sm:px-7">
          <div className="grid items-center gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Part 2 · Recent 2024–2026 Verified Preview (Wm82.a4)
              </p>
              <h2 className="font-serif-heading mt-1 text-3xl font-bold text-[var(--text-primary)]">
                QTL &amp; GWAS Catalogue
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                A Crossref-verified <strong>2024–2026</strong> preview synced read-only from Lohani Lab&apos;s{' '}
                <a
                  href={SOYQTLDB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[var(--botanical)] underline"
                >
                  SoybeanQTLdb v1.0 ↗
                </a>{' '}
                across all 20 chromosomes. Click any row for full coordinates, parents, placement method, and source evidence.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div
                className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] backdrop-blur-md sm:grid-cols-4 sm:divide-y-0"
                style={{ backgroundColor: 'var(--stat-glass)' }}
              >
                <div className="px-2 py-2.5 text-center">
                  <div className="font-serif-heading text-xl font-bold text-[var(--forest)]">{qtls.length}</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">QTL (2024–26)</div>
                </div>
                <div className="px-2 py-2.5 text-center">
                  <div className="font-serif-heading text-xl font-bold text-[var(--forest)]">{gwasList.length}</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">GWAS (2024–26)</div>
                </div>
                <div className="px-2 py-2.5 text-center">
                  <div className="font-serif-heading text-xl font-bold text-[var(--forest)]">20/20</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">Chromosomes</div>
                </div>
                <div className="px-2 py-2.5 text-center">
                  <div className="font-serif-heading text-xl font-bold text-[var(--forest)]">{uniqueStudies}</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">Verified DOIs</div>
                </div>
              </div>
            </div>
          </div>

          {/* CLEAN FILTER BAR */}
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 p-3">
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search trait, ID, marker, gene, reference, or DOI..."
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by Year"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <option value="all">Year: All ({years[years.length - 1]}–{years[0]})</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y === 2026 ? `${y} (Latest)` : y}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Trait Category"
              className="max-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <option value="all">All Trait Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="number"
              step="0.5"
              value={minScore}
              onChange={(e) => {
                setMinScore(e.target.value);
                setPage(1);
              }}
              placeholder={catTab === 'qtl' ? 'Min LOD' : 'Min -log₁₀(p)'}
              className="w-28 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />

            <button
              type="button"
              onClick={copyShareLink}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
              title="Copy shareable link to current filter"
            >
              {copiedShare ? <Check className="h-3.5 w-3.5 text-[var(--botanical)]" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedShare ? 'Copied' : 'Share'}
            </button>

            <button
              type="button"
              onClick={() =>
                catTab === 'qtl'
                  ? onDownloadCsv('soybean_verified_qtl_2024_2026.csv', filteredQtls as unknown as Record<string, unknown>[])
                  : onDownloadCsv('soybean_verified_gwas_2024_2026.csv', filteredGwas as unknown as Record<string, unknown>[])
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--forest)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedChr('all');
                  setSelectedCategory('all');
                  setSelectedYear('all');
                  setMinScore('');
                  setPage(1);
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* CHROMOSOME PILLS */}
          <div className="mt-3 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => {
                setSelectedChr('all');
                setPage(1);
              }}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer ${
                selectedChr === 'all'
                  ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
              }`}
            >
              All Chrs
            </button>
            {ALL_CHROMOSOMES.map((chr) => {
              const count =
                catTab === 'qtl'
                  ? qtls.filter((q) => q.chromosome === chr).length
                  : gwasList.filter((g) => g.chromosome === chr).length;
              const active = selectedChr === chr;
              return (
                <button
                  key={chr}
                  type="button"
                  onClick={() => {
                    setSelectedChr(active ? 'all' : chr);
                    setGenomeChr(chr);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium cursor-pointer ${
                    active
                      ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)]'
                  }`}
                >
                  <span>{chr}</span>
                  <span className={`font-mono text-[9.5px] ${active ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* SUB-TABS */}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => {
                  setCatTab('qtl');
                  setMinScore('');
                  setPage(1);
                }}
                className={`rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                  catTab === 'qtl'
                    ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                }`}
              >
                QTL Linkage ({filteredQtls.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCatTab('gwas');
                  setMinScore('');
                  setPage(1);
                }}
                className={`rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                  catTab === 'gwas'
                    ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                }`}
              >
                GWAS Associations ({filteredGwas.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCatTab('spotcheck');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                  catTab === 'spotcheck'
                    ? 'border-[#8a6a28] bg-[#8a6a28] text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[#695620] dark:text-[#d6be78]'
                }`}
                title="Newly extracted 2025-2026 loci from our Open-Access papers awaiting Dr. Lohani's spot-check"
              >
                <span className={`h-2 w-2 rounded-full ${catTab === 'spotcheck' ? 'bg-white' : 'bg-[#b07a12]'}`} />
                Pending Spot-Check ({pendingLoci.length})
              </button>
            </div>
            <p
              className="mb-1.5 rounded-full border border-[var(--border)] px-3 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] backdrop-blur-sm"
              style={{ backgroundColor: 'var(--stat-glass)' }}
            >
              Shaded bars are conventional reading guides — missing values show <em>Not reported</em>.
            </p>
          </div>
        </div>

        {/* CLEAN EDITORIAL TABLE (NATURAL BOTANICAL TONES) */}
        <div className="px-5 pb-4 sm:px-7">
          {catTab === 'spotcheck' && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-b-xl rounded-tr-xl border border-[#d6c7a0] bg-[#fbf7ec] p-4 text-xs dark:border-[#5c4e2a] dark:bg-[#241f12]">
              <div className="max-w-3xl space-y-1">
                <p className="font-bold text-[#5e4710] dark:text-[#e6cf8b]">
                  Hybrid Curation Queue — New 2025–2026 Open-Access Loci (Not Yet in SoybeanQTLdb)
                </p>
                <p className="leading-relaxed text-[#6b5521] dark:text-[#d6c38d]">
                  Extracted deterministically from NCBI PMC full-text XML tables. Download the clean CSV below (with blank <em>Maam_Decision</em> and <em>Maam_Corrections</em> columns) to review or edit in Excel, then return it to publish verified rows.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onDownloadCsv('new_2025_2026_loci_spot_check.csv', pendingLoci as unknown as Record<string, unknown>[])
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8a6a28] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6e531d] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download Spot-Check CSV ({pendingLoci.length})
              </button>
            </div>
          )}
          <div className="overflow-x-auto rounded-b-xl rounded-tr-xl border border-[var(--border)] bg-[var(--surface)]">
            {catTab === 'spotcheck' ? (
              <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                    <th className="px-3.5 py-2.5">Type &amp; Year</th>
                    <th className="px-3.5 py-2.5">Trait &amp; Locus ID</th>
                    <th className="px-3.5 py-2.5">Chr &amp; Interval (bp)</th>
                    <th className="px-3.5 py-2.5">Published Position / Build</th>
                    <th className="px-3.5 py-2.5">LOD / -log₁₀(p) / PVE</th>
                    <th className="px-3.5 py-2.5">Source Table Location</th>
                    <th className="px-3.5 py-2.5">Paper &amp; DOI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pendingLoci.map((r, i) => (
                    <tr key={`${r.Source_Table_Location}-${i}`} className="align-top hover:bg-[var(--table-hover)]">
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--forest)] dark:text-[#8fd9ac]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#b07a12]" />
                          {r.Type}
                        </span>
                        <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">{r.Year ?? '—'}</div>
                      </td>
                      <td className="px-3.5 py-3 max-w-[200px]">
                        <div className="font-medium text-[var(--text-primary)]">{r.Trait}</div>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">{r.QTL_or_SNP_ID}</div>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-[11px]">
                        <div className="font-semibold text-[var(--text-primary)]">{r.Chromosome}</div>
                        <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                          {r.Start_bp !== '' && r.End_bp !== ''
                            ? `${Number(r.Start_bp).toLocaleString()}–${Number(r.End_bp).toLocaleString()}`
                            : 'See published'}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-[11px]">
                        <div className="font-mono text-[var(--text-primary)]">{r.Published_Position}</div>
                        <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">Build: {r.Genome_Build}</div>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] whitespace-nowrap">
                        {r.LOD !== '' && <div>LOD: <strong>{r.LOD}</strong></div>}
                        {r.Minus_Log10_P !== '' && <div>-log₁₀p: <strong>{r.Minus_Log10_P}</strong> ({r.P_Value})</div>}
                        {r.PVE_Percent !== '' && <div className="text-[var(--text-secondary)]">PVE: {r.PVE_Percent}%</div>}
                        {r.LOD === '' && r.Minus_Log10_P === '' && r.PVE_Percent === '' && (
                          <span className="text-[var(--text-muted)]">Not reported</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[10.5px] text-[var(--text-secondary)] whitespace-nowrap">
                        {r.Source_Table_Location}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <a
                            href={r.Paper_Link}
                            target="_blank"
                            rel="noreferrer"
                            title={r.Paper_Title}
                            className="inline-flex w-fit items-center gap-1 text-[10.5px] font-semibold text-[var(--forest)] hover:underline dark:text-[#8fd9ac]"
                          >
                            Open Table (PMC) ↗
                          </a>
                          <a
                            href={`https://doi.org/${r.DOI}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-[var(--text-muted)] hover:underline"
                          >
                            DOI: {r.DOI} ↗
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : catTab === 'qtl' ? (
              <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                    <th className="px-3.5 py-2.5">ID &amp; Year</th>
                    <th className="px-3.5 py-2.5">Trait &amp; Category</th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="Chr & Interval" tip={GENETICS_GLOSSARY.interval} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="Markers" tip={GENETICS_GLOSSARY.marker} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="LOD Score" tip={GENETICS_GLOSSARY.lod} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="PVE / R² (%)" tip={GENETICS_GLOSSARY.pve} />
                    </th>
                    <th className="px-3.5 py-2.5">Source</th>
                    <th className="px-3.5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pageQtls.map((q) => {
                    const spanInfo = interpretSpan(q.start_pos, q.end_pos);
                    const lodVis = interpretLod(q.lod_score);
                    const pveVis = interpretPve(q.r2_percent);
                    return (
                      <tr
                        key={q.qtl_id}
                        onClick={() => setActiveQtl(q)}
                        className="cursor-pointer align-top transition-colors hover:bg-[var(--table-hover)]"
                      >
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">{q.qtl_id}</div>
                          <div className="mt-0.5">
                            <YearNote year={q.year} />
                          </div>
                        </td>
                        <td className="px-3.5 py-3 max-w-[240px]">
                          <div className="font-medium leading-snug text-[var(--text-primary)]">{q.trait}</div>
                          <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                            {q.trait_category}
                            {q.qtl_name && q.qtl_name !== q.qtl_id && (
                              <span className="font-mono"> · {q.qtl_name}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-mono text-[11.5px] font-medium text-[var(--text-primary)]">
                            {q.chromosome} ·{' '}
                            {q.start_pos !== null && q.end_pos !== null
                              ? `${formatMb(q.start_pos)}–${formatMb(q.end_pos)} Mb`
                              : 'Not reported'}
                          </div>
                          {spanInfo && (
                            <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                              {spanInfo.sizeText} · {spanInfo.label}
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-3 max-w-[170px]">
                          <div className="truncate font-mono text-[11px] text-[var(--text-primary)]" title={q.flanking_markers}>
                            {q.flanking_markers}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[var(--text-muted)]" title={GENETICS_GLOSSARY.placement}>
                            {q.placement || 'Wm82.a4'}
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <MetricCell
                            valueText={q.lod_score !== null ? q.lod_score.toFixed(2) : '—'}
                            visual={lodVis}
                            thresholdPct={38}
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <MetricCell
                            valueText={q.r2_percent !== null ? `${q.r2_percent.toFixed(1)}%` : '—'}
                            visual={pveVis}
                            thresholdPct={46}
                          />
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <a
                            href={`https://doi.org/${q.doi}`}
                            target="_blank"
                            rel="noreferrer"
                            title={q.crossref_title || q.reference || q.doi}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--forest)] hover:border-[var(--botanical)] hover:underline dark:text-[#8fd9ac]"
                          >
                            <Link2 className="h-3 w-3" /> DOI ↗
                          </a>
                          <div className="mt-0.5 text-[9.5px] text-[var(--text-muted)]">Crossref verified</div>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveQtl(q);
                            }}
                            className="rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-primary)] hover:border-[var(--forest)] cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {pageQtls.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-sm text-[var(--text-muted)]">
                        No QTL records match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                    <th className="px-3.5 py-2.5">ID &amp; Year</th>
                    <th className="px-3.5 py-2.5">Trait &amp; Category</th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="Chr & Position" tip={GENETICS_GLOSSARY.interval} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="Lead SNP / Gene" tip={GENETICS_GLOSSARY.candidate_gene} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="-log₁₀(p)" tip={GENETICS_GLOSSARY.neglog10p} />
                    </th>
                    <th className="px-3.5 py-2.5">
                      <HeaderTooltip label="PVE / R² (%)" tip={GENETICS_GLOSSARY.pve} />
                    </th>
                    <th className="px-3.5 py-2.5">Source</th>
                    <th className="px-3.5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pageGwas.map((g) => {
                    const spanInfo = interpretSpan(g.position, g.end_pos ?? g.position);
                    const lpVis = interpretNegLogP(g.minus_log10_p);
                    const pveVis = interpretPve(g.r2_percent);
                    const geneHref = g.candidate_genes ? externalGeneUrl(g.candidate_genes) : null;
                    return (
                      <tr
                        key={g.gwas_id}
                        onClick={() => setActiveGwas(g)}
                        className="cursor-pointer align-top transition-colors hover:bg-[var(--table-hover)]"
                      >
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">{g.gwas_id}</div>
                          <div className="mt-0.5">
                            <YearNote year={g.year} />
                          </div>
                        </td>
                        <td className="px-3.5 py-3 max-w-[240px]">
                          <div className="font-medium leading-snug text-[var(--text-primary)]">{g.trait}</div>
                          <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">{g.trait_category}</div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-mono text-[11.5px] font-medium text-[var(--text-primary)]">
                            {g.chromosome} · {g.position !== null ? `${formatMb(g.position)} Mb` : 'Not reported'}
                          </div>
                          {spanInfo && (
                            <div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                              {spanInfo.label} · Wm82.a4
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-3 max-w-[180px]" onClick={(e) => e.stopPropagation()}>
                          <div className="truncate font-mono text-[11px] text-[var(--text-primary)]" title={g.snp_id}>
                            {g.snp_id}
                          </div>
                          <div className="mt-0.5 text-[10px]">
                            {g.candidate_genes ? (
                              geneHref ? (
                                <a
                                  href={geneHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono font-medium text-[var(--botanical)] hover:underline"
                                >
                                  {g.candidate_genes} ↗
                                </a>
                              ) : (
                                <span className="text-[var(--text-secondary)]">{g.candidate_genes}</span>
                              )
                            ) : (
                              <span className="italic text-[var(--text-muted)]">Gene not reported</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <MetricCell
                            valueText={g.minus_log10_p !== null ? g.minus_log10_p.toFixed(2) : '—'}
                            subText={g.p_value !== null ? `p=${formatPValue(g.p_value)}` : undefined}
                            visual={lpVis}
                            thresholdPct={68}
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <MetricCell
                            valueText={
                              g.r2_percent !== null && g.r2_percent !== undefined ? `${g.r2_percent.toFixed(1)}%` : '—'
                            }
                            visual={pveVis}
                            thresholdPct={46}
                          />
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <a
                            href={`https://doi.org/${g.doi}`}
                            target="_blank"
                            rel="noreferrer"
                            title={g.crossref_title || g.reference || g.doi}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--forest)] hover:border-[var(--botanical)] hover:underline dark:text-[#8fd9ac]"
                          >
                            <Link2 className="h-3 w-3" /> DOI ↗
                          </a>
                          <div className="mt-0.5 text-[9.5px] text-[var(--text-muted)]">Crossref verified</div>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveGwas(g);
                            }}
                            className="rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-primary)] hover:border-[var(--forest)] cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {pageGwas.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-sm text-[var(--text-muted)]">
                        No GWAS records match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {catTab === 'spotcheck' ? (
            <div className="mt-3 text-xs text-[var(--text-secondary)]">
              Showing all {pendingLoci.length} newly extracted loci awaiting spot-check
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <p>
                {activeRows.length === 0
                  ? 'Showing 0 records'
                  : `Showing ${(safePage - 1) * ROWS_PER_PAGE + 1}–${Math.min(
                      safePage * ROWS_PER_PAGE,
                      activeRows.length,
                    )} of ${activeRows.length} verified ${catTab.toUpperCase()} loci`}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono text-[11px]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="mt-3 grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-[10.5px] sm:grid-cols-3">
            <div>
              <strong className="text-[var(--text-primary)]">LOD Strength (QTL):</strong>{' '}
              <span className="text-[var(--text-secondary)]">notch at LOD 3.0 · ≥5.0 Strong · ≥10 Very strong</span>
            </div>
            <div>
              <strong className="text-[var(--text-primary)]">PVE / R² Effect Size:</strong>{' '}
              <span className="text-[var(--text-secondary)]">notch at 10% · ≥20% Major · 5–9.9% Moderate</span>
            </div>
            <div>
              <strong className="text-[var(--text-primary)]">-log₁₀(p) (GWAS):</strong>{' '}
              <span className="text-[var(--text-secondary)]">notch at 7.3 (p≤5×10⁻⁸ genome-wide) · ≥5 Suggestive</span>
            </div>
          </div>
        </div>
      </section>

      {/* PROPORTIONAL SOYBEAN GENOME EXPLORER (Wm82.a4) */}
      <section className="panel-card botanical-bg rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Soybean Genome Explorer (Wm82.a4 · Proportional Scale)
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Bar heights reflect true <em>Glycine max</em> Wm82.a4 chromosome lengths (Mb) from <em>SoybeanQTLdb v1.0</em>.
            </p>
          </div>
          <div
            className="flex items-center gap-3 rounded-full border border-[var(--border)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] backdrop-blur-sm"
            style={{ backgroundColor: 'var(--stat-glass)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2e7d4f]" /> QTL (2024–26)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#8a6a28]" /> GWAS (2024–26)
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-12">
          <div className="grid grid-cols-10 items-end gap-1.5 md:col-span-8">
            {ALL_CHROMOSOMES.map((chr) => {
              const len = CHR_LENGTHS[chr] ?? 50_000_000;
              const barHeightPx = Math.round((len / MAX_CHR_LEN) * 96);
              const cQtl = qtls.filter((q) => q.chromosome === chr);
              const cGwas = gwasList.filter((g) => g.chromosome === chr);
              const active = genomeChr === chr;
              return (
                <button
                  key={chr}
                  type="button"
                  onClick={() => setGenomeChr(chr)}
                  className="group flex flex-col items-center cursor-pointer"
                  title={`${chr} (${(len / 1e6).toFixed(1)} Mb): ${cQtl.length} QTL · ${cGwas.length} GWAS`}
                >
                  <div
                    style={{ height: `${barHeightPx}px` }}
                    className={`relative w-4 overflow-hidden rounded-full border transition-all ${
                      active
                        ? 'border-[var(--forest)] ring-2 ring-[var(--botanical)]/45 bg-[#d5e8d0]'
                        : 'border-[#9db897] bg-[#e5efe1] group-hover:border-[var(--botanical)]'
                    }`}
                  >
                    {cQtl.map((q) => {
                      if (q.start_pos === null || q.end_pos === null) return null;
                      const top = (q.start_pos / len) * 100;
                      const height = Math.max(((q.end_pos - q.start_pos) / len) * 100, 6);
                      return (
                        <div
                          key={q.qtl_id}
                          className="absolute inset-x-0 bg-[#2e7d4f]/85"
                          style={{ top: `${Math.min(93, top)}%`, height: `${height}%` }}
                        />
                      );
                    })}
                    {cGwas.map((g) =>
                      g.position !== null ? (
                        <div
                          key={g.gwas_id}
                          className="absolute inset-x-0 h-[3px] bg-[#8a6a28]"
                          style={{ top: `${Math.min(95, (g.position / len) * 100)}%` }}
                        />
                      ) : null,
                    )}
                  </div>
                  <span
                    className={`mt-1 text-[9.5px] font-semibold ${
                      active ? 'text-[var(--forest)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {chr}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="md:col-span-4">
            <div
              className="flex h-full flex-col justify-between rounded-xl border border-[var(--border)] p-4 text-xs backdrop-blur-md"
              style={{ backgroundColor: 'var(--stat-glass)' }}
            >
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <h4 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">{genomeChr}</h4>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {(genomeLen / 1e6).toFixed(2)} Mb
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  <strong>{genomeQtls.length}</strong> QTL · <strong>{genomeGwas.length}</strong> GWAS in 2024–2026 preview
                </p>
                <div className="pt-1 text-[11px] text-[var(--text-secondary)]">
                  Sample traits:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {Array.from(new Set([...genomeQtls.map((x) => x.trait), ...genomeGwas.map((x) => x.trait)]))
                      .slice(0, 3)
                      .join(', ') || 'Not reported'}
                  </strong>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChr(genomeChr);
                    setPage(1);
                  }}
                  className="w-full rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                >
                  Filter Table to {genomeChr} →
                </button>
                <a
                  href={`${SOYQTLDB_URL}map?chr=${genomeChr}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)]"
                >
                  Explore {genomeChr} on SoybeanQTLdb <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPECIALIZED TOOLS HUB */}
      <section className="panel-card rounded-2xl p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
              More Genome Tools on SoybeanQTLdb v1.0
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Open specialized analysis modules directly on Dr. Lohani Lab&apos;s live platform (16,661 loci).
            </p>
          </div>
          <a
            href={SOYQTLDB_URL}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[var(--botanical)] hover:underline"
          >
            Open Full Platform ↗
          </a>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_LINKS.map((t) => (
            <a
              key={t.path}
              href={`${SOYQTLDB_URL}${t.path}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 transition-colors hover:border-[var(--botanical)] hover:bg-[var(--surface-soft)]"
            >
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">{t.label}</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">{t.desc}</div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--botanical)]" />
            </a>
          ))}
        </div>
      </section>

      {/* QTL DETAILS & PROVENANCE MODAL */}
      {activeQtl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setActiveQtl(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`QTL details for ${activeQtl.qtl_id}`}
            className="panel-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveQtl(null)}
              className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
              aria-label="Close QTL details"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold text-[var(--forest)]">{activeQtl.qtl_id}</span>
              <YearNote year={activeQtl.year} />
              <span className="text-[11px] text-[var(--text-muted)]">· {activeQtl.trait_category}</span>
            </div>
            <h3 className="font-serif-heading mt-2 text-xl font-bold text-[var(--text-primary)]">
              {activeQtl.trait}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{activeQtl.reference}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">LOD Score</p>
                <MetricCell
                  valueText={activeQtl.lod_score !== null ? activeQtl.lod_score.toFixed(2) : '—'}
                  visual={interpretLod(activeQtl.lod_score)}
                  thresholdPct={38}
                />
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">PVE / R² (%)</p>
                <MetricCell
                  valueText={activeQtl.r2_percent !== null ? `${activeQtl.r2_percent.toFixed(1)}%` : '—'}
                  visual={interpretPve(activeQtl.r2_percent)}
                  thresholdPct={46}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs sm:grid-cols-2">
              <DetailRow label="Wm82.a4 Interval" value={activeQtl.start_pos !== null && activeQtl.end_pos !== null ? `${activeQtl.chromosome}:${activeQtl.start_pos.toLocaleString()}–${activeQtl.end_pos.toLocaleString()}` : 'Not reported'} mono />
              <DetailRow label="Published Position" value={activeQtl.published_position || 'Not reported'} mono />
              <DetailRow label="Placement Method" value={activeQtl.placement || 'Not reported'} />
              <DetailRow label="Flanking Markers" value={activeQtl.flanking_markers || 'Not reported'} mono />
              <DetailRow label="Cross / Parents" value={activeQtl.parents || 'Not reported'} />
              <DetailRow label="Population / Method" value={`${activeQtl.population || 'Not reported'} · ${activeQtl.method || 'QTL mapping'}`} />
              <DetailRow label="Environment" value={activeQtl.environment || 'Not reported'} />
              <DetailRow label="Source" value={activeQtl.source_file || activeQtl.source_database || 'SoybeanQTLdb v1.0'} />
            </div>

            {activeQtl.crossref_title && (
              <p className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <strong className="text-[var(--forest)]">Crossref Verified</strong> — Matched title: <em>{activeQtl.crossref_title}</em>
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
              <a
                href={`https://doi.org/${activeQtl.doi}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[var(--forest)] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Open Paper DOI ↗
              </a>
              {phytozomeJBrowseUrl(activeQtl.chromosome, activeQtl.start_pos, activeQtl.end_pos) && (
                <a
                  href={phytozomeJBrowseUrl(activeQtl.chromosome, activeQtl.start_pos, activeQtl.end_pos)!}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  Open in Phytozome JBrowse ↗
                </a>
              )}
              <a
                href={`${SOYQTLDB_URL}search?study=${encodeURIComponent(activeQtl.doi)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--botanical)]"
              >
                All Loci from Study on soyQTLdb ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* GWAS DETAILS & PROVENANCE MODAL */}
      {activeGwas && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setActiveGwas(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`GWAS details for ${activeGwas.gwas_id}`}
            className="panel-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveGwas(null)}
              className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
              aria-label="Close GWAS details"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold text-[var(--forest)]">{activeGwas.gwas_id}</span>
              <YearNote year={activeGwas.year} />
              <span className="text-[11px] text-[var(--text-muted)]">· {activeGwas.trait_category}</span>
            </div>
            <h3 className="font-serif-heading mt-2 text-xl font-bold text-[var(--text-primary)]">
              {activeGwas.trait}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{activeGwas.reference}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">-log₁₀(p)</p>
                <MetricCell
                  valueText={activeGwas.minus_log10_p !== null ? activeGwas.minus_log10_p.toFixed(2) : '—'}
                  subText={activeGwas.p_value !== null ? `p=${formatPValue(activeGwas.p_value)}` : undefined}
                  visual={interpretNegLogP(activeGwas.minus_log10_p)}
                  thresholdPct={68}
                />
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">PVE / R² (%)</p>
                <MetricCell
                  valueText={
                    activeGwas.r2_percent !== null && activeGwas.r2_percent !== undefined
                      ? `${activeGwas.r2_percent.toFixed(1)}%`
                      : '—'
                  }
                  visual={interpretPve(activeGwas.r2_percent)}
                  thresholdPct={46}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs sm:grid-cols-2">
              <DetailRow label="Wm82.a4 Position" value={activeGwas.position !== null ? `${activeGwas.chromosome}:${activeGwas.position.toLocaleString()}` : 'Not reported'} mono />
              <DetailRow label="Published Position" value={activeGwas.published_position || 'Not reported'} mono />
              <DetailRow label="SNP / Marker" value={activeGwas.snp_id || 'Not reported'} mono />
              <DetailRow label="Placement Method" value={activeGwas.placement || 'Not reported'} />
              <DetailRow label="Effect Size" value={activeGwas.effect_size !== null ? String(activeGwas.effect_size) : 'Not reported'} mono />
              <DetailRow label="MAF" value={activeGwas.maf !== null ? String(activeGwas.maf) : 'Not reported'} mono />
              <DetailRow label="Candidate Gene" value={activeGwas.candidate_genes || 'Not reported'} mono />
              <DetailRow label="Source" value={activeGwas.source_file || activeGwas.source_database || 'SoybeanQTLdb v1.0'} />
            </div>

            {activeGwas.crossref_title && (
              <p className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <strong className="text-[var(--forest)]">Crossref Verified</strong> — Matched title: <em>{activeGwas.crossref_title}</em>
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
              <a
                href={`https://doi.org/${activeGwas.doi}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[var(--forest)] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Open Paper DOI ↗
              </a>
              {phytozomeJBrowseUrl(activeGwas.chromosome, activeGwas.position, activeGwas.end_pos ?? activeGwas.position) && (
                <a
                  href={phytozomeJBrowseUrl(activeGwas.chromosome, activeGwas.position, activeGwas.end_pos ?? activeGwas.position)!}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  Open in Phytozome JBrowse ↗
                </a>
              )}
              <a
                href={`${SOYQTLDB_URL}search?study=${encodeURIComponent(activeGwas.doi)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--botanical)]"
              >
                All Loci from Study on soyQTLdb ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{label}</div>
      <div className={`mt-0.5 break-words text-[11.5px] text-[var(--text-primary)] ${mono ? 'font-mono' : ''}`}>
        {value}
      </div>
    </div>
  );
}
