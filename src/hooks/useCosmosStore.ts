import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ELEMENTS as SEED_ELEMENTS,
  INITIAL_USER_COLLECTIONS,
  INITIAL_USER_PROFILE,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CosmosElement,
  GridSize,
  ThemeMode,
  UserCollection,
  UserProfile,
} from '../types/cosmos';

const LOCAL_PREFS_KEY = 'cosmos-local-prefs-v3';

interface LocalPrefs {
  recentSearches: string[];
  recentlyViewedIds: string[];
  hiddenIds: string[];
  theme: ThemeMode;
  gridSize: GridSize;
}

const DEFAULT_RECENT_SEARCHES = ['chair', 'minimalist architecture', 'editorial'];
const DEFAULT_RECENTLY_VIEWED = ['958087156', '958087158', '958087159', '958087162'];

function loadLocalPrefs(): LocalPrefs {
  try {
    const raw = window.localStorage.getItem(LOCAL_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalPrefs>;
      return {
        recentSearches: Array.isArray(parsed.recentSearches)
          ? parsed.recentSearches
          : DEFAULT_RECENT_SEARCHES,
        recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds)
          ? parsed.recentlyViewedIds
          : DEFAULT_RECENTLY_VIEWED,
        hiddenIds: Array.isArray(parsed.hiddenIds) ? parsed.hiddenIds : [],
        theme: parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'light',
        gridSize: parsed.gridSize === 'sm' || parsed.gridSize === 'lg' ? parsed.gridSize : 'md',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    recentSearches: DEFAULT_RECENT_SEARCHES,
    recentlyViewedIds: DEFAULT_RECENTLY_VIEWED,
    hiddenIds: [],
    theme: 'light',
    gridSize: 'md',
  };
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `collection-${Date.now()}`
  );
}

interface DbElementRow {
  id: string;
  title: string;
  category: string;
  tags: string[] | null;
  media_type: 'image' | 'carousel' | 'video';
  image_url: string;
  aspect_ratio: number;
  dominant_color: string;
  saved_count: number;
}

