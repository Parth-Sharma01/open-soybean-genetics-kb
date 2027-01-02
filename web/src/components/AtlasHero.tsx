import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Database,
  Info,
  MousePointerClick,
  Search,
  ShieldCheck,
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
    region: 'top-[13%] left-[38%] h-[16%] w-[26%] rounded-full',
  },
  {
    id: 'leaves',
    label: 'Leaves',
    detail: 'Photosynthesis, SMV & rust disease resistance',
    query: 'disease resistance',
    region: 'top-[22%] left-[6%] h-[28%] w-[34%] rounded-full',
  },
  {
    id: 'leaves_right',
    label: 'Leaves',
    detail: 'Photosynthesis, SMV & rust disease resistance',
    query: 'disease resistance',
    region: 'top-[20%] left-[60%] h-[27%] w-[36%] rounded-full',
  },
  {
    id: 'pods',
    label: 'Pods & Seeds',
    detail: 'Seed protein, oil (GmFAD2), vitamin E & seed weight',
    query: 'seed protein',
    region: 'top-[40%] left-[34%] h-[29%] w-[40%] rounded-full',
  },
  {
    id: 'roots',
    label: 'Roots & Nodules',
    detail: 'Nitrogen fixation, drought/salt tolerance & SCN (Rhg1)',
    query: 'nodulation',
    region: 'top-[72%] left-[18%] h-[24%] w-[64%] rounded-full',
  },
] as const;

