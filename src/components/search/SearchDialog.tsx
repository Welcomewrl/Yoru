import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';

import { searchIndex, type SearchHit, type SearchIndexEntry } from '../../lib/search';
import { CloseIcon, SearchIcon } from '../nav/icons';
import SearchResult from './SearchResult';
import { loadSearchIndex, resetSearchIndex } from './search-index-client';
import { SEARCH_OPEN_EVENT } from './search-events';
import './search.css';

/**
 * SearchDialog: the ⌘/Ctrl+K command palette (docs/feature-spec.md §5).
 *
 * - Trigger: the navbar icon button, ⌘/Ctrl+K and `/` (outside editable fields),
 *   plus the drawer button through the `yoru:search-open` event.
 * - The index is fetched on first open only, cached at module level, debounced
 *   by 120ms with a request counter so a stale query can never overwrite a newer
 *   one, and the loader aborts on unmount.
 * - ARIA: dialog + combobox/listbox with `aria-activedescendant`; DOM focus
 *   never leaves the input, ↑↓ move the active option, Enter opens it, Esc
 *   closes and returns focus to the trigger.
 * - Result rows stay magnetism-free: this is a panel, not a sheet to tilt.
 */
type SearchStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Exit animation length; mirrors `.search-dialog[data-closing]` in search.css. */
const CLOSE_DURATION = 160;
/** Input debounce (feature-spec §5). */
const DEBOUNCE_MS = 120;

const EMPTY_HINT = '输入关键词开始检索 · ↑↓ 选择 · Enter 打开';
const EMPTY_RESULT_HINT = '没有匹配结果。仅检索标题、标签、分类、小标题与描述，正文不参与检索。';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
}

