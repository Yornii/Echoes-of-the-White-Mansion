import {
  CosmosCluster,
  CosmosElement,
  ProductItem,
  SearchSuggestion,
  UserCollection,
  UserProfile,
} from '../types/cosmos';

export const CATEGORIES: string[] = [
  'Featured',
  'Fashion',
  'Interiors',
  'Graphic Design',
  'Art',
  'Branding',
  'Typography',
  'Architecture',
  'Weddings',
  'Interfaces',
  'Nature',
  'Cinema',
  'Motion',
  'Technology',
  'Portraiture',
  'Quotes',
  'Emotion',
  'Symbol & Myth',
];

export interface TrendingSearchItem {
  query: string;
  label: string;
  thumbnail?: string;
}

export const ROTATING_SEARCH_PLACEHOLDERS: string[] = [
  'usm haller offices',
  'archival fashion',
  'portraits using shadows',
  'scandinavian furniture',
  'brutalist architecture',
];

export const SEARCH_COLOR_CHIPS: string[] = [
  '#CB1E1E',
  '#333333',
  '#601515',
  '#A67A19',
  '#2E4A3E',
  '#8D9BA6',
  '#D9CCB9',
];

export const TRENDING_SEARCHES_ROW_1: TrendingSearchItem[] = [
  {
    query: 'chair',
    label: 'Sculptural Oak Chairs',
    thumbnail:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'architecture',
    label: 'Casa Luis Barragán',
    thumbnail:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'fashion',
    label: 'Archival Runway Tailoring',
    thumbnail:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'interfaces',
    label: 'Sci-fi film interfaces',
    thumbnail:
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'interior',
    label: 'Warm Travertine Interiors',
    thumbnail:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'typography',
    label: 'Swiss Grid Posters',
    thumbnail:
      'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'motion',
    label: 'Chrome Kinetic Studies',
    thumbnail:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=96&q=80',
  },
];

export const TRENDING_SEARCHES_ROW_2: TrendingSearchItem[] = [
  {
    query: 'cinema',
    label: '35mm Daylight Stills',
    thumbnail:
      'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'chair',
    label: 'Bouclé Lounge Silhouettes',
    thumbnail:
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'branding',
    label: 'Embossed Paper Packaging',
    thumbnail:
      'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'technology',
    label: 'Tactile Industrial Hardware',
    thumbnail:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'art',
    label: 'Plaster Gallery Light',
    thumbnail:
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'nature',
    label: 'Atmospheric Pine Fog',
    thumbnail:
      'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=96&q=80',
  },
  {
    query: 'lamp',
    label: 'Noguchi Paper Lamps',
    thumbnail:
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=96&q=80',
  },
];

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Yornni',
  handle: '@yornni',
  bio: '',
  followersCount: 1,
  followingCount: 1,
};

export const INITIAL_USER_COLLECTIONS: UserCollection[] = [
  {
    id: 'profile',
    slug: 'profile',
    name: 'Profile',
    subtitle: 'Display on profile',
    isPrivate: false,
    isProfile: true,
    elementIds: [],
  },
];

