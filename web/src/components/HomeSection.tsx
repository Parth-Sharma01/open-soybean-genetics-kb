import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dna,
  ExternalLink,
  GitBranch,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import type { LiteraturePaper } from '../types';

const SOYQTLDB_URL = 'https://lohanilab.github.io/soyQTLdb/';

interface HomeSectionProps {
  papers: LiteraturePaper[];
  qtlCount: number;
  gwasCount: number;
  pendingCount: number;
  onOpenLiterature: (topic?: string, litTab?: 'verified' | 'pending' | 'rejected') => void;
  onOpenSoyQtlDb: () => void;
  onOpenMethodology: () => void;
  onOpenAbout: () => void;
  onReadPaper: (paper: LiteraturePaper) => void;
}

const EDU_ITEMS = [
  {
    id: 'qtl',
    title: 'What is QTL Mapping?',
    summary:
      'QTL mapping links measurable variation in quantitative traits (such as seed protein, oil, or disease resistance) to chromosome intervals in a segregating cross.',
    detail:
      'Researchers genotype molecular markers across progeny lines (e.g., RIL, F2:3, or NAM populations) and compute LOD scores and phenotypic variance explained (R²).',
  },
  {
    id: 'gwas',
    title: 'What is GWAS?',
    summary:
      'Genome-Wide Association Studies scan diverse soybean germplasm panels to detect statistical links between SNPs and observable traits.',
    detail:
      'Historical recombination in diverse panels provides finer resolution than biparental crosses. Results are commonly summarized with -log₁₀(p) values, minor allele frequency (MAF), and LD blocks.',
  },
  {
    id: 'snps',
    title: 'What are SNPs?',
    summary:
      'Single Nucleotide Polymorphisms (SNPs) are single-base differences (A, T, C, or G) at defined coordinates along a chromosome.',
    detail:
      'Because coordinate systems can shift across assemblies (e.g., Wm82.a1, Wm82.a2, Wm82.a4, ZH13), always check the reported genome build before comparing positions.',
  },
  {
    id: 'genes',
    title: 'What are Candidate Genes?',
    summary:
      'Candidate genes lie within a QTL interval or near a significant GWAS SNP and are prioritized based on annotation or expression evidence.',
    detail:
      'Proximity alone does not prove causality. Validating a candidate gene requires functional experiments, expression support, or independent genetic evidence.',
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
  qtlCount,
  gwasCount,
  pendingCount,
  onOpenLiterature,
  onOpenSoyQtlDb,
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

  const newForSoyQtlDbCount = useMemo(
    () => papers.filter((p) => p.soyqtldb_match && !p.soyqtldb_match.indexed).length,
    [papers],
  );

  return (
    <div className="space-y-5">
      {/* 1. HERO SECTION */}
      <section className="panel-card botanical-bg overflow-hidden rounded-2xl px-6 py-8 sm:px-9 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <em>Glycine max</em> · Independently Verified Literature Archive
            </p>
            <h2 className="font-serif-heading mt-2.5 text-3xl font-bold leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-[2.65rem]">
              Open Soybean Genetics Knowledge Base
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Discover and verify published research on <em>Glycine max</em> molecular biology, population genetics, QTL mapping, and GWAS — cross-checked against NCBI PubMed and Crossref with zero fabricated records.
            </p>
            <p className="mt-2 max-w-xl text-xs font-medium text-[var(--text-muted)]">
              Coordinated with Lohani Lab&apos;s live{' '}
              <a
                href={SOYQTLDB_URL}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-[var(--forest)]"
              >
                SoybeanQTLdb v1.0
              </a>{' '}
              (16,661 curated QTL &amp; GWAS loci on Wm82.a4).
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onOpenLiterature()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--forest)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--forest-hover)] cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                Browse Verified Literature ({papers.length})
              </button>
              <button
                type="button"
                onClick={onOpenSoyQtlDb}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] cursor-pointer"
              >
                <GitBranch className="h-4 w-4 text-[var(--botanical)]" />
                QTL &amp; GWAS Integration (soyQTLdb)
              </button>
              <button
                type="button"
                onClick={onOpenMethodology}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--botanical)] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--botanical)]" />
                Verification Methodology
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
                    Current Coverage ({yearsPresent})
                  </p>
                </div>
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
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{qtlCount}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">QTL (2024–26)*</div>
                </div>
                <div className="px-2 py-2 text-center">
                  <div className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{gwasCount}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">GWAS (2024–26)*</div>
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
                *Verified 2024–2026 preview across Gm01–Gm20 synced from{' '}
                <a href={SOYQTLDB_URL} target="_blank" rel="noreferrer" className="underline">
                  SoybeanQTLdb v1.0
                </a>{' '}
                (16,661 total loci). <strong>{newForSoyQtlDbCount}</strong> verified 2026 papers are newly discovered and not yet indexed in soyQTLdb.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE THE KNOWLEDGE BASE */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-5">
          <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
            Explore the Knowledge Base
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Two coordinated scientific components — verified literature here, linked with the lab&apos;s live QTL &amp; GWAS database.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Primary Component: Literature Archive */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 lg:col-span-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--badge-text)]">
                  <CheckCircle2 className="h-3 w-3" />
                  Part 1 · Primary Archive
                </span>
                <span className="font-serif-heading text-lg font-bold text-[var(--forest)]">
                  {papers.length} verified
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--badge-bg)] text-[var(--forest)]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                  Soybean Literature Archive
                </h3>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Every public entry is retrieved from NCBI PubMed XML, cross-checked against Crossref DOI metadata (title similarity ≥ 0.72), screened for soybean genetics relevance, and mapped to controlled vocabulary topics.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {popularTopics.slice(0, 5).map(([topic]) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onOpenLiterature(topic)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenLiterature()}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--forest)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
            >
              Browse Verified Literature
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Part 2: Coordinated SoybeanQTLdb */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  Part 2 · Linked Lab Resource
                </span>
                <span className="text-xs font-semibold text-[var(--botanical)]">Wm82.a4 unified</span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--badge-bg)] text-[var(--forest)]">
                  <BarChart2 className="h-5 w-5" />
                </div>
                <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                  SoybeanQTLdb v1.0 (QTL &amp; GWAS)
                </h3>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Lohani Lab&apos;s live, actively maintained soybean locus database already houses <strong>7,674 QTL</strong> and <strong>8,987 GWAS</strong> records, <strong>457 meta-QTL</strong>, <strong>269 cloned genes</strong>, and <strong>1,888 linked papers</strong>. Browse our Crossref-verified <strong>{qtlCount} QTL + {gwasCount} GWAS (2024–2026)</strong> preview across all 20 chromosomes here with visual strength indicators.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2">
                  <div className="font-bold text-[var(--forest)]">7,674</div>
                  <div className="text-[var(--text-muted)]">QTL</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2">
                  <div className="font-bold text-[var(--forest)]">8,987</div>
                  <div className="text-[var(--text-muted)]">GWAS</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2">
                  <div className="font-bold text-[var(--forest)]">1,888</div>
                  <div className="text-[var(--text-muted)]">Studies</div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={SOYQTLDB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--forest)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)]"
              >
                Open SoybeanQTLdb
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={onOpenSoyQtlDb}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--panel-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
              >
                Integration Details
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. RECENTLY VERIFIED RESEARCH */}
      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Recently Verified Research
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Latest <em>Glycine max</em> publications sorted by online publication date (distinguishing online vs. issue year).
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
                  VERIFIED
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

      {/* 4. CURATION PIPELINE + 5. CONTROLLED TOPICS */}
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
              { title: 'Multi-Source Discovery', sub: 'NCBI PubMed E-utilities + Europe PMC REST API (dynamic year window)' },
              { title: 'Independent DOI Cross-Check', sub: 'Crossref metadata & title-similarity matching (Jaccard ≥ 0.72)' },
              { title: 'Relevance & Controlled Vocabulary', sub: 'Filters non-soybean, dietary, animal-feed & editorial artifacts' },
              { title: 'Human Review Gate → Public Archive', sub: 'New candidates stay in data/review_queue.json until reviewed & approved' },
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
            All {papers.length} verified papers are mapped to one or more controlled categories. Click any topic to filter the archive.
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

      {/* 6. UNDERSTANDING SOYBEAN GENETICS */}
      <section className="panel-card rounded-2xl p-6">
        <div className="mb-4">
          <h2 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Understanding Soybean Genetics
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Concise explanations of core concepts referenced across soybean genetics literature.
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

      {/* 7. ABOUT STRIP */}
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
                An open academic resource curated from PubMed, Europe PMC, and Crossref under a strict zero-hallucination policy. Developed by <strong>Parth Sharma</strong> (Project Intern / Developer) under the academic guidance of <strong>Dr. Neeta Lohani</strong>, Thapar Institute of Engineering &amp; Technology.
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
