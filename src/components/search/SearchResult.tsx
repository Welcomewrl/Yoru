// src/components/search/SearchResult.tsx — one option of the search listbox.
import type { ReactElement } from 'react';

import type { SearchHighlightSegment, SearchHit } from '../../lib/search';

export interface SearchResultProps {
  hit: SearchHit;
  /** DOM id referenced by the combobox' aria-activedescendant. */
  id: string;
  active: boolean;
  /** Pointer movement moves the active option, matching the keyboard model. */
  onActivate: () => void;
}

function renderSegments(segments: SearchHighlightSegment[]): ReactElement[] {
  return segments.map((segment, index) =>
    segment.match ? (
      <mark className="search-mark" key={index}>
        {segment.text}
      </mark>
    ) : (
      <span key={index}>{segment.text}</span>
    ),
  );
}

export default function SearchResult({ hit, id, active, onActivate }: SearchResultProps): ReactElement {
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      className="search-option"
      data-active={active ? 'true' : undefined}
      onMouseMove={onActivate}
    >
      <a className="search-option-link" href={hit.url} tabIndex={-1}>
        <span className="search-option-head">
          <span className="search-option-title">{renderSegments(hit.titleSegments)}</span>
          <span className="search-option-meta">
            <span className="search-option-date">{hit.date}</span>
            {hit.category && <span className="search-option-category">{hit.category}</span>}
          </span>
        </span>
        {hit.snippetSegments.length > 0 && (
          <span className="search-option-snippet">{renderSegments(hit.snippetSegments)}</span>
        )}
      </a>
    </li>
  );
}
