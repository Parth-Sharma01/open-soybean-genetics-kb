import { ArrowRight } from 'lucide-react';
import { AtlasDNA3D } from './AtlasDNA3D';

interface MethodologySectionProps {
  onOpenVerified: () => void;
  onOpenPending: () => void;
  onOpenSoyQtlDb: () => void;
}

const METHODOLOGY_CARDS = [
  {
    id: 'sources',
    title: '1. Official Data Sources',
    body: 'Literature is retrieved via documented APIs: NCBI PubMed E-utilities (esearch + efetch XML), Europe PMC REST API, and Crossref REST API for independent DOI metadata verification.',
    image: '/images/methodology/sources.png',
    imageAlt: 'Stack of academic reference books with soybean leaves',
    actionLabel: 'Browse Verified Archive',
    actionKey: 'verified' as const,
  },
  {
    id: 'verification',
    title: '2. Visible Four-Tier Verification Status',
    body: 'Every record is classified as VERIFIED, PARTIALLY VERIFIED, REQUIRES REVIEW, or REJECTED. Only VERIFIED records appear in the default archive; Pending Cross-Check and Rejected records live in separate transparent tabs.',
    image: '/images/methodology/verification.png',
    imageAlt: 'Verification shield emblem with soybean leaves',
    actionLabel: 'View Verification Tabs',
    actionKey: 'verified' as const,
  },
  {
    id: 'validation',
    title: '3. Strict Null Rule & Placeholder Blacklist',
    body: "Missing values are stored as null and shown as 'Not reported' — never inferred. Automated checks reject placeholder strings ('-', 'n/a', 'nil', 'none', 'nan', '–') and implausible values (LOD > 200, PVE > 100, coordinates outside Wm82.a4 chromosome bounds).",
    image: '/images/methodology/validation.png',
    imageAlt: 'Magnifying glass inspecting DNA helix lines',
    actionLabel: 'Inspect Verified Records',
    actionKey: 'verified' as const,
  },
  {
    id: 'dates',
    title: '4. Online vs. Issue Publication Dates',
    body: "Online-ahead-of-print papers published in late 2026 may carry a 2027 print issue year. Both dates are preserved separately (date_published_online and date_issue) and labeled 'Ahead of Print'.",
    image: '/images/methodology/dates.png',
    imageAlt: 'Botanical desk calendar and pocket clock',
    actionLabel: 'Explore by Year',
    actionKey: 'verified' as const,
  },
  {
    id: 'crossmatch',
    title: '5. Bidirectional soyQTLdb Cross-Matching',
    body: "Every paper DOI is matched read-only against SoybeanQTLdb v1.0's 1,888 publications, flagging which 2026 studies are already indexed (with locus counts) vs. newly discovered candidates for future curation.",
    image: '/images/methodology/crossmatch.png',
    imageAlt: 'Genetic network graph with soybean sprouts',
    actionLabel: 'Open SoybeanQTLdb Portal',
    actionKey: 'soyqtldb' as const,
  },
  {
    id: 'audit',
    title: '6. Audit Trail & Human Review Gate',
    body: 'A weekly GitHub Actions workflow runs pipeline/ingest_literature.py --mode discover into data/review_queue.json. Nothing is auto-published. All approvals and rejections are logged in data/audit/audit_log.json.',
    image: '/images/methodology/audit.png',
    imageAlt: 'Audit checklist clipboard with verification seal',
    actionLabel: 'View Pending Review Queue',
    actionKey: 'pending' as const,
  },
];

export function MethodologySection({
  onOpenVerified,
  onOpenPending,
  onOpenSoyQtlDb,
}: MethodologySectionProps) {
  const handleCardAction = (key: 'verified' | 'pending' | 'soyqtldb') => {
    if (key === 'pending') onOpenPending();
    else if (key === 'soyqtldb') onOpenSoyQtlDb();
    else onOpenVerified();
  };

  return (
    <div className="relative space-y-6 pb-2">
      {/* HERO SECTION — Left editorial title + subtle DNA helix (plant overlays from BotanicalNavOverlay) */}
      <section className="relative grid min-h-[250px] items-center gap-6 px-3 pt-8 pb-2 sm:px-6 md:min-h-[285px] lg:grid-cols-12 lg:pt-10 lg:pb-4">
        <div className="relative z-10 lg:col-span-7">
          <p className="hero-enter-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5c7363] dark:text-[#9cb8a6]">
            Scientific Transparency
          </p>
          <h2 className="hero-enter-1 font-serif-heading mt-2 text-[2.35rem] font-semibold leading-[1.08] tracking-tight text-[#173623] dark:text-[#edf5ef] sm:text-[3.35rem]">
            Curation Methodology &amp;
            <br />
            Verification Policy
          </h2>
          <p className="hero-enter-2 mt-4 max-w-xl text-[14.5px] leading-relaxed text-[#395543] dark:text-[#bdd3c4]">
            Every public entry in this database is traceable to an authentic publication or authoritative scientific database. Validation incorporates data-hygiene checks adapted from Lohani Lab&apos;s{' '}
            <em className="font-medium text-[#17452B] dark:text-[#7ed4a0]">SoybeanQTLdb v1.0</em>.
          </p>
        </div>

        {/* Subtle tilted DNA helix sitting gracefully left of the overlapping soybean plant */}
        <div className="pointer-events-none relative hidden h-[210px] items-center justify-start lg:col-span-5 lg:flex">
          <div className="-ml-8 translate-y-2 opacity-90">
            <AtlasDNA3D width={135} height={225} tiltDeg={28} speed={0.01} opacity={0.42} />
          </div>
        </div>
      </section>

      {/* SIX METHODOLOGY CARDS — Exact two-column botanical editorial layout */}
      <section className="relative z-10 grid gap-4 md:grid-cols-2 md:gap-5">
        {METHODOLOGY_CARDS.map((card) => (
          <article
            key={card.id}
            className="group relative flex min-h-[168px] flex-col justify-between gap-4 rounded-2xl border border-[#d6dfd2] bg-[#FAF9F3] p-5 shadow-[0_8px_26px_-14px_rgba(18,55,34,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#7ba882] hover:shadow-[0_14px_32px_-16px_rgba(18,55,34,0.22)] sm:flex-row sm:items-center sm:p-6 dark:border-[#284936] dark:bg-[#12261b] dark:hover:border-[#4d9c6d]"
          >
            <div className="flex flex-1 flex-col justify-center pr-1">
              <h3 className="font-serif-heading text-[1.35rem] font-bold leading-snug tracking-tight text-[#122f1e] dark:text-[#edf5ef]">
                {card.title}
              </h3>
              <p className="mt-2 text-[12.5px] leading-[1.6] text-[#3a5243] dark:text-[#b9cfc0]">
                {card.body}
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
              <button
                type="button"
                onClick={() => handleCardAction(card.actionKey)}
                aria-label={card.actionLabel}
                title={card.actionLabel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#17452B] text-white shadow-xs transition-transform duration-200 group-hover:translate-x-0.5 hover:bg-[#0f321e] dark:bg-[#2b7a4b] dark:hover:bg-[#21613b] cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <div className="flex h-24 w-24 items-center justify-center sm:h-[112px] sm:w-[118px]">
                <img
                  src={card.image}
                  alt={card.imageAlt}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                />
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
