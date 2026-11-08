import type { ReactElement } from 'react';

/**
 * Inline SVG icons for the navigation islands.
 *
 * lucide-react is not a dependency of this theme (only lucide-astro is), and the
 * navigation islands are the only place where icons are needed inside React, so
 * the handful of glyphs live here. They inherit `currentColor` and never carry
 * hard-coded colours.
 */

/** Chevron used by dropdown triggers and drawer expanders. */
export function ChevronIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6.5 8 10.5l4-4" />
    </svg>
  );
}

/** Marker for links that open in a new tab. */
export function ExternalIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      width="10"
      height="10"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="nav-link-external"
    >
      <path d="M9 3h4v4" />
      <path d="M13 3 7.5 8.5" />
      <path d="M12 10.5V13H3V4h2.5" />
    </svg>
  );
}

/** Drawer trigger (hamburger). */
export function MenuIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M3.5 6.5h13" />
      <path d="M3.5 13.5h13" />
    </svg>
  );
}

/** Drawer close button. */
export function CloseIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M5 5l10 10" />
      <path d="M15 5 5 15" />
    </svg>
  );
}

/** Search entry: navbar trigger, drawer trigger and dialog field. */
export function SearchIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m12.8 12.8 4 4" />
    </svg>
  );
}

