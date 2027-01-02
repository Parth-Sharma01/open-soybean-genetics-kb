/**
 * Reusable foreground botanical canopy layer that renders at z-30 with
 * pointer-events-none so lush soybean leaves genuinely grow ABOVE the
 * ivory navigation bar without obstructing text or clickable controls.
 *
 * Uses the exact same transparent layered PNG family as AtlasHero so the
 * Homepage and Methodology page feel like two chapters of one living atlas.
 */
interface BotanicalNavOverlayProps {
  variant: 'home' | 'methodology';
}

export function BotanicalNavOverlay({ variant }: BotanicalNavOverlayProps) {
  if (variant === 'methodology') {
    return (
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-30 select-none overflow-visible"
        aria-hidden="true"
      >
        {/* Subtle far-left ambient botanical accent (desktop only) */}
        <div className="hidden lg:block">
          <img
            src="/images/plant_layers/leaf_ul.png"
            alt=""
            className="nav-leaf-ambient-left absolute -left-16 -top-10 h-[340px] w-[220px] object-contain opacity-65"
          />
          <img
            src="/images/plant_layers/leaf_ll.png"
            alt=""
            className="nav-leaf-ambient-left-low absolute -left-20 top-[210px] h-[300px] w-[200px] object-contain opacity-30"
          />
        </div>

        {/* Mobile-only subtle corner leaf accent (keeps icons & title 100% readable) */}
        <img
          src="/images/plant_layers/leaf_ur.png"
          alt=""
          className="nav-leaf-ambient-right absolute -right-7 -top-7 h-28 w-24 object-contain opacity-45 md:hidden"
        />

        {/* Right-side statuesque soybean plant growing UP over the navigation bar (single crisp PNG, zero ghosting) */}
        <div className="pointer-events-none absolute -top-8 right-4 hidden h-[340px] w-[220px] md:block md:right-8 md:h-[405px] md:w-[265px] lg:-top-10 lg:right-[3.5%] lg:h-[460px] lg:w-[295px] [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]">
          <img
            src="/images/atlas_hero_plant.png"
            alt=""
            className="plant-single-living h-full w-full object-contain object-top"
          />
        </div>

        {/* Soft secondary blurred foliage behind right edge for atmospheric depth */}
        <img
          src="/images/atlas_hero_plant.png"
          alt=""
          className="nav-leaf-ambient-right absolute -right-14 top-10 hidden h-[280px] w-[175px] object-contain object-top opacity-20 blur-[1.5px] lg:block"
        />
      </div>
    );
  }

  /* HOME variant — handled directly by the continuous AtlasHero plant growing over the nav bar */
  return null;
}
