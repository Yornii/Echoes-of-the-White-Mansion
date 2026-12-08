# Cosmos UI/UX Design System & Brand Guidelines

> **文档定位**：本规范基于对 Cosmos 官网（`cosmos.so`）生产环境 CSS Tokens、DOM 结构与交互状态的实测提炼，作为本项目后续所有页面与组件开发的唯一视觉与交互基准。
> **适用范围**：Web 端全站（Explore / For You / Following / Shop / Search / Profile / Collection / Element Detail / Modals & Popovers），同时覆盖明暗双主题与中英双语。

---

## 1. 设计理念与品牌气质（Brand Principles）

1. **内容绝对优先（Gallery First）**：UI 退居幕后，采用克制的暖灰（Warm Gray）中性色阶与极淡描边，避免高饱和装饰色与厚重阴影抢夺视觉作品注意力。
2. **静谧克制的交互反馈**：
   - 瀑布流内容卡片（Element Card）悬停**零放大、零位移、零阴影变化**，仅通过暗色遮罩（Scrim）与胶囊控件表达可操作性。
   - 精选合集卡片（Cluster Card）则通过缓慢柔和的内部图片缩放表达策展质感。
3. **高辨识度品牌符号（6-Dot Cosmos Mark）**：
   - 品牌图标为正六边形排布的 6 个圆点（容器 `24×24px`，单点直径 `~5.2px`）。
   - **路由行为**：点击始终跳转至 `For You`（`/`）。
   - **悬停动效（`hoverOnce`）**：鼠标移入触发单次 `800ms cubic-bezier(0.66, 0, 0, 1)` 顺时针顶点位移动画（每个圆点平滑滑向下一个顶点位置），播完即停；尊重 `prefers-reduced-motion: reduce`。

---

## 2. 字体与排版层级（Typography System）

### 2.1 字体族（Font Families）
- **官网主字体**：`cosmosOracle`（无衬线几何人文字体，字重 `300 / 350 / 400 / 500 / 700 / 900`）
- **官网等宽字体**：`basisMono`（数字、HEX 色值、代码标注）
- **本项目实现回退栈**：
  - 主字体：`"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`（开启 `-webkit-font-smoothing: antialiased`）
  - 基准字号：`1rem = 16px`

### 2.2 标准字阶（Typography Scale）

> **铁律**：同一层级的页面区块标题必须严格复用相同字阶，严禁在不同页面随意手写 `14px` / `16px` / `18px` / `22px` 混用。

| 语义层级 | CSS Token / 工具类 | 字号 | 字重 | 行高 | 字距 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `--text-display` | `32px` (`2rem`) | `400` | `1.1` | `-0.03em` | 收藏集详情页居中大标题、落地页标题 |
| **Heading Large** | `.cosmos-heading-lg` | `26px` (`1.625rem`) | `400` | `1.15` | `-0.02em` | 个人主页用户名 `h1`、新建收藏集大号输入框 |
| **Heading（区块标题）** | `.cosmos-heading` | **`20px` (`1.25rem`)** | **`400`** | **`1.15`** | **`-0.02em`** | **全站所有区块标题统一标准**：`Selected by Cosmos`、`Trending searches`、`Explore elements`、`You may also like`、搜索/商店主标题 |
| **Body Large / Body** | `--text-body` | `16px` (`1rem`) | `400` / `500` | `1.4`–`1.5` | `-0.02em` | Cluster 卡片标题（`500`）、Profile `@handle`（`400`） |
| **Body Medium（导航/按钮）** | `--text-body-medium` | `15px` (`0.9375rem`) | `500` / `600` | `22px` | `-0.01875em` | 顶部导航栏链接、折叠菜单触发器 `Explore v` |
| **Body Regular / Small** | `--text-body-small` | `14px` (`0.875rem`) | `400` / `500` | `1.4`–`1.43` | `-0.02em` | 分类标签（`500`）、Trending 词条（`400`）、Cluster 副标题（`400`）、菜单项与表单控件 |
| **Caption** | `--text-caption` | `12px` (`0.75rem`) | `400` / `500` | `1.17` | `-0.02em` | 辅助说明、元素计数、菜单副标题、弹窗提示 |
| **Numerical** | `--text-numerical` | `10px` (`0.625rem`) | `500` | `1.15` | `-0.01em` | 微型角标、计数器 |

