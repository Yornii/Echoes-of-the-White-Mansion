import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Contrast,
  Folder,
  FolderPlus,
  Globe,
  ImagePlus,
  Import,
  LayoutGrid,
  LogOut,
  Moon,
  Plus,
  Puzzle,
  RotateCcw,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import { AppRoute, CosmosElement, GridSize, SearchScope, ThemeMode } from '../types/cosmos';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { ExpandableSearchBar } from './ExpandableSearchBar';

interface TopNavProps {
  route: AppRoute;
  isAuthenticated: boolean;
  userInitial: string;
  userAvatarUrl?: string | null;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onSignOut: () => void;
  onNavigate: (route: AppRoute) => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onOpenCollectionSlug: (slug: string) => void;
  onOpenElementDetail: (el: CosmosElement) => void;
  selectedColor: string | null;
  onSelectColor: (hex: string | null) => void;
  isDetailView: boolean;
  onOpenCreateCollection: () => void;
  onOpenUploadElement: () => void;
  savedTotalCount: number;
  collectionsCount: number;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  gridSize: GridSize;
  onGridSizeChange: (size: GridSize) => void;
  onResetData: () => void;
  searchScope?: SearchScope | null;
  onClearScope?: () => void;
  recentSearches: string[];
  onClearRecentSearches: () => void;
  recentlyViewedIds: string[];
  onClearRecentlyViewed: () => void;
}

const NAV_ITEMS: { id: 'for-you' | 'following' | 'explore' | 'shop'; labelKey: TranslationKey }[] = [
  { id: 'for-you', labelKey: 'nav.forYou' },
  { id: 'following', labelKey: 'nav.following' },
  { id: 'explore', labelKey: 'nav.explore' },
  { id: 'shop', labelKey: 'nav.shop' },
];

// 6 hexagonal dots matching Cosmos brand mark; each shifts smoothly to the next vertex on hover
const COSMOS_LOGO_DOTS = [
  { startX: 0, startY: -7.6, endX: 6.58, endY: -3.8 },
  { startX: 6.58, startY: -3.8, endX: 6.58, endY: 3.8 },
  { startX: 6.58, startY: 3.8, endX: 0, endY: 7.6 },
  { startX: 0, startY: 7.6, endX: -6.58, endY: 3.8 },
  { startX: -6.58, startY: 3.8, endX: -6.58, endY: -3.8 },
  { startX: -6.58, startY: -3.8, endX: 0, endY: -7.6 },
];

