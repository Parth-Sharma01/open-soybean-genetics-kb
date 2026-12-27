import React, { useState } from 'react';

interface EasyToUnderstandGuideProps {
  themeCounts: Record<string, number>;
  onSelectTheme: (themeId: string) => void;
}

interface GuideCard {
  id: string;
  title: string;
  subtitle: string;
  problem: string;
  steps: [string, string, string];
  illustration: React.ReactNode;
}

const CARDS: GuideCard[] = [
  {
    id: 'abiotic',
    title: 'Abiotic Stress Tolerance',
    subtitle: 'Drought, Salinity, Heat & Flooding',
    problem:
      'Extreme weather, dry soil, and high salt levels damage soybean roots and reduce nitrogen fixation, cutting crop yield.',
    steps: ['Expose plants to stress', 'Find protective genes', 'Breed resilient lines'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* Sun / heat */}
        <circle cx="34" cy="28" r="10" fill="none" stroke="#9A6B2F" strokeWidth="1.8" />
        <path d="M34 13v3M34 40v3M19 28h3M46 28h3" stroke="#9A6B2F" strokeWidth="1.6" strokeLinecap="round" />
        {/* Soil line */}
        <line x1="20" y1="62" x2="160" y2="62" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="3 3" />
        {/* Soybean plant & roots */}
        <path d="M92 62V30" stroke="var(--forest)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M92 42c-10-8-18-4-16 4 6 2 12 0 16-4Z" fill="var(--botanical)" opacity="0.85" />
        <path d="M92 36c10-8 18-4 16 4-6 2-12 0-16-4Z" fill="var(--botanical)" />
        <path d="M92 62c-4 10-12 16-18 20M92 62c2 11 8 17 16 21M92 62v22" stroke="#6E5A3E" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        {/* Shield */}
        <path d="M138 24l12 4v10c0 8-5 14-12 17-7-3-12-9-12-17V28l12-4Z" fill="var(--badge-bg)" stroke="var(--forest)" strokeWidth="1.6" />
        <path d="M133 38l3.5 3.5L144 34" fill="none" stroke="var(--forest)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'biotic',
    title: 'Biotic Stress & Disease Resistance',
    subtitle: 'Viruses, Fungi, Bacteria & Nematodes',
    problem:
      'Pathogens like Soybean Mosaic Virus, Phytophthora, and Cyst Nematodes attack leaves and roots, causing severe crop loss.',
    steps: ['Screen infected plants', 'Locate resistance loci', 'Block pathogen entry'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* Leaf */}
        <path d="M36 66c0-26 18-42 40-44-2 24-16 42-40 44Z" fill="var(--botanical)" opacity="0.85" stroke="var(--forest)" strokeWidth="1.5" />
        <path d="M36 66L68 30" stroke="var(--forest)" strokeWidth="1.4" strokeLinecap="round" />
        {/* Pathogen blocked */}
        <circle cx="118" cy="46" r="10" fill="none" stroke="#8C3B2B" strokeWidth="1.6" />
        <path d="M118 32v4M118 56v4M104 46h4M128 46h4" stroke="#8C3B2B" strokeWidth="1.5" strokeLinecap="round" />
        {/* Barrier */}
        <line x1="94" y1="22" x2="94" y2="74" stroke="var(--forest)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M142 36l12 10-12 10" fill="none" stroke="var(--forest)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'validated_genes',
    title: 'Validated Genes & CRISPR',
    subtitle: 'Functional Genomics & Gene Editing',
    problem:
      'Knowing which exact gene controls a trait—and editing it precisely—is essential to improve protein, oil, and plant architecture.',
    steps: ['Target candidate gene', 'Edit DNA with CRISPR', 'Confirm trait change'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* DNA double strand */}
        <path d="M24 34c20 0 20 28 40 28s20-28 40-28 20 28 40 28" fill="none" stroke="var(--forest)" strokeWidth="2" />
        <path d="M24 62c20 0 20-28 40-28s20 28 40 28 20-28 40-28" fill="none" stroke="var(--botanical)" strokeWidth="2" />
        {/* CRISPR cut highlight */}
        <rect x="76" y="24" width="16" height="48" rx="4" fill="var(--badge-bg)" stroke="#9A6B2F" strokeWidth="1.5" strokeDasharray="3 2" />
        <circle cx="84" cy="48" r="3.5" fill="#9A6B2F" />
      </svg>
    ),
  },
  {
    id: 'qtl',
    title: 'QTL Mapping',
    subtitle: 'Finding Trait Regions on Chromosomes',
    problem:
      'Most important traits like yield and seed weight are controlled by multiple chromosome regions rather than a single gene.',
    steps: ['Cross two parent lines', 'Measure offspring traits', 'Pinpoint chromosome region'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* Chromosome bar */}
        <rect x="26" y="54" width="128" height="12" rx="6" fill="var(--badge-bg)" stroke="var(--forest)" strokeWidth="1.5" />
        <rect x="74" y="54" width="28" height="12" fill="var(--botanical)" />
        {/* LOD peak curve */}
        <path d="M28 48c20 0 36-2 46-24 6-14 14-14 20 0 10 22 26 24 58 24" fill="none" stroke="var(--forest)" strokeWidth="2" />
        <line x1="26" y1="36" x2="154" y2="36" stroke="#9A6B2F" strokeWidth="1.2" strokeDasharray="3 3" />
      </svg>
    ),
  },
  {
    id: 'gwas',
    title: 'GWAS (Genome-Wide Association)',
    subtitle: 'Scanning Thousands of SNPs Across Varieties',
    problem:
      'Researchers need to scan hundreds of diverse soybean varieties at once to find natural DNA variations linked to valuable traits.',
    steps: ['Sequence diverse panel', 'Test millions of SNPs', 'Identify top trait peaks'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* Baseline */}
        <line x1="22" y1="70" x2="158" y2="70" stroke="var(--border)" strokeWidth="1.5" />
        <line x1="22" y1="34" x2="158" y2="34" stroke="#9A6B2F" strokeWidth="1.2" strokeDasharray="3 3" />
        {/* Manhattan dots */}
        {[30, 38, 46, 54, 62, 70, 78, 86, 94, 102, 110, 118, 126, 134, 142, 150].map((x, i) => {
          const isPeak = i === 5 || i === 11;
          const y = isPeak ? 20 + (i === 11 ? 4 : 0) : 54 + ((i * 7) % 12);
          return (
            <circle
              key={x}
              cx={x}
              cy={y}
              r={isPeak ? 3.5 : 2.2}
              fill={isPeak ? '#9A6B2F' : 'var(--botanical)'}
            />
          );
        })}
      </svg>
    ),
  },
  {
    id: 'sequencing',
    title: 'Sequencing & Pangenomes',
    subtitle: 'Reference Genomes & Structural Variation',
    problem:
      'A single reference genome misses genes present in wild and diverse cultivated soybeans; pangenomes capture the full genetic diversity.',
    steps: ['Sequence diverse lines', 'Assemble pangenome', 'Discover novel genes'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        {/* Stacked genome tracks */}
        <rect x="26" y="24" width="128" height="8" rx="4" fill="var(--forest)" opacity="0.85" />
        <rect x="26" y="40" width="96" height="8" rx="4" fill="var(--botanical)" />
        <rect x="128" y="40" width="26" height="8" rx="4" fill="#9A6B2F" />
        <rect x="26" y="56" width="60" height="8" rx="4" fill="var(--botanical)" opacity="0.7" />
        <rect x="92" y="56" width="62" height="8" rx="4" fill="var(--forest)" opacity="0.65" />
      </svg>
    ),
  },
  {
    id: 'seed_quality',
    title: 'Seed Quality & Composition',
    subtitle: 'Protein, Oil, Isoflavones & Vitamins',
    problem:
      'Soybean seeds are a major global source of plant protein and oil, but boosting protein often reduces oil content—scientists study how to balance both.',
    steps: ['Measure seed nutrients', 'Find metabolic genes', 'Improve nutrition'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        <ellipse cx="62" cy="48" rx="22" ry="15" fill="var(--badge-bg)" stroke="var(--forest)" strokeWidth="1.8" />
        <ellipse cx="62" cy="48" rx="11" ry="7" fill="var(--botanical)" opacity="0.75" />
        <rect x="102" y="28" width="52" height="10" rx="5" fill="var(--forest)" opacity="0.85" />
        <rect x="102" y="44" width="40" height="10" rx="5" fill="var(--botanical)" />
        <rect x="102" y="60" width="30" height="10" rx="5" fill="#9A6B2F" />
      </svg>
    ),
  },
  {
    id: 'yield_architecture',
    title: 'Yield & Plant Architecture',
    subtitle: 'Pods, Seed Weight & Nitrogen Fixation',
    problem:
      'Plant height, branching, pod number, and root nitrogen fixation directly determine how much grain each soybean plant produces.',
    steps: ['Measure plant traits', 'Map growth regulators', 'Optimize plant form'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        <path d="M90 74V22" stroke="var(--forest)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M90 54L64 38M90 44L116 30" stroke="var(--forest)" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="62" cy="36" rx="8" ry="4" fill="var(--botanical)" />
        <ellipse cx="118" cy="28" rx="8" ry="4" fill="var(--botanical)" />
        <circle cx="84" cy="76" r="3" fill="#9A6B2F" />
        <circle cx="96" cy="78" r="3" fill="#9A6B2F" />
      </svg>
    ),
  },
  {
    id: 'flowering_maturity',
    title: 'Flowering & Maturity',
    subtitle: 'Photoperiod & Regional Adaptation',
    problem:
      'Soybean is sensitive to day length; varieties bred for one latitude may flower too early or too late in another region.',
    steps: ['Track day-length response', 'Identify E/FT genes', 'Adapt to new regions'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        <circle cx="52" cy="48" r="16" fill="none" stroke="#9A6B2F" strokeWidth="1.8" />
        <path d="M52 26v5M52 65v5M30 48h5M69 48h5" stroke="#9A6B2F" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M84 48h26" stroke="var(--forest)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M104 42l6 6-6 6" fill="none" stroke="var(--forest)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="132" cy="48" r="12" fill="var(--badge-bg)" stroke="var(--forest)" strokeWidth="1.6" />
        <circle cx="132" cy="48" r="5" fill="var(--botanical)" />
      </svg>
    ),
  },
  {
    id: 'genomic_selection',
    title: 'Genomic Selection & AI',
    subtitle: 'Predictive Breeding & Multi-Omics',
    problem:
      'Testing thousands of crosses in the field takes years; predictive models use DNA markers to select top-performing lines earlier.',
    steps: ['Collect DNA + trait data', 'Train prediction model', 'Select elite lines'],
    illustration: (
      <svg viewBox="0 0 180 96" className="h-24 w-full" aria-hidden="true">
        <rect x="4" y="6" width="172" height="84" rx="10" fill="var(--surface-muted)" stroke="var(--border)" />
        <circle cx="42" cy="34" r="6" fill="var(--botanical)" />
        <circle cx="42" cy="62" r="6" fill="var(--botanical)" />
        <circle cx="90" cy="48" r="7" fill="var(--forest)" />
        <circle cx="138" cy="48" r="8" fill="#9A6B2F" />
        <path d="M48 34L83 46M48 62L83 50M97 48H130" stroke="var(--forest)" strokeWidth="1.6" />
      </svg>
    ),
  },
];