### 2.3 页面标题使用规范（防不一致清单）
- **Explore 页**：`Selected by Cosmos`、`Trending searches`、`Explore elements`（及具体分类名）统一使用 `.cosmos-heading`（`20px / 400 / text-primary`）。
- **For You 页（`/`）**：顶部导航下方直接呈现瀑布流（或新手引导横幅 + 瀑布流），**不添加多余的 `For You` 页面小标题**。
- **Shop / Search 页**：左侧主标题统一使用 `.cosmos-heading`（`20px / 400 / text-primary`）。
- **Element Detail 下方推荐**：`You may also like` 统一使用 `.cosmos-heading`（`20px / 400 / text-primary`）。
- **Profile 页**：用户名称 `h1` 为 `.cosmos-heading-lg`（`26px / 400`），`@handle` 为 `16px / 400 / text-tertiary`。

---

## 3. 色彩与明暗主题规范（Color & Theme Tokens）

Cosmos 采用**暖灰中性色体系（Warm Gray）**，而非冷灰（Slate/Cool Gray）。

| 语义用途 | CSS 变量 | 亮色模式（Light） | 暗色模式（Dark） |
| :--- | :--- | :--- | :--- |
| **主画布背景** | `--bg-primary` | `#ffffff` | `#141414`（当前 `#0b0b0b`） |
| **浅浮层 / 纸感表面** | `--bg-search-popover` | `#f7f5f3` / `#f7f7f6` | `#161616` / `#212020` |
| **二级容器 / 胶囊底色** | `--bg-elevation` | `#f2f1f0` / `#f5f5f4` | `#1a1a1a` / `#323131` |
| **悬停态底色** | `--bg-elevation-hover` | `#ececea` | `#262626` |
| **弹窗 / 浮层底色** | `--bg-popover` | `#ffffff` | `#171717` |
| **主文字** | `--text-primary` | `#0d0d0d` / `#111111` | `#f5f5f5` / `#ffffff` |
| **次文字** | `--text-secondary` | `#6e6a69` / `#555555` | `#aeabab` / `#c7c7c7` |
| **弱文字 / 占位符** | `--text-tertiary` | `#9a9796` / `#737373` | `#918f8f` / `#8f8f8f` |
| **主描边（极细）** | `--border-primary` | `rgba(13, 13, 13, 0.10)` | `rgba(255, 255, 255, 0.11)` |
| **强调描边** | `--border-strong` | `rgba(13, 13, 13, 0.20)` | `rgba(255, 255, 255, 0.22)` |
| **主按钮（反色胶囊）** | `--btn-primary-bg` / `-text` | `#0d0d0d` / `#ffffff` | `#f5f5f5` / `#0b0b0b` |
| **卡片悬停遮罩** | `--scrim-bg` | `rgba(0, 0, 0, 0.28)` | `rgba(0, 0, 0, 0.42)` |

---

## 4. 空间、圆角与阴影体系（Layout, Radius & Elevation）

### 4.1 布局骨架
- **基础网格步进**：`4px`（`0.25rem`）
- **顶部导航栏（TopNav）**：`position: sticky; top: 0`，固定高度 **`92px`**，纯色不透明背景（**无毛玻璃、无滚动收缩、无底部阴影**）。
- **页面水平边距**：桌面端 `24px`–`32px`（`px-6` / `md:px-8`）。
- **瀑布流间距**：列间距与行间距遵循网格密度切换（`sm` / `md` / `lg`）。

### 4.2 圆角阶梯（Border Radius）
- **瀑布流图片卡片**：`rounded-[14px]`（官网 `rounded-element` 为极克制微圆角或柔和圆角，全站卡片保持统一）。
- **Cluster 3 联拼图卡片**：`rounded-2xl`（`16px`），尺寸 `340×141px`（桌面 `365×151px`），三图间距 `2px`。
- **Popovers / 下拉菜单**：`rounded-[20px]`–`rounded-[24px]`（`p-1.5` 或 `p-2`），内部选项 `rounded-xl` 或 `rounded-2xl`。
- **Modals（模态框）**：`rounded-3xl`（`24px`–`28px`），**滚动区域必须置于圆角容器内层**，防止 Windows 原生滚动条裁切圆角。
- **胶囊按钮 / 搜索框 / 标签 / 开关**：统一 `rounded-full`。

