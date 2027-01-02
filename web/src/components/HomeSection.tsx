import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dna,
  GitBranch,
  Link2,
} from 'lucide-react';
import type { LiteraturePaper } from '../types';
import { AtlasHero } from './AtlasHero';

interface HomeSectionProps {
  papers: LiteraturePaper[];
  pendingCount: number;
  onOpenLiterature: (topic?: string, litTab?: 'verified' | 'pending' | 'rejected') => void;
  onSearch?: (query: string) => void;
  onOpenDatasets?: () => void;
  onOpenYear?: (year: string) => void;
  onOpenMethodology: () => void;
  onOpenAbout: () => void;
  onReadPaper: (paper: LiteraturePaper) => void;
}

const EDU_ITEMS = [
  {
    id: 'sequencing',
    title: 'Sequencing & Pangenomes',
    summary:
      'Reference assemblies (Wm82, ZH13, T2T) and pangenomes map structural variants and core vs. dispensable soybean genes.',
    detail:
      'Whole-genome resequencing across wild and cultivated accessions reveals domestication sweeps and presence-absence variation.',
  },
  {
    id: 'validated',
    title: 'Validated Genes & CRISPR',
    summary:
      'Functional studies confirm causal soybean genes via CRISPR/Cas9 knockouts, overexpression, or genetic complementation.',
    detail:
      'Unlike mapped intervals that contain dozens of candidates, functionally validated genes establish direct biological causality.',
  },
  {
    id: 'qtl',
    title: 'QTL Mapping',
    summary:
      'Links variation in traits (protein, oil, stress, yield) to chromosome intervals in segregating biparental crosses.',
    detail:
      'Researchers score molecular markers across progeny lines (e.g., RIL or F2:3) using LOD scores and variance explained (R²).',
  },
  {
    id: 'gwas',
    title: 'GWAS',
    summary:
      'Genome-Wide Association Studies scan diverse germplasm panels to detect statistical links between SNPs and traits.',
    detail:
      'Historical recombination in diverse panels provides finer resolution than biparental crosses, summarized with -log₁₀(p) values.',
  },
];

function shortAuthors(authors: string[]): string {
  if (!authors || authors.length === 0) return 'Not reported';
  const last = authors[0].split(/\s+/).pop() || authors[0];
  return authors.length > 1 ? `${last} et al.` : last;
}

function formatPubYear(p: LiteraturePaper): string {
  const onlineYr = p.date_published_online?.slice(0, 4);
  const issueYr = p.date_issue?.slice(0, 4);
  if (onlineYr && issueYr && Number(issueYr) > Number(onlineYr)) {
    return `${onlineYr} · Ahead of Print (${issueYr} issue)`;
  }
  if (onlineYr && issueYr && onlineYr !== issueYr) {
    return `${onlineYr} online (${issueYr} issue)`;
  }
  return String(p.year ?? 'n.d.');
}

