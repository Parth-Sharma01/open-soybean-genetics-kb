import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Database,
  Dna,
  GitBranch,
  MousePointerClick,
  Search,
} from 'lucide-react';
import { AtlasDNA3D } from './AtlasDNA3D';

interface AtlasHeroProps {
  totalPapers: number;
  onSearch: (query: string) => void;
  onOpenGenes: () => void;
  onOpenPathways: () => void;
  onOpenDatasets: () => void;
  onOpenLiterature: (topic?: string) => void;
  onOpenAbout: () => void;
  onScrollExplore: () => void;
}

const PLANT_HOTSPOTS = [
  {
    id: 'flowers',
    label: 'Flowers',
    detail: 'Photoperiod & flowering genes (E1–E4, GmFT2a, Tof11/Tof12)',
    query: 'flowering',
    pos: 'top-[19%] left-[49%]',
  },
  {
    id: 'leaves',
    label: 'Leaves',
    detail: 'Photosynthesis, SMV & rust disease resistance pathways',
    query: 'disease resistance',
    pos: 'top-[32%] left-[24%]',
  },
  {
    id: 'pods',
    label: 'Pods & Seeds',
    detail: 'Seed protein, oil (GmFAD2), vitamin E & 100-seed weight',
    query: 'seed protein',
    pos: 'top-[47%] left-[56%]',
  },
  {
    id: 'roots',
    label: 'Roots & Nodules',
    detail: 'Nitrogen fixation, drought/salt tolerance & SCN (Rhg1)',
    query: 'nodulation',
    pos: 'top-[84%] left-[50%]',
  },
] as const;