export const TopNav: React.FC<TopNavProps> = ({
  route,
  isAuthenticated,
  userInitial,
  userAvatarUrl,
  onOpenAuth,
  onSignOut,
  onNavigate,
  query,
  onQueryChange,
  onSubmitSearch,
  onOpenCollectionSlug,
  onOpenElementDetail,
  selectedColor,
  onSelectColor,
  isDetailView,
  onOpenCreateCollection,
  onOpenUploadElement,
  savedTotalCount,
  collectionsCount,
  theme,
  onThemeChange,
  gridSize,
  onGridSizeChange,
  onResetData,
  searchScope = null,
  onClearScope,
  recentSearches,
  onClearRecentSearches,
  recentlyViewedIds,
  onClearRecentlyViewed,
}) => {
  const { locale, setLocale, toggleLocale, t } = useI18n();
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [openMenu, setOpenMenu] = useState<'nav' | 'create' | 'user' | null>(null);
  const [isLogoPlaying, setIsLogoPlaying] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentNavItem = NAV_ITEMS.find((i) => i.id === route.view);
  const currentNavLabel = currentNavItem ? t(currentNavItem.labelKey) : t('nav.explore');

  return (
    <header
      ref={navRef}
      data-testid="topnav"
      className="sticky top-0 z-40 flex h-[92px] w-full items-center justify-between bg-[var(--bg-primary)] px-6 transition-colors duration-200 ease-out"
    >
      {/* Left Navigation */}
      <div className="flex min-w-0 items-center gap-5">
        <button
          type="button"
          data-testid="topnav-cosmos-logo"
          onClick={() => onNavigate({ view: 'for-you' })}
          onMouseEnter={() => {
            if (!isLogoPlaying) setIsLogoPlaying(true);
          }}
          aria-label="Cosmos For You"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)]"
        >
          <div
            role="img"
            aria-label="Cosmos"
            onAnimationEnd={() => setIsLogoPlaying(false)}
            className={`cosmos-logo-loader relative h-6 w-6 ${isLogoPlaying ? 'is-playing' : ''}`}
          >
            {COSMOS_LOGO_DOTS.map((dot, idx) => (
              <span
                key={idx}
                className="cosmos-logo-dot"
                style={
                  {
                    '--start-x': dot.startX,
                    '--start-y': dot.startY,
                    '--end-x': dot.endX,
                    '--end-y': dot.endY,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </button>

        {!isDetailView && (
          <nav
            aria-hidden={isSearchExpanded}
            className={`hidden items-center gap-1 transition-opacity duration-200 xl:flex ${
              isSearchExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const isActive = route.view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate({ view: item.id })}
                  className={`cursor-pointer rounded-full px-3.5 py-2 text-[15px] tracking-[-0.015em] transition-colors ${
                    isActive
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              );
            })}
          </nav>
        )}

        {/* Collapsed Nav Dropdown (<xl OR detail view) */}
        <div
          className={`relative ${isDetailView ? 'block' : 'block xl:hidden'} ${
            isSearchExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'
          } transition-opacity duration-200`}
        >
          <button
            type="button"
            data-testid="tablet-nav-menu-trigger"
            onClick={() => setOpenMenu((prev) => (prev === 'nav' ? null : 'nav'))}
            className="flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-2 text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
          >
            <span>{isDetailView ? t('nav.menu') : currentNavLabel}</span>
            <ChevronDown className="h-4 w-4 text-[var(--text-tertiary)]" />
          </button>

          {openMenu === 'nav' && (
            <div
              className="absolute top-12 left-0 z-50 w-44 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5"
              style={{ boxShadow: 'var(--shadow-popover)' }}
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate({ view: item.id });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors hover:bg-[var(--bg-elevation)] ${
                    route.view === item.id
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)]'
                  }`}
                >
                  <span>{t(item.labelKey)}</span>
                  {route.view === item.id && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center Expandable Search Pill */}
      <div className="absolute left-1/2 -translate-x-1/2">
        <ExpandableSearchBar
          query={query}
          onQueryChange={onQueryChange}
          onSubmitSearch={onSubmitSearch}
          onOpenCollectionSlug={onOpenCollectionSlug}
          onOpenElementDetail={onOpenElementDetail}
          selectedColor={selectedColor}
          onSelectColor={onSelectColor}
          isExpanded={isSearchExpanded}
          onExpandedChange={setIsSearchExpanded}
          hideMediaTriggers={isDetailView}
          scope={searchScope}
          onClearScope={onClearScope}
          recentSearches={recentSearches}
          onClearRecentSearches={onClearRecentSearches}
          recentlyViewedIds={recentlyViewedIds}
          onClearRecentlyViewed={onClearRecentlyViewed}
        />
      </div>

      {/* Right Controls: Authenticated Menu OR Log in / Sign up Pills */}
      <div
        aria-hidden={isSearchExpanded}
        className={`relative flex items-center gap-2.5 transition-opacity duration-200 ${
          isSearchExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {!isAuthenticated ? (
          <>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t('nav.user.language')}
              title={locale === 'en' ? '切换为简体中文' : 'Switch to English'}
              className="flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{locale === 'en' ? '中文' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="h-10 rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              {t('nav.login')}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="h-10 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
            >
              {t('nav.signup')}
            </button>
          </>
        ) : (
          <>
            {/* Create (+) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Create"
                aria-haspopup="menu"
                onClick={() => setOpenMenu((prev) => (prev === 'create' ? null : 'create'))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
              </button>

              {openMenu === 'create' && (
                <div
                  role="menu"
                  className="animate-cosmos-fade absolute top-12 right-0 z-50 w-[292px] rounded-[24px] border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2"
                  style={{ boxShadow: 'var(--shadow-popover)' }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenCreateCollection();
                    }}
                    className="group flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-card)]">
                      <FolderPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] leading-snug font-medium text-[var(--text-primary)]">
                        {t('nav.create.collection')}
                      </div>
                      <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                        {t('nav.create.collectionDesc')}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenUploadElement();
                    }}
                    className="group flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-card)]">
                      <ImagePlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] leading-snug font-medium text-[var(--text-primary)]">
                        {t('nav.create.element')}
                      </div>
                      <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                        {t('nav.create.elementDesc')}
                      </div>
                    </div>
                  </button>

                  <div className="my-1.5 h-px bg-[var(--border-primary)]" />

                  {[
                    {
                      icon: Import,
                      title: t('nav.create.import'),
                      desc: t('nav.create.importDesc'),
                    },
                    {
                      icon: Puzzle,
                      title: t('nav.create.extension'),
                      desc: t('nav.create.extensionDesc'),
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="group flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevation)]"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-card)]">
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] leading-snug font-medium text-[var(--text-primary)]">
                            {item.title}
                          </div>
                          <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Activity (Lightning) */}
            <button
              type="button"
              data-testid="topnav-notifications-btn"
              aria-label="Activity"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              <Zap className="h-4 w-4" strokeWidth={1.8} />
            </button>

            {/* Profile Avatar */}
            <button
              type="button"
              data-testid="topnav-profile-link"
              aria-label="Profile"
              onClick={() => onNavigate({ view: 'profile', tab: 'collections' })}
              className="flex h-[34px] w-[34px] items-center justify-center overflow-hidden rounded-full bg-[var(--btn-primary-bg)] text-[12px] font-semibold text-[var(--btn-primary-text)] ring-1 ring-[var(--border-primary)] transition-opacity hover:opacity-85"
            >
              {userAvatarUrl ? (
                <img
                  src={userAvatarUrl}
                  alt="Profile avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </button>

            {/* User Menu Chevron */}
            <div className="relative">
              <button
                type="button"
                data-testid="topnav-user-menu-btn"
                aria-label="User menu"
                aria-haspopup="menu"
                onClick={() => setOpenMenu((prev) => (prev === 'user' ? null : 'user'))}
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>

              {openMenu === 'user' && (
                <div
                  role="menu"
                  className="absolute top-12 right-0 z-50 w-[240px] rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2"
                  style={{ boxShadow: 'var(--shadow-popover)' }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigate({ view: 'profile', tab: 'profile' });
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <User className="h-4 w-4 text-[var(--text-tertiary)]" />
                      {t('nav.user.viewProfile')}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigate({ view: 'profile', tab: 'profile' });
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <LayoutGrid className="h-4 w-4 text-[var(--text-tertiary)]" />
                      {t('nav.user.allElements')}
                    </span>
                    <span className="text-[12px] text-[var(--text-tertiary)]">
                      {savedTotalCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigate({ view: 'profile', tab: 'collections' });
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Folder className="h-4 w-4 text-[var(--text-tertiary)]" />
                      {t('nav.user.collections')}
                    </span>
                    <span className="text-[12px] text-[var(--text-tertiary)]">
                      {collectionsCount}
                    </span>
                  </button>

                  <div className="my-1.5 h-px bg-[var(--border-primary)]" />

                  {/* Theme Segmented Radio Group */}
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                      {t('nav.user.theme')}
                    </span>
                    <div
                      role="group"
                      aria-label="Theme"
                      className="flex items-center gap-0.5 rounded-full bg-[var(--bg-elevation)] p-1"
                    >
                      {(
                        [
                          { id: 'light', icon: Sun, label: 'light' },
                          { id: 'dark', icon: Moon, label: 'dark' },
                          { id: 'system', icon: Contrast, label: 'system' },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const checked = theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-label={opt.label}
                            aria-checked={checked}
                            onClick={() => onThemeChange(opt.id)}
                            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                              checked
                                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Grid Size Segmented Radio Group */}
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                      {t('nav.user.gridSize')}
                    </span>
                    <div
                      data-testid="topnav-grid-size-switcher"
                      role="group"
                      aria-label="Grid size"
                      className="flex items-center gap-0.5 rounded-full bg-[var(--bg-elevation)] p-1"
                    >
                      {(
                        [
                          { id: 'sm', bars: 3, label: 'sm' },
                          { id: 'md', bars: 2, label: 'md' },
                          { id: 'lg', bars: 1, label: 'lg' },
                        ] as const
                      ).map((opt) => {
                        const checked = gridSize === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-label={opt.label}
                            aria-checked={checked}
                            onClick={() => onGridSizeChange(opt.id)}
                            className={`flex h-6 w-6 items-center justify-center gap-[2px] rounded-full transition-colors ${
                              checked
                                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {Array.from({ length: opt.bars }).map((_, i) => (
                              <span
                                key={i}
                                className="h-2.5 w-[2px] rounded-full bg-current"
                              />
                            ))}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Language Segmented Radio Group (EN / 简体中文) */}
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                      {t('nav.user.language')}
                    </span>
                    <div
                      data-testid="topnav-language-switcher"
                      role="group"
                      aria-label={t('nav.user.language')}
                      className="flex items-center gap-0.5 rounded-full bg-[var(--bg-elevation)] p-1"
                    >
                      {(
                        [
                          { id: 'en', label: 'EN' },
                          { id: 'zh-CN', label: '中文' },
                        ] as const
                      ).map((opt) => {
                        const checked = locale === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={checked}
                            onClick={() => setLocale(opt.id)}
                            className={`flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                              checked
                                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="my-1.5 h-px bg-[var(--border-primary)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onSignOut();
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-[14px] font-medium whitespace-nowrap text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <LogOut className="h-4 w-4 text-[var(--text-tertiary)]" />
                      {t('nav.user.signOut')}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onResetData();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-[13px] font-medium text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t('nav.user.clearHistory')}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};
