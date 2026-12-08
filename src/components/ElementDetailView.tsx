import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Loader2,
  Maximize2,
  MoreHorizontal,
  Pencil,
  ScanSearch,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { useI18n } from '../lib/i18n';
import {
  CollectionConnection,
  CosmosElement,
  GridSize,
  UserCollection,
} from '../types/cosmos';
import { ClusterPickerPopover } from './ClusterPickerPopover';
import { CosmosSelect } from './CosmosSelect';
import { LightboxModal } from './LightboxModal';
import { MasonryGrid } from './MasonryGrid';
import { SavedByModal } from './SavedByModal';
import { TorphText } from './TorphText';

interface ElementDetailViewProps {
  element: CosmosElement;
  currentUserId?: string | null;
  userInitial?: string;
  userAvatarUrl?: string | null;
  relatedElements: CosmosElement[];
  collections: UserCollection[];
  likedIds: Set<string>;
  gridSize: GridSize;
  onClose: () => void;
  onSelectElement: (element: CosmosElement) => void;
  onOpenCollectionSlug: (slug: string, ownerHandle?: string) => void;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId: string) => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
  onFetchConnections: (elementId: string) => Promise<CollectionConnection[]>;
  onUpdateElement: (
    elementId: string,
    updates: { title: string; category: string; tags: string[]; notes: string }
  ) => Promise<boolean>;
  onDeleteElement: (element: CosmosElement) => Promise<boolean>;
  onShowInfoToast: (msg: string) => void;
}

