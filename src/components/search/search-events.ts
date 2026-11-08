/**
 * Cross-island search events.
 *
 * The search dialog lives in the navbar island while the mobile drawer has its
 * own trigger, so the drawer asks the dialog to open through a document event
 * instead of sharing React state (the islands are separate roots).
 */

/** Dispatched when another component wants the search dialog to open. */
export const SEARCH_OPEN_EVENT = 'yoru:search-open';

/** Ask the search dialog to open (safe to call from any island). */
export function requestSearchOpen(): void {
  document.dispatchEvent(new CustomEvent(SEARCH_OPEN_EVENT));
}
