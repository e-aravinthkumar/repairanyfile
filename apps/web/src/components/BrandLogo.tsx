export function BrandLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" className="fill-emerald-600" />
      <path
        d="M11 8.5h9.5L26 14v13.5a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2Z"
        className="stroke-white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M20 8.5V14h5.5"
        className="stroke-white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="m14.5 21.5 2.5 2.5 4.5-5"
        className="stroke-emerald-200"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