export function useCosmosStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dbReady, setDbReady] = useState<boolean>(false);

  const [elements, setElements] = useState<CosmosElement[]>(SEED_ELEMENTS);
  const [collections, setCollections] = useState<UserCollection[]>(INITIAL_USER_COLLECTIONS);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [followedCollectionSlugs, setFollowedCollectionSlugs] = useState<string[]>([]);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [prefs, setPrefs] = useState<LocalPrefs>(() => loadLocalPrefs());

  // Persist local preferences (recent searches, recently viewed, theme, grid size)
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore
    }
  }, [prefs]);

  // Apply data-theme="light" | "dark" to <html>
  useEffect(() => {
    const applyTheme = () => {
      if (prefs.theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.dataset.theme = prefersDark ? 'dark' : 'light';
      } else {
        document.documentElement.dataset.theme = prefs.theme;
      }
    };
    applyTheme();
    if (prefs.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [prefs.theme]);

  // Load public elements from Supabase PostgreSQL
  const fetchElements = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase
      .from('elements')
      .select('id,title,category,tags,media_type,image_url,aspect_ratio,dominant_color,saved_count')
      .order('created_at', { ascending: false })
      .limit(120);

    if (!error && Array.isArray(data) && data.length > 0) {
      setDbReady(true);
      const defaultConnections = SEED_ELEMENTS[0]?.connections || [];
      setElements(
        (data as DbElementRow[]).map((row) => ({
          id: row.id,
          title: row.title,
          category: row.category || 'Featured',
          tags: Array.isArray(row.tags) ? row.tags : [],
          mediaType: row.media_type || 'image',
          imageUrl: row.image_url,
          aspectRatio: Number(row.aspect_ratio) || 1,
          dominantColor: row.dominant_color || '#e5e5e4',
          savedCount: row.saved_count ?? 0,
          connections: defaultConnections,
        }))
      );
    } else if (!error) {
      setDbReady(true);
    }
  }, []);

  // Load authenticated user's profile, collections, likes, and follows
  const fetchUserData = useCallback(async (authUser: User) => {
    if (!isSupabaseConfigured) return;

    const [profileRes, colsRes, likesRes, followsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
      supabase
        .from('collections')
        .select('id,slug,name,subtitle,is_private,is_profile,collection_elements(element_id)')
        .eq('owner_id', authUser.id)
        .order('is_profile', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase.from('element_likes').select('element_id').eq('user_id', authUser.id),
      supabase
        .from('follows')
        .select('target_id')
        .eq('follower_id', authUser.id)
        .eq('target_type', 'collection'),
    ]);

    if (profileRes.data) {
      const p = profileRes.data as {
        display_name: string;
        handle: string;
        bio: string;
        theme?: ThemeMode;
        grid_size?: GridSize;
      };
      setProfile({
        name: p.display_name || 'User',
        handle: p.handle.startsWith('@') ? p.handle : `@${p.handle}`,
        bio: p.bio || '',
        followersCount: 1,
        followingCount: 1,
      });
      if (p.theme || p.grid_size) {
        setPrefs((prev) => ({
          ...prev,
          theme: p.theme || prev.theme,
          gridSize: p.grid_size || prev.gridSize,
        }));
      }
    } else {
      const fallbackHandle =
        (authUser.user_metadata?.handle as string) ||
        authUser.email?.split('@')[0] ||
        'user';
      setProfile({
        name: (authUser.user_metadata?.display_name as string) || fallbackHandle,
        handle: `@${fallbackHandle}`,
        bio: '',
        followersCount: 1,
        followingCount: 1,
      });
    }

    if (Array.isArray(colsRes.data) && colsRes.data.length > 0) {
      const mapped: UserCollection[] = colsRes.data.map((c: Record<string, unknown>) => {
        const links = Array.isArray(c.collection_elements)
          ? (c.collection_elements as { element_id: string }[]).map((l) => l.element_id)
          : [];
        return {
          id: String(c.id),
          slug: String(c.slug),
          name: String(c.name),
          subtitle: c.subtitle ? String(c.subtitle) : undefined,
          isPrivate: Boolean(c.is_private),
          isProfile: Boolean(c.is_profile),
          elementIds: links,
        };
      });
      setCollections(mapped);
    }

    if (Array.isArray(likesRes.data)) {
      setLikedIds(likesRes.data.map((r: { element_id: string }) => r.element_id));
    }

    if (Array.isArray(followsRes.data)) {
      setFollowedCollectionSlugs(followsRes.data.map((r: { target_id: string }) => r.target_id));
    }
  }, []);

  // Subscribe to Supabase Auth state & fetch initial data
  useEffect(() => {
    void fetchElements();

    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) void fetchUserData(currentUser);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        void fetchUserData(currentUser);
      } else {
        setCollections(INITIAL_USER_COLLECTIONS);
        setLikedIds([]);
        setFollowedCollectionSlugs([]);
        setProfile(INITIAL_USER_PROFILE);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchElements, fetchUserData]);

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setPrefs((prev) => ({ ...prev, theme }));
      if (user) {
        void supabase.from('profiles').update({ theme }).eq('id', user.id);
      }
    },
    [user]
  );

  const setGridSize = useCallback(
    (gridSize: GridSize) => {
      setPrefs((prev) => ({ ...prev, gridSize }));
      if (user) {
        void supabase.from('profiles').update({ grid_size: gridSize }).eq('id', user.id);
      }
    },
    [user]
  );

  const toggleLike = useCallback(
    (elementId: string) => {
      if (!user) return;
      const alreadyLiked = likedIds.includes(elementId);
      setLikedIds((prev) =>
        alreadyLiked ? prev.filter((id) => id !== elementId) : [...prev, elementId]
      );
      if (alreadyLiked) {
        void supabase
          .from('element_likes')
          .delete()
          .eq('user_id', user.id)
          .eq('element_id', elementId);
      } else {
        void supabase
          .from('element_likes')
          .insert({ user_id: user.id, element_id: elementId });
      }
    },
    [user, likedIds]
  );

  const hideElement = useCallback((elementId: string) => {
    setPrefs((prev) => ({
      ...prev,
      hiddenIds: prev.hiddenIds.includes(elementId)
        ? prev.hiddenIds
        : [...prev.hiddenIds, elementId],
    }));
  }, []);

  const toggleElementInCollection = useCallback(
    (collectionId: string, elementId: string): { saved: boolean; collectionName: string } => {
      const target = collections.find((c) => c.id === collectionId);
      if (!target) return { saved: false, collectionName: 'Profile' };
      const alreadySaved = target.elementIds.includes(elementId);

      setCollections((prev) =>
        prev.map((c) =>
          c.id !== collectionId
            ? c
            : {
                ...c,
                elementIds: alreadySaved
                  ? c.elementIds.filter((id) => id !== elementId)
                  : [...c.elementIds, elementId],
              }
        )
      );

      if (user) {
        if (alreadySaved) {
          void supabase
            .from('collection_elements')
            .delete()
            .eq('collection_id', collectionId)
            .eq('element_id', elementId);
        } else {
          void supabase
            .from('collection_elements')
            .insert({ collection_id: collectionId, element_id: elementId });
        }
      }

      return { saved: !alreadySaved, collectionName: target.name };
    },
    [collections, user]
  );

  const createCollection = useCallback(
    async (
      name: string,
      isPrivate: boolean,
      initialElementId?: string | null
    ): Promise<UserCollection> => {
      const trimmed = name.trim();
      const baseSlug = slugify(trimmed);
      const uniqueSlug = collections.some((c) => c.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString().slice(-4)}`
        : baseSlug;

      if (user) {
        const { data, error } = await supabase
          .from('collections')
          .insert({
            owner_id: user.id,
            slug: uniqueSlug,
            name: trimmed,
            is_private: isPrivate,
            is_profile: false,
          })
          .select('id,slug,name,is_private,is_profile')
          .single();

        if (!error && data) {
          if (initialElementId) {
            await supabase.from('collection_elements').insert({
              collection_id: data.id,
              element_id: initialElementId,
            });
          }
          const created: UserCollection = {
            id: String(data.id),
            slug: String(data.slug),
            name: String(data.name),
            isPrivate: Boolean(data.is_private),
            isProfile: false,
            elementIds: initialElementId ? [initialElementId] : [],
          };
          setCollections((prev) => [...prev, created]);
          return created;
        }
      }

      // Optimistic local fallback
      const fallback: UserCollection = {
        id: `col-${Date.now()}`,
        slug: uniqueSlug,
        name: trimmed,
        isPrivate,
        elementIds: initialElementId ? [initialElementId] : [],
      };
      setCollections((prev) => [...prev, fallback]);
      return fallback;
    },
    [collections, user]
  );

  const updateCollection = useCallback(
    (collectionId: string, updates: { name?: string; isPrivate?: boolean }) => {
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== collectionId
            ? c
            : {
                ...c,
                ...(updates.name !== undefined
                  ? { name: updates.name.trim(), slug: c.isProfile ? c.slug : slugify(updates.name) }
                  : {}),
                ...(updates.isPrivate !== undefined ? { isPrivate: updates.isPrivate } : {}),
              }
        )
      );

      if (user) {
        const dbUpdates: Record<string, unknown> = {};
        if (updates.name !== undefined) {
          dbUpdates.name = updates.name.trim();
          dbUpdates.slug = slugify(updates.name);
        }
        if (updates.isPrivate !== undefined) dbUpdates.is_private = updates.isPrivate;
        void supabase
          .from('collections')
          .update(dbUpdates)
          .eq('id', collectionId)
          .eq('owner_id', user.id);
      }
    },
    [user]
  );

  const deleteCollection = useCallback(
    (collectionId: string) => {
      setCollections((prev) => prev.filter((c) => c.id !== collectionId || c.isProfile));
      if (user) {
        void supabase
          .from('collections')
          .delete()
          .eq('id', collectionId)
          .eq('owner_id', user.id);
      }
    },
    [user]
  );

  const toggleFollowCollection = useCallback(
    (slug: string) => {
      if (!user) return;
      const exists = followedCollectionSlugs.includes(slug);
      setFollowedCollectionSlugs((prev) =>
        exists ? prev.filter((s) => s !== slug) : [...prev, slug]
      );
      if (exists) {
        void supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('target_type', 'collection')
          .eq('target_id', slug);
      } else {
        void supabase.from('follows').insert({
          follower_id: user.id,
          target_type: 'collection',
          target_id: slug,
        });
      }
    },
    [user, followedCollectionSlugs]
  );

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'bio'>>) => {
      setProfile((prev) => ({ ...prev, ...updates }));
      if (user) {
        const dbUpdates: Record<string, unknown> = {};
        if (updates.name !== undefined) dbUpdates.display_name = updates.name;
        if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
        void supabase.from('profiles').update(dbUpdates).eq('id', user.id);
      }
    },
    [user]
  );

  const prependElement = useCallback((el: CosmosElement, collectionId?: string) => {
    setElements((prev) => [el, ...prev]);
    if (collectionId) {
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== collectionId || c.elementIds.includes(el.id)
            ? c
            : { ...c, elementIds: [el.id, ...c.elementIds] }
        )
      );
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setPrefs((prev) => ({
      ...prev,
      recentSearches: [
        trimmed,
        ...prev.recentSearches.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 8),
    }));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setPrefs((prev) => ({ ...prev, recentSearches: [] }));
  }, []);

  const recordRecentlyViewed = useCallback((elementId: string) => {
    setPrefs((prev) => ({
      ...prev,
      recentlyViewedIds: [
        elementId,
        ...prev.recentlyViewedIds.filter((id) => id !== elementId),
      ].slice(0, 8),
    }));
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setPrefs((prev) => ({ ...prev, recentlyViewedIds: [] }));
  }, []);

  const resetLocalPrefs = useCallback(() => {
    try {
      window.localStorage.removeItem(LOCAL_PREFS_KEY);
    } catch {
      // Ignore
    }
    setPrefs({
      recentSearches: DEFAULT_RECENT_SEARCHES,
      recentlyViewedIds: DEFAULT_RECENTLY_VIEWED,
      hiddenIds: [],
      theme: 'light',
      gridSize: 'md',
    });
  }, []);

  return {
    user,
    isAuthenticated: Boolean(user),
    authLoading,
    dbReady,
    elements,
    collections,
    likedIds: new Set(likedIds),
    hiddenIds: new Set(prefs.hiddenIds),
    followedCollectionSlugs: new Set(followedCollectionSlugs),
    recentSearches: prefs.recentSearches,
    recentlyViewedIds: prefs.recentlyViewedIds,
    profile,
    theme: prefs.theme,
    gridSize: prefs.gridSize,
    setTheme,
    setGridSize,
    toggleLike,
    hideElement,
    toggleElementInCollection,
    createCollection,
    updateCollection,
    deleteCollection,
    toggleFollowCollection,
    updateProfile,
    prependElement,
    signOut,
    addRecentSearch,
    clearRecentSearches,
    recordRecentlyViewed,
    clearRecentlyViewed,
    resetLocalPrefs,
    refreshElements: fetchElements,
  };
}