export function HomeSection({
  papers,
  onOpenLiterature,
  onSearch,
  onOpenDatasets,
  onOpenYear,
  onOpenMethodology,
  onOpenAbout,
  onReadPaper,
}: HomeSectionProps) {
  const [expandedEdu, setExpandedEdu] = useState<string | null>(null);

  const recentPapers = useMemo(
    () =>
      [...papers]
        .sort((a, b) =>
          (b.date_published_online || String(b.year ?? '')).localeCompare(
            a.date_published_online || String(a.year ?? ''),
          ),
        )
        .slice(0, 4),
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
      .slice(0, 12);
  }, [papers]);

  const yearsPresent = useMemo(() => {
    const ys = papers.map((p) => p.year).filter((y): y is number => y !== null);
    if (ys.length === 0) return '—';
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    return lo === hi ? String(lo) : `${lo}–${hi}`;
  }, [papers]);

  const yearTrend = useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of papers) {
      if (p.year && p.year >= 2012) {
        counts.set(p.year, (counts.get(p.year) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }, [papers]);

  const maxYearTrendCount = useMemo(
    () => Math.max(1, ...yearTrend.map(([, c]) => c)),
    [yearTrend],
  );

  return (
    <div className="space-y-5">
      {/* 1. LIVING ATLAS HERO + 5 SIGNATURE ANIMATED CARDS */}
      <AtlasHero
        totalPapers={papers.length}
        onSearch={(q) => {
          if (onSearch) onSearch(q);
          else onOpenLiterature();
        }}
        onOpenGenes={() => onOpenLiterature('Functional Genomics')}
        onOpenPathways={() => onOpenLiterature('Molecular Biology')}
        onOpenDatasets={() => {
          if (onOpenDatasets) onOpenDatasets();
          else onOpenMethodology();
        }}
        onOpenLiterature={onOpenLiterature}
        onOpenAbout={onOpenAbout}
        onScrollExplore={() => {
          document.getElementById('atlas-explore-start')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* 2. UNDERSTANDING SOYBEAN GENETICS LITERATURE — calm borderless editorial section */}
      <section id="atlas-explore-start" className="border-t border-[var(--border)] px-2 pt-10 pb-4 sm:px-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--botanical)]">
              Field Guide
            </p>
            <h2 className="font-serif-heading mt-1 text-[1.85rem] font-semibold leading-tight text-[var(--text-primary)]">
              Understanding Soybean Genetics Literature
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13.5px] text-[var(--text-secondary)]">
              Concise explanations of the major research categories in this knowledge base.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="editorial-link inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17452B] dark:text-[#7ed4a0] cursor-pointer"
          >
            Explore All {papers.length.toLocaleString()} Papers
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid divide-y divide-[var(--border)] md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
          {EDU_ITEMS.map((item) => {
            const open = expandedEdu === item.id;
            const Icon =
              item.id === 'sequencing'
                ? BookOpen
                : item.id === 'validated'
                  ? Dna
                  : item.id === 'qtl'
                    ? GitBranch
                    : BarChart3;
            return (
              <div key={item.id} className="flex flex-col px-1 py-5 md:px-5 lg:first:pl-0 lg:last:pr-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--badge-bg)] text-[var(--forest)] dark:text-[#9de0b5]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="font-serif-heading mt-3.5 text-[1.2rem] font-bold leading-snug text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                  {item.summary}
                </p>
                {open && (
                  <p className="mt-2.5 border-t border-[var(--border)] pt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setExpandedEdu(open ? null : item.id)}
                  className="mt-auto inline-flex w-fit items-center gap-1 pt-4 text-[11.5px] font-semibold text-[#17452B] hover:underline dark:text-[#7ed4a0] cursor-pointer"
                >
                  {open ? 'Show Less' : 'Learn More'}
                  {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. CURATION PIPELINE + 4. CONTROLLED TOPICS */}
      <div className="grid gap-10 border-t border-[var(--border)] px-2 pt-10 pb-4 sm:px-4 lg:grid-cols-12">
        <section className="lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--botanical)]">
            Quality Assurance
          </p>
          <h2 className="font-serif-heading mt-1 text-[1.75rem] font-semibold text-[var(--text-primary)]">
            Zero-Hallucination Curation Pipeline
          </h2>
          <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
            No newly discovered record goes live automatically. Every public entry passes validation and provenance checks.
          </p>

          <div className="mt-6 flex flex-col items-stretch gap-2">
            {[
              { title: 'Multi-Source Discovery', sub: 'NCBI PubMed XML + SoyBase datasource DOIs + Google Scholar cross-checks' },
              { title: 'Independent DOI Cross-Check', sub: 'Crossref metadata & title-similarity matching (Jaccard ≥ 0.72)' },
              { title: 'Research Theme Organization', sub: 'Grouped into Sequencing & Genomes, Abiotic/Biotic Stress, Validated Genes, QTL & GWAS' },
              { title: 'Human Review Gate → Public Archive', sub: 'Borderline candidates stay in Pending Review until approved' },
            ].map((step, i, arr) => (
              <div key={step.title}>
                <div className="flex items-start gap-3.5 border-l-2 border-[var(--botanical)]/45 py-1.5 pl-4">
                  <span className="lining-tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--forest)] text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">{step.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{step.sub}</p>
                  </div>
                </div>
                {i < arr.length - 1 && (
                  <div className="pl-[23px] py-0.5 text-[var(--botanical)]/60">
                    <ArrowDown className="h-3 w-3" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--botanical)]">
            Taxonomy
          </p>
          <h2 className="font-serif-heading mt-1 text-[1.75rem] font-semibold text-[var(--text-primary)]">
            Controlled Research Topics
          </h2>
          <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
            All {papers.length.toLocaleString()} verified papers are mapped to controlled categories. Click any topic to filter the archive.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {popularTopics.map(([topic, count]) => (
              <button
                key={topic}
                type="button"
                onClick={() => onOpenLiterature(topic)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[#FAF9F3] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] hover:bg-[var(--badge-bg)] dark:bg-[#12261b] cursor-pointer"
              >
                <span>{topic}</span>
                <span className="lining-tabular font-mono text-[10px] text-[var(--text-muted)]">{count.toLocaleString()}</span>
              </button>
            ))}
          </div>

          {/* INTERACTIVE RESEARCH TRENDS (2012–2026) MINI-CHART */}
          {yearTrend.length > 0 && (
            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Research Trends (2012–2026)
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Archive spans {yearsPresent} · Click bar to filter
                </span>
              </div>
              <div className="flex h-24 items-end gap-1.5 px-1 pt-3 pb-1">
                {yearTrend.map(([yr, cnt]) => {
                  const pct = Math.max(12, Math.round((cnt / maxYearTrendCount) * 100));
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => (onOpenYear ? onOpenYear(String(yr)) : onOpenLiterature())}
                      className="group flex flex-1 flex-col items-center gap-1 cursor-pointer"
                      title={`${yr}: ${cnt} verified papers`}
                    >
                      <div className="flex h-14 w-full items-end justify-center">
                        <div
                          className="w-full max-w-[18px] rounded-t bg-[var(--botanical)]/85 transition-colors group-hover:bg-[var(--forest)]"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="lining-tabular font-mono text-[9px] text-[var(--text-muted)] group-hover:text-[var(--forest)]">
                        {String(yr).slice(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* HOW TO USE THIS KNOWLEDGE BASE — calm editorial 3-column guide */}
      <section className="border-t border-[var(--border)] px-2 pt-10 pb-4 sm:px-4">
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--botanical)]">
            Getting Started
          </p>
          <h2 className="font-serif-heading mt-1 text-[1.75rem] font-semibold text-[var(--text-primary)]">
            How to Use This Knowledge Base
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            A quick 3-step workflow for students and researchers exploring soybean genetics.
          </p>
        </div>
        <div className="grid divide-y divide-[var(--border)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            {
              step: '01',
              title: 'Pick a Theme, Trait, or Gene',
              desc: 'Use the 14 research theme tabs, Quick-Jump trait/gene pills, or the Easy to Understand visual guide.',
            },
            {
              step: '02',
              title: 'Read & Cross-Verify',
              desc: 'Inspect the Objective & Key Finding breakdown, then verify directly via PubMed, DOI, Google Scholar, or SoybeanQTLdb.',
            },
            {
              step: '03',
              title: 'Export Citations & Data',
              desc: 'Copy BibTeX, RIS, or APA citations in one click, or export filtered sets to CSV for lab review.',
            },
          ].map((item) => (
            <div key={item.step} className="px-1 py-4 md:px-6 md:first:pl-0 md:last:pr-0">
              <span className="lining-tabular font-serif-heading text-2xl font-bold text-[var(--botanical)]">
                {item.step}
              </span>
              <h3 className="mt-2 text-[14px] font-bold text-[var(--text-primary)]">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-[1.6] text-[var(--text-secondary)]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. RECENTLY VERIFIED RESEARCH — clean publication list */}
      <section className="border-t border-[var(--border)] px-2 pt-10 pb-4 sm:px-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--botanical)]">
              Latest Additions
            </p>
            <h2 className="font-serif-heading mt-1 text-[1.85rem] font-semibold text-[var(--text-primary)]">
              Recently Verified Research
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
              Latest <em>Glycine max</em> publications sorted by online publication date.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="editorial-link inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17452B] dark:text-[#7ed4a0] cursor-pointer"
          >
            View All {papers.length.toLocaleString()} Verified Papers
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {recentPapers.map((p) => (
            <article key={p.id} className="flex flex-col rounded-2xl border border-[var(--border)] bg-[#FAF9F3]/80 p-5 transition-colors hover:border-[var(--botanical)] dark:bg-[#12261b]/80">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 rounded bg-[var(--oa-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--oa-text)]">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  Verified
                </span>
                <span className="rounded bg-[var(--surface-soft)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                  {formatPubYear(p)}
                </span>
                <span className="italic">{p.journal || 'Not reported'}</span>
              </div>
              <h3 className="mt-2 text-sm font-bold leading-snug text-[var(--text-primary)]">
                {p.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{shortAuthors(p.authors)}</p>
              {p.abstract ? (
                <p className="mt-2 flex-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {p.abstract}
                </p>
              ) : (
                <div className="mt-2 flex-1 text-[11px] text-[var(--text-muted)]">
                  {p.genes && p.genes.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-semibold text-[var(--text-secondary)]">Genes:</span>
                      {p.genes.slice(0, 4).map((g) => (
                        <span key={g} className="rounded bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--forest)] dark:text-[#9de0b5]">
                          {g}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span>Full abstract &amp; provenance available inside the record modal.</span>
                  )}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-1">
                {p.topics.slice(0, 3).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onOpenLiterature(t)}
                    className="rounded-full bg-[var(--badge-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--badge-text)] cursor-pointer"
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
                <div className="flex items-center gap-3">
                  {p.doi && (
                    <a
                      href={`https://doi.org/${p.doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--link)] hover:underline"
                    >
                      <Link2 className="h-3 w-3" />
                      DOI
                    </a>
                  )}
                  {p.source_url && (
                    <a
                      href={p.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--botanical)] hover:underline"
                    >
                      PubMed ↗
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onReadPaper(p)}
                  className="font-semibold text-[var(--forest)] hover:underline cursor-pointer"
                >
                  Read Abstract &amp; Provenance →
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. ABOUT + SUBTLE LOHANI LAB RESOURCES */}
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
                An open academic literature resource curated from PubMed, Crossref, and SoyBase under a strict zero-hallucination policy. Developed by <strong>Parth Sharma</strong> under the academic guidance of <strong>Dr. Neeta Lohani</strong>, Thapar Institute of Engineering &amp; Technology.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAbout}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
          >
            View About &amp; Credits →
          </button>
        </div>
      </section>
    </div>
  );
}