export default function SearchDialog(): ReactElement {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [active, setActive] = useState(0);

  const listId = `search-list-${useId()}`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const indexRef = useRef<SearchIndexEntry[] | null>(null);
  const closeTimer = useRef(0);
  const debounceTimer = useRef(0);
  const requestId = useRef(0);
  const openRef = useRef(open);
  openRef.current = open;

  const openDialog = useCallback((): void => {
    window.clearTimeout(closeTimer.current);
    setClosing(false);
    setOpen(true);
  }, []);

  const closeDialog = useCallback((restoreFocus: boolean): void => {
    setClosing(true);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, CLOSE_DURATION);
  }, []);

  // Portals need a DOM target: render the dialog after hydration only.
  useEffect(() => {
    setMounted(true);
    return () => {
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(debounceTimer.current);
    };
  }, []);

  // Global triggers: ⌘/Ctrl+K toggles, `/` opens outside editable fields.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        if (openRef.current) {
          closeDialog(true);
        } else {
          openDialog();
        }
        return;
      }
      if (key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isEditableTarget(event.target)) {
        event.preventDefault();
        openDialog();
      }
    };
    const onRequestOpen = (): void => openDialog();

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener(SEARCH_OPEN_EVENT, onRequestOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener(SEARCH_OPEN_EVENT, onRequestOpen);
    };
  }, [openDialog, closeDialog]);

  // Open: focus the input, lock scrolling, restore both on close.
  useEffect(() => {
    if (!open) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Load the index on the first open (module-level cache, abortable).
  useEffect(() => {
    if (!open || indexRef.current) {
      return;
    }
    let cancelled = false;
    setStatus('loading');
    loadSearchIndex()
      .then((entries) => {
        if (cancelled) {
          return;
        }
        indexRef.current = entries;
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Debounced search; the request counter drops stale results.
  useEffect(() => {
    window.clearTimeout(debounceTimer.current);
    if (!open || status !== 'ready') {
      return;
    }
    const index = indexRef.current;
    if (!index) {
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setHits([]);
      setActive(0);
      return;
    }
    debounceTimer.current = window.setTimeout(() => {
      const id = (requestId.current += 1);
      const result = searchIndex(index, trimmed);
      if (id !== requestId.current) {
        return;
      }
      setHits(result);
      setActive(0);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(debounceTimer.current);
  }, [query, open, status]);

  const retry = useCallback((): void => {
    resetSearchIndex();
    setStatus('loading');
    loadSearchIndex()
      .then((entries) => {
        indexRef.current = entries;
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog(true);
      return;
    }
    if (event.key === 'Tab') {
      const stops = dialogRef.current?.querySelectorAll<HTMLElement>('[data-search-focusable]');
      if (!stops || stops.length === 0) {
        return;
      }
      const first = stops[0];
      const last = stops[stops.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (hits.length === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % hits.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + hits.length) % hits.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActive(hits.length - 1);
    } else if (event.key === 'Enter') {
      const hit = hits[active];
      if (hit) {
        event.preventDefault();
        window.location.assign(hit.url);
      }
    }
  };

  const liveMessage = useMemo((): string => {
    if (status === 'loading') {
      return '正在加载搜索索引';
    }
    if (status === 'error') {
      return '搜索索引加载失败，可重试';
    }
    if (query.trim().length === 0) {
      return '';
    }
    return hits.length > 0 ? `找到 ${hits.length} 条结果` : '没有匹配结果';
  }, [status, query, hits.length]);

  const activeOptionId = hits.length > 0 ? `${listId}-${active}` : undefined;
  const hasQuery = query.trim().length > 0;

  return (
    <div className="search">
      <button
        ref={triggerRef}
        type="button"
        className="search-trigger acrylic acrylic--interactive"
        data-acrylic data-magnet-depth="2"
        aria-label="搜索"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? closeDialog(true) : openDialog())}
      >
        <SearchIcon />
      </button>

      {mounted &&
        open &&
        createPortal(
          <>
            <div
              className="search-scrim"
              aria-hidden="true"
              data-closing={closing ? 'true' : undefined}
              onClick={() => closeDialog(true)}
            />
            <div className="search-positioner">
              <div
                ref={dialogRef}
                className="search-dialog acrylic acrylic--raised"
                role="dialog"
                aria-modal="true"
                aria-label="站内搜索"
                data-acrylic-surface
                data-closing={closing ? 'true' : undefined}
                onKeyDown={onKeyDown}
              >
                <div className="search-field">
                  <span className="search-field-icon" aria-hidden="true">
                    <SearchIcon />
                  </span>
                  <input
                    ref={inputRef}
                    className="search-input"
                    type="search"
                    role="combobox"
                    aria-expanded={hits.length > 0}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={activeOptionId}
                    aria-label="搜索文章"
                    placeholder="搜索标题、标签、分类或小标题"
                    autoComplete="off"
                    spellCheck={false}
                    data-search-focusable
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <button
                    type="button"
                    className="search-close"
                    aria-label="关闭搜索"
                    data-search-focusable
                    onClick={() => closeDialog(true)}
                  >
                    <CloseIcon />
                  </button>
                </div>

                <div className="search-body">
                  {status === 'loading' && <p className="search-message">正在加载索引…</p>}
                  {status === 'error' && (
                    <div className="search-message">
                      <p>索引加载失败，请检查网络后重试。</p>
                      <button type="button" className="search-retry" onClick={retry}>
                        重试
                      </button>
                    </div>
                  )}
                  {status === 'ready' && !hasQuery && (
                    <p className="search-message">{EMPTY_HINT}</p>
                  )}
                  {status === 'ready' && hasQuery && hits.length === 0 && (
                    <p className="search-message">{EMPTY_RESULT_HINT}</p>
                  )}
                  {hits.length > 0 && (
                    <ul className="search-list" id={listId} role="listbox" aria-label="搜索结果">
                      {hits.map((hit, index) => (
                        <SearchResult
                          key={hit.url}
                          hit={hit}
                          id={`${listId}-${index}`}
                          active={index === active}
                          onActivate={() => setActive(index)}
                        />
                      ))}
                    </ul>
                  )}
                </div>

                <p className="search-live" aria-live="polite">
                  {liveMessage}
                </p>
              </div>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}
