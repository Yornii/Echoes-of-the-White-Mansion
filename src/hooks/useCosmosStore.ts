import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  CLUSTERS as SEED_CLUSTERS,
  ELEMENTS as SEED_ELEMENTS,
  INITIAL_USER_COLLECTIONS,
  INITIAL_USER_PROFILE,
} from '../data/mockData';
import { deleteR2Objects } from '../lib/imageUtils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CollectionConnection,
  CosmosCluster,
  CosmosElement,
  GridSize,
  PublicProfileBundle,
  ThemeMode,
  UserCollection,
  UserProfile,
} from '../types/cosmos';

const LOCAL_PREFS_KEY = 'cosmos-local-prefs-v3';
const PAGE_SIZE = 40;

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
  uploader_id?: string | null;
  title: string;
  category: string;
  tags: string[] | null;
  media_type: 'image' | 'carousel' | 'video';
  image_url: string;
  thumb_url?: string | null;
  r2_key?: string | null;
  thumb_r2_key?: string | null;
  notes?: string | null;
  aspect_ratio: number;
  dominant_color: string;
  saved_count: number;
  created_at?: string;
}

function mapDbElement(row: DbElementRow): CosmosElement {
  return {
    id: row.id,
    uploaderId: row.uploader_id ?? null,
    title: row.title,
    category: row.category || 'Featured',
    tags: Array.isArray(row.tags) ? row.tags : [],
    mediaType: row.media_type || 'image',
    imageUrl: row.image_url,
    thumbUrl: row.thumb_url || row.image_url,
    r2Key: row.r2_key ?? null,
    thumbR2Key: row.thumb_r2_key ?? null,
    notes: row.notes || '',
    createdAt: row.created_at,
    aspectRatio: Number(row.aspect_ratio) || 1,
    dominantColor: row.dominant_color || '#e5e5e4',
    savedCount: row.saved_count ?? 0,
    connections: [],
  };
}

