export type ElementMediaType = 'image' | 'carousel' | 'video';

export type ThemeMode = 'light' | 'dark' | 'system';

export type GridSize = 'sm' | 'md' | 'lg';

export type SearchTab = 'elements' | 'products' | 'collections';

export type SortOption = 'Relevant' | 'Latest' | 'Oldest' | 'Popular' | 'Random';

export type MediaFilter = 'All' | 'Images' | 'Videos' | 'Carousels';

export type AppRoute =
  | { view: 'explore' }
  | { view: 'for-you' }
  | { view: 'following' }
  | { view: 'shop' }
  | { view: 'landing' }
  | { view: 'profile'; tab: 'profile' | 'collections' }
  | { view: 'collection'; slug: string; isUserCollection?: boolean }
  | { view: 'search'; tab: SearchTab; query: string };

export interface SearchScope {
  label: string;
  placeholder: string;
  image?: string;
  isAvatar?: boolean;
  avatarLetter?: string;
}

export interface CollectionConnection {
  id: string;
  name: string;
  slug: string;
  elementCount: string;
  handle: string;
  thumbnail: string;
}

export interface CosmosElement {
  id: string;
  title: string;
  category: string;
  tags: string[];
  aspectRatio: number; // width / height
  imageUrl: string;
  dominantColor: string;
  mediaType: ElementMediaType;
  savedCount: number;
  connections: CollectionConnection[];
}

export interface CosmosCluster {
  id: string;
  slug: string;
  title: string;
  handle: string;
  curatorAvatar: string;
  followersCount: number;
  elementCount: number;
  category: string;
  images: [string, string, string];
  fallbackColors: [string, string, string];
  elementIds: string[];
}

export interface ProductItem {
  id: string;
  brand: string;
  title: string;
  price: number;
  originalPrice?: number;
  inStock: boolean;
  imageUrl: string;
  dominantColor: string;
  tags: string[];
}

export interface UserCollection {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  isPrivate: boolean;
  isProfile?: boolean;
  elementIds: string[];
}

export interface UserProfile {
  name: string;
  handle: string;
  bio: string;
  followersCount: number;
  followingCount: number;
}

export interface SearchSuggestion {
  id: string;
  type: 'query' | 'profile' | 'collection';
  title: string;
  subtitle?: string;
  avatarOrThumb?: string;
  slug?: string;
}

export interface SaveToastData {
  id: number;
  elementTitle: string;
  elementImage: string;
  collectionName: string;
  action: 'saved' | 'unsaved' | 'info';
  customMessage?: string;
}
