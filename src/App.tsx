import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { CLUSTERS } from './data/mockData';
import { useCosmosStore } from './hooks/useCosmosStore';
import {
  AppRoute,
  CosmosElement,
  SaveToastData,
  SearchScope,
  SearchTab,
} from './types/cosmos';

function routeToPath(route: AppRoute, handle: string): string {
  const cleanHandle = handle.replace(/^@/, '') || 'profile';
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
    case 'profile':
      return route.tab === 'collections' ? `/${cleanHandle}/collections` : `/${cleanHandle}`;
    case 'collection':
      return route.isUserCollection ? `/${cleanHandle}/${route.slug}` : `/collections/${route.slug}`;
    case 'search':
      return `/search/${route.tab}/${encodeURIComponent(route.query)}`;
  }
}

export function App() {
  const store = useCosmosStore();

  const [route, setRoute] = useState<AppRoute>({ view: 'explore' });
  const [activeCategory, setActiveCategory] = useState<string>('Featured');
  const [searchInput, setSearchInput] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [isCategoryLoading, setIsCategoryLoading] = useState<boolean>(false);
  const [scopeCleared, setScopeCleared] = useState<boolean>(false);

  const [toast, setToast] = useState<SaveToastData | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'signup';
    reason?: string;
  }>({ open: false, mode: 'login' });
  const [pendingElementForNewCollection, setPendingElementForNewCollection] = useState<string | null>(null);

  // Right-click Context Menu state
  const [contextMenu, setContextMenu] = useState<{
    element: CosmosElement;
    position: { x: number; y: number };
  } | null>(null);

  // Detail route overlay state with scroll position preservation
  const [activeElement, setActiveElement] = useState<CosmosElement | null>(null);
  const savedScrollRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);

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
      setActiveElement(null);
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
      if (!activeElement) {
        savedScrollRef.current = window.scrollY;
      }
      store.recordRecentlyViewed(el.id);
      setActiveElement(el);
      try {
        window.history.pushState({ elementId: el.id, route }, '', `/e/${el.id}`);
      } catch {
        // Ignore
      }
    },
    [activeElement, route, store]
  );

  const handleCloseDetail = useCallback(() => {
    setActiveElement(null);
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
      if (activeElement) {
        setActiveElement(null);
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedScrollRef.current });
        });
        return;
      }
      if (e.state?.route) {
        setRoute(e.state.route);
      } else {
        setRoute({ view: 'explore' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeElement]);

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
      const el = store.elements.find((e) => e.id === elementId);
      if (!el) return;
      const { saved, collectionName } = store.toggleElementInCollection(collectionId, elementId);
      showToast({
        elementTitle: el.title,
        elementImage: el.imageUrl,
        collectionName,
        action: saved ? 'saved' : 'unsaved',
      });
    },
    [requireAuth, store, showToast]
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
            elementImage: el.imageUrl,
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

  const activeCluster = useMemo(() => {
    if (route.view !== 'collection' || route.isUserCollection) return undefined;
    return CLUSTERS.find((c) => c.slug === route.slug);
  }, [route]);

  const activeUserCollection = useMemo(() => {
    if (route.view !== 'collection' || !route.isUserCollection) return undefined;
    return store.collections.find((c) => c.slug === route.slug);
  }, [route, store.collections]);

  // Dynamic document.title per route
  useEffect(() => {
    if (activeElement) {
      document.title = `Element #${activeElement.id} / Cosmos`;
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
      case 'profile':
        document.title = `${store.profile.name} (${store.profile.handle}) / Cosmos`;
        break;
      case 'collection': {
        const colName = activeUserCollection?.name || activeCluster?.title || 'Collection';
        document.title = `${colName} / Cosmos`;
        break;
      }
      case 'search':
        document.title = `${route.query || 'Search'} / Cosmos`;
        break;
    }
  }, [route, activeElement, activeCategory, store.profile, activeCluster, activeUserCollection]);

  const searchScope: SearchScope | null = useMemo(() => {
    if (scopeCleared) return null;
    if (route.view === 'profile') {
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
  }, [route, scopeCleared, store.profile, activeCluster, activeUserCollection]);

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
                      Save elements to shape your feed
                    </div>
                    <div className="mt-0.5 text-[13px] text-white/65">
                      {savedTotalCount} of 5 saved · Curate elements to personalize your Cosmos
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
                clusters={CLUSTERS}
                onSelectCluster={(cluster) =>
                  navigate({ view: 'collection', slug: cluster.slug, isUserCollection: false })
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
                <h1 className="mb-4 text-[14px] font-medium text-[var(--text-tertiary)]">
                  {route.view === 'for-you'
                    ? 'For You'
                    : route.view === 'following'
                      ? 'Following'
                      : activeCategory === 'Featured'
                        ? 'Explore elements'
                        : activeCategory}
                </h1>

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
              </section>
            )}
          </div>
        )}

        {route.view === 'profile' && (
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
        )}

        {route.view === 'collection' && (
          <CollectionDetailPage
            allElements={store.elements}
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
          relatedElements={relatedElements}
          collections={store.collections}
          likedIds={store.likedIds}
          gridSize={store.gridSize}
          onClose={handleCloseDetail}
          onSelectElement={handleOpenDetail}
          onOpenCollectionSlug={(slug) => {
            setActiveElement(null);
            navigate({ view: 'collection', slug, isUserCollection: false });
          }}
          onToggleLike={handleToggleLike}
          onToggleCollection={handleToggleCollection}
          onOpenCreateCollection={(elId) => handleOpenCreateCollection(elId)}
          onContextMenuElement={(e, element) =>
            setContextMenu({ element, position: { x: e.clientX, y: e.clientY } })
          }
        />
      )}

      <ElementContextMenu
        element={contextMenu?.element || null}
        position={contextMenu?.position || null}
        onClose={() => setContextMenu(null)}
        onDownload={(el) => showInfoToast(`Downloading "${el.title}"`)}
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
        collections={store.collections}
        onClose={() => setIsUploadModalOpen(false)}
        onUploaded={(el, colId) => {
          store.prependElement(el, colId);
          showToast({
            elementTitle: el.title,
            elementImage: el.imageUrl,
            collectionName:
              store.collections.find((c) => c.id === colId)?.name || 'Profile',
            action: 'saved',
          });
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
