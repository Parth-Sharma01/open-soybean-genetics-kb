import React from 'react';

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

export const EasyToUnderstandGuide: React.FC<EasyToUnderstandGuideProps> = ({
  themeCounts,
  onSelectTheme,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <h3 className="font-serif text-lg font-bold text-[var(--forest)] dark:text-[var(--text-primary)]">
          Easy-to-Understand Visual Guide
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          New to soybean genetics? Explore what problem each research theme is solving and how scientists approach it—then click any card to browse its verified papers.
        </p>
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
    </div>
  );
};
