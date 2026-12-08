import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Check, SlidersHorizontal } from 'lucide-react';
import { CLUSTERS, PRODUCTS } from '../data/mockData';
import { useI18n, type TranslationKey } from '../lib/i18n';
import {
  CosmosElement,
  GridSize,
  MediaFilter,
  SearchTab,
  SortOption,
  UserCollection,
} from '../types/cosmos';
import { MasonryGrid } from './MasonryGrid';
import { SlidingTabs } from './SlidingTabs';

interface SearchResultsPageProps {
  allElements: CosmosElement[];
  query: string;
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  selectedColor: string | null;
  collections: UserCollection[];
  likedIds: Set<string>;
  hiddenIds: Set<string>;
  gridSize: GridSize;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId?: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onOpenClusterSlug: (slug: string) => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
}

const SORT_OPTIONS: SortOption[] = ['Relevant', 'Latest', 'Oldest', 'Popular', 'Random'];
const MEDIA_FILTERS: MediaFilter[] = ['All', 'Images', 'Videos', 'Carousels'];

export const SearchResultsPage: React.FC<SearchResultsPageProps> = ({
  allElements,
  query,
  activeTab,
  onTabChange,
  selectedColor,
  collections,
  likedIds,
  hiddenIds,
  gridSize,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onOpenDetail,
  onOpenClusterSlug,
  onContextMenuElement,
}) => {
  const { t } = useI18n();
  const [sortBy, setSortBy] = useState<SortOption>('Relevant');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [priceSort, setPriceSort] = useState<'featured' | 'low' | 'high'>('featured');
  const [openDropdown, setOpenDropdown] = useState<'sort' | 'filter' | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredElements = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = allElements.filter((el) => !hiddenIds.has(el.id));
    if (q) {
      const exact = list.filter(
        (el) =>
          el.title.toLowerCase().includes(q) ||
          el.category.toLowerCase().includes(q) ||
          el.tags.some((t) => t.toLowerCase().includes(q))
      );
      list = exact.length > 0 ? exact : list;
    }
    if (mediaFilter === 'Images') list = list.filter((e) => e.mediaType === 'image');
    if (mediaFilter === 'Videos') list = list.filter((e) => e.mediaType === 'video');
    if (mediaFilter === 'Carousels') list = list.filter((e) => e.mediaType === 'carousel');

    if (sortBy === 'Popular') list = [...list].sort((a, b) => b.savedCount - a.savedCount);
    else if (sortBy === 'Oldest') list = [...list].reverse();
    else if (sortBy === 'Random') list = [...list].sort((a, b) => a.id.localeCompare(b.id));

    return list;
  }, [allElements, query, mediaFilter, sortBy, hiddenIds]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...PRODUCTS];
    if (q) {
      const matched = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
      if (matched.length > 0) list = matched;
    }
    if (inStockOnly) list = list.filter((p) => p.inStock);
    if (priceSort === 'low') list.sort((a, b) => a.price - b.price);
    if (priceSort === 'high') list.sort((a, b) => b.price - a.price);
    return list;
  }, [query, inStockOnly, priceSort]);

  const filteredClusters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CLUSTERS;
    const matched = CLUSTERS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : CLUSTERS;
  }, [query]);

  return (
    <div className="mx-auto w-full px-6 pt-3 pb-24">
      {/* Sub-header: Query Heading | Sliding Tabs (Elements / Products / Collections) | Sort & Filter */}
      <div className="mb-8 grid grid-cols-1 items-center gap-4 md:grid-cols-3">
        <div className="flex items-center gap-2.5">
          <h1 className="cosmos-heading">
            {query || (activeTab === 'products' ? t('search.shopTitle') : t('search.allResults'))}
          </h1>
          {selectedColor && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-primary)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: selectedColor }}
              />
              {selectedColor}
            </span>
          )}
        </div>

        <div className="flex justify-start md:justify-center">
          <SlidingTabs
            ariaLabel="Search result types"
            bordered
            activeId={activeTab}
            onChange={onTabChange}
            items={[
              { id: 'elements', label: t('search.tabElements'), testId: 'global-search-elements-btn' },
              { id: 'products', label: t('search.tabProducts') },
              { id: 'collections', label: t('search.tabCollections'), testId: 'global-search-clusters-btn' },
            ]}
          />
        </div>

        {/* Right Controls: Elements Sort & Filter circular 44px comboboxes */}
        <div
          ref={controlsRef}
          className="relative flex items-center justify-start gap-2 md:justify-end"
        >
          {activeTab === 'elements' && (
            <>
              <div className="relative">
                <button
                  type="button"
                  aria-label="Sort"
                  onClick={() => setOpenDropdown((p) => (p === 'sort' ? null : 'sort'))}
                  className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                    sortBy !== 'Relevant'
                      ? 'border-[var(--text-primary)] bg-[var(--bg-elevation)] text-[var(--text-primary)]'
                      : 'border-[var(--border-primary)] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]'
                  }`}
                >
                  <ArrowDownUp className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {t(`search.sort.${sortBy}` as TranslationKey)}
                  </span>
                </button>
                {openDropdown === 'sort' && (
                  <div
                    className="absolute top-13 right-0 z-50 w-44 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5"
                    style={{ boxShadow: 'var(--shadow-popover)' }}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSortBy(opt);
                          setOpenDropdown(null);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                      >
                        <span>{t(`search.sort.${opt}` as TranslationKey)}</span>
                        {sortBy === opt && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Filter"
                  onClick={() => setOpenDropdown((p) => (p === 'filter' ? null : 'filter'))}
                  className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                    mediaFilter !== 'All'
                      ? 'border-[var(--text-primary)] bg-[var(--bg-elevation)] text-[var(--text-primary)]'
                      : 'border-[var(--border-primary)] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {t(`search.media.${mediaFilter}` as TranslationKey)}
                  </span>
                </button>
                {openDropdown === 'filter' && (
                  <div
                    className="absolute top-13 right-0 z-50 w-44 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5"
                    style={{ boxShadow: 'var(--shadow-popover)' }}
                  >
                    {MEDIA_FILTERS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setMediaFilter(opt);
                          setOpenDropdown(null);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                      >
                        <span>{t(`search.media.${opt}` as TranslationKey)}</span>
                        {mediaFilter === opt && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'elements' && (
        <MasonryGrid
          elements={filteredElements}
          isLoading={false}
          gridSize={gridSize}
          collections={collections}
          likedIds={likedIds}
          onToggleLike={onToggleLike}
          onToggleCollection={onToggleCollection}
          onOpenCreateCollection={(elId) => onOpenCreateCollection(elId)}
          onOpenDetail={onOpenDetail}
          onContextMenuElement={onContextMenuElement}
        />
      )}

      {activeTab === 'products' && (
        <div>
          {/* Secondary Product Filter Row */}
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInStockOnly((p) => !p)}
              className={`h-9 rounded-full border px-4 text-[13px] font-medium transition-colors ${
                inStockOnly
                  ? 'border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                  : 'border-[var(--border-primary)] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]'
              }`}
            >
              {t('search.inStock')}
            </button>
            <button
              type="button"
              onClick={() =>
                setPriceSort((p) => (p === 'featured' ? 'low' : p === 'low' ? 'high' : 'featured'))
              }
              className="h-9 rounded-full border border-[var(--border-primary)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              {t('search.price')}：
              {priceSort === 'featured'
                ? t('search.priceFeatured')
                : priceSort === 'low'
                  ? t('search.priceLow')
                  : t('search.priceHigh')}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="group flex flex-col gap-2.5 text-left"
              >
                <div
                  className="aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--border-primary)]"
                  style={{ backgroundColor: prod.dominantColor }}
                >
                  <img
                    src={prod.imageUrl}
                    alt={prod.title}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="px-0.5">
                  <div className="text-[11px] font-medium tracking-wider text-[var(--text-tertiary)] uppercase">
                    {prod.brand}
                  </div>
                  <div className="mt-0.5 truncate text-[14px] font-medium text-[var(--text-primary)]">
                    {prod.title}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[14px]">
                    <span className="font-medium text-[var(--text-primary)]">
                      ${prod.price}
                    </span>
                    {prod.originalPrice && (
                      <span className="text-[var(--text-tertiary)] line-through">
                        ${prod.originalPrice}
                      </span>
                    )}
                    {!prod.inStock && (
                      <span className="text-[12px] text-[var(--text-tertiary)]">
                        {t('search.soldOut')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'collections' && (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredClusters.map((cluster) => (
            <button
              key={cluster.id}
              type="button"
              onClick={() => onOpenClusterSlug(cluster.slug)}
              className="group animate-cosmos-fade flex flex-col gap-2 text-left focus:outline-none"
            >
              <div
                data-testid="cluster-tile-cover-img"
                className="aspect-square w-full overflow-hidden rounded-3xl border border-[var(--border-primary)]"
                style={{
                  backgroundColor: cluster.fallbackColors[0],
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <img
                  src={cluster.images[0]}
                  alt={cluster.title}
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
              </div>
              <div className="mx-2 flex flex-col">
                <h2 className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                  {cluster.title}
                </h2>
                <span className="text-[12px] text-[var(--text-tertiary)]">
                  {cluster.elementCount.toLocaleString()} {t('home.elementsCount')} ·{' '}
                  {cluster.handle}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