export function AtlasHero({
  totalPapers,
  onSearch,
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
    <div className="space-y-6">
      {/* MAIN HERO — z-30 so the real soybean plant grows continuously ABOVE the ivory nav bar */}
      <section className="relative z-30 rounded-3xl border border-[var(--border)] bg-[#FAF9F3] shadow-[0_10px_34px_-18px_rgba(18,55,34,0.16)] dark:bg-[#11241a]">
        {/* Ambient right-side 3D DNA helix filling center-right breathing space */}
        <div className="pointer-events-none absolute right-[375px] top-12 hidden overflow-hidden lg:block xl:right-[430px]">
          <AtlasDNA3D width={160} height={270} tiltDeg={22} speed={0.012} opacity={0.34} />
        </div>

        <div className="relative z-10 grid min-h-[390px] items-center gap-6 px-6 pt-8 pb-16 sm:px-12 lg:grid-cols-12 lg:min-h-[450px] lg:pb-14">
          {/* LEFT COLUMN — Exact editorial typography & minimal search bar */}
          <div className="relative z-20 lg:col-span-6">
            <p className="hero-enter-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#617767] dark:text-[#9cb8a6]">
              GLYCINE MAX
            </p>
            <h1 className="hero-enter-1 font-serif-heading mt-3 text-[2.5rem] font-bold leading-[1.06] tracking-tight text-[#122a1b] dark:text-[#edf5ef] sm:text-[3.65rem]">
              A living atlas of
              <br />
              soybean{' '}
              <em className="font-normal italic text-[#17452B] dark:text-[#6fd197]">
                genetics.
              </em>
            </h1>
            <p className="hero-enter-2 mt-4 max-w-md text-[15px] leading-relaxed text-[#3e5647] dark:text-[#bdd3c4]">
              A curated scientific archive of published soybean research, QTL mapping resources, and verified provenance.
            </p>

            {/* Minimal Search Pill */}
            <form
              onSubmit={handleSubmit}
              className="hero-enter-3 mt-6 flex max-w-md items-center gap-2 rounded-full border border-[#d6e0d2] bg-white p-1.5 pl-4 shadow-[0_6px_18px_-10px_rgba(18,55,34,0.16)] transition-colors focus-within:border-[#2E7D4F] dark:border-[#2c523c] dark:bg-[#173123]"
            >
              <Search className="h-4 w-4 shrink-0 text-[#4f6958] dark:text-[#9ab8a5]" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Search papers, genes, or DOIs..."
                className="w-full min-w-0 bg-transparent text-sm text-[#123722] placeholder:text-[#6d8274] focus:outline-none dark:text-[#eef5ef] dark:placeholder:text-[#86a392]"
              />
              <button
                type="submit"
                aria-label="Search literature"
                className="flex h-9 w-11 shrink-0 items-center justify-center rounded-full bg-[#17452B] text-white transition-transform hover:scale-105 hover:bg-[#0f321e] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Minimal Shortcuts */}
            <div className="hero-enter-3 mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#23432e] dark:text-[#c7dbce]">
              <button
                type="button"
                onClick={() => onOpenLiterature()}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#2E7D4F]" />
                <span>Literature</span>
              </button>
              <span className="hidden h-4 w-px bg-[#cdd8c9] sm:inline-block dark:bg-[#2a4d39]" />
              <button
                type="button"
                onClick={onOpenDatasets}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <Database className="h-4 w-4 text-[#2E7D4F]" />
                <span>soyQTLdb</span>
              </button>
              <span className="hidden h-4 w-px bg-[#cdd8c9] sm:inline-block dark:bg-[#2a4d39]" />
              <button
                type="button"
                onClick={onOpenAbout}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#17452B] dark:hover:text-[#7ed4a0] cursor-pointer"
              >
                <Info className="h-4 w-4 text-[#2E7D4F]" />
                <span>About</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN — Layered, Independently Animated Soybean Plant */}
          <div className="hero-enter-4 relative flex min-h-[330px] items-end justify-center lg:col-span-6 lg:min-h-[385px]">
            {/* Rotating subtle orbital ring aligned with the shifted plant */}
            <svg
              className="atlas-orbit-spin pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 sm:h-[370px] sm:w-[370px] lg:left-auto lg:right-[0%] lg:translate-x-0"
              viewBox="0 0 360 360"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="180" cy="180" r="162" stroke="#2E7D4F" strokeOpacity="0.24" strokeWidth="1.2" />
              <circle cx="18" cy="180" r="4.5" fill="#4f9366" />
              <circle cx="342" cy="180" r="3" fill="#2E7D4F" opacity="0.55" />
            </svg>

            {/* Continuous single-PNG living soybean plant — zero double-image ghosting, dot-free interactive regions */}
            <div className="pointer-events-none relative z-30 -mb-[72px] flex items-end justify-center sm:-mb-[82px] lg:-mt-[140px] lg:-mb-[86px] lg:w-full lg:justify-end lg:pr-0">
              <div className="plant-single-living pointer-events-none relative h-[415px] w-[250px] sm:h-[520px] sm:w-[315px] lg:h-[625px] lg:w-[365px] xl:h-[645px] xl:w-[380px]">
                <img
                  src="/images/atlas_hero_plant.png"
                  alt="Glycine max soybean plant — hover over flowers, leaves, pods, or roots to explore literature"
                  className="pointer-events-none h-full w-full object-contain object-bottom"
                />

                {/* Invisible organ-level interactive regions — pure botanical art at rest, soft glow highlight on hover */}
                {PLANT_HOTSPOTS.map((spot) => {
                  const isActive = activeHotspot === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onMouseEnter={() => setActiveHotspot(spot.id)}
                      onMouseLeave={() => setActiveHotspot(null)}
                      onFocus={() => setActiveHotspot(spot.id)}
                      onBlur={() => setActiveHotspot(null)}
                      onClick={() => onSearch(spot.query)}
                      aria-label={`Explore ${spot.label} literature: ${spot.detail}`}
                      className={`pointer-events-auto absolute cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2E7D4F] ${spot.region} ${
                        isActive
                          ? 'bg-[#2E7D4F]/14 ring-1 ring-[#2E7D4F]/45 shadow-[0_0_28px_rgba(46,125,79,0.28)] dark:bg-[#6fd197]/15 dark:ring-[#6fd197]/50'
                          : 'bg-transparent ring-0'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {activeSpotObj && (
              <div className="pointer-events-none absolute bottom-10 left-4 z-40 w-64 rounded-xl border border-[#b6c8b2] bg-[#FAF9F3]/95 px-3.5 py-2.5 text-left shadow-lg backdrop-blur-xs transition-all dark:border-[#2e5a40] dark:bg-[#13291d]/95">
                <p className="font-serif-heading text-[15px] font-bold leading-tight text-[#17452B] dark:text-[#7ed4a0]">
                  {activeSpotObj.label}
                  <span className="ml-1.5 font-sans text-[11px] font-semibold">→</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#3e5647] dark:text-[#bdd3c4]">
                  {activeSpotObj.detail}
                </p>
              </div>
            )}

            {!activeSpotObj && (
              <p className="font-serif-heading pointer-events-none absolute -left-4 bottom-12 hidden text-left text-[15px] italic leading-snug text-[#274c34]/85 xl:block dark:text-[#9dd2b0]">
                From genes
                <br />
                to greener fields
                <span className="mt-1.5 block font-sans text-[10px] font-medium not-italic tracking-wide text-[#5a7361] dark:text-[#89ab95]">
                  Hover plant to explore
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Flowing Botanical Wave Bottom Edge */}
        <div className="relative z-20 h-14 w-full overflow-hidden rounded-b-3xl">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="atlas-wave-drift absolute -left-[3%] inset-y-0 h-full w-[106%]"
            aria-hidden="true"
          >
            <path
              d="M0,42 C260,110 480,10 760,55 C1040,105 1240,30 1440,52 L1440,120 L0,120 Z"
              className="fill-[#7ba882]/40 dark:fill-[#4d9c6d]/35"
            />
          </svg>
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              d="M0,62 C240,108 500,12 720,42 C960,76 1240,42 1440,68 L1440,120 L0,120 Z"
              className="fill-[#17452B] dark:fill-[#1d5133]"
            />
          </svg>
          <button
            type="button"
            onClick={onScrollExplore}
            className="absolute bottom-2 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#17452B]/85 px-3.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#0f321e] dark:bg-[#102e1d]/85 cursor-pointer"
          >
            <MousePointerClick className="h-3.5 w-3.5" />
            Scroll to explore
          </button>
        </div>
      </section>

      {/* EDITORIAL LOWER PREVIEW BAND — calm spacing, subtle hairline dividers */}
      <section className="grid divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[#FAF9F3]/60 px-2 md:grid-cols-3 md:divide-x md:divide-y-0 dark:bg-[#102218]/60">
        <div className="flex flex-col justify-between px-6 py-7 transition-colors hover:bg-[#FAF9F3] dark:hover:bg-[#13291d]">
          <div>
            <div className="flex items-center gap-2 text-[#17452B] dark:text-[#7ed4a0]">
              <BookOpen className="h-4 w-4 shrink-0" />
              <h3 className="font-serif-heading text-[1.25rem] font-semibold tracking-tight text-[var(--text-primary)]">
                Literature Archive
              </h3>
            </div>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Search {totalPapers > 0 ? totalPapers.toLocaleString() : '4,000'} verified soybean genetics papers across PubMed, Crossref, and Europe PMC.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLiterature()}
            className="editorial-link mt-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17452B] dark:text-[#7ed4a0] cursor-pointer"
          >
            Search Papers <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col justify-between px-6 py-7 transition-colors hover:bg-[#FAF9F3] dark:hover:bg-[#13291d]">
          <div>
            <div className="flex items-center gap-2 text-[#17452B] dark:text-[#7ed4a0]">
              <Database className="h-4 w-4 shrink-0" />
              <h3 className="font-serif-heading text-[1.25rem] font-semibold tracking-tight text-[var(--text-primary)]">
                QTL &amp; GWAS (soyQTLdb)
              </h3>
            </div>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Direct portal to Lohani Lab&apos;s SoybeanQTLdb v1.0 for mapped QTLs, GWAS loci, Meta-QTL, and cloned genes.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDatasets}
            className="editorial-link mt-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17452B] dark:text-[#7ed4a0] cursor-pointer"
          >
            Open Portal <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col justify-between px-6 py-7 transition-colors hover:bg-[#FAF9F3] dark:hover:bg-[#13291d]">
          <div>
            <div className="flex items-center gap-2 text-[#17452B] dark:text-[#7ed4a0]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <h3 className="font-serif-heading text-[1.25rem] font-semibold tracking-tight text-[var(--text-primary)]">
                About &amp; Provenance
              </h3>
            </div>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Open, zero-hallucination academic resource developed under Dr. Neeta Lohani, Thapar Institute of Engineering &amp; Technology.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAbout}
            className="editorial-link mt-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold tracking-wide text-[#17452B] dark:text-[#7ed4a0] cursor-pointer"
          >
            Know More <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