const PLANT_PARTS = [
  {
    id: 'leaves',
    label: 'Leaves & Canopy',
    traits: 'Disease resistance (SMV, rust), photosynthesis, and drought/heat tolerance.',
    themes: ['biotic', 'abiotic'],
  },
  {
    id: 'flowers',
    label: 'Flowers & Photoperiod',
    traits: 'Flowering time, day-length sensitivity, and regional maturity adaptation.',
    themes: ['flowering_maturity', 'validated_genes'],
  },
  {
    id: 'pods',
    label: 'Pods & Seeds',
    traits: 'Seed protein, oil, fatty acids, vitamin E, 100-seed weight, and pod number.',
    themes: ['seed_quality', 'yield_architecture'],
  },
  {
    id: 'roots',
    label: 'Roots & Nodules',
    traits: 'Nitrogen fixation, root architecture, salinity/drought tolerance, and SCN defense.',
    themes: ['abiotic', 'biotic', 'yield_architecture'],
  },
] as const;

const GLOSSARY_TERMS = [
  {
    term: 'QTL (Quantitative Trait Locus)',
    meaning: 'A stretch of DNA on a chromosome linked to a trait like seed weight or yield.',
    example: 'Example: Mapping a region on chromosome Gm01 that increases pod number.',
  },
  {
    term: 'GWAS',
    meaning: 'Scanning hundreds of soybean varieties at once to find DNA markers linked to a trait.',
    example: 'Example: Finding SNPs associated with drought tolerance across 300 cultivars.',
  },
  {
    term: 'SNP',
    meaning: 'A single-letter DNA difference (e.g., A vs. G) between two soybean plants.',
    example: 'Example: A SNP inside a gene that changes seed oil composition.',
  },
  {
    term: 'CRISPR-Cas9',
    meaning: 'A precise molecular tool that edits a specific gene to test or improve a trait.',
    example: 'Example: Editing GmFAD2 to produce healthier oleic acid levels in soybean oil.',
  },
  {
    term: 'Pangenome',
    meaning: 'The complete set of genes across many wild and cultivated soybeans, not just one reference.',
    example: 'Example: Discovering stress-tolerance genes missing from Williams 82.',
  },
  {
    term: 'Candidate Gene',
    meaning: 'A specific gene inside a QTL or GWAS region suspected of controlling the trait.',
    example: 'Example: Rhg1 for Soybean Cyst Nematode resistance.',
  },
] as const;

