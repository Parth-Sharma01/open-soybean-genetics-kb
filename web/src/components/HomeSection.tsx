import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dna,
  ExternalLink,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import type { LiteraturePaper } from '../types';

const LOHANILAB_URL = 'https://lohanilab.com';
const SOYQTLDB_URL = 'https://soybeanqtldb.org/';

interface HomeSectionProps {
  papers: LiteraturePaper[];
  pendingCount: number;
  onOpenLiterature: (topic?: string, litTab?: 'verified' | 'pending' | 'rejected') => void;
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
  pendingCount,
  onOpenLiterature,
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

  const oaVerifiedCount = useMemo(
    () => papers.filter((p) => p.open_access_verified).length,
    [papers],
  );
  const newForSoyQtlDbCount = useMemo(
    () => papers.filter((p) => p.soyqtldb_match && !p.soyqtldb_match.indexed).length,
    [papers],
  );

  return (
    <div className="space-y-5">
      {/* 1. HERO SECTION — LITERATURE KNOWLEDGE BASE */}
      <section className="panel-card botanical-bg overflow-hidden rounded-2xl px-6 py-8 sm:px-9 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <em>Glycine max</em> · Open Literature Knowledge Base
            </p>
            <h2 className="font-serif-heading mt-2.5 text-3xl font-bold leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-[2.65rem]">
              Open Soybean Genetics Knowledge Base
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
              A curated, searchable archive of <em>Glycine max</em> sequencing resources, abiotic &amp; biotic stress studies, validated genes, CRISPR editing, QTL mapping, and GWAS — verified against NCBI PubMed and Crossref.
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
                onClick={onOpenMethodology}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--botanical)]" />
                Curation Methodology
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className="rounded-xl border border-[var(--border)] p-4 backdrop-blur-md"
              style={{ backgroundColor: 'var(--stat-glass)' }}
            >
              <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    PubMed + Crossref Verified
                  </p>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Literature Coverage ({yearsPresent})
                  </p>
                </div>
                <svg width="112" height="36" viewBox="0 0 112 36" fill="none" aria-hidden="true">
                  <path d="M4 18 C16 4, 28 32, 40 18 C52 4, 64 32, 76 18" stroke="#17452B" strokeWidth="1.6" />
                  <path d="M4 18 C16 32, 28 4, 40 18 C52 32, 64 4, 76 18" stroke="#2E7D4F" strokeWidth="1.6" strokeDasharray="3 2" />
                  <line x1="82" y1="18" x2="90" y2="18" stroke="#617767" strokeWidth="1" />
                  <rect x="93" y="4" width="6" height="28" rx="3" fill="#dceadd" stroke="#17452B" strokeWidth="1" />
                  <rect x="93" y="10" width="6" height="6" fill="#2E7D4F" />
                  <rect x="93" y="21" width="6" height="2.5" fill="#8a6a28" />
                  <rect x="103" y="6" width="6" height="24" rx="3" fill="#dceadd" stroke="#17452B" strokeWidth="1" />
                  <rect x="103" y="14" width="6" height="5" fill="#2E7D4F" />
                </svg>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] sm:grid-cols-4 sm:divide-y-0">
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{papers.length}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Verified Papers</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{oaVerifiedCount}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Open Access</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{newForSoyQtlDbCount}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">New Studies</div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLiterature(undefined, 'pending')}
                  className="px-2 py-2 text-center transition-colors hover:bg-[var(--surface-soft)] cursor-pointer"
                  title="Inspect papers held for supervisor cross-check"
                >
                  <div className="font-serif-heading text-2xl font-bold text-[#9a6700] dark:text-[#f0cb78]">{pendingCount}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Pending Review</div>
                </button>
              </div>
              <p className="mt-2.5 text-[10px] text-[var(--text-muted)]">
                Organized by research theme with direct PubMed, DOI, and Google Scholar cross-validation links.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. UNDERSTANDING SOYBEAN GENETICS LITERATURE (MOVED UP PER DR. LOHANI'S FEEDBACK) */}
      <section className="panel-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
              Understanding Soybean Genetics Literature
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Concise explanations of the major research categories in this knowledge base.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
          >
            Explore All {papers.length} Papers
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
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

      {/* 3. CURATION PIPELINE + 4. CONTROLLED TOPICS */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="panel-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Zero-Hallucination Curation Pipeline
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            No newly discovered record goes live automatically. Every public entry passes validation and provenance checks.
          </p>

          <div className="mt-5 flex flex-col items-stretch gap-2">
            {[
              { title: 'Multi-Source Discovery', sub: 'NCBI PubMed XML + SoyBase datasource DOIs + Google Scholar cross-checks' },
              { title: 'Independent DOI Cross-Check', sub: 'Crossref metadata & title-similarity matching (Jaccard ≥ 0.72)' },
              { title: 'Research Theme Organization', sub: 'Grouped into Sequencing & Genomes, Abiotic/Biotic Stress, Validated Genes, QTL & GWAS' },
              { title: 'Human Review Gate → Public Archive', sub: 'Borderline candidates stay in Pending Review until approved' },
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

        <section className="panel-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Controlled Research Topics
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            All {papers.length} verified papers are mapped to controlled categories. Click any topic to filter the archive.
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

          {/* INTERACTIVE RESEARCH TRENDS (2012–2026) MINI-CHART */}
          {yearTrend.length > 0 && (
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Research Trends ({yearsPresent})
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Click any year bar to filter
                </span>
              </div>
              <div className="flex h-24 items-end gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 pt-4 pb-2">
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
                          className="w-full max-w-[18px] rounded-t bg-[var(--botanical)] transition-colors group-hover:bg-[var(--forest)]"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[9px] text-[var(--text-muted)] group-hover:text-[var(--forest)]">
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

      {/* HOW TO USE THIS KNOWLEDGE BASE — 3-STEP VISUAL CHEAT-SHEET */}
      <section className="panel-card rounded-2xl p-6">
        <div className="mb-4">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            How to Use This Knowledge Base
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            A quick 3-step workflow for students and researchers exploring soybean genetics.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Pick a Theme, Trait, or Gene',
              desc: 'Use the 10 research theme tabs, Quick-Jump trait/gene pills, or the Easy to Understand visual guide.',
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
            <div key={item.step} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <span className="inline-block rounded-md bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--forest)] dark:text-[#9de0b5]">
                Step {item.step}
              </span>
              <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. RECENTLY VERIFIED RESEARCH (MOVED DOWN PER DR. LOHANI'S FEEDBACK) */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Recently Verified Research
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Latest <em>Glycine max</em> publications sorted by online publication date.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
          >
            View All {papers.length} Verified Papers
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {recentPapers.map((p) => (
            <article key={p.id} className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4.5">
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
              <p className="mt-2 flex-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {p.abstract || 'Abstract not reported.'}
              </p>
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--text-muted)]">
          <span>
            For other resources from <strong>Lohani Lab</strong> (QTL/GWAS, Differential Expression &amp; Variant databases), see:
          </span>
          <div className="flex flex-wrap items-center gap-3 font-medium">
            <a href={LOHANILAB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--forest)] hover:underline">
              Lohani Lab Hub <ExternalLink className="h-3 w-3" />
            </a>
            <a href={SOYQTLDB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--forest)] hover:underline">
              SoybeanQTLdb v1.0 <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
