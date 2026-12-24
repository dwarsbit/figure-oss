/** The app's mark: a box linked to a circle. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden>
      <rect className="logo-tile" width="32" height="32" rx="7.2" />
      <g>
        <rect x="6.5" y="7" width="10" height="8" rx="1.8" />
        <circle cx="21.5" cy="21.5" r="4.2" />
        <path d="M11.5 15v3.5a3 3 0 0 0 3 3h2.5" />
      </g>
    </svg>
  );
}

/** The same drawing as an icon in a line of text. */
export function DiagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="3" width="8" height="7" rx="1.5" />
      <circle cx="17.5" cy="17.5" r="3.5" />
      <path d="M7 10v4.5a3 3 0 0 0 3 3h4" />
    </svg>
  );
}