export function useCosmosStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dbReady, setDbReady] = useState<boolean>(false);

  const [elements, setElements] = useState<CosmosElement[]>(SEED_ELEMENTS);
  const [hasMoreElements, setHasMoreElements] = useState<boolean>(false);
  const [loadingMoreElements, setLoadingMoreElements] = useState<boolean>(false);
  const cursorRef = useRef<string | null>(null);

  const [publicClusters, setPublicClusters] = useState<CosmosCluster[]>(SEED_CLUSTERS);
  const [collections, setCollections] = useState<UserCollection[]>(INITIAL_USER_COLLECTIONS);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [followedCollectionSlugs, setFollowedCollectionSlugs] = useState<string[]>([]);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [prefs, setPrefs] = useState<LocalPrefs>(() => loadLocalPrefs());

  // Persist local preferences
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

  // Load initial page of public elements from Supabase PostgreSQL
  const fetchElements = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase
      .from('elements')
      .select(
        'id,uploader_id,title,category,tags,media_type,image_url,thumb_url,r2_key,thumb_r2_key,notes,aspect_ratio,dominant_color,saved_count,created_at'
      )
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    if (!error && Array.isArray(data)) {
      setDbReady(true);
      if (data.length > 0) {
        const mapped = (data as DbElementRow[]).map(mapDbElement);
        setElements(mapped);
        cursorRef.current = mapped[mapped.length - 1]?.createdAt || null;
        setHasMoreElements(data.length === PAGE_SIZE);
      } else {
        setHasMoreElements(false);
      }
    }
  }, []);

  // Cursor-based infinite scroll pagination
  const loadMoreElements = useCallback(async () => {
    if (!isSupabaseConfigured || loadingMoreElements || !hasMoreElements || !cursorRef.current) {
      return;
    }
    setLoadingMoreElements(true);
    try {
      const { data, error } = await supabase
        .from('elements')
        .select(
          'id,uploader_id,title,category,tags,media_type,image_url,thumb_url,r2_key,thumb_r2_key,notes,aspect_ratio,dominant_color,saved_count,created_at'
        )
        .lt('created_at', cursorRef.current)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if (!error && Array.isArray(data) && data.length > 0) {
        const mapped = (data as DbElementRow[]).map(mapDbElement);
        cursorRef.current = mapped[mapped.length - 1]?.createdAt || cursorRef.current;
        setHasMoreElements(data.length === PAGE_SIZE);
        setElements((prev) => {
          const existing = new Set(prev.map((e) => e.id));
          const uniqueNext = mapped.filter((e) => !existing.has(e.id));
          return [...prev, ...uniqueNext];
        });
      } else {
        setHasMoreElements(false);
      }
    } finally {
      setLoadingMoreElements(false);
    }
  }, [hasMoreElements, loadingMoreElements]);

  // Load live public collections (non-private, non-profile) for Featured Clusters & Search
  const fetchPublicClusters = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    const { data, error } = await supabase
      .from('collections')
      .select(
        `
        id,
        slug,
        name,
        is_private,
        is_profile,
        created_at,
        profiles:owner_id ( handle, display_name, avatar_url ),
        collection_elements (
          element_id,
          elements:element_id ( thumb_url, image_url, dominant_color, category )
        )
      `
      )
      .eq('is_private', false)
      .eq('is_profile', false)
      .order('created_at', { ascending: false })
      .limit(24);

    if (error || !Array.isArray(data)) return;

    const liveClusters: CosmosCluster[] = [];
    for (const row of data as Record<string, unknown>[]) {
      const links = Array.isArray(row.collection_elements)
        ? (row.collection_elements as {
            element_id: string;
            elements?: {
              thumb_url?: string | null;
              image_url?: string;
              dominant_color?: string;
              category?: string;
            } | null;
          }[])
        : [];
      if (links.length === 0) continue;

      const ownerObj = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as
        | { handle?: string; display_name?: string; avatar_url?: string | null }
        | null
        | undefined;
      const rawHandle = ownerObj?.handle || 'member';
      const cleanHandle = rawHandle.replace(/^@/, '');

      const mediaList = links
        .map((l) => ({
          url: l.elements?.thumb_url || l.elements?.image_url || '',
          color: l.elements?.dominant_color || '#e5e5e4',
          category: l.elements?.category || 'Featured',
        }))
        .filter((m) => Boolean(m.url));

      if (mediaList.length === 0) continue;

      const img0 = mediaList[0].url;
      const img1 = mediaList[1]?.url || img0;
      const img2 = mediaList[2]?.url || img1;

      liveClusters.push({
        id: String(row.id),
        slug: String(row.slug),
        title: String(row.name),
        handle: `@${cleanHandle}`,
        ownerHandle: cleanHandle,
        curatorAvatar: ownerObj?.avatar_url || img0,
        followersCount: 1,
        elementCount: links.length,
        category: mediaList[0].category || 'Featured',
        images: [img0, img1, img2],
        fallbackColors: [
          mediaList[0].color,
          mediaList[1]?.color || mediaList[0].color,
          mediaList[2]?.color || mediaList[0].color,
        ],
        elementIds: links.map((l) => l.element_id),
        isLive: true,
      });
    }

    if (liveClusters.length > 0) {
      const liveSlugs = new Set(liveClusters.map((c) => c.slug));
      setPublicClusters([
        ...liveClusters,
        ...SEED_CLUSTERS.filter((c) => !liveSlugs.has(c.slug)),
      ]);
    }
  }, []);

  // Dynamically fetch real public collections that contain a given element ("Saved by")
  const fetchElementConnections = useCallback(
    async (elementId: string): Promise<CollectionConnection[]> => {
      if (!isSupabaseConfigured) return [];
      const { data, error } = await supabase
        .from('collection_elements')
        .select(
          `
          collection_id,
          collections:collection_id (
            id,
            slug,
            name,
            is_private,
            is_profile,
            profiles:owner_id ( handle ),
            collection_elements (
              element_id,
              elements:element_id ( thumb_url, image_url )
            )
          )
        `
        )
        .eq('element_id', elementId)
        .limit(12);

      if (error || !Array.isArray(data)) return [];

      const results: CollectionConnection[] = [];
      for (const row of data as Record<string, unknown>[]) {
        const col = (Array.isArray(row.collections) ? row.collections[0] : row.collections) as
          | {
              id?: string;
              slug?: string;
              name?: string;
              is_private?: boolean;
              is_profile?: boolean;
              profiles?: { handle?: string } | { handle?: string }[] | null;
              collection_elements?: {
                element_id: string;
                elements?: { thumb_url?: string | null; image_url?: string } | null;
              }[];
            }
          | null
          | undefined;

        if (!col || !col.id || !col.slug || col.is_private) continue;
        const ownerObj = Array.isArray(col.profiles) ? col.profiles[0] : col.profiles;
        const cleanHandle = (ownerObj?.handle || 'member').replace(/^@/, '');
        const items = Array.isArray(col.collection_elements) ? col.collection_elements : [];
        const thumb =
          items[0]?.elements?.thumb_url || items[0]?.elements?.image_url || '';

        results.push({
          id: col.id,
          name: col.name || 'Collection',
          slug: col.slug,
          elementCount: `${items.length} ${items.length === 1 ? 'element' : 'elements'}`,
          handle: `@${cleanHandle}`,
          ownerHandle: cleanHandle,
          thumbnail: thumb,
        });
      }
      return results;
    },
    []
  );

  // Load any member's public profile + public collections by handle (for team sharing)
  const fetchPublicProfileByHandle = useCallback(
    async (rawHandle: string): Promise<PublicProfileBundle | null> => {
      if (!isSupabaseConfigured) return null;
      const cleanHandle = rawHandle.replace(/^@/, '').trim().toLowerCase();
      if (!cleanHandle) return null;

      const { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('id,handle,display_name,bio,avatar_url')
        .ilike('handle', cleanHandle)
        .maybeSingle();

      if (profErr || !profData) return null;

      const { data: colsData } = await supabase
        .from('collections')
        .select(
          `
          id,
          slug,
          name,
          subtitle,
          is_private,
          is_profile,
          collection_elements (
            element_id,
            elements:element_id (
              id,uploader_id,title,category,tags,media_type,image_url,thumb_url,r2_key,thumb_r2_key,notes,aspect_ratio,dominant_color,saved_count,created_at
            )
          )
        `
        )
        .eq('owner_id', profData.id)
        .eq('is_private', false)
        .order('is_profile', { ascending: false })
        .order('created_at', { ascending: true });

      const elementMap = new Map<string, CosmosElement>();
      const mappedCols: UserCollection[] = [];

      if (Array.isArray(colsData)) {
        for (const c of colsData as Record<string, unknown>[]) {
          const links = Array.isArray(c.collection_elements)
            ? (c.collection_elements as { element_id: string; elements?: DbElementRow | null }[])
            : [];
          const ids: string[] = [];
          for (const l of links) {
            ids.push(l.element_id);
            if (l.elements && !elementMap.has(l.elements.id)) {
              elementMap.set(l.elements.id, mapDbElement(l.elements));
            }
          }
          mappedCols.push({
            id: String(c.id),
            slug: String(c.slug),
            name: String(c.name),
            subtitle: c.subtitle ? String(c.subtitle) : undefined,
            isPrivate: false,
            isProfile: Boolean(c.is_profile),
            elementIds: ids,
          });
        }
      }

      const [followersRes, followingRes] = await Promise.all([
        supabase
          .from('follows')
          .select('follower_id', { count: 'exact', head: true })
          .eq('target_type', 'profile')
          .eq('target_id', profData.id),
        supabase
          .from('follows')
          .select('target_id', { count: 'exact', head: true })
          .eq('follower_id', profData.id),
      ]);

      return {
        profile: {
          id: profData.id,
          name: profData.display_name || profData.handle,
          handle: `@${profData.handle.replace(/^@/, '')}`,
          bio: profData.bio || '',
          avatarUrl: profData.avatar_url || null,
          followersCount: followersRes.count ?? 0,
          followingCount: followingRes.count ?? 0,
        },
        collections: mappedCols,
        elements: Array.from(elementMap.values()),
      };
    },
    []
  );

  // Load authenticated user's profile, collections, likes, and follows
  const fetchUserData = useCallback(async (authUser: User) => {
    if (!isSupabaseConfigured) return;

    const [profileRes, colsRes, likesRes, followsRes, followersCountRes] = await Promise.all([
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
        .select('target_id,target_type')
        .eq('follower_id', authUser.id),
      supabase
        .from('follows')
        .select('follower_id', { count: 'exact', head: true })
        .eq('target_type', 'profile')
        .eq('target_id', authUser.id),
    ]);

    const followingCount = Array.isArray(followsRes.data) ? followsRes.data.length : 0;
    const followersCount = followersCountRes.count ?? 0;

    if (profileRes.data) {
      const p = profileRes.data as {
        id: string;
        display_name: string;
        handle: string;
        bio: string;
        avatar_url?: string | null;
        theme?: ThemeMode;
        grid_size?: GridSize;
      };
      setProfile({
        id: p.id,
        name: p.display_name || 'User',
        handle: p.handle.startsWith('@') ? p.handle : `@${p.handle}`,
        bio: p.bio || '',
        avatarUrl: p.avatar_url || null,
        followersCount,
        followingCount,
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
        id: authUser.id,
        name: (authUser.user_metadata?.display_name as string) || fallbackHandle,
        handle: `@${fallbackHandle}`,
        bio: '',
        avatarUrl: null,
        followersCount,
        followingCount,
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
      setFollowedCollectionSlugs(
        followsRes.data
          .filter((r: { target_type: string }) => r.target_type === 'collection')
          .map((r: { target_id: string }) => r.target_id)
      );
    }
  }, []);

  // Subscribe to Supabase Auth state & fetch initial data
  useEffect(() => {
    void fetchElements();
    void fetchPublicClusters();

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
  }, [fetchElements, fetchPublicClusters, fetchUserData]);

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

      setElements((prev) =>
        prev.map((e) =>
          e.id !== elementId
            ? e
            : { ...e, savedCount: Math.max(0, e.savedCount + (alreadySaved ? -1 : 1)) }
        )
      );

      if (user) {
        if (alreadySaved) {
          void supabase
            .from('collection_elements')
            .delete()
            .eq('collection_id', collectionId)
            .eq('element_id', elementId)
            .then(() => {
              if (!target.isPrivate && !target.isProfile) void fetchPublicClusters();
            });
        } else {
          void supabase
            .from('collection_elements')
            .insert({ collection_id: collectionId, element_id: elementId })
            .then(() => {
              if (!target.isPrivate && !target.isProfile) void fetchPublicClusters();
            });
        }
      }

      return { saved: !alreadySaved, collectionName: target.name };
    },
    [collections, user, fetchPublicClusters]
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
          if (!isPrivate && initialElementId) {
            void fetchPublicClusters();
          }
          return created;
        }
      }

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
    [collections, user, fetchPublicClusters]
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
          .eq('owner_id', user.id)
          .then(() => {
            void fetchPublicClusters();
          });
      }
    },
    [user, fetchPublicClusters]
  );

  const deleteCollection = useCallback(
    (collectionId: string) => {
      setCollections((prev) => prev.filter((c) => c.id !== collectionId || c.isProfile));
      if (user) {
        void supabase
          .from('collections')
          .delete()
          .eq('id', collectionId)
          .eq('owner_id', user.id)
          .then(() => {
            void fetchPublicClusters();
          });
      }
    },
    [user, fetchPublicClusters]
  );

  const updateElement = useCallback(
    async (
      elementId: string,
      updates: { title: string; category: string; tags: string[]; notes: string }
    ): Promise<boolean> => {
      if (!user) return false;
      const { error } = await supabase
        .from('elements')
        .update({
          title: updates.title.trim() || 'Untitled element',
          category: updates.category,
          tags: updates.tags,
          notes: updates.notes.trim(),
        })
        .eq('id', elementId)
        .eq('uploader_id', user.id);

      if (error) return false;

      setElements((prev) =>
        prev.map((el) =>
          el.id !== elementId
            ? el
            : {
                ...el,
                title: updates.title.trim() || 'Untitled element',
                category: updates.category,
                tags: updates.tags,
                notes: updates.notes.trim(),
              }
        )
      );
      return true;
    },
    [user]
  );

  const deleteElement = useCallback(
    async (element: CosmosElement): Promise<boolean> => {
      if (!user || element.uploaderId !== user.id) return false;

      const { error } = await supabase
        .from('elements')
        .delete()
        .eq('id', element.id)
        .eq('uploader_id', user.id);

      if (error) return false;

      // Sync-delete original + WebP thumbnail from Cloudflare R2
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.access_token) {
          await deleteR2Objects([element.r2Key, element.thumbR2Key], session.access_token);
        }
      } catch {
        // Non-blocking: DB row is already deleted
      }

      setElements((prev) => prev.filter((el) => el.id !== element.id));
      setCollections((prev) =>
        prev.map((c) => ({
          ...c,
          elementIds: c.elementIds.filter((id) => id !== element.id),
        }))
      );
      setLikedIds((prev) => prev.filter((id) => id !== element.id));
      void fetchPublicClusters();
      return true;
    },
    [user, fetchPublicClusters]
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
    (updates: Partial<Pick<UserProfile, 'name' | 'bio' | 'avatarUrl'>>) => {
      setProfile((prev) => ({ ...prev, ...updates }));
      if (user) {
        const dbUpdates: Record<string, unknown> = {};
        if (updates.name !== undefined) dbUpdates.display_name = updates.name;
        if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
        if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
        void supabase.from('profiles').update(dbUpdates).eq('id', user.id);
      }
    },
    [user]
  );

  const prependElements = useCallback(
    (newElements: CosmosElement[], collectionId?: string) => {
      if (newElements.length === 0) return;
      setElements((prev) => [...newElements, ...prev]);
      if (collectionId) {
        const newIds = newElements.map((e) => e.id);
        setCollections((prev) =>
          prev.map((c) =>
            c.id !== collectionId
              ? c
              : {
                  ...c,
                  elementIds: [
                    ...newIds.filter((id) => !c.elementIds.includes(id)),
                    ...c.elementIds,
                  ],
                }
          )
        );
      }
      void fetchPublicClusters();
    },
    [fetchPublicClusters]
  );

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
    hasMoreElements,
    loadingMoreElements,
    loadMoreElements,
    publicClusters,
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
    updateElement,
    deleteElement,
    toggleFollowCollection,
    updateProfile,
    prependElements,
    fetchElementConnections,
    fetchPublicProfileByHandle,
    signOut,
    addRecentSearch,
    clearRecentSearches,
    recordRecentlyViewed,
    clearRecentlyViewed,
    resetLocalPrefs,
    refreshElements: fetchElements,
  };
}
