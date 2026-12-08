import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Flag,
  Lock,
  Maximize2,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  CosmosCluster,
  CosmosElement,
  GridSize,
  UserCollection,
} from '../types/cosmos';
import { useI18n } from '../lib/i18n';
import { MasonryGrid } from './MasonryGrid';

interface CollectionDetailPageProps {
  allElements: CosmosElement[];
  cluster?: CosmosCluster;
  userCollection?: UserCollection;
  userHandle: string;
  collections: UserCollection[];
  likedIds: Set<string>;
  isFollowing: boolean;
  gridSize: GridSize;
  scopedQuery: string;
  onToggleFollow: (slug: string) => void;
  onUpdateUserCollection: (id: string, updates: { name?: string; isPrivate?: boolean }) => void;
  onDeleteUserCollection: (id: string) => void;
  onBack: () => void;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId?: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
  onShowToast: (msg: string) => void;
}

export const CollectionDetailPage: React.FC<CollectionDetailPageProps> = ({
  allElements,
  cluster,
  userCollection,
  userHandle,
  collections,
  likedIds,
  isFollowing,
  gridSize,
  scopedQuery,
  onToggleFollow,
  onUpdateUserCollection,
  onDeleteUserCollection,
  onBack,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onOpenDetail,
  onContextMenuElement,
  onShowToast,
}) => {
  const { t } = useI18n();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(userCollection?.name || '');
  const [editPrivate, setEditPrivate] = useState(userCollection?.isPrivate || false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const title = userCollection ? userCollection.name : cluster?.title || 'Collection';
  const handle = userCollection ? userHandle : cluster?.handle || '@cosmos';
  const slug = userCollection ? userCollection.slug : cluster?.slug || '';
  const followersCount = cluster ? cluster.followersCount + (isFollowing ? 1 : 0) : 1;

  const elements = useMemo(() => {
    const targetIds = userCollection
      ? userCollection.elementIds
      : cluster?.elementIds || [];
    let list = allElements.filter((el) => targetIds.includes(el.id));
    if (scopedQuery.trim()) {
      const q = scopedQuery.trim().toLowerCase();
      list = list.filter(
        (el) =>
          el.title.toLowerCase().includes(q) ||
          el.category.toLowerCase().includes(q) ||
          el.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [allElements, cluster, userCollection, scopedQuery]);

  return (
    <div className="mx-auto w-full px-6 pb-24">
      {/* Subtle back link */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{t('colDetail.back')}</span>
        </button>
      </div>

      {/* Centered Cluster Header (exact Cosmos mt-7.5 mb-12 text-center) */}
      <header
        data-testid="cluster-header"
        className="mx-auto mt-6 mb-12 flex max-w-xl flex-col items-center text-center"
      >
        <div className="mb-1.5 flex items-center justify-center gap-2">
          <h1
            data-testid="cluster-page-title"
            className="text-[32px] leading-tight font-normal tracking-tight text-balance text-[var(--text-primary)]"
          >
            {title}
          </h1>
          {userCollection?.isPrivate && (
            <Lock className="h-4 w-4 text-[var(--text-tertiary)]" />
          )}
        </div>

        <div className="mb-4 flex items-center gap-1.5 text-[14px] text-[var(--text-tertiary)]">
          <span
            data-testid="cluster-page-owner-link"
            className="font-medium text-[var(--text-primary)]"
          >
            {handle}
          </span>
          <span>·</span>
          <span data-testid="cluster-page-followers-btn">
            {followersCount.toLocaleString()}{' '}
            {followersCount === 1 ? t('profile.follower') : t('profile.followers')}
          </span>
        </div>

        {/* 32x32 circular curator avatar */}
        <div className="mb-7">
          {cluster?.curatorAvatar ? (
            <img
              src={cluster.curatorAvatar}
              alt={handle}
              className="h-8 w-8 rounded-full object-cover ring-1 ring-[var(--border-primary)]"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[12px] font-semibold text-[var(--btn-primary-text)]">
              Y
            </span>
          )}
        </div>

        {/* Action Buttons Row */}
        <div className="relative flex items-center justify-center gap-2" ref={menuRef}>
          {userCollection ? (
            <button
              type="button"
              onClick={() => {
                setEditName(userCollection.name);
                setEditPrivate(userCollection.isPrivate);
                setIsEditOpen(true);
              }}
              className="flex h-10 items-center gap-2 rounded-full border border-[var(--border-primary)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{t('colDetail.editCollection')}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="cluster-page-follow-btn"
              onClick={() => onToggleFollow(slug)}
              className={`h-10 rounded-full px-5 text-[14px] font-medium transition-colors ${
                isFollowing
                  ? 'border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]'
                  : 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-90'
              }`}
            >
              {isFollowing ? t('colDetail.following') : t('colDetail.follow')}
            </button>
          )}

          <button
            type="button"
            aria-label="Share collection"
            onClick={() => onShowToast('Collection link copied')}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="More options"
              aria-haspopup="menu"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                className="absolute top-12 right-0 z-50 w-52 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5 text-left"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    if (elements[0]) onOpenDetail(elements[0]);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                >
                  <Maximize2 className="h-4 w-4 text-[var(--text-tertiary)]" />
                  {t('menu.viewCanvas')}
                </button>
                {userCollection && !userCollection.isProfile ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onDeleteUserCollection(userCollection.id);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-rose-500 hover:bg-[var(--bg-elevation)]"
                  >
                    <Trash2 className="h-4 w-4" />
                    {t('colDetail.deleteCollection')}
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onShowToast('Reported collection');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-rose-500 hover:bg-[var(--bg-elevation)]"
                  >
                    <Flag className="h-4 w-4" />
                    {t('menu.report')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Collection Elements Masonry */}
      <MasonryGrid
        elements={elements}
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

      {/* Edit Collection Modal */}
      {isEditOpen && userCollection && (
        <div
          onClick={() => setIsEditOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editName.trim()) {
                onUpdateUserCollection(userCollection.id, {
                  name: editName.trim(),
                  isPrivate: editPrivate,
                });
              }
              setIsEditOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="animate-cosmos-fade w-[380px] max-w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-6"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <h2 className="text-center text-[15px] font-medium text-[var(--text-primary)]">
              {t('colDetail.editCollection')}
            </h2>
            <input
              type="text"
              maxLength={24}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-5 w-full bg-transparent py-3 text-center text-[24px] font-medium text-[var(--text-primary)] focus:outline-none"
            />
            <div className="my-5 flex items-center justify-between rounded-2xl bg-[var(--bg-elevation)] px-4 py-3.5">
              <div>
                <div className="text-[14px] font-medium text-[var(--text-primary)]">
                  {t('createCol.privateLabel')}
                </div>
                <div className="text-[12px] text-[var(--text-tertiary)]">
                  {t('createCol.privateDesc')}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={editPrivate}
                onClick={() => setEditPrivate((prev) => !prev)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  editPrivate ? 'bg-[var(--btn-primary-bg)]' : 'bg-[var(--text-tertiary)]/35'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-[var(--bg-primary)] transition-transform ${
                    editPrivate ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <button
              type="submit"
              className="h-12 w-full rounded-full bg-[var(--btn-primary-bg)] text-[14px] font-medium text-[var(--btn-primary-text)]"
            >
              {t('profile.saveChanges')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
