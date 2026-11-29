// src/components/search/search-index-client.ts — lazy loader and cache for the search index.
import { parseSearchIndex, type SearchIndexEntry } from '../../lib/search';

const INDEX_URL = '/search-index.json';

let cached: SearchIndexEntry[] | null = null;
let inFlight: Promise<SearchIndexEntry[]> | null = null;
let controller: AbortController | null = null;

/** Load (and cache) the index; concurrent callers share one request. */
export function loadSearchIndex(): Promise<SearchIndexEntry[]> {
  if (cached) {
    return Promise.resolve(cached);
  }
  if (inFlight) {
    return inFlight;
  }

  controller = new AbortController();
  const signal = controller.signal;

  inFlight = (async () => {
    try {
      const response = await fetch(INDEX_URL, {
        signal,
        headers: { accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`search index returned ${response.status}`);
      }
      const entries = parseSearchIndex(await response.json());
      cached = entries;
      return entries;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

/** Drop the cache and abort the pending request (used by the retry button). */
export function resetSearchIndex(): void {
  cached = null;
  inFlight = null;
  controller?.abort();
  controller = null;
}