export const ElementDetailView: React.FC<ElementDetailViewProps> = ({
  element,
  currentUserId,
  userInitial = 'P',
  userAvatarUrl,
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
  onFetchConnections,
  onUpdateElement,
  onDeleteElement,
  onShowInfoToast,
}) => {
  const { t, tCategory } = useI18n();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isSavedByOpen, setIsSavedByOpen] = useState(false);
  const [isClusterPickerOpen, setIsClusterPickerOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [liveConnections, setLiveConnections] = useState<CollectionConnection[]>(
    element.connections || []
  );

  // Edit / Delete modals for element owner
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(element.title);
  const [editCategory, setEditCategory] = useState(element.category);
  const [editTags, setEditTags] = useState(element.tags.join(', '));
  const [editNotes, setEditNotes] = useState(element.notes || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const savedCollections = collections.filter((c) => c.elementIds.includes(element.id));
  const isSaved = savedCollections.length > 0;
  const primaryCollection = savedCollections[0] || collections[0];
  const isLiked = likedIds.has(element.id);
  const isOwner = Boolean(currentUserId && element.uploaderId && currentUserId === element.uploaderId);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
    setIsClusterPickerOpen(false);
    setIsMoreOpen(false);
    setIsEditOpen(false);
    setConfirmDelete(false);
    setEditTitle(element.title);
    setEditCategory(element.category);
    setEditTags(element.tags.join(', '));
    setEditNotes(element.notes || '');

    let cancelled = false;
    setLiveConnections([]);
    void onFetchConnections(element.id).then((conns) => {
      if (!cancelled) setLiveConnections(conns);
    });
    return () => {
      cancelled = true;
    };
  }, [element.id, element.title, element.category, element.tags, element.notes, onFetchConnections]);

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
        setIsEditOpen(false);
        setConfirmDelete(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    const parsedTags = editTags
      .split(/[,，\s]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const ok = await onUpdateElement(element.id, {
      title: editTitle,
      category: editCategory,
      tags: parsedTags,
      notes: editNotes,
    });
    setSavingEdit(false);
    if (ok) {
      setIsEditOpen(false);
      onShowInfoToast('Element updated');
    } else {
      onShowInfoToast('Failed to update element');
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    const ok = await onDeleteElement(element);
    setDeleting(false);
    if (ok) {
      setConfirmDelete(false);
      onShowInfoToast('Element & R2 media deleted');
      onClose();
    } else {
      onShowInfoToast('Failed to delete element');
    }
  };

  const menuItems: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    danger?: boolean;
    onClick: () => void;
  }[] = [
    ...(isOwner
      ? [
          {
            icon: Pencil,
            label: t('element.editDetails'),
            onClick: () => setIsEditOpen(true),
          },
        ]
      : []),
    {
      icon: Download,
      label: t('element.downloadOriginal'),
      onClick: () => {
        const a = document.createElement('a');
        a.href = element.imageUrl;
        a.download = `${element.title || 'element'}`;
        a.target = '_blank';
        a.rel = 'noreferrer';
        a.click();
      },
    },
    {
      icon: Copy,
      label: t('element.copyImageLink'),
      onClick: () => {
        void navigator.clipboard?.writeText(element.imageUrl);
        onShowInfoToast('Image link copied');
      },
    },
    {
      icon: Maximize2,
      label: t('element.viewCanvas'),
      onClick: () => setIsLightboxOpen(true),
    },
    {
      icon: ScanSearch,
      label: t('element.visualSearch'),
      onClick: () => onShowInfoToast('Visual search coming in V1.5 AI pack'),
    },
    {
      icon: ExternalLink,
      label: t('element.openOriginal'),
      onClick: () => window.open(element.imageUrl, '_blank', 'noopener,noreferrer'),
    },
    ...(isOwner
      ? [
          {
            icon: Trash2,
            label: t('element.deleteElement'),
            danger: true,
            onClick: () => setConfirmDelete(true),
          },
        ]
      : [
          {
            icon: Flag,
            label: t('element.report'),
            danger: true,
            onClick: () => onShowInfoToast('Report submitted'),
          },
        ]),
  ];

  return (
    <main
      ref={scrollContainerRef}
      aria-label={`Element #${element.id}`}
      className="fixed inset-x-0 top-[92px] bottom-0 z-30 overflow-x-hidden overflow-y-auto bg-[var(--bg-primary)]"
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

        {/* Center Media Stage (Always full-res original) */}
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
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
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
                    {menuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsMoreOpen(false);
                            item.onClick();
                          }}
                          className={`flex h-11 w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] font-medium transition-colors hover:bg-[var(--bg-elevation)] ${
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

            {/* Element Title & Notes */}
            <div className="mt-5">
              <h1 className="text-[17px] leading-snug font-medium text-[var(--text-primary)]">
                {element.title}
              </h1>
              {element.notes && (
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {element.notes}
                </p>
              )}
              {element.tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {element.tags.slice(0, 6).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--bg-elevation)] px-2.5 py-0.5 text-[11px] text-[var(--text-tertiary)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Middle: Saved by N others + Live Connection Cards */}
            <div className="mt-6">
              <div className="mb-3 text-[13px] text-[var(--text-tertiary)]">
                {t('element.savedIn')}{' '}
                <button
                  type="button"
                  onClick={() => setIsSavedByOpen(true)}
                  className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--text-primary)]"
                >
                  {Math.max(element.savedCount, liveConnections.length)}{' '}
                  {Math.max(element.savedCount, liveConnections.length) === 1
                    ? t('element.collection')
                    : t('element.collections')}
                </button>
              </div>

              {liveConnections.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {liveConnections.slice(0, 3).map((conn) => (
                    <button
                      key={conn.id}
                      type="button"
                      data-testid="element-sidebar-connection-link"
                      onClick={() => onOpenCollectionSlug(conn.slug, conn.ownerHandle)}
                      className="flex items-center gap-3 rounded-2xl border border-[var(--border-primary)] p-3 text-left transition-all hover:bg-[var(--bg-elevation)]"
                    >
                      {conn.thumbnail ? (
                        <img
                          src={conn.thumbnail}
                          alt={conn.name}
                          className="h-11 w-11 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevation)] text-[13px] font-medium text-[var(--text-secondary)]">
                          {conn.name.slice(0, 1).toUpperCase()}
                        </div>
                      )}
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
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--border-primary)] px-4 py-3 text-[12px] text-[var(--text-tertiary)]">
                  {t('element.firstToConnect')}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Action Row: Profile v (upward popover) + Save / Saved pill */}
          <div
            data-testid="element-view-actions-root"
            className="relative mt-6 flex items-center gap-2.5 pt-4"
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
                <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--btn-primary-bg)] text-[11px] font-semibold text-[var(--btn-primary-text)]">
                  {primaryCollection?.isProfile && userAvatarUrl ? (
                    <img
                      src={userAvatarUrl}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : primaryCollection?.isProfile ? (
                    userInitial
                  ) : (
                    primaryCollection?.name.slice(0, 1).toUpperCase() || 'P'
                  )}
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
        <h2 className="cosmos-heading mb-5">
          {t('element.youMayAlsoLike')}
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
        savedCount={Math.max(element.savedCount, liveConnections.length)}
        connections={liveConnections}
        onClose={() => setIsSavedByOpen(false)}
        onOpenCollectionSlug={(slug) => {
          const match = liveConnections.find((c) => c.slug === slug);
          onOpenCollectionSlug(slug, match?.ownerHandle);
        }}
      />

      {/* Edit Element Modal (Owner only) */}
      {isEditOpen && (
        <div
          onClick={() => !savingEdit && setIsEditOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit element"
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: 'var(--shadow-modal)' }}
            className="w-full max-w-[460px] rounded-[28px] border border-[var(--border-primary)] bg-[var(--bg-popover)] p-7"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-[var(--text-primary)]">
                {t('element.editTitle')}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setIsEditOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                  Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <CosmosSelect
                  ariaLabel={t('upload.fieldCategory')}
                  value={editCategory}
                  onChange={setEditCategory}
                  options={CATEGORIES.filter((c) => c !== 'Featured').map((c) => ({
                    value: c,
                    label: tCategory(c),
                  }))}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                  Tags
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="minimal, warm, chair"
                  className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Reference credit or design notes…"
                  className="w-full resize-none rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="h-10 rounded-full border border-[var(--border-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex h-10 items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-text)] hover:opacity-90 disabled:opacity-50"
                >
                  {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Owner only) */}
      {confirmDelete && (
        <div
          onClick={() => !deleting && setConfirmDelete(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: 'var(--shadow-modal)' }}
            className="w-full max-w-[400px] rounded-[28px] border border-[var(--border-primary)] bg-[var(--bg-popover)] p-7"
          >
            <h2 className="text-[18px] font-medium text-[var(--text-primary)]">
              {t('element.deleteConfirmTitle')}
            </h2>
            <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
              {t('element.deleteConfirmDesc')}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="h-10 rounded-full border border-[var(--border-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
              >
                {t('profile.cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex h-10 items-center gap-2 rounded-full bg-rose-500 px-5 text-[14px] font-medium text-white hover:bg-rose-600 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{t('element.delete')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
