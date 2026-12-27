/** The app's mark: a box linked to a circle, on a page. */
export function Logo() {
  return (
    <svg className="logo" viewBox="100 100 824 824" aria-hidden>
      <rect className="logo-tile" x="100" y="100" width="824" height="824" rx="185.4" />
      <rect
        className="logo-page"
        x="256.56"
        y="256.56"
        width="510.88"
        height="510.88"
        rx="85.828"
      />
      <g>
        <rect x="365" y="366" width="164" height="134" rx="27" />
        <circle cx="596" cy="594" r="68" />
        <path d="M447 500V550A44 44 0 0 0 491 594H528" />
      </g>
    </svg>
  );
}
