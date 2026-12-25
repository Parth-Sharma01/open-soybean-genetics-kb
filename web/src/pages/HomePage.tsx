import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  Dna,
  FileText,
  GraduationCap,
  Layers,
  Microscope,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { Term } from '../components/GlossaryPopover';
import { ALL_CHROMOSOMES } from '../data/chromosomes';
import { getTraitSummaries, gwasList, papers, qtls } from '../utils/search';

const MODULES = [
  {
    title: 'Literature Archive',
    to: '/literature',
    desc: 'Search and filter 76 curated soybean molecular biology, population genetics, QTL, and GWAS papers with BibTeX export.',
    icon: FileText,
    stat: `${papers.length} papers`,
    accent: '#20C878',
  },
  {
    title: 'QTL Catalogue',
    to: '/qtl',
    desc: 'Explore mapped trait intervals across Gm01–Gm20 with LOD scores, R² variance explained, flanking markers, and populations.',
    icon: Dna,
    stat: `${qtls.length} QTLs`,
    accent: '#7BE6AF',
  },
  {
    title: 'GWAS Catalogue',
    to: '/gwas',
    desc: 'Inspect significant SNP associations, -log₁₀(p) peaks, minor allele frequencies (MAF), and reported candidate genes.',
    icon: Microscope,
    stat: `${gwasList.length} loci`,
    accent: '#4FD1C5',
  },
  {
    title: 'Genome Explorer',
    to: '/genome',
    desc: 'Visualize all 20 soybean chromosomes interactively with QTL intervals, GWAS markers, zoom controls, and build checks.',
    icon: Compass,
    stat: 'Gm01–Gm20',
    accent: '#63B3ED',
  },
  {
    title: 'Learning Hub',
    to: '/learning',
    desc: 'Master genetics fundamentals, QTL mapping, and GWAS through interactive diagrams, quizzes, and Watch & Learn lessons.',
    icon: GraduationCap,
    stat: '5 modules',
    accent: '#F6AD55',
  },
  {
    title: 'Research Insights',
    to: '/insights',
    desc: 'Analyze chromosome distributions, publication trends, LOD scores, and trait coverage computed directly from local data.',
    icon: BarChart3,
    stat: 'Live charts',
    accent: '#B5E8C8',
  },
];

