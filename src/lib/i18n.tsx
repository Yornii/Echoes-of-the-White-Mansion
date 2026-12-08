import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Locale = 'en' | 'zh-CN';

const LOCALE_STORAGE_KEY = 'cosmos-locale-v1';

const CATEGORY_ZH: Record<string, string> = {
  Featured: '精选',
  Fashion: '时尚',
  Interiors: '室内设计',
  'Graphic Design': '平面设计',
  Art: '艺术',
  Branding: '品牌视觉',
  Typography: '字体排印',
  Architecture: '建筑',
  Weddings: '婚礼灵感',
  Interfaces: '界面设计',
  Nature: '自然',
  Cinema: '电影',
  Motion: '动态设计',
  Technology: '科技产品',
  Portraiture: '人像摄影',
  Quotes: '语录',
  Emotion: '情绪氛围',
  'Symbol & Myth': '符号与神话',
};

const DICT = {
  en: {
    // TopNav
    'nav.forYou': 'For You',
    'nav.following': 'Following',
    'nav.explore': 'Explore',
    'nav.shop': 'Shop',
    'nav.menu': 'Menu',
    'nav.login': 'Log in',
    'nav.signup': 'Sign up',
    'nav.create.collection': 'Collection',
    'nav.create.collectionDesc': 'A collection of elements',
    'nav.create.element': 'Element',
    'nav.create.elementDesc': 'Upload image or video',
    'nav.create.import': 'Import',
    'nav.create.importDesc': 'From Pinterest, Are.na or Tumblr',
    'nav.create.extension': 'Chrome extension',
    'nav.create.extensionDesc': 'Save everything from web',
    'nav.user.viewProfile': 'View profile',
    'nav.user.allElements': 'All elements',
    'nav.user.collections': 'Collections',
    'nav.user.theme': 'Theme',
    'nav.user.gridSize': 'Grid size',
    'nav.user.language': 'Language',
    'nav.user.signOut': 'Sign out',
    'nav.user.clearHistory': 'Clear history',

    // Home / Explore
    'home.selectedByCosmos': 'Selected by Cosmos',
    'home.trendingSearches': 'Trending searches',
    'home.exploreElements': 'Explore elements',
    'home.loadMore': 'Load more',
    'home.loadingMore': 'Loading more elements…',
    'home.elementsCount': 'elements',
    'home.elementCount': 'element',
    'home.forYouBannerTitle': 'Save elements to shape your feed',
    'home.forYouBannerSub': 'Curate elements to personalize your Cosmos',

    // Search
    'search.tryPrefix': 'Try',
    'search.recent': 'Recent',
    'search.clear': 'Clear',
    'search.colors': 'Colors',
    'search.recentlyViewed': 'Recently viewed',
    'search.visualSearch': 'Visual search',
    'search.colorSearch': 'Color search',
    'search.profilePlaceholder': 'Search your profile…',

    // Profile & Empty States
    'profile.editProfile': 'Edit profile',
    'profile.tabProfile': 'Profile',
    'profile.tabCollections': 'Collections',
    'profile.latest': 'Latest',
    'profile.oldest': 'Oldest',
    'profile.addBio': 'Add a bio…',
    'profile.bioPlaceholder': 'Write a short bio…',
    'profile.follower': 'Follower',
    'profile.followers': 'Followers',
    'profile.following': 'Following',
    'profile.emptyElementsTitle': 'Your taste, on display',
    'profile.emptyElementsDesc': 'Save elements to shape your profile and build your visual archive.',
    'profile.exploreCosmos': 'Explore Cosmos',
    'profile.emptyCollectionsTitle': 'Create your first collection',
    'profile.emptyCollectionsDesc': 'Organize your elements into curated collections.',
    'profile.createCollection': 'Create collection',
    'profile.newCollection': 'New collection',
    'profile.emptyCollectionTile': 'Empty collection',
    'profile.displayName': 'Display name',
    'profile.bio': 'Bio',
    'profile.cancel': 'Cancel',
    'profile.saveChanges': 'Save changes',
    'profile.notFoundTitle': 'Member not found',
    'profile.backToExplore': 'Back to Explore',

    // Element Detail & Actions
    'element.save': 'Save',
    'element.saved': 'Saved',
    'element.savedIn': 'Saved in',
    'element.collection': 'collection',
    'element.collections': 'collections',
    'element.firstToConnect': 'Be the first to connect this element to a public collection.',
    'element.youMayAlsoLike': 'You may also like',
    'element.editDetails': 'Edit details',
    'element.downloadOriginal': 'Download original',
    'element.copyImageLink': 'Copy image link',
    'element.viewCanvas': 'View canvas',
    'element.visualSearch': 'Visual search',
    'element.openOriginal': 'Open original',
    'element.deleteElement': 'Delete element',
    'element.report': 'Report',
    'element.editTitle': 'Edit element',
    'element.deleteConfirmTitle': 'Delete this element?',
    'element.deleteConfirmDesc':
      'This permanently removes the element from all collections and deletes the media file from Cloudflare R2.',
    'element.delete': 'Delete',

    // Upload Modal
    'upload.title': 'Upload elements',
    'upload.subtitle': 'Drop up to 12 files or press Ctrl+V to paste · Auto WebP thumbnails',
    'upload.dropTitle': 'Drop images here, paste (Ctrl+V), or click to browse',
    'upload.dropSub': 'JPG, PNG, WebP, GIF, AVIF, MP4 · Up to 20MB each',
    'upload.addMore': '+ Add more',
    'upload.remove': 'Remove',
    'upload.fieldTitle': 'Title',
    'upload.fieldCategory': 'Category',
    'upload.fieldCollection': 'Save to collection',
    'upload.fieldTags': 'Tags (comma separated)',
    'upload.fieldNotes': 'Notes (optional)',
    'upload.notesPlaceholder': 'Reference credit, project context, or color notes…',
    'upload.uploading': 'Uploading…',
    'upload.submitSingle': 'Upload to Cosmos',

    // Create Collection Modal
    'createCol.title': 'New collection',
    'createCol.nameLabel': 'Collection name',
    'createCol.namePlaceholder': 'Collection name',
    'createCol.privateLabel': 'Make private',
    'createCol.privateDesc': 'For just you and your collaborators',
    'createCol.submit': 'Create',

    // Search & Shop Page
    'search.allResults': 'All results',
    'search.shopTitle': 'Shop',
    'search.tabElements': 'Elements',
    'search.tabProducts': 'Products',
    'search.tabCollections': 'Collections',
    'search.sort.Relevant': 'Relevant',
    'search.sort.Latest': 'Latest',
    'search.sort.Oldest': 'Oldest',
    'search.sort.Popular': 'Popular',
    'search.sort.Random': 'Random',
    'search.media.All': 'All',
    'search.media.Images': 'Images',
    'search.media.Videos': 'Videos',
    'search.media.Carousels': 'Carousels',
    'search.inStock': 'In stock',
    'search.soldOut': 'Sold out',
    'search.price': 'Price',
    'search.priceFeatured': 'Featured',
    'search.priceLow': 'Low → High',
    'search.priceHigh': 'High → Low',
    'search.profiles': 'Profiles',
    'search.collections': 'Collections',
    'search.searches': 'Searches',
    'search.visualTitle': 'Visual search',
    'search.visualDesc': 'Drop an image or click to find visually similar elements',
    'search.colorTitle': 'Color search',
    'search.colorReset': 'Reset',

    // Cluster Picker & Context Menu & Toast
    'picker.shiftHint': 'Hold ⇧ Shift to save multiple at once',
    'picker.organizeSub': 'Organize your elements',
    'picker.zeroElements': '0 elements',
    'menu.download': 'Download',
    'menu.copyImage': 'Copy image',
    'menu.viewCanvas': 'View canvas',
    'menu.visualSearch': 'Visual search',
    'menu.source': 'Source',
    'menu.notInterested': 'Not interested',
    'menu.report': 'Report',
    'toast.saved': 'Element saved',
    'toast.removed': 'Element removed',
    'toast.to': 'to',
    'toast.from': 'from',
    'toast.view': 'View',

    // Collection Detail Page
    'colDetail.back': 'Back',
    'colDetail.editCollection': 'Edit collection',
    'colDetail.follow': 'Follow',
    'colDetail.following': 'Following',
    'colDetail.copyLink': 'Copy link',
    'colDetail.deleteCollection': 'Delete collection',
    'colDetail.viewFullscreen': 'View fullscreen',
    'colDetail.emptyTitle': 'No elements yet',
    'colDetail.emptyDesc': 'Save elements into this collection from Explore or upload new media.',

    // Auth Modal
    'auth.welcomeBack': 'Welcome back',
    'auth.createAccountTitle': 'Create your Cosmos',
    'auth.loginSub': 'Sign in to save elements, upload media, and organize collections.',
    'auth.signupSub': 'Sign up with email to start curating your visual archive.',
    'auth.usernamePlaceholder': 'Username (e.g. yornni)',
    'auth.emailPlaceholder': 'Email address',
    'auth.passwordPlaceholder': 'Password (min 6 characters)',
    'auth.loginBtn': 'Log in',
    'auth.signupBtn': 'Create account',
    'auth.noAccount': "Don't have an account?",
    'auth.hasAccount': 'Already have an account?',
    'auth.switchToSignup': 'Sign up',
    'auth.switchToLogin': 'Log in',

    // SavedBy Modal
    'savedBy.profiles': 'Profiles',
    'savedBy.collections': 'Collections',
  },
  'zh-CN': {
    // TopNav
    'nav.forYou': '为你推荐',
    'nav.following': '关注',
    'nav.explore': '探索',
    'nav.shop': '商店',
    'nav.menu': '菜单',
    'nav.login': '登录',
    'nav.signup': '注册',
    'nav.create.collection': '收藏集',
    'nav.create.collectionDesc': '整理一组灵感元素',
    'nav.create.element': '元素',
    'nav.create.elementDesc': '上传图片或视频',
    'nav.create.import': '导入',
    'nav.create.importDesc': '从 Pinterest、Are.na 或 Tumblr 导入',
    'nav.create.extension': 'Chrome 插件',
    'nav.create.extensionDesc': '在任意网页一键收藏灵感',
    'nav.user.viewProfile': '查看主页',
    'nav.user.allElements': '全部元素',
    'nav.user.collections': '收藏集',
    'nav.user.theme': '主题',
    'nav.user.gridSize': '网格密度',
    'nav.user.language': '语言',
    'nav.user.signOut': '退出登录',
    'nav.user.clearHistory': '清除浏览记录',

    // Home / Explore
    'home.selectedByCosmos': 'Cosmos 精选',
    'home.trendingSearches': '热门搜索',
    'home.exploreElements': '探索元素',
    'home.loadMore': '加载更多',
    'home.loadingMore': '正在加载更多元素…',
    'home.elementsCount': '个元素',
    'home.elementCount': '个元素',
    'home.forYouBannerTitle': '收藏元素以定制你的专属推荐流',
    'home.forYouBannerSub': '精选你喜欢的视觉灵感，塑造你的 Cosmos',

    // Search
    'search.tryPrefix': '试试搜',
    'search.recent': '最近搜索',
    'search.clear': '清除',
    'search.colors': '按色系',
    'search.recentlyViewed': '最近浏览',
    'search.visualSearch': '以图搜图',
    'search.colorSearch': '按颜色搜索',
    'search.profilePlaceholder': '搜索你的主页…',

    // Profile & Empty States
    'profile.editProfile': '编辑资料',
    'profile.tabProfile': '元素',
    'profile.tabCollections': '收藏集',
    'profile.latest': '最新',
    'profile.oldest': '最早',
    'profile.addBio': '添加个人简介…',
    'profile.bioPlaceholder': '写一句简短的个人简介…',
    'profile.follower': '粉丝',
    'profile.followers': '粉丝',
    'profile.following': '关注',
    'profile.emptyElementsTitle': '展示你的审美与灵感',
    'profile.emptyElementsDesc': '收藏你喜欢的视觉元素，构建专属于你的灵感档案库。',
    'profile.exploreCosmos': '探索 Cosmos',
    'profile.emptyCollectionsTitle': '创建你的第一个收藏集',
    'profile.emptyCollectionsDesc': '把你的元素整理成精选收藏集',
    'profile.createCollection': '创建收藏集',
    'profile.newCollection': '新建收藏集',
    'profile.emptyCollectionTile': '空收藏集',
    'profile.displayName': '显示名称',
    'profile.bio': '个人简介',
    'profile.cancel': '取消',
    'profile.saveChanges': '保存修改',
    'profile.notFoundTitle': '未找到该成员',
    'profile.backToExplore': '返回探索页',

    // Element Detail & Actions
    'element.save': '收藏',
    'element.saved': '已收藏',
    'element.savedIn': '已收录于',
    'element.collection': '个收藏集',
    'element.collections': '个收藏集',
    'element.firstToConnect': '成为第一个将此元素收录到公开收藏集的人。',
    'element.youMayAlsoLike': '猜你喜欢',
    'element.editDetails': '编辑详情',
    'element.downloadOriginal': '下载原图',
    'element.copyImageLink': '复制图片链接',
    'element.viewCanvas': '全屏预览',
    'element.visualSearch': '以图搜图',
    'element.openOriginal': '新标签打开原图',
    'element.deleteElement': '删除元素',
    'element.report': '举报',
    'element.editTitle': '编辑元素',
    'element.deleteConfirmTitle': '确定要删除这个元素吗？',
    'element.deleteConfirmDesc': '此操作会将其从所有收藏集中永久移除，并同步删除 Cloudflare R2 中的媒体文件。',
    'element.delete': '确认删除',

    // Upload Modal
    'upload.title': '上传元素',
    'upload.subtitle': '最多拖入 12 个文件，或按 Ctrl+V 直接粘贴 · 自动生成 WebP 缩略图',
    'upload.dropTitle': '拖入图片、按 Ctrl+V 粘贴，或点击选择文件',
    'upload.dropSub': '支持 JPG、PNG、WebP、GIF、AVIF、MP4 · 单文件最大 20MB',
    'upload.addMore': '+ 继续添加',
    'upload.remove': '移除',
    'upload.fieldTitle': '标题',
    'upload.fieldCategory': '分类',
    'upload.fieldCollection': '保存到收藏集',
    'upload.fieldTags': '标签（用逗号分隔）',
    'upload.fieldNotes': '备注（选填）',
    'upload.notesPlaceholder': '记录出处、项目参考背景或配色说明…',
    'upload.uploading': '正在上传…',
    'upload.submitSingle': '上传到 Cosmos',

    // Create Collection Modal
    'createCol.title': '新建收藏集',
    'createCol.nameLabel': '收藏集名称',
    'createCol.namePlaceholder': '收藏集名称',
    'createCol.privateLabel': '设为私密',
    'createCol.privateDesc': '仅对你和协作者可见',
    'createCol.submit': '创建',

    // Search & Shop Page
    'search.allResults': '全部结果',
    'search.shopTitle': '商店',
    'search.tabElements': '元素',
    'search.tabProducts': '商品',
    'search.tabCollections': '收藏集',
    'search.sort.Relevant': '综合排序',
    'search.sort.Latest': '最新发布',
    'search.sort.Oldest': '最早发布',
    'search.sort.Popular': '最多收藏',
    'search.sort.Random': '随机排序',
    'search.media.All': '全部类型',
    'search.media.Images': '图片',
    'search.media.Videos': '视频',
    'search.media.Carousels': '图集',
    'search.inStock': '仅看现货',
    'search.soldOut': '已售罄',
    'search.price': '价格',
    'search.priceFeatured': '推荐排序',
    'search.priceLow': '从低到高',
    'search.priceHigh': '从高到低',
    'search.profiles': '创作者',
    'search.collections': '收藏集',
    'search.searches': '相关搜索',
    'search.visualTitle': '以图搜图',
    'search.visualDesc': '拖入图片或点击上传，查找视觉相似的灵感元素',
    'search.colorTitle': '按颜色筛选',
    'search.colorReset': '重置',

    // Cluster Picker & Context Menu & Toast
    'picker.shiftHint': '按住 ⇧ Shift 可同时保存到多个收藏集',
    'picker.organizeSub': '整理你的灵感元素',
    'picker.zeroElements': '0 个元素',
    'menu.download': '下载原图',
    'menu.copyImage': '复制图片链接',
    'menu.viewCanvas': '全屏预览',
    'menu.visualSearch': '以图搜图',
    'menu.source': '来源',
    'menu.notInterested': '不感兴趣',
    'menu.report': '举报',
    'toast.saved': '已保存元素',
    'toast.removed': '已移除元素',
    'toast.to': '至',
    'toast.from': '移出',
    'toast.view': '查看',

    // Collection Detail Page
    'colDetail.back': '返回',
    'colDetail.editCollection': '编辑收藏集',
    'colDetail.follow': '关注',
    'colDetail.following': '已关注',
    'colDetail.copyLink': '复制链接',
    'colDetail.deleteCollection': '删除收藏集',
    'colDetail.viewFullscreen': '全屏浏览',
    'colDetail.emptyTitle': '暂无元素',
    'colDetail.emptyDesc': '你可以从探索页收藏元素到这里，或上传新图片。',

    // Auth Modal
    'auth.welcomeBack': '欢迎回来',
    'auth.createAccountTitle': '创建你的 Cosmos',
    'auth.loginSub': '登录后即可收藏元素、上传媒体并管理你的收藏集。',
    'auth.signupSub': '使用邮箱注册，开始构建你的视觉灵感库。',
    'auth.usernamePlaceholder': '用户名（例如 yornni）',
    'auth.emailPlaceholder': '邮箱地址',
    'auth.passwordPlaceholder': '密码（至少 6 位）',
    'auth.loginBtn': '登录',
    'auth.signupBtn': '创建账号',
    'auth.noAccount': '还没有账号？',
    'auth.hasAccount': '已有账号？',
    'auth.switchToSignup': '去注册',
    'auth.switchToLogin': '去登录',

    // SavedBy Modal
    'savedBy.profiles': '位用户',
    'savedBy.collections': '个收藏集',
  },
} as const;

export type TranslationKey = keyof typeof DICT.en;

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
  tCategory: (category: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key) => DICT.en[key],
  tCategory: (cat) => cat,
});

function loadInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh-CN') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => loadInitialLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'zh-CN' : 'en');
  }, [locale, setLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey): string => {
      return DICT[locale][key] ?? DICT.en[key] ?? key;
    },
    [locale]
  );

  const tCategory = useCallback(
    (category: string): string => {
      if (locale === 'zh-CN') return CATEGORY_ZH[category] || category;
      return category;
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t, tCategory }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  return useContext(I18nContext);
}
