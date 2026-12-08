import React, { useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Camera, Check, FolderPlus, Loader2, Lock, Share2 } from 'lucide-react';
import { SAVED_BY_PROFILES } from '../data/mockData';
import { useI18n } from '../lib/i18n';
import { uploadFileToR2 } from '../lib/imageUtils';
import { supabase } from '../lib/supabase';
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
  readOnly?: boolean;
  onUpdateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'bio' | 'avatarUrl'>>) => void;
  collections: UserCollection[];
  userCollectionsForSave?: UserCollection[];
  likedIds: Set<string>;
  gridSize: GridSize;
  scopedQuery: string;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId?: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onOpenUserCollection: (slug: string, ownerHandle?: string) => void;
  onGoExplore: () => void;
  onContextMenuElement: (e: React.MouseEvent, element: CosmosElement) => void;
  onShowShareToast: (msg: string) => void;
}

const EMPTY_STAGE_PHOTOS = [
  {
    src: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=260&q=80',
    className: 'top-[14%] left-[4%] h-[152px] w-[118px] hidden sm:block',
    blur: '',
  },
  {
    src: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=220&q=80',
    className: 'top-[-14px] left-[24%] h-[108px] w-[86px] hidden md:block',
    blur: '',
  },
  {
    src: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=220&q=80',
    className: 'bottom-[14%] left-[19%] h-[112px] w-[88px] hidden md:block',
    blur: 'blur-[3px] opacity-85',
  },
  {
    src: 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&w=240&q=80',
    className: 'bottom-[-18px] left-[3%] h-[106px] w-[106px] hidden sm:block',
    blur: '',
  },
  {
    src: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=220&q=80',
    className: 'top-[20%] right-[22%] h-[96px] w-[78px] hidden lg:block',
    blur: 'blur-[3.5px] opacity-85',
  },
  {
    src: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=240&q=80',
    className: 'top-[6%] right-[4%] h-[132px] w-[104px] hidden sm:block',
    blur: '',
  },
  {
    src: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=220&q=80',
    className: 'bottom-[8%] right-[21%] h-[116px] w-[92px] hidden md:block',
    blur: 'blur-[2.5px] opacity-90',
  },
  {
    src: 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=240&q=80',
    className: 'bottom-[4%] right-[3%] h-[130px] w-[112px] hidden sm:block',
    blur: '',
  },
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  allElements,
  activeTab,
  onTabChange,
  profile,
  readOnly = false,
  onUpdateProfile,
  collections,
  userCollectionsForSave,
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
  const { t } = useI18n();
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelected = async (file: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingAvatar(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        onShowShareToast('Please sign in to update avatar');
        return;
      }
      const { publicUrl } = await uploadFileToR2(file, session.access_token, 'avatars');
      onUpdateProfile({ avatarUrl: publicUrl });
      onShowShareToast('Avatar updated');
    } catch {
      onShowShareToast('Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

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
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => {
              void handleAvatarSelected(e.target.files?.[0] || null);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            data-testid="settings-profile-avatar"
            disabled={readOnly || uploadingAvatar}
            onClick={() => {
              if (readOnly) return;
              avatarInputRef.current?.click();
            }}
            className={`group relative mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[var(--btn-primary-bg)] text-[26px] font-medium text-[var(--btn-primary-text)] outline-[0.5px] outline-[var(--border-primary)] ${
              readOnly ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className={`h-full w-full object-cover transition-all duration-250 ${
                  !readOnly ? 'group-hover:blur-[2px]' : ''
                }`}
              />
            ) : (
              <span
                className={`transition-all duration-250 ${!readOnly ? 'group-hover:blur-[2px]' : ''}`}
              >
                {profile.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            {!readOnly && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {uploadingAvatar ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Camera className="h-5 w-5" />
                )}
              </span>
            )}
          </button>

          <h1
            data-testid="member-page-name-with-premium-icon"
            className="cosmos-heading-lg"
          >
            {profile.name}
          </h1>
          <span
            data-testid="username"
            className="mt-0.5 text-[16px] leading-[1.5] font-normal tracking-[-0.02em] text-[var(--text-tertiary)]"
          >
            {profile.handle}
          </span>

          {/* Inline Bio Editor */}
          <div className="mt-3 max-w-md">
            {!readOnly && isEditingBio ? (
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
                  placeholder={t('profile.bioPlaceholder')}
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
            ) : readOnly ? (
              profile.bio ? (
                <p className="text-[14px] text-[var(--text-tertiary)]">{profile.bio}</p>
              ) : null
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBioDraft(profile.bio);
                  setIsEditingBio(true);
                }}
                className="text-left text-[14px] text-[var(--text-tertiary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {profile.bio || t('profile.addBio')}
              </button>
            )}
          </div>
        </div>

        {/* Right Stats with 3-circle stacked avatar cluster */}
        <div className="mt-2 flex items-start gap-12">
          {[
            {
              count: profile.followersCount,
              label: `${profile.followersCount} ${
                profile.followersCount === 1 ? t('profile.follower') : t('profile.followers')
              }`,
              testId: 'own-profile-followers-btn',
            },
            {
              count: profile.followingCount,
              label: `${profile.followingCount} ${t('profile.following')}`,
              testId: 'own-profile-following-btn',
            },
          ].map((stat, idx) => (
            <button
              key={stat.testId}
              type="button"
              data-testid={stat.testId}
              className="group flex flex-col items-start gap-2 text-left"
            >
              {stat.count > 0 && (
                <div className="flex items-center">
                  {SAVED_BY_PROFILES.slice(idx, idx + Math.min(stat.count, 3)).map((p, i) => (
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
              )}
              <span className="text-[14px] font-medium text-[var(--text-primary)] group-hover:underline">
                {stat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Controls Row: Edit Profile | Sliding Tabs (Profile / Collections) | Share + Latest */}
      <section className="mt-8 mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-primary)] pb-5">
        {!readOnly ? (
          <button
            type="button"
            onClick={() => {
              setNameDraft(profile.name);
              setBioDraft(profile.bio);
              setIsEditingProfile(true);
            }}
            className="h-10 rounded-full border border-[var(--border-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            {t('profile.editProfile')}
          </button>
        ) : (
          <div className="h-10 w-[104px]" />
        )}

        <SlidingTabs
          ariaLabel="Profile views"
          activeId={activeTab}
          onChange={onTabChange}
          items={[
            {
              id: 'profile',
              label: t('profile.tabProfile'),
              count: allSavedElements.length,
              testId: 'own-profile-elements-switch',
            },
            {
              id: 'collections',
              label: t('profile.tabCollections'),
              count: customCollections.length,
              testId: 'own-profile-clusters-switch',
            },
          ]}
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Share profile"
            onClick={() => {
              const cleanHandle = profile.handle.replace(/^@/, '');
              const url = `${window.location.origin}/${cleanHandle}`;
              void navigator.clipboard?.writeText(url);
              onShowShareToast('Profile link copied');
            }}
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
            <span>{sortOrder === 'latest' ? t('profile.latest') : t('profile.oldest')}</span>
          </button>
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === 'profile' ? (
        allSavedElements.length === 0 ? (
          <div className="relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-[28px] border border-[var(--border-primary)] bg-[var(--bg-elevation)]/35 px-6 py-20 text-center">
            {EMPTY_STAGE_PHOTOS.map((photo, idx) => (
              <div
                key={`el-empty-${idx}`}
                className={`pointer-events-none absolute overflow-hidden rounded-[6px] shadow-[0_10px_30px_rgba(0,0,0,0.08)] select-none ${photo.className}`}
              >
                <img
                  src={photo.src}
                  alt=""
                  loading="lazy"
                  className={`h-full w-full object-cover ${photo.blur}`}
                />
              </div>
            ))}
            <div className="relative z-10 mx-auto max-w-sm">
              <h2 className="text-[22px] font-medium tracking-tight text-[var(--text-primary)]">
                {t('profile.emptyElementsTitle')}
              </h2>
              <p className="mt-2 text-[14px] text-[var(--text-tertiary)]">
                {t('profile.emptyElementsDesc')}
              </p>
              <button
                type="button"
                onClick={onGoExplore}
                className="mt-6 h-11 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
              >
                {t('profile.exploreCosmos')}
              </button>
            </div>
          </div>
        ) : (
          <MasonryGrid
            elements={allSavedElements}
            isLoading={false}
            gridSize={gridSize}
            collections={userCollectionsForSave || collections}
            likedIds={likedIds}
            onToggleLike={onToggleLike}
            onToggleCollection={onToggleCollection}
            onOpenCreateCollection={(elId) => onOpenCreateCollection(elId)}
            onOpenDetail={onOpenDetail}
            onContextMenuElement={onContextMenuElement}
          />
        )
      ) : customCollections.length === 0 ? (
        <div className="relative flex min-h-[440px] items-center justify-center overflow-hidden rounded-[28px] border border-[var(--border-primary)] bg-[var(--bg-elevation)]/30 px-6 py-20 text-center">
          {EMPTY_STAGE_PHOTOS.map((photo, idx) => (
            <div
              key={`col-empty-${idx}`}
              className={`pointer-events-none absolute overflow-hidden rounded-[6px] shadow-[0_10px_30px_rgba(0,0,0,0.08)] select-none ${photo.className}`}
            >
              <img
                src={photo.src}
                alt=""
                loading="lazy"
                className={`h-full w-full object-cover ${photo.blur}`}
              />
            </div>
          ))}
          <div className="relative z-10 mx-auto flex max-w-sm flex-col items-center">
            <h2 className="text-[22px] font-medium tracking-tight text-[var(--text-primary)]">
              {t('profile.emptyCollectionsTitle')}
            </h2>
            <p className="mt-2 text-[14px] text-[var(--text-tertiary)]">
              {t('profile.emptyCollectionsDesc')}
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => onOpenCreateCollection()}
                className="mt-6 h-11 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
              >
                {t('profile.createCollection')}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {customCollections.map((col) => {
            const firstEl = allElements.find((e) => col.elementIds.includes(e.id));
            const cleanOwner = profile.handle.replace(/^@/, '');
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => onOpenUserCollection(col.slug, readOnly ? cleanOwner : undefined)}
                className="group flex flex-col gap-2 text-left focus:outline-none"
              >
                <div
                  data-testid="cluster-tile-cover-img"
                  className="aspect-square w-full overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevation)]"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  {firstEl ? (
                    <img
                      src={firstEl.thumbUrl || firstEl.imageUrl}
                      alt={col.name}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[13px] text-[var(--text-tertiary)]">
                      {t('profile.emptyCollectionTile')}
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
          {!readOnly && (
            <button
              type="button"
              onClick={() => onOpenCreateCollection()}
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevation)]/40 text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
            >
              <FolderPlus className="h-6 w-6" />
              <span className="text-[13px] font-medium">{t('profile.newCollection')}</span>
            </button>
          )}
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
              {t('profile.editProfile')}
            </h2>
            <div className="mt-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[var(--text-tertiary)]">
                {t('profile.displayName')}
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[var(--text-tertiary)]">
                {t('profile.bio')}
                <textarea
                  rows={3}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder={t('profile.bioPlaceholder')}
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
                {t('profile.cancel')}
              </button>
              <button
                type="submit"
                className="h-10 rounded-full bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-text)]"
              >
                {t('profile.saveChanges')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
