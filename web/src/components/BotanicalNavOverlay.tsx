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

        {/* Right-side statuesque soybean plant growing UP over the navigation bar (tablet/desktop) */}
        <div className="pointer-events-none absolute -top-8 right-6 hidden h-[340px] w-[225px] md:block md:right-10 md:h-[395px] md:w-[260px] lg:-top-10 lg:right-[4.5%] lg:h-[445px] lg:w-[295px] [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]">
          {/* Main stem, flowers & pods */}
          <img
            src="/images/plant_layers/core.png"
            alt=""
            className="plant-layer-stem absolute inset-0 h-full w-full object-contain object-top"
          />
          {/* Independently swaying leaves extending above the nav bar edge */}
          <img
            src="/images/plant_layers/leaf_ul.png"
            alt=""
            className="nav-leaf-overlap-ul absolute inset-0 h-full w-full object-contain object-top"
          />
          <img
            src="/images/plant_layers/leaf_ur.png"
            alt=""
            className="nav-leaf-overlap-ur absolute inset-0 h-full w-full object-contain object-top"
          />
          <img
            src="/images/plant_layers/leaf_ll.png"
            alt=""
            className="plant-layer-ll absolute inset-0 h-full w-full object-contain object-top"
          />
          <img
            src="/images/plant_layers/leaf_lr.png"
            alt=""
            className="plant-layer-lr absolute inset-0 h-full w-full object-contain object-top"
          />
        </div>

        {/* Soft secondary blurred foliage behind right edge for atmospheric depth */}
        <img
          src="/images/plant_layers/leaf_ur.png"
          alt=""
          className="nav-leaf-ambient-right absolute -right-12 top-10 hidden h-[280px] w-[180px] object-contain opacity-25 blur-[1px] lg:block"
        />
      </div>
    );
  }

  /* HOME variant — synchronized foreground leaves arching over top-right nav bar */
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-30 select-none overflow-visible"
      aria-hidden="true"
    >
      {/* Mobile-only subtle corner leaf accent (keeps header controls readable) */}
      <img
        src="/images/plant_layers/leaf_ur.png"
        alt=""
        className="nav-leaf-ambient-right absolute -right-6 -top-6 h-24 w-20 object-contain opacity-45 md:hidden"
      />

      {/* Top-right foreground soybean leaves genuinely overlapping the ivory header (tablet/desktop) */}
      <div className="absolute -top-7 right-12 hidden h-[200px] w-[175px] md:block md:right-[8%] md:h-[235px] md:w-[205px] lg:-top-9 lg:right-[11.5%] lg:h-[265px] lg:w-[225px]">
        <img
          src="/images/plant_layers/leaf_ul.png"
          alt=""
          className="nav-leaf-overlap-ul absolute inset-0 h-full w-full origin-bottom-right -rotate-12 object-contain object-top opacity-95"
        />
        <img
          src="/images/plant_layers/leaf_ur.png"
          alt=""
          className="nav-leaf-overlap-ur absolute inset-0 h-full w-full origin-bottom-left rotate-6 object-contain object-top opacity-90"
        />
      </div>

      {/* Subtle corner accent leaf on far right edge (desktop only) */}
      <img
        src="/images/plant_layers/leaf_lr.png"
        alt=""
        className="nav-leaf-ambient-right absolute -right-8 -top-4 hidden h-[210px] w-[145px] rotate-[-18deg] object-contain opacity-55 lg:block"
      />
    </div>
  );
}
