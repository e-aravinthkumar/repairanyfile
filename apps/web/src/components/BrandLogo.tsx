// RepairAnyFile "Mended Page" mark: emerald tile, white folded page with a
// negative-space check, mint corner flap. Same geometry as src/app/icon.svg.
export function BrandLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 256 256"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="256" height="256" rx="56" fill="#059669" />
      <g transform="translate(30.72 30.72) scale(0.76)">
        <path
          fill="#FFFFFF"
          fillRule="evenodd"
          d="M68 24 H152 V68 A16 16 0 0 0 168 84 H212 V208 A24 24 0 0 1 188 232 H68 A24 24 0 0 1 44 208 V48 A24 24 0 0 1 68 24 Z M114 196 L74 156 L90 140 L114 164 L166 112 L182 128 Z"
        />
        <path fill="#A7F3D0" d="M168 24 L212 68 H168 Z" />
      </g>
    </svg>
  );
}
