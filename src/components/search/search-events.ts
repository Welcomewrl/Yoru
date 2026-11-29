// src/components/search/search-events.ts — cross-island search open event.
/** Dispatched when another component wants the search dialog to open. */
export const SEARCH_OPEN_EVENT = 'yoru:search-open';

/** Ask the search dialog to open (safe to call from any island). */
export function requestSearchOpen(): void {
  document.dispatchEvent(new CustomEvent(SEARCH_OPEN_EVENT));
}
