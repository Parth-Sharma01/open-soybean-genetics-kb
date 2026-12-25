import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BarChart2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Dna,
  GitBranch,
  Link2,
} from 'lucide-react';
import type { GWASRecord, LiteraturePaper, QTLRecord } from '../types';

const ALL_CHROMOSOMES = Array.from(
  { length: 20 },
  (_, i) => `Gm${String(i + 1).padStart(2, '0')}`,
);

interface HomeSectionProps {
  papers: LiteraturePaper[];
  qtls: QTLRecord[];
  gwasList: GWASRecord[];
  onOpenLiterature: (topic?: string) => void;
  onOpenCatalogue: (tab: 'qtl' | 'gwas', chr?: string) => void;
  onOpenAbout: () => void;
  onReadPaper: (paper: LiteraturePaper) => void;
}

const EDU_ITEMS = [
  {
    id: 'qtl',
    title: 'What is QTL Mapping?',
    summary:
      'QTL mapping links measurable trait variation (such as seed protein, oil, or yield) to chromosome intervals in a segregating cross.',
    detail:
      'By genotyping molecular markers across progeny lines (e.g., RIL or F2:3 populations), researchers compute LOD scores and R² to estimate linkage confidence and variance explained.',
  },
  {
    id: 'gwas',
    title: 'What is GWAS?',
    summary:
      'Genome-Wide Association Studies scan diverse soybean panels to detect statistical links between SNPs and observable traits.',
    detail:
      'Historical recombination in natural diversity panels provides finer mapping resolution. Results are typically shown as -log₁₀(p) values alongside minor allele frequency (MAF).',
  },
  {
    id: 'snps',
    title: 'What are SNPs?',
    summary:
      'Single Nucleotide Polymorphisms (SNPs) are single-letter DNA differences (A, T, C, or G) occurring at specific genomic positions.',
    detail:
      'In soybean, SNP IDs such as Gm20_31874512 combine the chromosome (Gm20) with the physical coordinate (31,874,512 bp) on a reference genome build like Wm82.a2.v1.',
  },
  {
    id: 'genes',
    title: 'What are Candidate Genes?',
    summary:
      'Candidate genes lie near a QTL interval or significant GWAS SNP and may plausibly influence the studied trait.',
    detail:
      'Listing a candidate gene (e.g., Glyma.15G049200 / GmSWEET10a) prioritizes it as a testable hypothesis; causal proof still requires experimental validation.',
  },
];

function shortAuthors(authors: string[]): string {
  if (!authors || authors.length === 0) return 'Not reported';
  const last = authors[0].split(/\s+/).pop() || authors[0];
  return authors.length > 1 ? `${last} et al.` : last;
}