export const CLUSTERS: CosmosCluster[] = [
  {
    id: 'cl-1',
    slug: 'objects-and-form',
    title: 'Objects & Form',
    handle: '@josephbchandler',
    curatorAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
    followersCount: 960,
    elementCount: 166,
    category: 'Interiors',
    images: [
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=400&q=80',
    ],
    fallbackColors: ['#d6cfc7', '#c5bdb3', '#e2dcd5'],
    elementIds: ['958087156', '958087160', '958087162', '958087173', '958087175', '958087169'],
  },
  {
    id: 'cl-2',
    slug: 'quiet-architecture',
    title: 'Quiet Architecture',
    handle: '@studio.nori',
    curatorAvatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80',
    followersCount: 1420,
    elementCount: 248,
    category: 'Architecture',
    images: [
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80',
    ],
    fallbackColors: ['#d1d3d4', '#babec2', '#e0e1e2'],
    elementIds: ['958087157', '958087164', '958087167', '958087170', '958087163'],
  },
  {
    id: 'cl-3',
    slug: 'editorial-silhouettes',
    title: 'Editorial Silhouettes',
    handle: '@emma.kh',
    curatorAvatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=100&q=80',
    followersCount: 834,
    elementCount: 412,
    category: 'Fashion',
    images: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80',
    ],
    fallbackColors: ['#cfc7c0', '#b8afa7', '#ded8d2'],
    elementIds: ['958087158', '958087165', '958087168', '958087171', '958087172'],
  },
  {
    id: 'cl-4',
    slug: 'print-and-grid-systems',
    title: 'Print & Grid Systems',
    handle: '@jessika',
    curatorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
    followersCount: 512,
    elementCount: 89,
    category: 'Graphic Design',
    images: [
      'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
    ],
    fallbackColors: ['#e3dfd7', '#c7c1b6', '#d8d4cc'],
    elementIds: ['958087161', '958087166', '958087174', '958087159', '958087175'],
  },
  {
    id: 'cl-5',
    slug: 'miami-on-film',
    title: 'Miami on Film',
    handle: '@art',
    curatorAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80',
    followersCount: 1180,
    elementCount: 134,
    category: 'Motion',
    images: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1504198453319-5ce911bafcde?auto=format&fit=crop&w=400&q=80',
    ],
    fallbackColors: ['#c2c5c8', '#a9aeb2', '#d7dadc'],
    elementIds: ['958087159', '958087163', '958087164', '958087171', '958087172', '958087157'],
  },
];

const SHARED_CONNECTIONS = [
  {
    id: 'conn-1',
    name: 'Objects & Form',
    slug: 'objects-and-form',
    elementCount: '166 elements',
    handle: '@josephbchandler',
    thumbnail:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=120&q=80',
  },
  {
    id: 'conn-2',
    name: 'Editorial Silhouettes',
    slug: 'editorial-silhouettes',
    elementCount: '412 elements',
    handle: '@emma.kh',
    thumbnail:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=120&q=80',
  },
  {
    id: 'conn-3',
    name: 'Print & Grid Systems',
    slug: 'print-and-grid-systems',
    elementCount: '89 elements',
    handle: '@jessika',
    thumbnail:
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=120&q=80',
  },
];

