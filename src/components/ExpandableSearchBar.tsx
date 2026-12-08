import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Palette, Search, Upload, X } from 'lucide-react';
import {
  ELEMENTS,
  ROTATING_SEARCH_PLACEHOLDERS,
  SEARCH_COLOR_CHIPS,
  SEARCH_SUGGESTIONS,
} from '../data/mockData';
import { useI18n } from '../lib/i18n';
import { CosmosElement, SearchScope, SearchSuggestion } from '../types/cosmos';

interface ExpandableSearchBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onOpenCollectionSlug?: (slug: string) => void;
  onOpenElementDetail?: (el: CosmosElement) => void;
  selectedColor: string | null;
  onSelectColor: (hex: string | null) => void;
  isExpanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  hideMediaTriggers?: boolean;
  scope?: SearchScope | null;
  onClearScope?: () => void;
  recentSearches: string[];
  onClearRecentSearches: () => void;
  recentlyViewedIds: string[];
  onClearRecentlyViewed: () => void;
}

const PRESET_COLORS = [
  '#111111',
  '#d9ccb9',
  '#c4b8ad',
  '#8d9ba6',
  '#8f6b58',
  '#3d454c',
  '#e6e2da',
  '#b9c2c7',
];

export const ExpandableSearchBar: React.FC<ExpandableSearchBarProps> = ({
  query,
  onQueryChange,
  onSubmitSearch,
  onOpenCollectionSlug,
  onOpenElementDetail,
  selectedColor,
  onSelectColor,
  isExpanded,
  onExpandedChange,
  hideMediaTriggers = false,
  scope = null,
  onClearScope,
  recentSearches,
  onClearRecentSearches,
  recentlyViewedIds,
  onClearRecentlyViewed,
}) => {
  const { t } = useI18n();
  const [activePopover, setActivePopover] = useState<'visual' | 'color' | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const [placeholderIdx, setPlaceholderIdx] = useState<number>(0);
  const [hue, setHue] = useState(28);
  const [hexInput, setHexInput] = useState('#d9ccb9');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Rotate shimmer placeholder every 3.2s (matches Cosmos --shimmer-duration: 3000ms)
  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % ROTATING_SEARCH_PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const recentlyViewedElements = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => ELEMENTS.find((e) => e.id === id))
        .filter((e): e is CosmosElement => Boolean(e)),
    [recentlyViewedIds]
  );

  const filteredSuggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    const matched = SEARCH_SUGGESTIONS.filter(
      (item) =>
        item.title.toLowerCase().includes(trimmed) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(trimmed))
    );
    if (matched.length > 0) return matched;
    return [
      { id: 'dyn-1', type: 'query', title: `${query.trim()} design` },
      { id: 'dyn-2', type: 'query', title: `${query.trim()} minimal` },
      { id: 'dyn-3', type: 'query', title: `${query.trim()} editorial` },
      ...SEARCH_SUGGESTIONS.slice(6, 10),
    ] as SearchSuggestion[];
  }, [query]);

  useEffect(() => {
    setHighlightedIdx(-1);
  }, [query]);

  const showEmptyFocusPanel =
    isExpanded && !activePopover && !scope && query.trim().length === 0;
  const showAutocomplete =
    isExpanded && !activePopover && !scope && query.trim().length > 0 && filteredSuggestions.length > 0;

  const collapseAll = () => {
    setActivePopover(null);
    onExpandedChange(false);
    inputRef.current?.blur();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActivePopover(null);
        onExpandedChange(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onExpandedChange]);

  const handleSuggestionClick = (item: SearchSuggestion) => {
    if (item.type === 'collection' && item.slug && onOpenCollectionSlug) {
      collapseAll();
      onOpenCollectionSlug(item.slug);
      return;
    }
    onQueryChange(item.title);
    collapseAll();
    onSubmitSearch(item.title);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && showAutocomplete) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % filteredSuggestions.length);
      return;
    }
    if (e.key === 'ArrowUp' && showAutocomplete) {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev <= 0 ? filteredSuggestions.length - 1 : prev - 1
      );
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (activePopover) {
        setActivePopover(null);
      } else {
        collapseAll();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showAutocomplete && highlightedIdx >= 0 && filteredSuggestions[highlightedIdx]) {
        handleSuggestionClick(filteredSuggestions[highlightedIdx]);
        return;
      }
      collapseAll();
      onSubmitSearch(query);
    } else if (e.key === 'Backspace' && query === '' && scope && onClearScope) {
      onClearScope();
    }
  };

  const renderHighlightedTitle = (title: string) => {
    const trimmed = query.trim();
    const idx = title.toLowerCase().indexOf(trimmed.toLowerCase());
    if (idx === -1 || !trimmed) {
      return <span className="font-medium text-[var(--text-primary)]">{title}</span>;
    }
    const before = title.slice(0, idx);
    const match = title.slice(idx, idx + trimmed.length);
    const after = title.slice(idx + trimmed.length);
    return (
      <span>
        <span className="text-[var(--text-tertiary)]">{before}</span>
        <span className="font-semibold text-[var(--text-primary)]">{match}</span>
        <span className="text-[var(--text-tertiary)]">{after}</span>
      </span>
    );
  };

  const handleHueChange = (val: number) => {
    setHue(val);
    const s = 0.42;
    const l = 0.62;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((val / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0,
      g = 0,
      b = 0;
    if (val < 60) [r, g, b] = [c, x, 0];
    else if (val < 120) [r, g, b] = [x, c, 0];
    else if (val < 180) [r, g, b] = [0, c, x];
    else if (val < 240) [r, g, b] = [0, x, c];
    else if (val < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    const toHex = (n: number) =>
      Math.round((n + m) * 255)
        .toString(16)
        .padStart(2, '0');
    setHexInput(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
  };

  const restingWidth = 'min(456px, calc(100vw - 260px))';

  return (
    <>
      {/* Full-viewport dimmed backdrop beneath topnav while search is focused (exact Cosmos behavior) */}
      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={collapseAll}
          className="fixed inset-0 top-[92px] z-30 bg-black/22 transition-opacity duration-200"
        />
      )}

      <div
        ref={containerRef}
        className="search-pill-transition relative z-50 flex items-center justify-center"
        style={{
          width: isExpanded ? 'min(600px, calc(100vw - 32px))' : restingWidth,
        }}
      >
        <div
          data-testid="global-search-input"
          data-search-container="true"
          data-focused={isExpanded ? '' : undefined}
          data-popup-open={isExpanded ? '' : undefined}
          onClick={() => inputRef.current?.focus()}
          className="group relative flex h-[56px] w-full cursor-text items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-elevation)] p-2 pl-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:bg-[var(--bg-elevation-hover)] focus-within:border-[var(--border-strong)] focus-within:bg-[var(--bg-elevation)]"
        >
          {/* Scoped Search Chip or Search Icon */}
          {scope ? (
            <div className="mr-1 flex shrink-0 items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] py-1 pr-2 pl-1 text-[13px] font-medium text-[var(--text-primary)]">
              {scope.image ? (
                <img
                  src={scope.image}
                  alt={scope.label}
                  className={`h-6 w-6 object-cover ${scope.isAvatar ? 'rounded-full' : 'rounded-md'}`}
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[11px] font-semibold text-[var(--btn-primary-text)]">
                  {scope.avatarLetter || scope.label.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="max-w-[115px] truncate">{scope.label}</span>
              {onClearScope && (
                <button
                  type="button"
                  aria-label="Clear search scope"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearScope();
                  }}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            <Search
              className="mr-1 h-[18px] w-[18px] shrink-0 text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-secondary)]"
              strokeWidth={1.8}
            />
          )}

          {selectedColor && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectColor(null);
              }}
              className="mr-1 flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
              title="Remove color filter"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: selectedColor }}
              />
              <span>{selectedColor}</span>
              <X className="h-3 w-3 text-[var(--text-tertiary)]" />
            </button>
          )}

          {/* Input + Rotating Shimmer Placeholder ("Try ‘usm haller offices’") */}
          <div className="relative flex h-full min-w-0 flex-1 items-center">
            {query.length === 0 && !scope && (
              <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-full items-center gap-1.5 overflow-hidden text-[14px] whitespace-nowrap text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-secondary)]">
                <span>{t('search.tryPrefix')}</span>
                <span
                  key={placeholderIdx}
                  className="search-placeholder-shimmer truncate"
                >
                  ‘{ROTATING_SEARCH_PLACEHOLDERS[placeholderIdx]}’
                </span>
              </div>
            )}

            <input
              ref={inputRef}
              data-testid="search-page-input"
              role="combobox"
              aria-expanded={isExpanded}
              aria-autocomplete="list"
              type="text"
              value={query}
              onFocus={() => onExpandedChange(true)}
              onChange={(e) => {
                onQueryChange(e.target.value);
                if (!isExpanded) onExpandedChange(true);
                if (activePopover) setActivePopover(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder={scope ? scope.placeholder : ''}
              className="h-full w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
            />
          </div>

          {/* Clear (x) button + right divider when query is non-empty */}
          {query.length > 0 && (
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                data-testid="search-page-x-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onQueryChange('');
                  onSubmitSearch('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-[#D0D0D0] text-[#111111] transition-colors hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)]"
              >
                <X className="h-3 w-3" strokeWidth={2.5} />
              </button>
              {!hideMediaTriggers && (
                <div className="mx-2.5 h-5 w-px bg-[var(--border-primary)]" />
              )}
            </div>
          )}

          {/* Visual & Color search 34x34px icon buttons with hover black pill tooltips */}
          {!hideMediaTriggers && (
            <div data-search-triggers="true" className="flex shrink-0 items-center gap-1 pr-0.5">
              <div className="group/visual relative">
                <button
                  type="button"
                  data-testid="search-page-search-by-image-btn"
                  aria-label="Visual search"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExpandedChange(true);
                    setActivePopover((prev) => (prev === 'visual' ? null : 'visual'));
                  }}
                  className={`flex h-[34px] w-[34px] items-center justify-center rounded-full transition-colors ${
                    activePopover === 'visual'
                      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                      : 'text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Camera className="h-[17px] w-[17px]" strokeWidth={1.75} />
                </button>
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover/visual:opacity-100">
                  {t('search.visualSearch')}
                </span>
              </div>

              <div className="group/color relative">
                <button
                  type="button"
                  aria-label="Color search"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExpandedChange(true);
                    setActivePopover((prev) => (prev === 'color' ? null : 'color'));
                  }}
                  className={`flex h-[34px] w-[34px] items-center justify-center rounded-full transition-colors ${
                    activePopover === 'color'
                      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                      : 'text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Palette className="h-[17px] w-[17px]" strokeWidth={1.75} />
                </button>
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover/color:opacity-100">
                  {t('search.colorSearch')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Empty Focus Search Popover (600px wide: Recent, Colors, Recently viewed) */}
        {showEmptyFocusPanel && (
          <div
            role="dialog"
            aria-label="Search suggestions"
            className="animate-cosmos-fade absolute top-[64px] left-0 z-50 w-full overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-search-popover)] p-6"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <div className="flex flex-col gap-6">
              {/* 1. Recent Searches */}
              {recentSearches.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-[13px] font-medium text-[var(--text-tertiary)]">
                      {t('search.recent')}
                    </span>
                    <button
                      type="button"
                      onClick={onClearRecentSearches}
                      className="text-[12px] font-medium text-[var(--text-tertiary)] transition-colors hover:text-[var(--text-primary)]"
                    >
                      {t('search.clear')}
                    </button>
                  </div>
                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          onQueryChange(term);
                          collapseAll();
                          onSubmitSearch(term);
                        }}
                        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-3.5 text-[13px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation-hover)]"
                      >
                        <Search className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. Colors */}
              <div>
                <div className="mb-2.5 text-[13px] font-medium text-[var(--text-tertiary)]">
                  {t('search.colors')}
                </div>
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  {SEARCH_COLOR_CHIPS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        collapseAll();
                        onSelectColor(hex);
                      }}
                      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] py-1 pr-3.5 pl-2 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation-hover)]"
                    >
                      <span
                        className="h-5 w-5 rounded-md border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{hex}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Recently Viewed */}
              {recentlyViewedElements.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-[13px] font-medium text-[var(--text-tertiary)]">
                      {t('search.recentlyViewed')}
                    </span>
                    <button
                      type="button"
                      onClick={onClearRecentlyViewed}
                      className="text-[12px] font-medium text-[var(--text-tertiary)] transition-colors hover:text-[var(--text-primary)]"
                    >
                      {t('search.clear')}
                    </button>
                  </div>
                  <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-0.5">
                    {recentlyViewedElements.map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => {
                          collapseAll();
                          onOpenElementDetail?.(el);
                        }}
                        className="group/rv relative h-24 w-[76px] shrink-0 overflow-hidden rounded-xl border border-[var(--border-primary)]"
                        style={{ backgroundColor: el.dominantColor }}
                        title={el.title}
                      >
                        <img
                          src={el.imageUrl}
                          alt={el.title}
                          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover/rv:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Grouped Autocomplete Listbox with Keyboard Navigation */}
        {showAutocomplete && (
          <div
            className="animate-cosmos-fade absolute top-[64px] left-0 z-50 w-full overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-search-popover)] p-2"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <div role="listbox" className="max-h-[338px] overflow-y-auto">
              {filteredSuggestions.map((item, idx) => {
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    data-testid={`global-search-dropdown-result-item-${idx}`}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSuggestionClick(item)}
                    className={`flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors ${
                      isHighlighted
                        ? 'bg-[var(--bg-elevation-hover)]'
                        : 'hover:bg-[var(--bg-elevation-hover)]'
                    }`}
                  >
                    {item.type === 'query' && (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevation)] text-[var(--text-secondary)]">
                        <Search className="h-4 w-4" />
                      </span>
                    )}
                    {item.type === 'profile' && (
                      <img
                        src={item.avatarOrThumb}
                        alt={item.title}
                        className="h-9 w-9 shrink-0 rounded-full bg-[var(--bg-elevation)] object-cover"
                      />
                    )}
                    {item.type === 'collection' && (
                      <img
                        src={item.avatarOrThumb}
                        alt={item.title}
                        className="h-9 w-9 shrink-0 rounded-lg bg-[var(--bg-elevation)] object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px]">
                        {item.type === 'query' ? (
                          renderHighlightedTitle(item.title)
                        ) : (
                          <span className="font-medium text-[var(--text-primary)]">
                            {item.title}
                          </span>
                        )}
                      </div>
                      {item.subtitle && (
                        <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Visual Search Dialog (600x300px) */}
        {activePopover === 'visual' && (
          <div
            role="dialog"
            aria-label="Visual search"
            className="animate-cosmos-fade absolute top-[64px] left-0 z-50 flex h-[300px] w-full flex-col items-center justify-center rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-search-popover)] p-6 text-center"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)]/60 p-6">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-elevation)] text-[var(--text-primary)]">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-[15px] font-medium text-[var(--text-primary)]">
                Upload an image to find visually similar results
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-tertiary)]">
                Drag &amp; drop or paste image here, or upload file
              </p>
              <button
                type="button"
                onClick={() => {
                  onQueryChange('chair');
                  collapseAll();
                  onSubmitSearch('chair');
                }}
                className="mt-4 rounded-full bg-[var(--btn-primary-bg)] px-5 py-2 text-[13px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
              >
                Try sample visual match
              </button>
            </div>
          </div>
        )}

        {/* Color Search Dialog (600x364px) */}
        {activePopover === 'color' && (
          <div
            role="dialog"
            aria-label="Color search"
            data-testid="color-picker-selection"
            className="animate-cosmos-fade absolute top-[64px] left-0 z-50 flex h-[364px] w-full flex-col justify-between rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-search-popover)] p-5"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-medium text-[var(--text-primary)]">
                Search by color
              </span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className="relative h-[155px] w-full overflow-hidden rounded-2xl border border-[var(--border-primary)]"
              style={{
                background: `linear-gradient(to top, #111111, transparent), linear-gradient(to right, #ffffff, hsl(${hue}, 80%, 55%))`,
              }}
            >
              <div
                className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
                style={{ backgroundColor: hexInput }}
              />
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="range"
                min={0}
                max={360}
                value={hue}
                onChange={(e) => handleHueChange(Number(e.target.value))}
                className="h-3 w-full cursor-pointer appearance-none rounded-full"
                style={{
                  background:
                    'linear-gradient(to right, #ff3b30, #ffcc00, #34c759, #5ac8fa, #007aff, #af52de, #ff3b30)',
                }}
              />
              <div className="flex items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setHexInput(c)}
                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                      hexInput.toLowerCase() === c.toLowerCase()
                        ? 'border-[var(--text-primary)] ring-2 ring-[var(--text-primary)]/25'
                        : 'border-black/15'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-2">
                <span
                  className="mr-2.5 h-4 w-4 rounded-full border border-black/15"
                  style={{ backgroundColor: hexInput }}
                />
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  className="w-full bg-transparent text-[14px] font-medium text-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  collapseAll();
                  onSelectColor(hexInput);
                }}
                className="rounded-full bg-[var(--btn-primary-bg)] px-6 py-2.5 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
              >
                Add
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