export function AtlasHero({
  totalPapers,
  onSearch,
  onOpenGenes,
  onOpenPathways,
  onOpenDatasets,
  onOpenLiterature,
  onOpenAbout,
  onScrollExplore,
}: AtlasHeroProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeHotspot, setActiveHotspot] = useState<(typeof PLANT_HOTSPOTS)[number]['id'] | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(heroQuery.trim());
  };

  const activeSpotObj = PLANT_HOTSPOTS.find((h) => h.id === activeHotspot) || null;

  return (
    <div className="space-y-5">
      {/* MAIN HERO — "A living atlas of soybean genetics" */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[#FAF9F3] shadow-[0_12px_40px_-18px_rgba(18,55,34,0.18)] dark:bg-[#11241a]">
        {/* Ambient right-side 3D DNA helix continuously turning (fully inside card) */}
        <div className="pointer-events-none absolute right-5 top-[4%] hidden lg:block">
          <AtlasDNA3D width={150} height={260} tiltDeg={22} speed={0.014} opacity={0.34} />
        </div>

        {/* Soft drifting botanical leaf silhouette */}
        <svg
          className="atlas-float-soft pointer-events-none absolute left-[48%] top-[10%] hidden h-24 w-24 text-[#2E7D4F]/15 md:block"
          viewBox="0 0 100 100"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M50 8C24 22 14 52 24 84c30-8 52-28 54-56-6-8-16-16-28-20Z" />
        </svg>

        <div className="relative z-10 grid min-h-[380px] items-center gap-6 px-6 pt-7 pb-16 sm:px-12 lg:grid-cols-12 lg:min-h-[415px] lg:pb-14">
          {/* LEFT COLUMN — Exact typography, search pill & 4 shortcuts */}
          <div className="relative z-20 lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#617767] dark:text-[#9cb8a6]">
              GLYCINE MAX
            </p>
            <h1 className="font-serif-heading mt-3 text-[2.4rem] font-bold leading-[1.08] tracking-tight text-[#122a1b] dark:text-[#edf5ef] sm:text-[3.5rem]">
              A living atlas of
              <br />
              soybean{' '}
              <em className="font-normal italic text-[#17452B] dark:text-[#6fd197]">
                genetics
              </em>
            </h1>
            <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-[#3e5647] dark:text-[#bdd3c4]">
              Explore genes, traits, and research insights — all in one place.
            </p>

            {/* Rounded Search Pill */}
            <form
              onSubmit={handleSubmit}
              className="mt-6 flex max-w-md items-center gap-2 rounded-full border border-[#d6e0d2] bg-white p-1.5 pl-4 shadow-[0_8px_24px_-12px_rgba(18,55,34,0.2)] transition-all focus-within:border-[#2E7D4F] dark:border-[#2c523c] dark:bg-[#173123]"
            >
              <Search className="h-4 w-4 shrink-0 text-[#4f6958] dark:text-[#9ab8a5]" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Search for genes, traits, or pathways..."
                className="w-full bg-transparent text-sm text-[#123722] placeholder:text-[#6d8274] focus:outline-none dark:text-[#eef5ef] dark:placeholder:text-[#86a392]"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex h-9 w-11 shrink-0 items-center justify-center rounded-full bg-[#17452B] text-white transition-transform hover:scale-105 hover:bg-[#0f321e] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* 4 Clean Horizontal Shortcuts */}
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs font-semibold text-[#23432e] dark:text-[#c7dbce]">
              <button
                type="button"
                onClick={onOpenGenes}
                className="group inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <Dna className="h-4 w-4 text-[#2E7D4F] transition-transform group-hover:rotate-12" />
                <span>Genes &amp; Traits</span>
              </button>
              <span className="hidden h-4 w-px bg-[#cdd8c9] sm:inline-block dark:bg-[#2a4d39]" />
              <button
                type="button"
                onClick={onOpenPathways}
                className="group inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <GitBranch className="h-4 w-4 text-[#2E7D4F] transition-transform group-hover:scale-110" />
                <span>Pathways</span>
              </button>
              <span className="hidden h-4 w-px bg-[#cdd8c9] sm:inline-block dark:bg-[#2a4d39]" />
              <button
                type="button"
                onClick={onOpenDatasets}
                className="group inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <Database className="h-4 w-4 text-[#2E7D4F] transition-transform group-hover:-translate-y-0.5" />
                <span>Datasets</span>
              </button>
              <span className="hidden h-4 w-px bg-[#cdd8c9] sm:inline-block dark:bg-[#2a4d39]" />
              <button
                type="button"
                onClick={() => onOpenLiterature()}
                className="group inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#2E7D4F] transition-transform group-hover:scale-110" />
                <span>Literature</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN — Large Transparent-Cutout Soybean Plant rising from wave */}
          <div className="relative flex min-h-[300px] items-end justify-center lg:col-span-6 lg:min-h-[365px]">
            {/* Rotating subtle orbital ring shining cleanly behind transparent plant */}
            <svg
              className="atlas-orbit-spin pointer-events-none absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 sm:h-[370px] sm:w-[370px]"
              viewBox="0 0 360 360"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="180" cy="180" r="162" stroke="#2E7D4F" strokeOpacity="0.24" strokeWidth="1.2" />
              <circle cx="18" cy="180" r="4.5" fill="#4f9366" />
              <circle cx="342" cy="180" r="3" fill="#2E7D4F" opacity="0.55" />
            </svg>

            {/* Large continuously swaying transparent PNG soybean plant grounded on wave */}
            <div className="atlas-plant-sway pointer-events-none relative z-10 -mb-14 flex items-end justify-center sm:-mb-16">
              <div className="pointer-events-auto relative h-[360px] w-[260px] sm:h-[430px] sm:w-[300px]">
                <img
                  src="/images/atlas_hero_plant.png"
                  alt="Interactive Glycine max soybean plant with flowers, leaves, pods, and nodulated roots"
                  className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(18,55,34,0.12)]"
                />

                {PLANT_HOTSPOTS.map((spot) => {
                  const isActive = activeHotspot === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onMouseEnter={() => setActiveHotspot(spot.id)}
                      onMouseLeave={() => setActiveHotspot(null)}
                      onClick={() => onSearch(spot.query)}
                      aria-label={`Explore ${spot.label}`}
                      className={`atlas-hotspot absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-white shadow-md ${spot.pos} ${
                        isActive
                          ? 'h-5 w-5 bg-[#17452B] ring-4 ring-[#2E7D4F]/35'
                          : 'h-3.5 w-3.5 bg-[#2E7D4F]/90'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Interactive tooltip when hovering plant hotspots */}
            {activeSpotObj && (
              <div className="absolute bottom-2 left-1/2 z-20 w-64 -translate-x-1/2 rounded-xl border border-[#b6c8b2] bg-white/95 px-3.5 py-2 text-center shadow-lg backdrop-blur-sm dark:border-[#2e5a40] dark:bg-[#13291d]/95">
                <p className="text-xs font-bold text-[#17452B] dark:text-[#7ed4a0]">
                  {activeSpotObj.label} — Click to Explore →
                </p>
                <p className="mt-0.5 text-[11px] text-[#3e5647] dark:text-[#bdd3c4]">
                  {activeSpotObj.detail}
                </p>
              </div>
            )}

            {/* Tagline matching reference image */}
            <p className="font-serif-heading pointer-events-none absolute right-2 bottom-10 hidden text-right text-sm italic leading-snug text-[#274c34]/85 xl:block dark:text-[#9dd2b0]">
              From genes
              <br />
              to greener fields
            </p>
          </div>
        </div>

        {/* Flowing Botanical Wave Bottom Edge + Scroll to explore */}
        <div className="relative z-20 h-14 w-full overflow-hidden">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              d="M0,42 C260,110 480,10 760,55 C1040,105 1240,30 1440,52 L1440,120 L0,120 Z"
              fill="#7ba882"
              opacity="0.35"
            />
            <path
              d="M0,62 C240,108 500,12 720,42 C960,76 1240,42 1440,68 L1440,120 L0,120 Z"
              fill="#17452B"
            />
          </svg>
          <button
            type="button"
            onClick={onScrollExplore}
            className="absolute bottom-2 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#17452B]/85 px-3.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#0f321e] cursor-pointer"
          >
            <MousePointerClick className="h-3.5 w-3.5" />
            Scroll to explore
          </button>
        </div>
      </section>

      {/* 5 SIGNATURE INTERACTIVE CARDS — Exact order & alignment from reference */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {/* Card 1: Genes & Traits — Live 3D Rotating DNA */}
        <div className="atlas-card flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#FAF9F3] p-4 shadow-sm dark:bg-[#12261b]">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
                  Genes &amp; Traits
                </h3>
                <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                  Explore soybean genes and their traits.
                </p>
                <button
                  type="button"
                  onClick={onOpenGenes}
                  className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17452B] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0f321e] cursor-pointer"
                >
                  Browse Genes <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="atlas-card-visual -mr-2 -mt-1 shrink-0">
                <AtlasDNA3D width={74} height={116} tiltDeg={22} speed={0.03} opacity={0.95} />
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-2.5">
            <p className="text-[10.5px] font-bold text-[var(--text-primary)]">Key Traits</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['Stress Tolerance', 'Yield', 'Disease Resistance', 'Quality'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSearch(t)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Pathways — Animated Molecular Network */}
        <div className="atlas-card flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#FAF9F3] p-4 shadow-sm dark:bg-[#12261b]">
          <div className="flex items-start justify-between gap-1">
            <div>
              <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
                Pathways
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Discover biological pathways and networks.
              </p>
              <button
                type="button"
                onClick={onOpenPathways}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17452B] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0f321e] cursor-pointer"
              >
                Explore Pathways <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <svg
              viewBox="0 0 88 100"
              className="atlas-card-visual h-24 w-20 shrink-0"
              aria-hidden="true"
            >
              <g stroke="#2E7D4F" strokeOpacity="0.45" strokeWidth="1.5">
                <line x1="20" y1="26" x2="48" y2="18" />
                <line x1="48" y1="18" x2="72" y2="38" />
                <line x1="20" y1="26" x2="42" y2="54" />
                <line x1="48" y1="18" x2="42" y2="54" />
                <line x1="42" y1="54" x2="72" y2="38" />
                <line x1="42" y1="54" x2="66" y2="76" />
                <line x1="42" y1="54" x2="22" y2="78" />
              </g>
              {[
                { cx: 20, cy: 26, r: 6, delay: '0s' },
                { cx: 48, cy: 18, r: 7, delay: '0.4s' },
                { cx: 72, cy: 38, r: 5.5, delay: '0.9s' },
                { cx: 42, cy: 54, r: 8, delay: '0.2s' },
                { cx: 66, cy: 76, r: 5, delay: '1.1s' },
                { cx: 22, cy: 78, r: 6, delay: '0.7s' },
              ].map((n) => (
                <circle
                  key={`${n.cx}-${n.cy}`}
                  cx={n.cx}
                  cy={n.cy}
                  r={n.r}
                  fill="#4f8f63"
                  stroke="#17452B"
                  strokeWidth="1.2"
                  className="atlas-pulse-node"
                  style={{ animationDelay: n.delay }}
                />
              ))}
            </svg>
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-2.5">
            <p className="text-[10.5px] font-bold text-[var(--text-primary)]">Popular Pathways</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['MAPK Signalling', 'Photosynthesis', 'Defense Response'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSearch(p)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Datasets — Animated 3-Tier Botanical Cylinder */}
        <div className="atlas-card flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#FAF9F3] p-4 shadow-sm dark:bg-[#12261b]">
          <div className="flex items-start justify-between gap-1">
            <div>
              <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
                Datasets
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Access curated datasets and research resources.
              </p>
              <button
                type="button"
                onClick={onOpenDatasets}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17452B] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0f321e] cursor-pointer"
              >
                Browse Datasets <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <svg
              viewBox="0 0 80 100"
              className="atlas-card-visual atlas-float-soft h-24 w-18 shrink-0"
              aria-hidden="true"
            >
              {[66, 46, 26].map((y, idx) => (
                <g key={y}>
                  <path
                    d={`M14 ${y} v14 c0 5 11.6 9 26 9 s26-4 26-9 v-14`}
                    fill={idx === 0 ? '#1e4f32' : idx === 1 ? '#36754e' : '#58966d'}
                  />
                  <ellipse
                    cx="40"
                    cy={y}
                    rx="26"
                    ry="8"
                    fill={idx === 0 ? '#2f6d47' : idx === 1 ? '#4e9166' : '#7ab28a'}
                    stroke="#FAF9F3"
                    strokeWidth="1.2"
                  />
                </g>
              ))}
            </svg>
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-2.5">
            <p className="text-[10.5px] font-bold text-[var(--text-primary)]">Featured Resources</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['Genomic Data', 'Phenotypic Data', 'Expression Data'].map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={onOpenDatasets}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {res}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 4: Literature — Open Scientific Book with Fluttering Page */}
        <div className="atlas-card flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#FAF9F3] p-4 shadow-sm dark:bg-[#12261b]">
          <div className="flex items-start justify-between gap-1">
            <div>
              <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
                Literature
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Explore {totalPapers > 0 ? totalPapers.toLocaleString() : '4,000'} verified papers and references.
              </p>
              <button
                type="button"
                onClick={() => onOpenLiterature()}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17452B] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0f321e] cursor-pointer"
              >
                Search Papers <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <svg
              viewBox="0 0 90 90"
              className="atlas-card-visual h-22 w-20 shrink-0"
              aria-hidden="true"
            >
              {/* Book cover */}
              <path d="M8 64 L44 74 L82 64 L82 58 L44 68 L8 58 Z" fill="#17452B" />
              {/* Left page */}
              <path d="M10 34 Q27 30 44 40 L44 67 Q27 57 10 61 Z" fill="#f7f5ee" stroke="#2E7D4F" strokeWidth="1" />
              {/* Right fluttering page */}
              <g className="atlas-page-flutter">
                <path d="M44 40 Q61 30 80 34 L80 61 Q61 57 44 67 Z" fill="#ffffff" stroke="#2E7D4F" strokeWidth="1" />
                <line x1="51" y1="45" x2="73" y2="42" stroke="#7aa386" strokeWidth="1.2" />
                <line x1="51" y1="51" x2="73" y2="48" stroke="#7aa386" strokeWidth="1.2" />
                <line x1="51" y1="57" x2="68" y2="54" stroke="#7aa386" strokeWidth="1.2" />
              </g>
            </svg>
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-2.5">
            <p className="text-[10.5px] font-bold text-[var(--text-primary)]">Top Journals</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['Nature Genetics', 'Plant Cell', 'BMC Genomics'].map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => onSearch(j)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {j}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 5: About — Orbital Ring + Mini 3D DNA */}
        <div className="atlas-card flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#FAF9F3] p-4 shadow-sm dark:bg-[#12261b]">
          <div className="flex items-start justify-between gap-1">
            <div>
              <h3 className="font-serif-heading text-lg font-bold text-[var(--text-primary)]">
                About
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Learn more about the project and its mission.
              </p>
              <button
                type="button"
                onClick={onOpenAbout}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17452B] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0f321e] cursor-pointer"
              >
                Know More <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="atlas-card-visual relative flex h-24 w-16 shrink-0 items-center justify-center">
              <div className="atlas-orbit-spin absolute h-16 w-16 rounded-full border border-[#2E7D4F]/30" />
              <AtlasDNA3D width={46} height={74} tiltDeg={16} speed={0.024} opacity={0.85} />
            </div>
          </div>
          <div className="mt-4 border-t border-[var(--border)] pt-2.5">
            <p className="text-[10.5px] font-bold text-[var(--text-primary)]">Our Mission</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
              To build an open, accessible, and verified knowledge base for soybean genetics.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