export const EasyToUnderstandGuide: React.FC<EasyToUnderstandGuideProps> = ({
  themeCounts,
  onSelectTheme,
}) => {
  const [selectedPart, setSelectedPart] = useState<(typeof PLANT_PARTS)[number]['id']>('pods');
  const [selectedTerm, setSelectedTerm] = useState<string>(GLOSSARY_TERMS[0].term);
  const activePart = PLANT_PARTS.find((p) => p.id === selectedPart) || PLANT_PARTS[2];
  const activeTerm = GLOSSARY_TERMS.find((g) => g.term === selectedTerm) || GLOSSARY_TERMS[0];
  const maxThemeCount = Math.max(1, ...CARDS.map((c) => themeCounts[c.id] ?? 0));

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <h3 className="font-serif text-lg font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
          Easy-to-Understand Visual Guide
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          New to soybean genetics? Explore the plant anatomy, how a genetics study works, soybean&apos;s 20 chromosomes, and what problem each research theme is solving.
        </p>
      </div>

      {/* 1. INTERACTIVE SOYBEAN PLANT ANATOMY + 2. RESEARCH FOCUS BAR CHART */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
            1. Interactive Soybean Plant Anatomy
          </h4>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Click a plant part to see which traits and research themes study it.
          </p>
          <div className="mt-3 grid items-center gap-4 sm:grid-cols-[220px_1fr]">
            <div className="relative mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-xl border border-[var(--border)] bg-[#FAF9F4] shadow-sm">
              <img
                src="/images/soybean_anatomy_guide.jpg"
                alt="Detailed botanical illustration of Glycine max soybean plant anatomy showing leaves, flowers, pods, seeds, and root nodules"
                className="h-full w-full object-contain"
              />
              {(
                [
                  { id: 'flowers', label: 'Flowers', pos: 'top-[27%] left-[52%]' },
                  { id: 'leaves', label: 'Leaves', pos: 'top-[24%] left-[68%]' },
                  { id: 'pods', label: 'Pods', pos: 'top-[55%] left-[44%]' },
                  { id: 'roots', label: 'Roots', pos: 'top-[77%] left-[51%]' },
                ] as const
              ).map((spot) => {
                const active = selectedPart === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setSelectedPart(spot.id)}
                    aria-label={`Select ${spot.label}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all ${spot.pos}`}
                  >
                    <span
                      className={`flex items-center justify-center rounded-full border-2 transition-all ${
                        active
                          ? 'h-7 w-7 border-white bg-[var(--forest)]/90 text-white ring-4 ring-[#9A6B2F]/60 shadow-md'
                          : 'h-4 w-4 border-white bg-[var(--botanical)]/85 hover:scale-125'
                      }`}
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-white" />}
                    </span>
                    {active && (
                      <span className="mt-1 block whitespace-nowrap rounded bg-[var(--forest)] px-1.5 py-0.5 text-[9px] font-bold text-white shadow">
                        {spot.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {PLANT_PARTS.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setSelectedPart(part.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      selectedPart === part.id
                        ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-primary)]'
                    }`}
                  >
                    {part.label}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <div className="text-xs font-bold text-[var(--forest)] dark:text-[#9de0b5]">
                  {activePart.label}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                  {activePart.traits}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {activePart.themes.map((tid) => {
                    const card = CARDS.find((c) => c.id === tid);
                    if (!card) return null;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onSelectTheme(tid)}
                        className="rounded-md bg-[var(--badge-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--forest)] hover:underline dark:text-[#9de0b5] cursor-pointer"
                      >
                        {card.title} ({themeCounts[tid] ?? 0}) →
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LIVE RESEARCH FOCUS BAR CHART */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
            2. Research Focus Across 738 Verified Papers
          </h4>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Click any bar to jump straight to those verified papers.
          </p>
          <div className="mt-3 space-y-2">
            {CARDS.map((c) => {
              const count = themeCounts[c.id] ?? 0;
              const pct = Math.max(4, Math.round((count / maxThemeCount) * 100));
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectTheme(c.id)}
                  className="group flex w-full items-center gap-2 text-left cursor-pointer"
                >
                  <span className="w-40 shrink-0 truncate text-[11px] font-medium text-[var(--text-primary)] group-hover:text-[var(--forest)]">
                    {c.title}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--botanical)] transition-all group-hover:bg-[var(--forest)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. HOW A SOYBEAN GENETICS STUDY WORKS + 4. 20 CHROMOSOMES STRIP */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
            3. How a Soybean Genetics Study Works
          </h4>
          <img
            src="/images/soybean_genetics_workflow.jpg"
            alt="Four-stage soybean genetics workflow from field plant to DNA mapping, CRISPR gene editing, and improved pods"
            className="mt-2.5 h-auto w-full rounded-lg border border-[var(--border)] bg-[#FAF9F4] object-contain"
          />
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { step: '1. Observe', desc: 'Measure yield, stress, or seed trait in field' },
              { step: '2. Scan DNA', desc: 'Find chromosome regions via QTL or GWAS' },
              { step: '3. Validate', desc: 'Test candidate gene with CRISPR or RNA-seq' },
              { step: '4. Breed', desc: 'Select elite lines for improved varieties' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2.5"
              >
                <div className="text-xs font-bold text-[var(--forest)] dark:text-[#9de0b5]">
                  {item.step}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
                4. Soybean&apos;s 20 Chromosomes (2n = 40)
              </h4>
              <div className="flex items-center gap-3 text-[10px] font-semibold text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[var(--botanical)]" /> QTL Region
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#9A6B2F]" /> GWAS SNP
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[var(--forest)]" /> Gene
                </span>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-10 gap-1.5">
              {Array.from({ length: 20 }, (_, i) => {
                const num = String(i + 1).padStart(2, '0');
                return (
                  <div key={num} className="flex flex-col items-center gap-1">
                    <div className="relative h-9 w-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)]">
                      <div
                        className="absolute inset-x-0 rounded-full bg-[var(--botanical)] opacity-75"
                        style={{ top: `${18 + ((i * 13) % 35)}%`, height: '24%' }}
                      />
                      <div
                        className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#9A6B2F]"
                        style={{ top: `${30 + ((i * 19) % 45)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[9px] text-[var(--text-secondary)]">
                      {num}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <div className="text-[11px] font-bold text-[var(--forest)] dark:text-[#9de0b5]">
                  Why 2n = 40 Chromosomes?
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  Cultivated soybean (<span className="italic">Glycine max</span>) carries 20 chromosome pairs (Gm01–Gm20, ~1.1 Gb genome) shaped by ancient genome duplications—meaning many traits have backup gene copies across chromosomes.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2">
                  <div className="text-[11px] font-bold text-[var(--botanical)]">QTL Region</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[var(--text-secondary)]">
                    Wide chromosome band linked to a trait in biparental crosses.
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2">
                  <div className="text-[11px] font-bold text-[#9A6B2F]">GWAS SNP</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[var(--text-secondary)]">
                    Single-letter DNA marker pinpointed across diverse varieties.
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2">
                  <div className="text-[11px] font-bold text-[var(--forest)] dark:text-[#9de0b5]">Candidate Gene</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[var(--text-secondary)]">
                    Specific <span className="font-mono">Glyma</span> gene inside a locus tested for function.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <a
            href="https://lohanilab.github.io/soyQTLdb/map"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--badge-bg)] px-3 py-2 text-xs font-semibold text-[var(--forest)] transition hover:border-[var(--botanical)] dark:text-[#9de0b5]"
          >
            Explore Mapped Loci on SoybeanQTLdb Chromosome Map ↗
          </a>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card) => {
          const count = themeCounts[card.id] ?? 0;
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
            >
              <div>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
                      {card.title}
                    </h4>
                    <p className="text-[11px] text-[var(--text-secondary)]">{card.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--badge-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--forest)] dark:text-[#9de0b5]">
                    {count} papers
                  </span>
                </div>

                <div className="mb-3">{card.illustration}</div>

                <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                  <span className="font-semibold text-[var(--forest)] dark:text-[#9de0b5]">
                    Problem:{' '}
                  </span>
                  {card.problem}
                </p>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  {card.steps.map((step, idx) => (
                    <React.Fragment key={step}>
                      <span className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 font-medium text-[var(--text-primary)]">
                        {step}
                      </span>
                      {idx < card.steps.length - 1 && (
                        <span className="font-bold text-[var(--botanical)]">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectTheme(card.id)}
                className="mt-4 w-full rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Browse {count} Verified Papers →
              </button>
            </div>
          );
        })}
      </div>

      {/* 5. KEY TERMS MADE SIMPLE + 6. HOW TO READ A PAPER IN 60 SECONDS */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
            5. Key Terms Made Simple
          </h4>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Click any term to see a plain-English explanation and soybean example.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {GLOSSARY_TERMS.map((g) => (
              <button
                key={g.term}
                type="button"
                onClick={() => setSelectedTerm(g.term)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  selectedTerm === g.term
                    ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                    : 'border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-primary)]'
                }`}
              >
                {g.term}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <div className="text-xs font-bold text-[var(--forest)] dark:text-[#9de0b5]">
              {activeTerm.term}
            </div>
            <p className="mt-1 text-xs text-[var(--text-primary)]">{activeTerm.meaning}</p>
            <p className="mt-1 text-[11px] italic text-[var(--text-secondary)]">
              {activeTerm.example}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h4 className="text-sm font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
            6. How to Read a Paper in 60 Seconds
          </h4>
          <div className="mt-3 space-y-2.5">
            {[
              {
                num: 'Step 1',
                title: 'Check the Title & Theme',
                desc: 'Identify the trait or stress (e.g., drought, seed protein, SCN resistance).',
              },
              {
                num: 'Step 2',
                title: 'Spot the Method',
                desc: 'Look for QTL mapping, GWAS, RNA-seq, or CRISPR-Cas9 in the abstract.',
              },
              {
                num: 'Step 3',
                title: 'Verify & Explore',
                desc: 'Use the DOI, PubMed, or Detected Gene pills to trace the original data.',
              },
            ].map((s) => (
              <div
                key={s.num}
                className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2.5"
              >
                <span className="shrink-0 rounded-md bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--forest)] dark:text-[#9de0b5]">
                  {s.num}
                </span>
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">{s.title}</div>
                  <p className="text-[11px] text-[var(--text-secondary)]">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
