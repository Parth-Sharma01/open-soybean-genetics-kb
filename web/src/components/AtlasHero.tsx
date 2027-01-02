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
    pos: 'top-[19%] left-[49%]',
  },
  {
    id: 'leaves',
    label: 'Leaves',
    detail: 'Photosynthesis, SMV & rust disease resistance',
    query: 'disease resistance',
    pos: 'top-[32%] left-[24%]',
  },
  {
    id: 'pods',
    label: 'Pods & Seeds',
    detail: 'Seed protein, oil (GmFAD2), vitamin E & seed weight',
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
        {/* Ambient right-side 3D DNA helix placed harmoniously left of the plant */}
        <div className="pointer-events-none absolute right-[370px] top-12 hidden overflow-hidden lg:block xl:right-[430px]">
          <AtlasDNA3D width={135} height={230} tiltDeg={22} speed={0.012} opacity={0.32} />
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

            {/* Continuous layered plant — roots in the wave, real upper canopy rising cleanly between About & theme toggle */}
            <div className="pointer-events-none relative z-30 -mb-[72px] flex items-end justify-center sm:-mb-[82px] lg:-mt-[135px] lg:-mb-[86px] lg:w-full lg:justify-end lg:pr-[0%]">
              <div className="pointer-events-none relative h-[390px] w-[240px] sm:h-[495px] sm:w-[300px] lg:h-[605px] lg:w-[340px]">
                <img
                  src="/images/plant_layers/roots.png"
                  alt=""
                  aria-hidden="true"
                  className="plant-layer-roots pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <img
                  src="/images/plant_layers/core.png"
                  alt="Glycine max soybean plant stem, pods, and flowers"
                  className="plant-layer-stem pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <img
                  src="/images/plant_layers/leaf_ul.png"
                  alt=""
                  aria-hidden="true"
                  className="plant-layer-ul pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <img
                  src="/images/plant_layers/leaf_ll.png"
                  alt=""
                  aria-hidden="true"
                  className="plant-layer-ll pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <img
                  src="/images/plant_layers/leaf_ur.png"
                  alt=""
                  aria-hidden="true"
                  className="plant-layer-ur pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <img
                  src="/images/plant_layers/leaf_lr.png"
                  alt=""
                  aria-hidden="true"
                  className="plant-layer-lr pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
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
                      className={`atlas-hotspot pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-white shadow-md ${spot.pos} ${
                        isActive
                          ? 'h-5 w-5 bg-[#17452B] ring-4 ring-[#2E7D4F]/35'
                          : 'h-3.5 w-3.5 bg-[#2E7D4F]/90'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {activeSpotObj && (
              <div className="absolute bottom-3 left-1/2 z-40 w-64 -translate-x-1/2 rounded-xl border border-[#b6c8b2] bg-white/95 px-3.5 py-2 text-center shadow-lg dark:border-[#2e5a40] dark:bg-[#13291d]/95">
                <p className="text-xs font-bold text-[#17452B] dark:text-[#7ed4a0]">
                  {activeSpotObj.label} — Click to Explore →
                </p>
                <p className="mt-0.5 text-[11px] text-[#3e5647] dark:text-[#bdd3c4]">
                  {activeSpotObj.detail}
                </p>
              </div>
            )}

            <p className="font-serif-heading pointer-events-none absolute left-0 bottom-12 hidden text-left text-sm italic leading-snug text-[#274c34]/85 xl:block dark:text-[#9dd2b0]">
              From genes
              <br />
              to greener fields
            </p>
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