export function HomeSection({
  papers,
  qtls,
  gwasList,
  onOpenLiterature,
  onOpenCatalogue,
  onOpenAbout,
  onReadPaper,
}: HomeSectionProps) {
  const [expandedEdu, setExpandedEdu] = useState<string | null>(null);

  const recentPapers = useMemo(
    () => [...papers].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).slice(0, 4),
    [papers],
  );

  const popularTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of papers) {
      for (const t of p.topics) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [papers]);

  const chrSummary = useMemo(() => {
    const map: Record<string, { qtl: number; gwas: number; genes: number }> = {};
    for (const c of ALL_CHROMOSOMES) map[c] = { qtl: 0, gwas: 0, genes: 0 };
    for (const q of qtls) if (map[q.chromosome]) map[q.chromosome].qtl += 1;
    for (const g of gwasList) {
      if (map[g.chromosome]) {
        map[g.chromosome].gwas += 1;
        if (g.candidate_genes) map[g.chromosome].genes += 1;
      }
    }
    return map;
  }, [qtls, gwasList]);

  const maxLogP = useMemo(
    () => Math.max(...gwasList.map((g) => g.minus_log10_p), 18),
    [gwasList],
  );

  return (
    <div className="space-y-5">
      {/* 1. HERO SECTION */}
      <section className="panel-card botanical-bg overflow-hidden rounded-2xl px-6 py-8 sm:px-9 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
              Glycine max · Open Scientific Knowledge Base
            </p>
            <h2 className="font-serif-heading mt-2.5 text-3xl font-bold leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-[2.65rem]">
              Open Soybean Genetics Knowledge Base
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Discover, explore and connect published research on <em>Glycine max</em> molecular biology, population genetics, genetic variation and genomic discoveries.
            </p>
            <p className="mt-2 max-w-xl text-xs font-medium text-[var(--text-muted)]">
              A centralized, searchable resource for soybean genetics literature, published QTLs and GWAS findings.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onOpenLiterature()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--forest)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--forest-hover)] cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                Browse Literature ({papers.length})
              </button>
              <button
                type="button"
                onClick={() => onOpenCatalogue('qtl', 'all')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] cursor-pointer"
              >
                <GitBranch className="h-4 w-4 text-[var(--botanical)]" />
                Explore QTL Catalogue ({qtls.length})
              </button>
              <button
                type="button"
                onClick={() => onOpenCatalogue('gwas', 'all')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] cursor-pointer"
              >
                <BarChart2 className="h-4 w-4 text-[var(--botanical)]" />
                Explore GWAS Catalogue ({gwasList.length})
              </button>
            </div>
          </div>

          {/* Right Scientific Visual Composition (Botanical + Chromosome/DNA Schematic + Stats) */}
          <div className="lg:col-span-5">
            <div
              className="rounded-xl border border-[var(--border)] p-4 backdrop-blur-md"
              style={{ backgroundColor: 'var(--stat-glass)' }}
            >
              <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Current Curated Coverage
                  </p>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Soybean Biology → Genomics
                  </p>
                </div>
                {/* Restrained SVG DNA + chromosome schematic */}
                <svg width="112" height="36" viewBox="0 0 112 36" fill="none" aria-hidden="true">
                  <path
                    d="M4 18 C16 4, 28 32, 40 18 C52 4, 64 32, 76 18"
                    stroke="#17452B"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M4 18 C16 32, 28 4, 40 18 C52 32, 64 4, 76 18"
                    stroke="#2E7D4F"
                    strokeWidth="1.6"
                    strokeDasharray="3 2"
                  />
                  <line x1="82" y1="18" x2="90" y2="18" stroke="#617767" strokeWidth="1" />
                  <rect x="93" y="4" width="6" height="28" rx="3" fill="#dceadd" stroke="#17452B" strokeWidth="1" />
                  <rect x="93" y="10" width="6" height="6" fill="#2E7D4F" />
                  <rect x="93" y="21" width="6" height="2.5" fill="#2b6cb0" />
                  <rect x="103" y="6" width="6" height="24" rx="3" fill="#dceadd" stroke="#17452B" strokeWidth="1" />
                  <rect x="103" y="14" width="6" height="5" fill="#2E7D4F" />
                </svg>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] sm:grid-cols-4 sm:divide-y-0">
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{papers.length}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Papers</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{qtls.length}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">QTLs</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{gwasList.length}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">GWAS Loci</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">20</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Chromosomes</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE THE KNOWLEDGE BASE (Literature emphasized) */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-5">
          <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
            Explore the Knowledge Base
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Access curated scientific literature and published genomic discoveries in soybean.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* A. Primary Emphasis: Literature Archive */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 lg:col-span-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--badge-text)]">
                  Primary Component
                </span>
                <span className="font-serif-heading text-lg font-bold text-[var(--forest)]">
                  {papers.length} papers
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--badge-bg)] text-[var(--forest)]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                  Literature Archive
                </h3>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Search published research on soybean molecular biology, genetics, population diversity and related scientific discoveries.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {popularTopics.slice(0, 4).map(([topic]) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onOpenLiterature(topic)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
                  >
                    {topic.length > 26 ? `${topic.slice(0, 26)}…` : topic}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenLiterature()}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--forest)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
            >
              Browse Literature
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* B. QTL Catalogue */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--badge-bg)] text-[var(--forest)]">
                  <GitBranch className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-semibold text-[var(--botanical)]">{qtls.length} records</span>
              </div>
              <h3 className="font-serif-heading mt-3 text-lg font-bold text-[var(--text-primary)]">
                QTL Catalogue
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                Explore published quantitative trait loci, associated traits, genomic intervals and mapping information.
              </p>
              {/* Mini chromosome interval schematic */}
              <div className="mt-4 space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2.5" aria-hidden="true">
                {qtls.slice(0, 3).map((q) => (
                  <div key={q.qtl_id} className="flex items-center gap-2 text-[10px]">
                    <span className="w-9 font-mono font-semibold text-[var(--text-secondary)]">{q.chromosome}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                      <div
                        className="h-full rounded-full bg-[var(--botanical)]"
                        style={{ width: `${Math.min(100, ((q.lod_score ?? 0) / 20) * 100)}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-[var(--text-muted)]">{q.lod_score}</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenCatalogue('qtl', 'all')}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--panel-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
            >
              Explore QTL
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* C. GWAS Catalogue */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--badge-bg)] text-[var(--forest)]">
                  <BarChart2 className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-semibold text-[var(--botanical)]">{gwasList.length} loci</span>
              </div>
              <h3 className="font-serif-heading mt-3 text-lg font-bold text-[var(--text-primary)]">
                GWAS Catalogue
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                Discover published genome-wide association findings, SNP-trait associations and reported candidate genes.
              </p>
              {/* Mini real Manhattan-style bar preview from actual GWAS -log10(p) values */}
              <div className="mt-4 flex h-16 items-end gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 pt-2.5 pb-1.5" aria-hidden="true">
                {gwasList.map((g) => (
                  <div
                    key={g.gwas_id}
                    className="flex-1 rounded-t-xs bg-[#2b6cb0]/80"
                    style={{ height: `${Math.max(18, (g.minus_log10_p / maxLogP) * 100)}%` }}
                    title={`${g.gwas_id}: -log10(p) ${g.minus_log10_p}`}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenCatalogue('gwas', 'all')}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--panel-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
            >
              Explore GWAS
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. RECENTLY CURATED RESEARCH */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Recently Curated Research
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Recent publications from the live <em>Glycine max</em> literature dataset.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
          >
            View All {papers.length} Papers
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {recentPapers.map((p) => (
            <article key={p.id} className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="rounded bg-[var(--surface-soft)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                  {p.year ?? 'n.d.'}
                </span>
                <span className="italic">{p.journal || 'Not reported'}</span>
              </div>
              <h3 className="mt-2 text-sm font-bold leading-snug text-[var(--text-primary)]">
                {p.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{shortAuthors(p.authors)}</p>
              <p className="mt-2 flex-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {p.abstract || 'Abstract not reported.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {p.topics.slice(0, 2).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onOpenLiterature(t)}
                    className="rounded-full bg-[var(--badge-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--badge-text)] cursor-pointer"
                  >
                    {t.length > 24 ? `${t.slice(0, 24)}…` : t}
                  </button>
                ))}
              </div>
              <div className="mt-3.5 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                {p.doi ? (
                  <a
                    href={`https://doi.org/${p.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--link)] hover:underline"
                  >
                    <Link2 className="h-3 w-3" />
                    <span className="max-w-[160px] truncate">{p.doi}</span>
                  </a>
                ) : (
                  <span className="text-[var(--text-muted)]">DOI not reported</span>
                )}
                <button
                  type="button"
                  onClick={() => onReadPaper(p)}
                  className="font-semibold text-[var(--forest)] hover:underline cursor-pointer"
                >
                  Read More →
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. EXPLORE THE SOYBEAN GENOME (Gm01–Gm20) */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Explore the Soybean Genome
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Explore the genetic architecture of <em>Glycine max</em> across its 20 chromosomes.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2e7d4f]" /> QTL
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2b6cb0]" /> GWAS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#d9822b]" /> Candidate gene reported
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-10">
          {ALL_CHROMOSOMES.map((chr) => {
            const c = chrSummary[chr];
            const hasData = c.qtl > 0 || c.gwas > 0;
            return (
              <button
                key={chr}
                type="button"
                onClick={() => onOpenCatalogue(c.qtl >= c.gwas ? 'qtl' : 'gwas', chr)}
                className={`flex flex-col items-center rounded-xl border p-2.5 transition-colors cursor-pointer ${
                  hasData
                    ? 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--botanical)]'
                    : 'border-[var(--border)] bg-[var(--surface-soft)] opacity-75 hover:opacity-100'
                }`}
              >
                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{chr}</span>
                <div className="my-2 flex h-7 w-full items-center justify-center gap-1">
                  {c.qtl > 0 && <span className="h-5 w-2 rounded-full bg-[#2e7d4f]" title={`${c.qtl} QTL`} />}
                  {c.gwas > 0 && <span className="h-4 w-2 rounded-full bg-[#2b6cb0]" title={`${c.gwas} GWAS`} />}
                  {c.genes > 0 && <span className="h-2 w-2 rounded-full bg-[#d9822b]" title="Candidate gene reported" />}
                  {!hasData && <span className="h-4 w-1.5 rounded-full bg-[var(--border)]" />}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {c.qtl}Q · {c.gwas}G
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. RESEARCH CONNECTION + 6. POPULAR TOPICS */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="panel-card rounded-2xl p-6 lg:col-span-7">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            How the Knowledge Base Connects
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Each layer traces genomic entries back to published soybean research.
          </p>

          <div className="mt-5 flex flex-col items-stretch gap-2">
            {[
              { title: 'Published Research Papers', sub: 'OpenAlex-indexed soybean literature with DOIs and abstracts' },
              { title: 'Extracted Genetic Findings', sub: 'Validated traits, markers, coordinates, and genome builds' },
              { title: 'QTL Mapping & GWAS Associations', sub: 'LOD scores, R² variance explained, -log₁₀(p), and MAF' },
              { title: 'Traits, Chromosomes & Candidate Genes', sub: 'Gm01–Gm20 organization linking loci back to source studies' },
            ].map((step, i, arr) => (
              <div key={step.title}>
                <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--forest)] text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{step.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{step.sub}</p>
                  </div>
                </div>
                {i < arr.length - 1 && (
                  <div className="flex justify-center py-0.5 text-[var(--botanical)]">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Popular Research Topics
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Topics derived directly from the {papers.length} archived papers. Select a topic to filter the Literature Archive.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {popularTopics.map(([topic, count]) => (
              <button
                key={topic}
                type="button"
                onClick={() => onOpenLiterature(topic)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] hover:bg-[var(--badge-bg)] cursor-pointer"
              >
                <span>{topic}</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">{count}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 7. UNDERSTANDING SOYBEAN GENETICS (Compact Educational Section) */}
      <section className="panel-card rounded-2xl p-6">
        <div className="mb-4">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Understanding Soybean Genetics
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Short explanations of the core scientific concepts used in this knowledge base.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {EDU_ITEMS.map((item) => {
            const open = expandedEdu === item.id;
            return (
              <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--badge-bg)] text-[var(--forest)]">
                  <Dna className="h-4 w-4" />
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.summary}
                </p>
                {open && (
                  <p className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setExpandedEdu(open ? null : item.id)}
                  className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--forest)] hover:underline cursor-pointer"
                >
                  {open ? 'Show Less' : 'Learn More'}
                  {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. TRANSPARENT ABOUT SECTION */}
      <section className="panel-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/parth.jpg"
              alt="Parth Sharma"
              className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--forest)] object-cover"
            />
            <div>
              <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                About This Knowledge Base
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                An open scientific resource organizing <em>Glycine max</em> literature from OpenAlex alongside schema-validated QTL and GWAS datasets. Developed by <strong>Parth Sharma</strong> (Project Intern / Developer) under the academic guidance of <strong>Dr. Neeta Lohani</strong>, Thapar Institute of Engineering &amp; Technology.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAbout}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
          >
            View Full About Page →
          </button>
        </div>
      </section>
    </div>
  );
}