### 4.3 阴影阶梯（Shadows）
- **轻阴影（Trending 词条）**：`0 1px 8px rgba(0, 0, 0, 0.05)`
- **中阴影（Cluster 卡片）**：`0 4px 16px rgba(0, 0, 0, 0.06)`
- **浮层阴影（Popover / Dropdown）**：`0 18px 44px rgba(0, 0, 0, 0.15)`（暗色 `0.55`）
- **模态阴影（Modal）**：`0 24px 64px rgba(0, 0, 0, 0.22)`（暗色 `0.65`）

### 4.4 层级规范（Z-Index）
`base: 0` → `elevated: 10` → `detail-view: 30` → `sticky-topnav: 40` → `popover/dropdown: 50` → `toast: 60` → `modal: 80` → `nested-modal: 90` → `select-listbox: 100`

---

## 5. 动效与交互细节规范（Motion & Interaction Standards）

| 交互场景 | 缓动曲线与时长 | 关键规则 |
| :--- | :--- | :--- |
| **品牌 Logo 悬停** | `800ms cubic-bezier(0.66, 0, 0, 1)` | 6 点顺时针单次滑向下一顶点（`hoverOnce`） |
| **全局搜索框展开** | `500ms cubic-bezier(0.22, 1, 0.36, 1)` | `456px → 600px`，页面加暗遮罩，隐藏左右导航；`Escape` 收起 |
| **Save / Saved 逐字形变** | `400ms cubic-bezier(0.19, 1, 0.22, 1)` | 英文态 `[torph-root]` 逐字形变；中文态平滑切换「收藏 / 已收藏」 |
| **Cluster 卡片内图缩放** | `720ms cubic-bezier(0.22, 1, 0.36, 1)` | 必须同时过渡 `transform` 与 `scale`（兼容 Tailwind v4 独立 `scale` 属性） |
| **Trending 跑马灯** | `55s / 68s linear infinite` | 悬停在任意词条上**仅该行立即暂停**（高优先级 CSS 覆盖），移出恢复 |
| **详情页路由（`/e/:id`）** | 遮罩覆盖 + 保留底层 DOM | 关闭或后退时 100% 恢复原列表滚动位置；`Escape` 仅关子弹窗，**不退出详情页** |
| **全局指针规范** | `@layer base` 统一设置 | 所有非禁用 `button`、`[role="button"]`、`a[href]`、`select` 必须为 `cursor: pointer` |
| **表单下拉框** | 严禁裸用原生 `<select>` | 统一使用 `CosmosSelect` 自定义圆角毛玻璃下拉组件 |

---

## 6. 空状态与多语言规范（Empty States & Localization）

1. **视觉画布式空状态（Empty Stage）**：
   - Profile 的空元素 / 空收藏集不采用干瘪的图标+文字卡片，而是使用**全宽圆角浅色画布**，四周错落排布 6–8 张带景深层次（清晰前景 + `blur-[2.5px]`~`blur-[3.5px]` 远景）的摄影图，中央居中呈现标题、简短说明与主按钮。
2. **中英双语（`en` / `zh-CN`）**：
   - 所有新增 UI 文本必须通过 [i18n.tsx](file:///e:/onlyone/cosmos/src/lib/i18n.tsx) 的 `t()` / `tCategory()` 输出，禁止在组件内硬编码不可翻译文案。
   - 保持中文文案简洁克制，符合视觉设计工具语境（如「收藏集」「元素」「以图搜图」「按色系」）。

---

## 7. 新组件开发自检清单（PR / Dev Checklist）

- [ ] 区块标题是否使用了统一的 `.cosmos-heading`（`20px / 400 / -0.02em`）？
- [ ] 明色模式与暗色模式（`data-theme="dark"`）是否均使用语义 CSS 变量、无写死 `#fff` / `#000`？
- [ ] 所有可点击元素悬停是否为手型指针？
- [ ] 是否避免了原生 `<select>`，改用 `CosmosSelect`？
- [ ] 所有用户可见文案是否已同时录入 `en` 和 `zh-CN` 词典？
- [ ] 圆角弹窗内部若可滚动，滚动容器是否放在圆角 `overflow-hidden` 容器之内？
