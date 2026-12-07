import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Contrast,
  Folder,
  FolderPlus,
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
import { ExpandableSearchBar } from './ExpandableSearchBar';

interface TopNavProps {
  route: AppRoute;
  isAuthenticated: boolean;
  userInitial: string;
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

const NAV_ITEMS: { id: 'for-you' | 'following' | 'explore' | 'shop'; label: string }[] = [
  { id: 'for-you', label: 'For You' },
  { id: 'following', label: 'Following' },
  { id: 'explore', label: 'Explore' },
  { id: 'shop', label: 'Shop' },
];

export const TopNav: React.FC<TopNavProps> = ({
  route,
  isAuthenticated,
  userInitial,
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
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [openMenu, setOpenMenu] = useState<'nav' | 'create' | 'user' | null>(null);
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

  const currentNavLabel =
    NAV_ITEMS.find((i) => i.id === route.view)?.label || 'Explore';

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
          onClick={() => onNavigate({ view: 'explore' })}
          aria-label="Cosmos Home"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] transition-opacity hover:opacity-75"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="4.2" r="2.1" />
            <circle cx="18.7" cy="8.1" r="2.1" />
            <circle cx="18.7" cy="15.9" r="2.1" />
            <circle cx="12" cy="19.8" r="2.1" />
            <circle cx="5.3" cy="15.9" r="2.1" />
            <circle cx="5.3" cy="8.1" r="2.1" />
          </svg>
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
                  className={`rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors ${
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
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
            className="flex items-center gap-1 rounded-full px-3 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevation)]"
          >
            <span>{isDetailView ? 'Menu' : currentNavLabel}</span>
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
                  <span>{item.label}</span>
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
              onClick={() => onOpenAuth('login')}
              className="h-10 rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="h-10 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
            >
              Sign up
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
                  className="absolute top-12 right-0 z-50 w-64 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5"
                  style={{ boxShadow: 'var(--shadow-popover)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenCreateCollection();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevation)]">
                      <FolderPlus className="h-4 w-4 text-[var(--text-primary)]" />
                    </span>
                    <div>
                      <div className="text-[14px] font-medium text-[var(--text-primary)]">
                        Collection
                      </div>
                      <div className="text-[12px] text-[var(--text-tertiary)]">
                        A collection of elements
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenUploadElement();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-elevation)]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevation)]">
                      <ImagePlus className="h-4 w-4 text-[var(--text-primary)]" />
                    </span>
                    <div>
                      <div className="text-[14px] font-medium text-[var(--text-primary)]">
                        Element
                      </div>
                      <div className="text-[12px] text-[var(--text-tertiary)]">
                        Upload image to Cloudflare R2
                      </div>
                    </div>
                  </button>
                  {[
                    { icon: Import, title: 'Import', desc: 'From Pinterest, Are.na or Tumblr' },
                    { icon: Puzzle, title: 'Chrome extension', desc: 'Save everything from web' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => setOpenMenu(null)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-elevation)]"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevation)]">
                          <Icon className="h-4 w-4 text-[var(--text-primary)]" />
                        </span>
                        <div>
                          <div className="text-[14px] font-medium text-[var(--text-primary)]">
                            {item.title}
                          </div>
                          <div className="text-[12px] text-[var(--text-tertiary)]">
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
              {userInitial}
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
                      View profile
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
                      All elements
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
                      Collections
                    </span>
                    <span className="text-[12px] text-[var(--text-tertiary)]">
                      {collectionsCount}
                    </span>
                  </button>

                  <div className="my-1.5 h-px bg-[var(--border-primary)]" />

                  {/* Theme Segmented Radio Group */}
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                      Theme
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
                      Grid size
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
                      Log out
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
                    Clear recent history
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