function HeroBotanicalDna() {
  return (
    <div className="relative flex h-[320px] w-full items-center justify-center sm:h-[370px]" aria-hidden="true">
      {/* Subtle layered glow */}
      <div className="absolute h-64 w-64 rounded-full bg-[#20C878]/14 blur-3xl" />
      <div className="absolute right-8 bottom-8 h-40 w-40 rounded-full bg-[#4FD1C5]/10 blur-3xl" />

      <svg viewBox="0 0 380 340" className="relative z-10 h-full w-full max-w-[380px]">
        {/* Stylized soybean pod */}
        <motion.g
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M72 225 C60 155, 118 82, 198 62 C232 54, 245 78, 224 108 C184 166, 152 216, 112 252 C92 268, 76 252, 72 225 Z"
            fill="url(#pod-grad)"
            stroke="rgba(123,230,175,0.45)"
            strokeWidth="1.5"
          />
          <circle cx="192" cy="100" r="19" fill="url(#seed-grad)" stroke="rgba(243,245,233,0.4)" />
          <circle cx="154" cy="152" r="22" fill="url(#seed-grad)" stroke="rgba(243,245,233,0.4)" />
          <circle cx="114" cy="206" r="20" fill="url(#seed-grad)" stroke="rgba(243,245,233,0.4)" />
          {/* Secondary botanical leaf */}
          <path
            d="M66 238 C32 232, 18 202, 24 166 C56 172, 76 196, 66 238 Z"
            fill="rgba(32,200,120,0.22)"
            stroke="#20C878"
            strokeWidth="1.2"
          />
        </motion.g>

        {/* Animated DNA double helix */}
        <motion.g
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {Array.from({ length: 11 }).map((_, idx) => {
            const y = 55 + idx * 23;
            const phase = idx * 0.72;
            const x1 = 278 + Math.sin(phase) * 38;
            const x2 = 278 - Math.sin(phase) * 38;
            return (
              <g key={idx}>
                <line
                  x1={x1}
                  y1={y}
                  x2={x2}
                  y2={y}
                  stroke={idx % 2 === 0 ? 'rgba(123,230,175,0.5)' : 'rgba(79,209,197,0.45)'}
                  strokeWidth="1.5"
                />
                <circle cx={x1} cy={y} r="4.2" fill="#20C878" />
                <circle cx={x2} cy={y} r="4.2" fill="#4FD1C5" />
              </g>
            );
          })}
          <path
            d={Array.from({ length: 11 })
              .map((_, idx) => {
                const y = 55 + idx * 23;
                const x = 278 + Math.sin(idx * 0.72) * 38;
                return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y}`;
              })
              .join(' ')}
            fill="none"
            stroke="rgba(32,200,120,0.65)"
            strokeWidth="2"
          />
          <path
            d={Array.from({ length: 11 })
              .map((_, idx) => {
                const y = 55 + idx * 23;
                const x = 278 - Math.sin(idx * 0.72) * 38;
                return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y}`;
              })
              .join(' ')}
            fill="none"
            stroke="rgba(79,209,197,0.6)"
            strokeWidth="2"
          />
        </motion.g>

        <defs>
          <linearGradient id="pod-grad" x1="70" y1="70" x2="225" y2="250" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1D6344" stopOpacity="0.9" />
            <stop offset="1" stopColor="#0D3122" stopOpacity="0.92" />
          </linearGradient>
          <radialGradient id="seed-grad" cx="35%" cy="35%" r="65%">
            <stop stopColor="#E6F3C2" />
            <stop offset="0.55" stopColor="#93D28A" />
            <stop offset="1" stopColor="#2D7E52" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

export function HomePage() {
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
  }, []);

  const recentPapers = useMemo(() => papers.slice(0, 3), []);
  const traits = useMemo(() => getTraitSummaries(), []);

  const chrCounts = useMemo(() => {
    const counts: Record<string, { qtl: number; gwas: number }> = {};
    for (const c of ALL_CHROMOSOMES) counts[c] = { qtl: 0, gwas: 0 };
    for (const q of qtls) if (counts[q.chromosome]) counts[q.chromosome].qtl += 1;
    for (const g of gwasList) if (counts[g.chromosome]) counts[g.chromosome].gwas += 1;
    return counts;
  }, []);

  return (
    <div>
      {/* HERO */}
      <section
        className="relative overflow-hidden border-b border-[var(--border-subtle)] text-[#F3F5E9]"
        style={{ background: 'var(--hero-gradient)' }}
      >
        <div className="sci-grid-bg absolute inset-0 opacity-70" />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#7BE6AF]/30 bg-[#102D22]/80 px-3.5 py-1 text-xs font-medium text-[#7BE6AF]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                <em>Glycine max</em> · Open Scientific Knowledge Base
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#F3F5E9] sm:text-5xl lg:text-[3.5rem]"
            >
              Unlock the Genetic Potential of{' '}
              <span className="text-[#20C878]">Soybean</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="mt-5 max-w-2xl text-base leading-relaxed text-[#A9BDB1] sm:text-lg"
            >
              Explore soybean molecular biology, genetic variation,{' '}
              <Term id="qtl" className="text-[#7BE6AF]">QTL mapping</Term>,{' '}
              <Term id="gwas" className="text-[#7BE6AF]">genome-wide association studies</Term>, and
              scientific discoveries through one open knowledge platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link
                to="/literature"
                className="inline-flex items-center gap-2 rounded-xl bg-[#20C878] px-5 py-3 text-sm font-semibold text-[#041A10] transition-colors hover:bg-[#48DD94]"
              >
                Start Exploring
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/genome"
                className="inline-flex items-center gap-2 rounded-xl border border-[#7BE6AF]/35 bg-[#102D22]/80 px-5 py-3 text-sm font-semibold text-[#F3F5E9] transition-colors hover:border-[#20C878] hover:bg-[#16392B]"
              >
                <Compass className="h-4 w-4 text-[#7BE6AF]" />
                Explore the Genome
              </Link>
              <Link
                to="/learning"
                className="inline-flex items-center gap-2 rounded-xl border border-[#7BE6AF]/25 px-5 py-3 text-sm font-semibold text-[#B5E8C8] transition-colors hover:border-[#7BE6AF]/60 hover:text-[#F3F5E9]"
              >
                <GraduationCap className="h-4 w-4" />
                Visit Learning Hub
              </Link>
            </motion.div>
          </div>

          <div className="lg:col-span-5">
            <HeroBotanicalDna />
          </div>
        </div>

        {/* Statistics strip */}
        <div className="relative border-t border-[#7BE6AF]/15 bg-[#061A14]/65 backdrop-blur-md">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
            <StatBlock value={papers.length} label="Curated Research Papers" />
            <StatBlock value={qtls.length} label="Published QTLs" />
            <StatBlock value={gwasList.length} label="GWAS Loci" />
            <StatBlock value={20} label="Soybean Chromosomes (2n=40)" />
          </div>
        </div>
      </section>

      {/* QUICK ACCESS MODULES */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Platform Modules
            </p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Discover. Understand. Explore. Advance.
            </h2>
          </div>
          <Link to="/curation" className="text-sm font-medium text-[var(--accent)] hover:underline">
            How we curate &amp; validate data
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.to}
                to={m.to}
                className="surface-card group flex flex-col rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent)]"
              >
                <div className="flex items-start justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                    style={{ color: m.accent }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
                    {m.stat}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                  {m.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {m.desc}
                </p>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  Open module
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* EXPLORE CHROMOSOMES STRIP */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                Soybean Karyotype
              </p>
              <h2 className="mt-1 text-2xl font-bold">Explore Chromosomes (Gm01–Gm20)</h2>
            </div>
            <Link to="/genome" className="text-sm font-semibold text-[var(--accent)] hover:underline">
              Open interactive Genome Explorer
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-10">
            {ALL_CHROMOSOMES.map((chr) => {
              const { qtl, gwas } = chrCounts[chr];
              const total = qtl + gwas;
              return (
                <Link
                  key={chr}
                  to={`/genome?chr=${chr}`}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition-all hover:border-[var(--accent)] ${
                    total > 0
                      ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] opacity-80'
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{chr}</span>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.min(100, total * 45)}%` }}
                    />
                  </div>
                  <span className="mt-1.5 text-[10px] text-[var(--text-muted)]">
                    {qtl}Q · {gwas}G
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED TRAITS + POPULAR TOPICS */}
      <section className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Trait Explorer
          </p>
          <h2 className="mt-1 text-2xl font-bold">Featured Soybean Traits</h2>
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
            {traits.map((tr) => (
              <Link
                key={tr.category}
                to={`/traits?category=${encodeURIComponent(tr.category)}`}
                className="surface-card rounded-2xl p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{tr.name}</h3>
                  <span className="font-mono text-[11px] text-[var(--accent)]">
                    {tr.qtlRecords.length}Q / {tr.gwasRecords.length}G
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {tr.description}
                </p>
                <p className="mt-2.5 text-[11px] text-[var(--text-muted)]">
                  {tr.relatedPapers.length} linked papers · {tr.chromosomes.length} chromosomes
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Research Landscape
          </p>
          <h2 className="mt-1 text-2xl font-bold">Popular Research Topics</h2>
          <div className="surface-card mt-5 rounded-2xl p-5">
            <div className="flex flex-wrap gap-2">
              {popularTopics.map(([topic, count]) => (
                <Link
                  key={topic}
                  to={`/literature?topic=${encodeURIComponent(topic)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                >
                  <span>{topic}</span>
                  <span className="font-mono text-[10px] opacity-75">{count}</span>
                </Link>
              ))}
            </div>
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Why Open Scientific Data Matters
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Consolidating dispersed soybean papers, QTL intervals, and GWAS SNPs with explicit DOIs and genome builds supports FAIR research—making findings reusable by students, breeders, and bioinformaticians alike.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* RECENT PAPERS & HOW IT WORKS */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-14">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                  Literature Archive
                </p>
                <h2 className="mt-1 text-2xl font-bold">Recently Indexed Papers</h2>
              </div>
              <Link to="/literature" className="text-sm font-semibold text-[var(--accent)] hover:underline">
                View all {papers.length}
              </Link>
            </div>
            <div className="space-y-3.5">
              {recentPapers.map((p) => (
                <Link
                  key={p.id}
                  to={`/literature/${encodeURIComponent(p.id)}`}
                  className="surface-card block rounded-2xl p-4.5 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--accent)]">{p.journal}</span>
                    {p.year && <span className="font-mono">{p.year}</span>}
                    {p.open_access_url && (
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                        Open Access
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    {p.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {p.abstract}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold">How This Platform Works</h2>
            <div className="mt-5 space-y-3.5">
              <StepCard
                icon={<Database className="h-4.5 w-4.5" />}
                step="01"
                title="Curated Open Sources"
                desc="Papers are fetched via OpenAlex and curated alongside structured QTL/GWAS CSV tables."
              />
              <StepCard
                icon={<ShieldCheck className="h-4.5 w-4.5" />}
                step="02"
                title="Validated Static JSON"
                desc="Python Pydantic pipelines validate chromosomes (Gm01–Gm20), builds, and numeric scores."
              />
              <StepCard
                icon={<Layers className="h-4.5 w-4.5" />}
                step="03"
                title="Cross-Linked Discovery"
                desc="Explore traits, chromosomes, candidate genes, and literature from one unified interface."
              />
              <StepCard
                icon={<BookOpen className="h-4.5 w-4.5" />}
                step="04"
                title="Student-Friendly Learning"
                desc="Clickable glossary terms, interactive diagrams, and quizzes make genomics approachable."
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl border border-[#7BE6AF]/18 bg-[#102D22]/65 px-4 py-3.5">
      <p className="font-[var(--font-heading)] text-2xl font-extrabold text-[#20C878] sm:text-3xl">
        <AnimatedNumber value={value} />
      </p>
      <p className="mt-1 text-xs text-[#A9BDB1]">{label}</p>
    </div>
  );
}

function StepCard({
  icon,
  step,
  title,
  desc,
}: {
  icon: React.ReactNode;
  step: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="surface-card flex gap-3.5 rounded-2xl p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        {icon}
      </div>
      <div>
        <p className="font-mono text-[10px] font-semibold text-[var(--accent)]">STEP {step}</p>
        <h3 className="text-sm font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">{desc}</p>
      </div>
    </div>
  );
}
