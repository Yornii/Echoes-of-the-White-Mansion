import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { BackToTop } from './components/BackToTop';
import { CategoryTabs } from './components/CategoryTabs';
import { ClusterCarousel } from './components/ClusterCarousel';
import { CollectionDetailPage } from './components/CollectionDetailPage';
import { CreateCollectionModal } from './components/CreateCollectionModal';
import { ElementContextMenu } from './components/ElementContextMenu';
import { ElementDetailView } from './components/ElementDetailView';
import { LandingPage } from './components/LandingPage';
import { MasonryGrid } from './components/MasonryGrid';
import { ProfilePage } from './components/ProfilePage';
import { SaveToast } from './components/SaveToast';
import { SearchResultsPage } from './components/SearchResultsPage';
import { TopNav } from './components/TopNav';
import { TrendingSearches } from './components/TrendingSearches';
import { UploadElementModal } from './components/UploadElementModal';
import { useCosmosStore } from './hooks/useCosmosStore';
import { useI18n } from './lib/i18n';
import {
  AppRoute,
  CosmosElement,
  PublicProfileBundle,
  SaveToastData,
  SearchScope,
  SearchTab,
} from './types/cosmos';

function routeToPath(route: AppRoute, myHandle: string): string {
  const cleanMyHandle = myHandle.replace(/^@/, '') || 'profile';
  switch (route.view) {
    case 'explore':
      return '/explore';
    case 'for-you':
      return '/';
    case 'following':
      return '/following';
    case 'shop':
      return '/explore/shop';
    case 'landing':
      return '/landing';
    case 'profile': {
      const h = (route.handle || cleanMyHandle).replace(/^@/, '');
      return route.tab === 'collections' ? `/${h}/collections` : `/${h}`;
    }
    case 'collection':
      if (route.ownerHandle) {
        return `/${route.ownerHandle.replace(/^@/, '')}/${route.slug}`;
      }
      return route.isUserCollection
        ? `/${cleanMyHandle}/${route.slug}`
        : `/collections/${route.slug}`;
    case 'search':
      return `/search/${route.tab}/${encodeURIComponent(route.query)}`;
  }
}

function parseInitialPath(): { route: AppRoute; elementId?: string } {
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const parts = rawPath.split('/').filter(Boolean);

  if (parts.length === 0 || rawPath === '/explore') return { route: { view: 'explore' } };
  if (rawPath === '/following') return { route: { view: 'following' } };
  if (rawPath === '/explore/shop') return { route: { view: 'shop' } };
  if (rawPath === '/landing') return { route: { view: 'landing' } };

  if (parts[0] === 'e' && parts[1]) {
    return { route: { view: 'explore' }, elementId: parts[1] };
  }
  if (parts[0] === 'collections' && parts[1]) {
    return { route: { view: 'collection', slug: parts[1], isUserCollection: false } };
  }
  if (parts[0] === 'search' && parts[1]) {
    const tab = (
      ['elements', 'products', 'collections'].includes(parts[1]) ? parts[1] : 'elements'
    ) as SearchTab;
    return {
      route: { view: 'search', tab, query: decodeURIComponent(parts[2] || '') },
    };
  }

  // Member profile or member collection: /:handle or /:handle/collections or /:handle/:slug
  const handle = decodeURIComponent(parts[0]).replace(/^@/, '');
  if (parts.length === 1) {
    return { route: { view: 'profile', tab: 'profile', handle } };
  }
  if (parts[1] === 'collections') {
    return { route: { view: 'profile', tab: 'collections', handle } };
  }
  return {
    route: {
      view: 'collection',
      slug: decodeURIComponent(parts[1]),
      ownerHandle: handle,
      isUserCollection: false,
    },
  };
}