export const ELEMENTS: CosmosElement[] = [
  {
    id: '958087156',
    title: 'Sculptural Oak Lounge Chair',
    category: 'Interiors',
    tags: ['chair', 'wood', 'minimal', 'furniture', 'object'],
    aspectRatio: 1,
    imageUrl:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#d9ccb9',
    mediaType: 'image',
    savedCount: 51,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087157',
    title: 'Monolith Concrete Facade',
    category: 'Architecture',
    tags: ['architecture', 'brutalist', 'shadow', 'concrete'],
    aspectRatio: 0.74,
    imageUrl:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#cfd2d4',
    mediaType: 'image',
    savedCount: 128,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087158',
    title: 'Autumn Editorial Trench',
    category: 'Fashion',
    tags: ['fashion', 'editorial', 'silhouette', 'coat'],
    aspectRatio: 0.68,
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#c4b8ad',
    mediaType: 'carousel',
    savedCount: 94,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087159',
    title: 'Fluid Chrome Kinetic Study',
    category: 'Motion',
    tags: ['motion', 'chrome', '3d', 'abstract', 'video'],
    aspectRatio: 0.82,
    imageUrl:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#25282c',
    mediaType: 'video',
    savedCount: 213,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087160',
    title: 'Travertine Plinth & Ceramic',
    category: 'Interiors',
    tags: ['ceramic', 'stone', 'interior', 'chair', 'warm'],
    aspectRatio: 1.15,
    imageUrl:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#ddd5ca',
    mediaType: 'image',
    savedCount: 77,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087161',
    title: 'Swiss Typographic Specimen',
    category: 'Typography',
    tags: ['typography', 'poster', 'swiss', 'graphic', 'grid'],
    aspectRatio: 0.78,
    imageUrl:
      'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#e6e2da',
    mediaType: 'carousel',
    savedCount: 64,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087162',
    title: 'Curved Bouclé Armchair',
    category: 'Interiors',
    tags: ['chair', 'boucle', 'furniture', 'interior', 'soft'],
    aspectRatio: 0.8,
    imageUrl:
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#dfd9d0',
    mediaType: 'image',
    savedCount: 142,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087163',
    title: 'Morning Fog Over Pines',
    category: 'Nature',
    tags: ['nature', 'fog', 'minimal', 'atmosphere'],
    aspectRatio: 1.25,
    imageUrl:
      'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#b9c2c7',
    mediaType: 'image',
    savedCount: 89,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087164',
    title: 'Glass Pavilion Reflections',
    category: 'Architecture',
    tags: ['architecture', 'glass', 'modern', 'light'],
    aspectRatio: 0.72,
    imageUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#8d9ba6',
    mediaType: 'video',
    savedCount: 165,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087165',
    title: 'Studio Portrait in Amber',
    category: 'Portraiture',
    tags: ['portrait', 'fashion', 'amber', 'film'],
    aspectRatio: 0.75,
    imageUrl:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#c9a98d',
    mediaType: 'image',
    savedCount: 112,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087166',
    title: 'Packaging System & Emboss',
    category: 'Branding',
    tags: ['branding', 'packaging', 'minimal', 'graphic'],
    aspectRatio: 1.05,
    imageUrl:
      'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#e4dfd9',
    mediaType: 'carousel',
    savedCount: 83,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087167',
    title: 'Minimalist Villa Courtyard',
    category: 'Architecture',
    tags: ['architecture', 'courtyard', 'sunlight', 'minimal'],
    aspectRatio: 1.28,
    imageUrl:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#d5cdc3',
    mediaType: 'image',
    savedCount: 196,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087168',
    title: 'Runway Monochrome Look 04',
    category: 'Fashion',
    tags: ['fashion', 'monochrome', 'editorial', 'tailoring'],
    aspectRatio: 0.67,
    imageUrl:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#3a3938',
    mediaType: 'image',
    savedCount: 158,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087169',
    title: 'Tactile Interface Hardware',
    category: 'Technology',
    tags: ['technology', 'industrial', 'interface', 'minimal'],
    aspectRatio: 0.92,
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#d8d4ce',
    mediaType: 'image',
    savedCount: 204,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087170',
    title: 'Sunlit Plaster Gallery Wall',
    category: 'Art',
    tags: ['art', 'plaster', 'gallery', 'shadow', 'minimal'],
    aspectRatio: 0.85,
    imageUrl:
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#dedad2',
    mediaType: 'image',
    savedCount: 73,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087171',
    title: '35mm Cinema Frame Study',
    category: 'Cinema',
    tags: ['cinema', 'film', '35mm', 'motion', 'mood'],
    aspectRatio: 1.35,
    imageUrl:
      'https://images.unsplash.com/photo-1504198453319-5ce911bafcde?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#3d454c',
    mediaType: 'video',
    savedCount: 187,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087172',
    title: 'Abstract Oil & Pigment',
    category: 'Art',
    tags: ['art', 'painting', 'texture', 'color'],
    aspectRatio: 0.77,
    imageUrl:
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#8f6b58',
    mediaType: 'image',
    savedCount: 119,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087173',
    title: 'Dining Chair in Walnut',
    category: 'Interiors',
    tags: ['chair', 'walnut', 'craft', 'interior'],
    aspectRatio: 0.84,
    imageUrl:
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#cbbba9',
    mediaType: 'carousel',
    savedCount: 91,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087174',
    title: 'Minimal UI Spatial Canvas',
    category: 'Interfaces',
    tags: ['interfaces', 'ui', 'design', 'grid'],
    aspectRatio: 1.12,
    imageUrl:
      'https://images.unsplash.com/photo-1545235617-9465d2a55698?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#ecebe8',
    mediaType: 'image',
    savedCount: 132,
    connections: SHARED_CONNECTIONS,
  },
  {
    id: '958087175',
    title: 'Sculptural Paper Lamp',
    category: 'Graphic Design',
    tags: ['light', 'object', 'warm', 'minimal'],
    aspectRatio: 0.74,
    imageUrl:
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=85',
    dominantColor: '#e0d6c8',
    mediaType: 'image',
    savedCount: 105,
    connections: SHARED_CONNECTIONS,
  },
];

