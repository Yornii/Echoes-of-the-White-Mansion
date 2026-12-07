import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Maximize2,
  MoreHorizontal,
  ScanSearch,
} from 'lucide-react';
import { CosmosElement, GridSize, UserCollection } from '../types/cosmos';
import { ClusterPickerPopover } from './ClusterPickerPopover';
import { LightboxModal } from './LightboxModal';
import { MasonryGrid } from './MasonryGrid';
import { SavedByModal } from './SavedByModal';
import { TorphText } from './TorphText';

interface ElementDetailViewProps {
  element: CosmosElement;
  relatedElements: CosmosElement[];
  collections: UserCollection[];
  likedIds: Set<string>;
  gridSize: GridSize;
  onClose: () => void;
  onSelectElement: (element: CosmosElement) => void;
  onOpenCollectionSlug: (slug: string) => void;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId: string) => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
}

export const ElementDetailView: React.FC<ElementDetailViewProps> = ({
  element,
  relatedElements,
  collections,
  likedIds,
  gridSize,
  onClose,
  onSelectElement,
  onOpenCollectionSlug,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onContextMenuElement,
}) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isSavedByOpen, setIsSavedByOpen] = useState(false);
  const [isClusterPickerOpen, setIsClusterPickerOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const savedCollections = collections.filter((c) => c.elementIds.includes(element.id));
  const isSaved = savedCollections.length > 0;
  const primaryCollection = savedCollections[0] || collections[0];
  const isLiked = likedIds.has(element.id);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
    setIsClusterPickerOpen(false);
    setIsMoreOpen(false);
  }, [element.id]);

  // Escape closes popovers/modals, NEVER exits /e/<id> per Cosmos spec
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) {
        setIsClusterPickerOpen(false);
        setIsMoreOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsClusterPickerOpen(false);
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <main
      ref={scrollContainerRef}
      aria-label={`Element #${element.id}`}
      className="fixed inset-x-0 top-[92px] bottom-0 z-30 overflow-y-auto bg-[var(--bg-primary)]"
    >
      {/* Top 70vh Split Workspace */}
      <section className="relative flex min-h-[540px] flex-col border-y border-[var(--border-primary)] lg:h-[70vh] lg:flex-row 2xl:h-[75vh]">
        {/* Left Back Rail (< 40x40px circular button) */}
        <div className="flex shrink-0 items-start p-4 lg:w-[72px] lg:pt-8 lg:pl-4">
          <button
            type="button"
            data-testid="element-view-close-btn"
            onClick={onClose}
            aria-label="Back to Explore"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        {/* Center Media Stage */}
        <div
          data-testid="element-view-content"
          className="flex flex-1 items-center justify-center px-6 py-6 lg:py-8"
        >
          <button
            type="button"
            aria-expanded={isLightboxOpen}
            onClick={() => setIsLightboxOpen(true)}
            className="group relative flex max-h-full max-w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-[14px] border border-[var(--border-primary)] focus:outline-none"
            style={{ backgroundColor: element.dominantColor }}
          >
            <img
              src={element.imageUrl}
              alt={element.title}
              className="max-h-[56vh] max-w-full object-contain lg:max-h-[60vh] 2xl:max-h-[66vh]"
            />
          </button>
        </div>

        {/* Right Metadata & Actions Sidebar */}
        <aside
          ref={sidebarRef}
          data-testid="element-sidebar"
          className="relative flex w-full shrink-0 flex-col justify-between border-t border-[var(--border-primary)] px-6 py-6 lg:w-[360px] lg:border-t-0 lg:border-l lg:px-8 xl:w-[420px]"
        >
          <div>
            {/* Top Action Row: Like + More (...) */}
            <div
              data-testid="element-view-actions-root"
              className="relative flex items-center justify-end gap-2"
            >
              <button
                type="button"
                aria-label="Like"
                aria-pressed={isLiked}
                onClick={() => onToggleLike(element.id)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isLiked ? 'animate-heart-pop fill-rose-500 text-rose-500' : ''
                  }`}
                />
              </button>

              <div className="relative">
                <button
                  type="button"
                  data-testid="element-view-ellipsis-btn"
                  aria-label="More"
                  aria-haspopup="menu"
                  onClick={() => setIsMoreOpen((prev) => !prev)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                {isMoreOpen && (
                  <div
                    role="menu"
                    style={{ boxShadow: 'var(--shadow-popover)' }}
                    className="absolute top-12 right-0 z-50 w-[248px] rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2"
                  >
                    {[
                      { icon: Download, label: 'Download' },
                      { icon: Copy, label: 'Copy image' },
                      {
                        icon: Maximize2,
                        label: 'View canvas',
                        onClick: () => setIsLightboxOpen(true),
                      },
                      { icon: ScanSearch, label: 'Visual search' },
                      { icon: ExternalLink, label: 'Source' },
                      { icon: Flag, label: 'Report', danger: true },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsMoreOpen(false);
                            item.onClick?.();
                          }}
                          className={`flex h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] font-medium transition-colors hover:bg-[var(--bg-elevation)] ${
                            item.danger ? 'text-rose-500' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          <Icon className="h-4 w-4 opacity-75" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Middle: Saved by N others + up to 3 Connection Cards */}
            <div className="mt-6">
              <div className="mb-3 text-[13px] text-[var(--text-tertiary)]">
                Saved by{' '}
                <button
                  type="button"
                  onClick={() => setIsSavedByOpen(true)}
                  className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--text-primary)]"
                >
                  {element.savedCount + (isSaved ? 1 : 0)} others
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {element.connections.slice(0, 3).map((conn) => (
                  <button
                    key={conn.id}
                    type="button"
                    data-testid="element-sidebar-connection-link"
                    onClick={() => onOpenCollectionSlug(conn.slug)}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--border-primary)] p-3 text-left transition-all hover:bg-[var(--bg-elevation)]"
                  >
                    <img
                      src={conn.thumbnail}
                      alt={conn.name}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                        {conn.name}
                      </div>
                      <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                        {conn.elementCount} · {conn.handle}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Action Row: Profile v (upward popover) + Save / Saved pill */}
          <div
            data-testid="element-view-actions-root"
            className="relative mt-8 flex items-center gap-2.5 pt-4"
          >
            {isClusterPickerOpen && (
              <ClusterPickerPopover
                elementId={element.id}
                collections={collections}
                placement="above"
                align="left"
                showMultiSaveHint={isSaved}
                onToggleCollection={(colId, elId, keepOpen) => {
                  onToggleCollection(colId, elId);
                  if (!keepOpen) setIsClusterPickerOpen(false);
                }}
                onOpenCreateCollection={() => {
                  setIsClusterPickerOpen(false);
                  onOpenCreateCollection(element.id);
                }}
              />
            )}

            <button
              type="button"
              data-testid="element-sidebar-cluster-list-btn"
              onClick={() => setIsClusterPickerOpen((prev) => !prev)}
              className="flex h-12 flex-1 items-center justify-between rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[11px] font-semibold text-[var(--btn-primary-text)]">
                  {primaryCollection?.isProfile
                    ? 'Y'
                    : primaryCollection?.name.slice(0, 1).toUpperCase() || 'P'}
                </span>
                <span className="truncate">{primaryCollection?.name || 'Profile'}</span>
              </span>
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-[var(--text-tertiary)]" />
            </button>

            <button
              type="button"
              data-testid="element-sidebar-quick-connect-btn"
              onClick={() => {
                if (isSaved) {
                  setIsClusterPickerOpen((prev) => !prev);
                } else {
                  onToggleCollection(primaryCollection?.id || 'profile', element.id);
                }
              }}
              className={`h-12 min-w-[84px] rounded-full px-6 text-[14px] font-medium transition-colors ${
                isSaved
                  ? 'border border-[var(--border-primary)] bg-[var(--bg-elevation)] text-[var(--text-primary)] hover:bg-[var(--bg-elevation-hover)]'
                  : 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-90'
              }`}
            >
              <TorphText saved={isSaved} />
            </button>
          </div>
        </aside>
      </section>

      {/* Below the fold: You may also like */}
      <section className="mx-auto w-full px-6 py-10">
        <h2 className="mb-5 text-[16px] font-medium text-[var(--text-primary)]">
          You may also like
        </h2>
        <MasonryGrid
          elements={relatedElements}
          isLoading={false}
          gridSize={gridSize}
          collections={collections}
          likedIds={likedIds}
          onToggleLike={onToggleLike}
          onToggleCollection={onToggleCollection}
          onOpenCreateCollection={onOpenCreateCollection}
          onOpenDetail={onSelectElement}
          onContextMenuElement={onContextMenuElement}
        />
      </section>

      <LightboxModal
        element={isLightboxOpen ? element : null}
        onClose={() => setIsLightboxOpen(false)}
      />

      <SavedByModal
        isOpen={isSavedByOpen}
        savedCount={element.savedCount}
        connections={element.connections}
        onClose={() => setIsSavedByOpen(false)}
        onOpenCollectionSlug={onOpenCollectionSlug}
      />
    </main>
  );
};