export function App() {
  const store = useCosmosStore();
  const { t, tCategory } = useI18n();
  const initialParsed = useMemo(() => parseInitialPath(), []);

  const [route, setRoute] = useState<AppRoute>(initialParsed.route);
  const [pendingDeepElementId, setPendingDeepElementId] = useState<string | null>(
    initialParsed.elementId || null
  );
  const [activeCategory, setActiveCategory] = useState<string>('Featured');
  const [searchInput, setSearchInput] = useState<string>(
    initialParsed.route.view === 'search' ? initialParsed.route.query : ''
  );
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [isCategoryLoading, setIsCategoryLoading] = useState<boolean>(false);
  const [scopeCleared, setScopeCleared] = useState<boolean>(false);

  // Public member profile cache when viewing someone else's /:handle
  const [publicProfileBundle, setPublicProfileBundle] = useState<PublicProfileBundle | null>(null);
  const [loadingPublicProfile, setLoadingPublicProfile] = useState(false);

  const [toast, setToast] = useState<SaveToastData | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [pastedFiles, setPastedFiles] = useState<File[] | undefined>(undefined);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'signup';
    reason?: string;
  }>({ open: false, mode: 'login' });
  const [pendingElementForNewCollection, setPendingElementForNewCollection] = useState<string | null>(
    null
  );

  // Right-click Context Menu state
  const [contextMenu, setContextMenu] = useState<{
    element: CosmosElement;
    position: { x: number; y: number };
  } | null>(null);

  // Detail route overlay state with scroll position preservation
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  const savedScrollRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);

  // Resolve activeElement live from store (or publicProfileBundle) so edits reflect immediately
  const activeElement = useMemo(() => {
    if (!activeElementId) return null;
    return (
      store.elements.find((e) => e.id === activeElementId) ||
      publicProfileBundle?.elements.find((e) => e.id === activeElementId) ||
      null
    );
  }, [activeElementId, store.elements, publicProfileBundle]);

  // Resolve deep-linked /e/:id once elements load
  useEffect(() => {
    if (!pendingDeepElementId) return;
    const found = store.elements.find((e) => e.id === pendingDeepElementId);
    if (found) {
      setActiveElementId(found.id);
      setPendingDeepElementId(null);
    }
  }, [pendingDeepElementId, store.elements]);

  const myCleanHandle = store.profile.handle.replace(/^@/, '').toLowerCase();

  // Load public profile bundle if viewing another member's profile or collection
  const targetExternalHandle = useMemo(() => {
    if (route.view === 'profile' && route.handle) {
      const h = route.handle.replace(/^@/, '').toLowerCase();
      if (h && h !== myCleanHandle && h !== 'profile') return h;
    }
    if (route.view === 'collection' && route.ownerHandle) {
      const h = route.ownerHandle.replace(/^@/, '').toLowerCase();
      if (h && h !== myCleanHandle) return h;
    }
    return null;
  }, [route, myCleanHandle]);

  useEffect(() => {
    if (!targetExternalHandle) {
      setPublicProfileBundle(null);
      return;
    }
    let cancelled = false;
    setLoadingPublicProfile(true);
    void store.fetchPublicProfileByHandle(targetExternalHandle).then((bundle) => {
      if (!cancelled) {
        setPublicProfileBundle(bundle);
        setLoadingPublicProfile(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [targetExternalHandle, store.fetchPublicProfileByHandle]);

  // Infinite scroll IntersectionObserver for Explore feed
  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || !store.hasMoreElements || route.view !== 'explore') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void store.loadMoreElements();
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [store.hasMoreElements, store.loadMoreElements, route.view]);

  // Global Ctrl+V clipboard image paste -> open Upload modal immediately
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      if (isUploadModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = Array.from(e.clipboardData?.items || []);
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length === 0) return;

      e.preventDefault();
      if (!store.isAuthenticated) {
        setAuthModal({
          open: true,
          mode: 'login',
          reason: 'Sign in to paste and upload images to your Cosmos.',
        });
        return;
      }
      setPastedFiles(files);
      setIsUploadModalOpen(true);
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [isUploadModalOpen, store.isAuthenticated]);

  const showToast = useCallback((data: Omit<SaveToastData, 'id'>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ ...data, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const showInfoToast = useCallback(
    (msg: string) => {
      showToast({
        elementTitle: '',
        elementImage: '',
        collectionName: '',
        action: 'info',
        customMessage: msg,
      });
    },
    [showToast]
  );

  const requireAuth = useCallback(
    (reason: string): boolean => {
      if (store.isAuthenticated) return true;
      setAuthModal({ open: true, mode: 'signup', reason });
      return false;
    },
    [store.isAuthenticated]
  );

  const navigate = useCallback(
    (nextRoute: AppRoute) => {
      setActiveElementId(null);
      setRoute(nextRoute);
      setScopeCleared(false);
      if (nextRoute.view !== 'search') {
        setSearchInput('');
      }
      window.scrollTo({ top: 0 });
      try {
        window.history.pushState(
          { route: nextRoute },
          '',
          routeToPath(nextRoute, store.profile.handle)
        );
      } catch {
        // Ignore if pushState is restricted
      }
    },
    [store.profile.handle]
  );

  const handleSelectCategory = useCallback((cat: string) => {
    setActiveCategory(cat);
    setSelectedColor(null);
    setIsCategoryLoading(true);
    window.scrollTo({ top: 0 });
    window.setTimeout(() => {
      setIsCategoryLoading(false);
    }, 280);
  }, []);

  const handleOpenDetail = useCallback(
    (el: CosmosElement) => {
      if (!activeElementId) {
        savedScrollRef.current = window.scrollY;
      }
      store.recordRecentlyViewed(el.id);
      setActiveElementId(el.id);
      try {
        window.history.pushState({ elementId: el.id, route }, '', `/e/${el.id}`);
      } catch {
        // Ignore
      }
    },
    [activeElementId, route, store]
  );

  const handleCloseDetail = useCallback(() => {
    setActiveElementId(null);
    try {
      window.history.pushState({ route }, '', routeToPath(route, store.profile.handle));
    } catch {
      // Ignore
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollRef.current });
    });
  }, [route, store.profile.handle]);

  useEffect(() => {
    document.body.style.overflow = activeElement ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeElement]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (activeElementId) {
        setActiveElementId(null);
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedScrollRef.current });
        });
        return;
      }
      if (e.state?.route) {
        setRoute(e.state.route);
      } else {
        setRoute(parseInitialPath().route);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeElementId]);

  const handleToggleLike = useCallback(
    (elementId: string) => {
      if (!requireAuth('Sign up or log in to like elements.')) return;
      store.toggleLike(elementId);
    },
    [requireAuth, store]
  );

  const handleToggleCollection = useCallback(
    (collectionId: string, elementId: string) => {
      if (!requireAuth('Sign up or log in to save elements to your Cosmos.')) return;
      const el =
        store.elements.find((e) => e.id === elementId) ||
        publicProfileBundle?.elements.find((e) => e.id === elementId);
      if (!el) return;
      const { saved, collectionName } = store.toggleElementInCollection(collectionId, elementId);
      showToast({
        elementTitle: el.title,
        elementImage: el.thumbUrl || el.imageUrl,
        collectionName,
        action: saved ? 'saved' : 'unsaved',
      });
    },
    [requireAuth, store, publicProfileBundle, showToast]
  );

  const handleOpenCreateCollection = useCallback(
    (pendingElementId?: string) => {
      if (!requireAuth('Sign up or log in to create collections.')) return;
      setPendingElementForNewCollection(pendingElementId || null);
      setIsCreateModalOpen(true);
    },
    [requireAuth]
  );

  const handleOpenUploadElement = useCallback(() => {
    if (!requireAuth('Sign up or log in to upload media to Cloudflare R2.')) return;
    setPastedFiles(undefined);
    setIsUploadModalOpen(true);
  }, [requireAuth]);

  const handleCreateCollection = useCallback(
    async (name: string, isPrivate: boolean) => {
      const created = await store.createCollection(
        name,
        isPrivate,
        pendingElementForNewCollection
      );
      if (pendingElementForNewCollection) {
        const el = store.elements.find((e) => e.id === pendingElementForNewCollection);
        if (el) {
          showToast({
            elementTitle: el.title,
            elementImage: el.thumbUrl || el.imageUrl,
            collectionName: created.name,
            action: 'saved',
          });
        }
      } else {
        showInfoToast(`Created "${created.name}"`);
      }
      setPendingElementForNewCollection(null);
    },
    [pendingElementForNewCollection, store, showToast, showInfoToast]
  );

  const isViewingExternalProfile = Boolean(targetExternalHandle && route.view === 'profile');

  const activeCluster = useMemo(() => {
    if (route.view !== 'collection' || route.isUserCollection) return undefined;
    // Match live public cluster or external member's public collection
    if (publicProfileBundle && route.ownerHandle) {
      const col = publicProfileBundle.collections.find((c) => c.slug === route.slug);
      if (col) {
        const colEls = publicProfileBundle.elements.filter((e) => col.elementIds.includes(e.id));
        const img0 = colEls[0]?.thumbUrl || colEls[0]?.imageUrl || '';
        return {
          id: col.id,
          slug: col.slug,
          title: col.name,
          handle: publicProfileBundle.profile.handle,
          ownerHandle: publicProfileBundle.profile.handle.replace(/^@/, ''),
          curatorAvatar: publicProfileBundle.profile.avatarUrl || img0,
          followersCount: publicProfileBundle.profile.followersCount,
          elementCount: col.elementIds.length,
          category: 'Collection',
          images: [img0, colEls[1]?.thumbUrl || img0, colEls[2]?.thumbUrl || img0] as [
            string,
            string,
            string,
          ],
          fallbackColors: ['#e5e5e4', '#e5e5e4', '#e5e5e4'] as [string, string, string],
          elementIds: col.elementIds,
          isLive: true,
        };
      }
    }
    return store.publicClusters.find((c) => c.slug === route.slug);
  }, [route, store.publicClusters, publicProfileBundle]);

  const activeUserCollection = useMemo(() => {
    if (route.view !== 'collection') return undefined;
    if (route.isUserCollection || (route.ownerHandle && route.ownerHandle.toLowerCase() === myCleanHandle)) {
      return store.collections.find((c) => c.slug === route.slug);
    }
    return undefined;
  }, [route, store.collections, myCleanHandle]);

  // Combined elements pool (store + any externally loaded profile elements)
  const combinedElements = useMemo(() => {
    if (!publicProfileBundle || publicProfileBundle.elements.length === 0) return store.elements;
    const ids = new Set(store.elements.map((e) => e.id));
    return [
      ...store.elements,
      ...publicProfileBundle.elements.filter((e) => !ids.has(e.id)),
    ];
  }, [store.elements, publicProfileBundle]);

  // Dynamic document.title per route
  useEffect(() => {
    if (activeElement) {
      document.title = `${activeElement.title || `Element #${activeElement.id}`} / Cosmos`;
      return;
    }
    switch (route.view) {
      case 'explore':
        document.title = `${activeCategory} / Explore / Cosmos`;
        break;
      case 'for-you':
        document.title = 'For You / Cosmos';
        break;
      case 'following':
        document.title = 'Following / Cosmos';
        break;
      case 'shop':
        document.title = 'Shop / Cosmos';
        break;
      case 'landing':
        document.title = 'Cosmos — A discovery engine for creatives';
        break;
      case 'profile': {
        if (isViewingExternalProfile) {
          if (publicProfileBundle) {
            const p = publicProfileBundle.profile;
            document.title = `${p.name} (${p.handle}) / Cosmos`;
          } else {
            document.title = `@${route.handle || 'member'} / Cosmos`;
          }
          break;
        }
        document.title = `${store.profile.name} (${store.profile.handle}) / Cosmos`;
        break;
      }
      case 'collection': {
        const colName = activeUserCollection?.name || activeCluster?.title || 'Collection';
        document.title = `${colName} / Cosmos`;
        break;
      }
      case 'search':
        document.title = `${route.query || 'Search'} / Cosmos`;
        break;
    }
  }, [
    route,
    activeElement,
    activeCategory,
    store.profile,
    isViewingExternalProfile,
    publicProfileBundle,
    activeCluster,
    activeUserCollection,
  ]);

  const searchScope: SearchScope | null = useMemo(() => {
    if (scopeCleared) return null;
    if (route.view === 'profile') {
      if (isViewingExternalProfile) {
        if (!publicProfileBundle) {
          const fallbackHandle = (route.handle || 'member').replace(/^@/, '');
          return {
            label: fallbackHandle,
            placeholder: `Search @${fallbackHandle}…`,
            isAvatar: true,
            avatarLetter: fallbackHandle.slice(0, 1).toUpperCase(),
          };
        }
        const targetProf = publicProfileBundle.profile;
        return {
          label: targetProf.handle.replace(/^@/, ''),
          placeholder: `Search ${targetProf.name}'s profile…`,
          isAvatar: true,
          avatarLetter: targetProf.name.slice(0, 1).toUpperCase(),
        };
      }
      return {
        label: store.profile.handle.replace(/^@/, ''),
        placeholder: 'Search your profile…',
        isAvatar: true,
        avatarLetter: store.profile.name.slice(0, 1).toUpperCase(),
      };
    }
    if (route.view === 'collection') {
      const title = activeUserCollection?.name || activeCluster?.title || 'Collection';
      return {
        label: title,
        placeholder: `Search in ${title}…`,
        image: activeCluster?.images[0],
        avatarLetter: title.slice(0, 1).toUpperCase(),
      };
    }
    return null;
  }, [
    route,
    scopeCleared,
    store.profile,
    isViewingExternalProfile,
    publicProfileBundle,
    activeCluster,
    activeUserCollection,
  ]);

  const handleSubmitSearch = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      if (searchScope) return;
      if (!trimmed) {
        if (route.view === 'search') navigate({ view: 'explore' });
        return;
      }
      store.addRecentSearch(trimmed);
      const tab: SearchTab = route.view === 'search' ? route.tab : 'elements';
      navigate({ view: 'search', tab, query: trimmed });
    },
    [searchScope, route, navigate, store]
  );

  const visibleExploreElements = useMemo(() => {
    let list = store.elements.filter((el) => !store.hiddenIds.has(el.id));
    if (route.view === 'explore' && activeCategory !== 'Featured') {
      const exact = list.filter(
        (el) => el.category.toLowerCase() === activeCategory.toLowerCase()
      );
      list = exact.length > 0 ? exact : list.slice(0, 10);
    }
    return list;
  }, [store.elements, route.view, activeCategory, store.hiddenIds]);

  const relatedElements = useMemo(() => {
    if (!activeElement) return [];
    return store.elements.filter(
      (el) => el.id !== activeElement.id && !store.hiddenIds.has(el.id)
    );
  }, [store.elements, activeElement, store.hiddenIds]);

  const savedTotalCount = useMemo(() => {
    const unique = new Set<string>();
    store.collections.forEach((c) => c.elementIds.forEach((id) => unique.add(id)));
    return unique.size;
  }, [store.collections]);

  const customCollectionsCount = useMemo(
    () => store.collections.filter((c) => !c.isProfile).length,
    [store.collections]
  );

  if (route.view === 'landing') {
    return (
      <>
        <LandingPage
          onLogin={() => setAuthModal({ open: true, mode: 'login' })}
          onExplore={() => navigate({ view: 'explore' })}
          onSubmitSearch={(q) => {
            setSearchInput(q);
            navigate({ view: 'search', tab: 'elements', query: q });
          }}
        />
        <AuthModal
          isOpen={authModal.open}
          initialMode={authModal.mode}
          reason={authModal.reason}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onAuthSuccess={() => navigate({ view: 'explore' })}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Sticky 92px Solid TopNav */}
      <TopNav
        route={route}
        isAuthenticated={store.isAuthenticated}
        userInitial={store.profile.name.slice(0, 1).toUpperCase() || 'U'}
        userAvatarUrl={store.profile.avatarUrl}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
        onSignOut={() => {
          void store.signOut();
          showInfoToast('Signed out');
          navigate({ view: 'explore' });
        }}
        onNavigate={navigate}
        query={searchInput}
        onQueryChange={setSearchInput}
        onSubmitSearch={handleSubmitSearch}
        onOpenCollectionSlug={(slug) =>
          navigate({ view: 'collection', slug, isUserCollection: false })
        }
        onOpenElementDetail={handleOpenDetail}
        selectedColor={selectedColor}
        onSelectColor={(hex) => {
          setSelectedColor(hex);
          if (hex && route.view !== 'search') {
            navigate({ view: 'search', tab: 'elements', query: searchInput || 'color' });
          }
        }}
        isDetailView={!!activeElement}
        onOpenCreateCollection={() => handleOpenCreateCollection()}
        onOpenUploadElement={handleOpenUploadElement}
        savedTotalCount={savedTotalCount}
        collectionsCount={customCollectionsCount}
        theme={store.theme}
        onThemeChange={store.setTheme}
        gridSize={store.gridSize}
        onGridSizeChange={store.setGridSize}
        onResetData={() => {
          store.resetLocalPrefs();
          showInfoToast('Cleared recent search & view history');
        }}
        searchScope={searchScope}
        onClearScope={() => {
          setScopeCleared(true);
          setSearchInput('');
        }}
        recentSearches={store.recentSearches}
        onClearRecentSearches={store.clearRecentSearches}
        recentlyViewedIds={store.recentlyViewedIds}
        onClearRecentlyViewed={store.clearRecentlyViewed}
      />

      {/* Underlying <main> remains mounted (occluded) when detail view is open */}
      <main
        aria-hidden={!!activeElement}
        className={`w-full ${activeElement ? 'pointer-events-none select-none' : ''}`}
      >
        {(route.view === 'explore' ||
          route.view === 'for-you' ||
          route.view === 'following' ||
          route.view === 'shop') && (
          <div className="pb-24">
            {route.view === 'explore' && (
              <CategoryTabs
                activeCategory={activeCategory}
                onSelectCategory={handleSelectCategory}
              />
            )}

            {route.view === 'for-you' && savedTotalCount < 5 && (
              <section className="px-6 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#141414] px-6 py-5 text-white">
                  <div>
                    <div className="text-[15px] font-medium">
                      {t('home.forYouBannerTitle')}
                    </div>
                    <div className="mt-0.5 text-[13px] text-white/65">
                      {savedTotalCount} / 5 · {t('home.forYouBannerSub')}
                    </div>
                  </div>
                  <div className="h-2 w-40 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${Math.min((savedTotalCount / 5) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </section>
            )}

            {route.view === 'explore' && (
              <ClusterCarousel
                clusters={store.publicClusters}
                onSelectCluster={(cluster) =>
                  navigate({
                    view: 'collection',
                    slug: cluster.slug,
                    ownerHandle: cluster.ownerHandle,
                    isUserCollection: Boolean(
                      cluster.ownerHandle && cluster.ownerHandle.toLowerCase() === myCleanHandle
                    ),
                  })
                }
              />
            )}

            {route.view === 'explore' && (
              <TrendingSearches
                onSelectQuery={(q) => {
                  setSearchInput(q);
                  store.addRecentSearch(q);
                  navigate({ view: 'search', tab: 'elements', query: q });
                }}
              />
            )}

            {route.view === 'shop' ? (
              <SearchResultsPage
                allElements={store.elements}
                query=""
                activeTab="products"
                onTabChange={(t) => navigate({ view: 'search', tab: t, query: 'design' })}
                selectedColor={selectedColor}
                collections={store.collections}
                likedIds={store.likedIds}
                hiddenIds={store.hiddenIds}
                gridSize={store.gridSize}
                onToggleLike={handleToggleLike}
                onToggleCollection={handleToggleCollection}
                onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
                onOpenDetail={handleOpenDetail}
                onOpenClusterSlug={(slug) =>
                  navigate({ view: 'collection', slug, isUserCollection: false })
                }
                onContextMenuElement={(e, element) =>
                  setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
                }
              />
            ) : (
              <section className="w-full px-6 pt-5">
                {route.view !== 'for-you' && (
                  <h2 className="cosmos-heading mb-4">
                    {route.view === 'following'
                      ? t('nav.following')
                      : activeCategory === 'Featured'
                        ? t('home.exploreElements')
                        : tCategory(activeCategory)}
                  </h2>
                )}

                <MasonryGrid
                  elements={visibleExploreElements}
                  isLoading={isCategoryLoading}
                  gridSize={store.gridSize}
                  collections={store.collections}
                  likedIds={store.likedIds}
                  onToggleLike={handleToggleLike}
                  onToggleCollection={handleToggleCollection}
                  onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
                  onOpenDetail={handleOpenDetail}
                  onVisualSearch={(el) => {
                    setSearchInput(el.category);
                    navigate({ view: 'search', tab: 'elements', query: el.category });
                  }}
                  onContextMenuElement={(e, element) =>
                    setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
                  }
                />

                {/* Cursor-based infinite scroll sentinel */}
                {route.view === 'explore' && store.hasMoreElements && (
                  <div
                    ref={loadMoreSentinelRef}
                    className="mt-10 flex items-center justify-center py-6"
                  >
                    {store.loadingMoreElements ? (
                      <div className="flex items-center gap-2 text-[13px] text-[var(--text-tertiary)]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{t('home.loadingMore')}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void store.loadMoreElements()}
                        className="h-10 rounded-full border border-[var(--border-primary)] px-5 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
                      >
                        {t('home.loadMore')}
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {route.view === 'profile' &&
          (isViewingExternalProfile ? (
            loadingPublicProfile ? (
              <div className="flex min-h-[50vh] items-center justify-center text-[14px] text-[var(--text-tertiary)]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading profile…
              </div>
            ) : publicProfileBundle ? (
              <ProfilePage
                allElements={combinedElements}
                activeTab={route.tab}
                onTabChange={(tab) =>
                  navigate({ view: 'profile', tab, handle: route.handle })
                }
                profile={publicProfileBundle.profile}
                readOnly
                onUpdateProfile={() => {}}
                collections={publicProfileBundle.collections}
                userCollectionsForSave={store.collections}
                likedIds={store.likedIds}
                gridSize={store.gridSize}
                scopedQuery={searchScope ? searchInput : ''}
                onToggleLike={handleToggleLike}
                onToggleCollection={handleToggleCollection}
                onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
                onOpenDetail={handleOpenDetail}
                onOpenUserCollection={(slug, ownerHandle) =>
                  navigate({
                    view: 'collection',
                    slug,
                    ownerHandle: ownerHandle || route.handle,
                    isUserCollection: false,
                  })
                }
                onGoExplore={() => navigate({ view: 'explore' })}
                onContextMenuElement={(e, element) =>
                  setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
                }
                onShowShareToast={showInfoToast}
              />
            ) : (
              <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
                <h2 className="text-[20px] font-medium text-[var(--text-primary)]">
                  Member not found
                </h2>
                <p className="text-[14px] text-[var(--text-tertiary)]">
                  No public profile exists for @{route.handle}.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'explore' })}
                  className="mt-2 h-10 rounded-full bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-text)]"
                >
                  Back to Explore
                </button>
              </div>
            )
          ) : (
            <ProfilePage
              allElements={store.elements}
              activeTab={route.tab}
              onTabChange={(tab) => navigate({ view: 'profile', tab })}
              profile={store.profile}
              onUpdateProfile={store.updateProfile}
              collections={store.collections}
              likedIds={store.likedIds}
              gridSize={store.gridSize}
              scopedQuery={searchScope ? searchInput : ''}
              onToggleLike={handleToggleLike}
              onToggleCollection={handleToggleCollection}
              onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
              onOpenDetail={handleOpenDetail}
              onOpenUserCollection={(slug) =>
                navigate({ view: 'collection', slug, isUserCollection: true })
              }
              onGoExplore={() => navigate({ view: 'explore' })}
              onContextMenuElement={(e, element) =>
                setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
              }
              onShowShareToast={showInfoToast}
            />
          ))}

        {route.view === 'collection' && (
          <CollectionDetailPage
            allElements={combinedElements}
            cluster={activeCluster}
            userCollection={activeUserCollection}
            userHandle={store.profile.handle}
            collections={store.collections}
            likedIds={store.likedIds}
            isFollowing={store.followedCollectionSlugs.has(route.slug)}
            gridSize={store.gridSize}
            scopedQuery={searchScope ? searchInput : ''}
            onToggleFollow={(slug) => {
              if (!requireAuth('Sign up or log in to follow collections.')) return;
              store.toggleFollowCollection(slug);
            }}
            onUpdateUserCollection={(id, updates) => {
              store.updateCollection(id, updates);
              showInfoToast('Collection updated');
            }}
            onDeleteUserCollection={(id) => {
              store.deleteCollection(id);
              showInfoToast('Collection deleted');
              navigate({ view: 'profile', tab: 'collections' });
            }}
            onBack={() =>
              route.isUserCollection
                ? navigate({ view: 'profile', tab: 'collections' })
                : route.ownerHandle
                  ? navigate({
                      view: 'profile',
                      tab: 'collections',
                      handle: route.ownerHandle,
                    })
                  : navigate({ view: 'explore' })
            }
            onToggleLike={handleToggleLike}
            onToggleCollection={handleToggleCollection}
            onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
            onOpenDetail={handleOpenDetail}
            onContextMenuElement={(e, element) =>
              setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
            }
            onShowToast={showInfoToast}
          />
        )}

        {route.view === 'search' && (
          <SearchResultsPage
            allElements={store.elements}
            query={route.query}
            activeTab={route.tab}
            onTabChange={(tab) => navigate({ view: 'search', tab, query: route.query })}
            selectedColor={selectedColor}
            collections={store.collections}
            likedIds={store.likedIds}
            hiddenIds={store.hiddenIds}
            gridSize={store.gridSize}
            onToggleLike={handleToggleLike}
            onToggleCollection={handleToggleCollection}
            onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
            onOpenDetail={handleOpenDetail}
            onOpenClusterSlug={(slug) =>
              navigate({ view: 'collection', slug, isUserCollection: false })
            }
            onContextMenuElement={(e, element) =>
              setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
            }
          />
        )}
      </main>

      {activeElement && (
        <ElementDetailView
          element={activeElement}
          currentUserId={store.user?.id}
          userInitial={store.profile.name.slice(0, 1).toUpperCase() || 'U'}
          userAvatarUrl={store.profile.avatarUrl}
          relatedElements={relatedElements}
          collections={store.collections}
          likedIds={store.likedIds}
          gridSize={store.gridSize}
          onClose={handleCloseDetail}
          onSelectElement={handleOpenDetail}
          onOpenCollectionSlug={(slug, ownerHandle) => {
            setActiveElementId(null);
            navigate({
              view: 'collection',
              slug,
              ownerHandle,
              isUserCollection: Boolean(
                ownerHandle && ownerHandle.toLowerCase() === myCleanHandle
              ),
            });
          }}
          onToggleLike={handleToggleLike}
          onToggleCollection={handleToggleCollection}
          onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
          onContextMenuElement={(e, element) =>
            setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
          }
          onFetchConnections={store.fetchElementConnections}
          onUpdateElement={store.updateElement}
          onDeleteElement={store.deleteElement}
          onShowInfoToast={showInfoToast}
        />
      )}

      <ElementContextMenu
        element={contextMenu?.element || null}
        position={contextMenu?.position || null}
        onClose={() => setContextMenu(null)}
        onDownload={(el) => {
          const a = document.createElement('a');
          a.href = el.imageUrl;
          a.download = el.title || 'element';
          a.target = '_blank';
          a.rel = 'noreferrer';
          a.click();
        }}
        onCopyImage={(el) => {
          navigator.clipboard?.writeText(el.imageUrl).catch(() => {});
          showInfoToast('Image link copied');
        }}
        onViewCanvas={(el) => handleOpenDetail(el)}
        onVisualSearch={(el) => {
          setSearchInput(el.category);
          navigate({ view: 'search', tab: 'elements', query: el.category });
        }}
        onNotInterested={(el) => {
          store.hideElement(el.id);
          showInfoToast('Hidden from your feed');
        }}
        onReport={() => showInfoToast('Element reported')}
      />

      <BackToTop disabled={!!activeElement} />

      <CreateCollectionModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setPendingElementForNewCollection(null);
        }}
        onCreate={(name, isPrivate) => void handleCreateCollection(name, isPrivate)}
      />

      <UploadElementModal
        isOpen={isUploadModalOpen}
        initialFiles={pastedFiles}
        collections={store.collections}
        onClose={() => {
          setIsUploadModalOpen(false);
          setPastedFiles(undefined);
        }}
        onUploaded={(els, colId) => {
          store.prependElements(els, colId);
          const colName = store.collections.find((c) => c.id === colId)?.name || 'Profile';
          if (els.length === 1) {
            showToast({
              elementTitle: els[0].title,
              elementImage: els[0].thumbUrl || els[0].imageUrl,
              collectionName: colName,
              action: 'saved',
            });
          } else {
            showInfoToast(`Uploaded ${els.length} elements to ${colName}`);
          }
        }}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        reason={authModal.reason}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onAuthSuccess={() => showInfoToast('Signed in to Cosmos')}
      />

      <SaveToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onView={() => navigate({ view: 'profile', tab: 'profile' })}
      />
    </div>
  );
}

export default App;
