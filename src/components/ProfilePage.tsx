import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Check, FolderPlus, Lock, Share2 } from 'lucide-react';
import { SAVED_BY_PROFILES } from '../data/mockData';
import {
  CosmosElement,
  GridSize,
  UserCollection,
  UserProfile,
} from '../types/cosmos';
import { MasonryGrid } from './MasonryGrid';
import { SlidingTabs } from './SlidingTabs';

interface ProfilePageProps {
  allElements: CosmosElement[];
  activeTab: 'profile' | 'collections';
  onTabChange: (tab: 'profile' | 'collections') => void;
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'bio'>>) => void;
  collections: UserCollection[];
  likedIds: Set<string>;
  gridSize: GridSize;
  scopedQuery: string;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId?: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onOpenUserCollection: (slug: string) => void;
  onGoExplore: () => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
  onShowShareToast: (msg: string) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  allElements,
  activeTab,
  onTabChange,
  profile,
  onUpdateProfile,
  collections,
  likedIds,
  gridSize,
  scopedQuery,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onOpenDetail,
  onOpenUserCollection,
  onGoExplore,
  onContextMenuElement,
  onShowShareToast,
}) => {
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');

  // All unique saved elements across Profile + user collections
  const allSavedElements = useMemo(() => {
    const idSet = new Set<string>();
    collections.forEach((c) => c.elementIds.forEach((id) => idSet.add(id)));
    let list = allElements.filter((el) => idSet.has(el.id));
    if (scopedQuery.trim()) {
      const q = scopedQuery.trim().toLowerCase();
      list = list.filter(
        (el) =>
          el.title.toLowerCase().includes(q) ||
          el.category.toLowerCase().includes(q) ||
          el.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return sortOrder === 'oldest' ? [...list].reverse() : list;
  }, [allElements, collections, scopedQuery, sortOrder]);

  // Custom collections (excluding default 'Profile' slot)
  const customCollections = useMemo(() => {
    let list = collections.filter((c) => !c.isProfile);
    if (scopedQuery.trim()) {
      const q = scopedQuery.trim().toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    return list;
  }, [collections, scopedQuery]);

  const handleSaveBio = () => {
    onUpdateProfile({ bio: bioDraft.trim() });
    setIsEditingBio(false);
  };

  const handleSaveProfileModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim()) {
      onUpdateProfile({ name: nameDraft.trim(), bio: bioDraft.trim() });
    }
    setIsEditingProfile(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pt-6 pb-24">
      {/* Profile Header */}
      <section className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
        <div className="flex flex-col items-start">
          {/* 80x80 circular avatar with 250ms hover blur */}
          <button
            type="button"
            data-testid="settings-profile-avatar"
            onClick={() => {
              setNameDraft(profile.name);
              setBioDraft(profile.bio);
              setIsEditingProfile(true);
            }}
            className="group relative mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[var(--btn-primary-bg)] text-[26px] font-medium text-[var(--btn-primary-text)] outline-[0.5px] outline-[var(--border-primary)]"
          >
            <span className="transition-all duration-250 group-hover:blur-[2px]">
              {profile.name.slice(0, 1).toUpperCase()}
            </span>
          </button>

          <h1
            data-testid="member-page-name-with-premium-icon"
            className="text-[28px] leading-tight font-normal tracking-tight text-[var(--text-primary)]"
          >
            {profile.name}
          </h1>
          <span
            data-testid="username"
            className="mt-0.5 text-[15px] text-[var(--text-tertiary)]"
          >
            {profile.handle}
          </span>

          {/* Inline Bio Editor */}
          <div className="mt-3 max-w-md">
            {isEditingBio ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  maxLength={120}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveBio();
                    if (e.key === 'Escape') setIsEditingBio(false);
                  }}
                  placeholder="Write a short bio…"
                  className="w-64 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevation)] px-3.5 py-1.5 text-[14px] text-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveBio}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBioDraft(profile.bio);
                  setIsEditingBio(true);
                }}
                className="text-left text-[14px] text-[var(--text-tertiary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {profile.bio || 'Add a bio…'}
              </button>
            )}
          </div>
        </div>

        {/* Right Stats with 3-circle stacked avatar cluster */}
        <div className="mt-2 flex items-start gap-12">
          {[
            { label: `${profile.followersCount} Follower`, testId: 'own-profile-followers-btn' },
            { label: `${profile.followingCount} Following`, testId: 'own-profile-following-btn' },
          ].map((stat, idx) => (
            <button
              key={stat.label}
              type="button"
              data-testid={stat.testId}
              className="group flex flex-col items-start gap-2 text-left"
            >
              <div className="flex items-center">
                {SAVED_BY_PROFILES.slice(idx, idx + 3).map((p, i) => (
                  <img
                    key={p.handle}
                    src={p.avatar}
                    alt={p.name}
                    className={`h-6 w-6 rounded-full object-cover ring-[1.5px] ring-[var(--bg-primary)] ${
                      i > 0 ? '-ml-1.5' : ''
                    }`}
                  />
                ))}
              </div>
              <span className="text-[14px] font-medium text-[var(--text-primary)] group-hover:underline">
                {stat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Controls Row: Edit Profile | Sliding Tabs (Profile / Collections) | Share + Latest */}
      <section className="mt-8 mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-primary)] pb-5">
        <button
          type="button"
          onClick={() => {
            setNameDraft(profile.name);
            setBioDraft(profile.bio);
            setIsEditingProfile(true);
          }}
          className="h-10 rounded-full border border-[var(--border-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
        >
          Edit profile
        </button>

        <SlidingTabs
          ariaLabel="Profile views"
          activeId={activeTab}
          onChange={onTabChange}
          items={[
            {
              id: 'profile',
              label: 'Profile',
              count: allSavedElements.length,
              testId: 'own-profile-elements-switch',
            },
            {
              id: 'collections',
              label: 'Collections',
              count: customCollections.length,
              testId: 'own-profile-clusters-switch',
            },
          ]}
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Share profile"
            onClick={() => onShowShareToast('Profile link copied')}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'latest' ? 'oldest' : 'latest'))}
            className="flex h-10 items-center gap-2 rounded-full border border-[var(--border-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
            <span>{sortOrder === 'latest' ? 'Latest' : 'Oldest'}</span>
          </button>
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === 'profile' ? (
        allSavedElements.length === 0 ? (
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevation)]/40 py-20 text-center">
            <div className="mx-auto max-w-sm px-4">
              <h2 className="text-[20px] font-medium text-[var(--text-primary)]">
                Your taste, on display
              </h2>
              <p className="mt-2 text-[14px] text-[var(--text-tertiary)]">
                Save elements to shape your profile and build your visual archive.
              </p>
              <button
                type="button"
                onClick={onGoExplore}
                className="mt-6 h-11 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
              >
                Explore Cosmos
              </button>
            </div>
          </div>
        ) : (
          <MasonryGrid
            elements={allSavedElements}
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
        )
      ) : customCollections.length === 0 ? (
        <div className="flex justify-center py-8">
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-8 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-elevation)] text-[var(--text-primary)]">
              <FolderPlus className="h-5 w-5" />
            </div>
            <h2 className="text-[18px] font-medium text-[var(--text-primary)]">
              Create your first collection
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--text-tertiary)]">
              Organize your elements into curated collections.
            </p>
            <button
              type="button"
              onClick={() => onOpenCreateCollection()}
              className="mt-6 h-11 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
            >
              Create collection
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {customCollections.map((col) => {
            const firstEl = allElements.find((e) => col.elementIds.includes(e.id));
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => onOpenUserCollection(col.slug)}
                className="group flex flex-col gap-2 text-left focus:outline-none"
              >
                <div
                  data-testid="cluster-tile-cover-img"
                  className="aspect-square w-full overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevation)]"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  {firstEl ? (
                    <img
                      src={firstEl.imageUrl}
                      alt={col.name}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[13px] text-[var(--text-tertiary)]">
                      Empty collection
                    </div>
                  )}
                </div>
                <div className="mx-1.5 flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span
                      data-testid="cluster-tile-name-text"
                      className="truncate text-[14px] font-medium text-[var(--text-primary)]"
                    >
                      {col.name}
                    </span>
                    {col.isPrivate && (
                      <Lock className="h-3 w-3 shrink-0 text-[var(--text-tertiary)]" />
                    )}
                  </div>
                  <span className="text-[12px] text-[var(--text-tertiary)]">
                    {col.elementIds.length}{' '}
                    {col.elementIds.length === 1 ? 'element' : 'elements'}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Quick + Create card */}
          <button
            type="button"
            onClick={() => onOpenCreateCollection()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevation)]/40 text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
          >
            <FolderPlus className="h-6 w-6" />
            <span className="text-[13px] font-medium">New collection</span>
          </button>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditingProfile && (
        <div
          onClick={() => setIsEditingProfile(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleSaveProfileModal}
            onClick={(e) => e.stopPropagation()}
            className="animate-cosmos-fade w-[380px] max-w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-6"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <h2 className="text-center text-[15px] font-medium text-[var(--text-primary)]">
              Edit profile
            </h2>
            <div className="mt-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[var(--text-tertiary)]">
                Display name
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[var(--text-tertiary)]">
                Bio
                <textarea
                  rows={3}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="Tell others about your taste…"
                  className="resize-none rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] focus:outline-none"
                />
              </label>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="h-10 rounded-full px-4 text-[14px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-full bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-text)]"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
