export function SoybeanDnaLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="44" height="44" rx="12" fill="url(#soy-logo-bg)" stroke="rgba(123,230,175,0.38)" />
      {/* Stylized soybean leaf silhouette */}
      <path
        d="M22 33C13.5 31.5 9.5 24 11.5 14.5C15.8 11.2 21.8 10.2 22 10.2C22.2 10.2 28.2 11.2 32.5 14.5C34.5 24 30.5 31.5 22 33Z"
        fill="rgba(32,200,120,0.16)"
        stroke="#20C878"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Central DNA double-helix spine inside the leaf */}
      <path
        d="M17.5 14C20.5 17 23.5 19 26.5 22C23.5 25 20.5 27 17.5 30"
        stroke="#7BE6AF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M26.5 14C23.5 17 20.5 19 17.5 22C20.5 25 23.5 27 26.5 30"
        stroke="#4FD1C5"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Base-pair rungs */}
      <line x1="18.6" y1="17.5" x2="25.4" y2="17.5" stroke="#B5E8C8" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="18.8" y1="22" x2="25.2" y2="22" stroke="#F3F5E9" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="18.6" y1="26.5" x2="25.4" y2="26.5" stroke="#B5E8C8" strokeWidth="1.3" strokeLinecap="round" />
      <defs>
        <linearGradient id="soy-logo-bg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0C2C20" />
          <stop offset="1" stopColor="#061A14" />
        </linearGradient>
      </defs>
    </svg>
  );
}
