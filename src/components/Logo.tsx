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