export const PRODUCTS: ProductItem[] = [
  {
    id: 'prod-1',
    brand: 'FRAMA',
    title: '01 Chair in Natural Oak',
    price: 540,
    originalPrice: 620,
    inStock: true,
    imageUrl:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#d9ccb9',
    tags: ['chair', 'oak', 'furniture', 'minimal'],
  },
  {
    id: 'prod-2',
    brand: 'MENU / AUDO',
    title: 'Bouclé Lounge Armchair',
    price: 1290,
    inStock: true,
    imageUrl:
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#dfd9d0',
    tags: ['chair', 'boucle', 'lounge', 'interior'],
  },
  {
    id: 'prod-3',
    brand: 'HAY STUDIO',
    title: 'Walnut Architectural Dining Chair',
    price: 410,
    originalPrice: 480,
    inStock: true,
    imageUrl:
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#cbbba9',
    tags: ['chair', 'walnut', 'dining'],
  },
  {
    id: 'prod-4',
    brand: 'NOGUCHI ARCHIVE',
    title: 'Akari Sculptural Paper Table Lamp',
    price: 365,
    inStock: false,
    imageUrl:
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#e0d6c8',
    tags: ['lamp', 'light', 'object', 'warm'],
  },
  {
    id: 'prod-5',
    brand: 'TEENAGE ENG.',
    title: 'Anodized Reference Headphones',
    price: 299,
    inStock: true,
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#d8d4ce',
    tags: ['technology', 'industrial', 'audio'],
  },
  {
    id: 'prod-6',
    brand: 'ATELIER STONE',
    title: 'Travertine Low Coffee Plinth',
    price: 880,
    originalPrice: 990,
    inStock: true,
    imageUrl:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=85',
    dominantColor: '#ddd5ca',
    tags: ['stone', 'interior', 'table', 'minimal'],
  },
];

export const SEARCH_SUGGESTIONS: SearchSuggestion[] = [
  { id: 'sq-1', type: 'query', title: 'chair design' },
  { id: 'sq-2', type: 'query', title: 'chairs' },
  { id: 'sq-3', type: 'query', title: 'chair illustration' },
  { id: 'sq-4', type: 'query', title: 'minimalist architecture' },
  { id: 'sq-5', type: 'query', title: 'editorial fashion' },
  { id: 'sq-6', type: 'query', title: 'chrome motion study' },
  {
    id: 'sp-1',
    type: 'profile',
    title: 'Chloé Flachaire',
    subtitle: 'Profile · @chlo89',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80',
  },
  {
    id: 'sp-2',
    type: 'profile',
    title: 'Joseph Chandler',
    subtitle: 'Profile · @josephbchandler',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80',
  },
  {
    id: 'sp-3',
    type: 'profile',
    title: 'Emma Kh',
    subtitle: 'Profile · @emma.kh',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=80&q=80',
  },
  {
    id: 'sc-1',
    type: 'collection',
    title: 'Objects & Form',
    subtitle: 'Collection · @josephbchandler',
    slug: 'objects-and-form',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=80&q=80',
  },
  {
    id: 'sc-2',
    type: 'collection',
    title: 'Quiet Architecture',
    subtitle: 'Collection · @studio.nori',
    slug: 'quiet-architecture',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=80&q=80',
  },
  {
    id: 'sc-3',
    type: 'collection',
    title: 'Miami on Film',
    subtitle: 'Collection · @art',
    slug: 'miami-on-film',
    avatarOrThumb:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=80&q=80',
  },
];

export const SAVED_BY_PROFILES = [
  {
    name: 'Joseph Chandler',
    handle: '@josephbchandler',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80',
  },
  {
    name: 'Emma Kh',
    handle: '@emma.kh',
    avatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=80&q=80',
  },
  {
    name: 'Jessika',
    handle: '@jessika',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80',
  },
  {
    name: 'Marcus V.',
    handle: '@marcus.v',
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80',
  },
  {
    name: 'Studio Nori',
    handle: '@studio.nori',
    avatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=80&q=80',
  },
];
