# VueShop —— 基于 Vue3 的在线商城前端

《综合课程设计I》课程项目。纯前端单页应用，商品数据来自 [DummyJSON](https://dummyjson.com/docs/products) 模拟接口，不包含后端。

> 价格为 DummyJSON 返回的模拟数值，页面统一以 ¥ 显示；"提交订单"调用的是 DummyJSON 的模拟写入接口，不涉及真实支付。

## 功能

| 页面 | 路由 | 主要功能 |
| --- | --- | --- |
| 首页 | `/` | 横幅、分类标签筛选、商品卡片网格（库存紧张提示）、加载更多 |
| 全部商品 | `/products` | 分页（页码 + 跳转）、按价格 / 评分排序、价格区间筛选 |
| 分类浏览 | `/category/:slug` | 24 个分类切换、排序、价格区间筛选 |
| 搜索结果 | `/search?q=` | 关键词搜索、结果按分类统计与筛选、排序、价格筛选、已选条件标签、无结果提示 |
| 商品详情 | `/product/:id` | 图片切换、描述、评分、库存、数量选择（不超过库存）、加入购物车、收藏、评价、同类推荐、最近浏览 |
| 购物车 | `/cart` | 修改数量、删除（减到 0 二次确认）、清空、合计金额、LocalStorage 持久化、最近浏览 |
| 收藏夹 | `/favorites` | 收藏列表、全部加入购物车、LocalStorage 持久化 |
| 确认订单 | `/checkout` | 订单摘要、收货信息表单校验、模拟提交（`POST /carts/add`）、订单号 |
| 404 | 其他路径 | 页面不存在提示 |

通用交互：顶栏搜索（回车 / 点击搜索，300ms 防抖联想，空输入时显示搜索历史和热门搜索）、加载骨架屏、无结果空状态、请求失败错误卡片（含重试按钮）、加入购物车提示与角标跳动、离线降级提示。

体验细节：
- **商品中文名**：DummyJSON 的商品标题是英文，项目在 `src/utils/productNames.js` 中按商品 id 维护了 194 件商品的中文名（本地数据，不是接口返回的）。接口数据在 `api/product.js` 中统一换成中文名，英文原名保留在 `titleEn` 字段，详情页标题下方和卡片悬停提示中可以看到；未收录的商品显示英文原名。商品描述和评价保留接口返回的英文。
- **中英文搜索**：英文关键词调用 `GET /products/search`；中文关键词（DummyJSON 不支持）改为取全部商品后在客户端按中文名和中文分类名匹配，例如"手机"会找到智能手机和手机配件。
- **页面过渡**：支持 View Transitions API 的浏览器（Chrome / Edge 111+）中，点击商品卡片时小图平滑放大成详情大图，返回时反向收回；不支持的浏览器自动退回为淡入淡出。
- **预览数据**：从卡片进入详情页时，先用卡片上的标题、价格、缩略图渲染，完整详情返回后再补全。
- **动态背景**：首页横幅里的彩色光斑缓慢漂移并叠加颗粒质感；全站页面顶部有极淡的蓝紫柔光和渐隐点阵；鼠标在商品区移动时，卡片边框沿鼠标位置发光。动画只改变 `transform` / `opacity`，系统开启"减少动态效果"时自动静止。
- **列表缓存**：首页、全部商品、分类、搜索结果页使用 `<KeepAlive>` 缓存，从详情页返回时保留加载进度、筛选条件和滚动位置。

## 技术栈

Node.js 24 LTS · Vite 8 · Vue 3.5（Composition API，`<script setup>`）· Vue Router 5 · Pinia 4 · Axios · Element Plus（仅用 Message / MessageBox）· Vitest · Playwright · ESLint + Prettier

## 快速开始

```bash
npm install          # 安装依赖
npm run dev          # 启动开发服务器 http://localhost:5173
npm run build        # 生产构建，输出到 dist/
npm run preview      # 本地预览构建结果 http://localhost:4173/vueshop/
```

## 测试

```bash
npm test             # Vitest 单元测试（购物车 / 收藏 / 历史 Store、分页逻辑、本地模拟接口、工具函数）
npm run test:e2e     # Playwright 端到端测试（自动启动 dev 服务器，使用本机 Chrome）
npm run lint         # ESLint 代码检查
```

## 离线模式（演示保底）

所有请求都经过 `src/api/request.js` 的 Axios 拦截器，数据源有三种模式：

| 模式 | 行为 | 切换方式 |
| --- | --- | --- |
| `auto`（默认） | 在线优先；断网、超时（8 秒）或服务器 5xx 时自动改用本地数据，左下角提示"当前为离线演示数据" | 默认 |
| `online` | 只用在线接口，失败时显示错误卡片和"重试"按钮 | 页面底部"数据源"下拉框 |
| `offline` | 完全不访问网络，所有数据来自 `src/mock/*.json` | `npm run dev:offline`，或页面底部"数据源"下拉框 |

- 环境变量：`.env` 中的 `VITE_DATA_MODE=auto|online|offline`、`VITE_REQUEST_TIMEOUT=8000`、`VITE_API_BASE_URL`。
- `npm run dev:offline` 会加载 `.env.offline`，此时页面底部的开关被锁定。
- 本地数据由 `npm run mock:fetch` 从 DummyJSON 抓取（194 件商品 + 24 个分类），`src/api/mockServer.js` 按 DummyJSON 的规则在本地模拟分页、搜索、排序、分类、详情和 `POST /carts/add`。
- 图片镜像：`npm run mock:images` 把全部缩略图和每件商品前 2 张详情图（共 504 张，19.5 MB）下载到 `public/mock-images/`（目录结构与 CDN 相同），并生成镜像清单 `public/mock-images/manifest.json`。`src/utils/image.js` 按清单决定图片地址：清单里有的图片在任何模式下都用本站地址 `BASE_URL + mock-images/...`（国内首屏不用等 CDN）；清单里没有的（详情页第 3 张以后）用 CDN，失败后改用同一商品的本站缩略图；离线或降级时不访问 CDN。全部失败才显示"图片暂不可用"。接口数据仍来自 DummyJSON。
- 页面上只显示"当前为离线演示数据"，接口和文件路径等技术细节用 `console.info` 输出到浏览器控制台。

## 目录结构

```
src/
  api/          request.js（Axios 实例、拦截器、离线降级）、product.js、cart.js、mockServer.js
  stores/       cart.js、favorites.js、history.js（最近浏览 / 搜索历史）、app.js（Pinia）
  composables/  useAsync.js、useProducts.js、useCategories.js、usePriceFilter.js、useSpotlight.js（鼠标聚光）、
                useViewRoute.js（KeepAlive 页面的路由快照）、useProductHero.js（预览数据与过渡）
  components/   AppHeader、SearchBox、CategoryTabs、ProductCard、ProductGrid、Pagination、
                QuantityStepper、Skeleton、EmptyState、ErrorState、Breadcrumb、FilterBar …
  views/        HomeView、ProductListView、CategoryView、SearchView、ProductDetailView、
                CartView、FavoritesView、CheckoutView、NotFoundView
  router/       index.js（Hash 模式、懒加载、标题、滚动行为、结算页守卫）、viewTransition.js
  utils/        format.js、categoryMap.js、storage.js、sort.js、validate.js、debounce.js、feedback.js
  styles/       variables.css（CSS 变量）、base.css
  mock/         products.json、categories.json（离线数据）
tests/
  unit/         Vitest 单元测试
  e2e/          Playwright 端到端测试
```

## 部署到 GitHub Pages

1. 仓库名为 `vueshop`（`vite.config.js` 中 `base: '/vueshop/'` 与之对应）。
2. 推送到 `main` 分支后，`.github/workflows/deploy.yml` 自动执行：安装依赖 → 单元测试 → 构建 → 发布。
3. 首次部署前在仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。
4. 访问地址：`https://<GitHub 用户名>.github.io/vueshop/`

路由使用 Hash 模式（`/#/product/1`），GitHub Pages 上刷新任何页面都不会 404。

## 接口

| 接口 | 用途 |
| --- | --- |
| `GET /products?limit=12&skip=0` | 商品分页列表（支持 `sortBy` / `order` / `select`） |
| `GET /products/search?q=phone` | 关键词搜索 |
| `GET /products/categories` | 分类列表，返回 `[{ slug, name, url }]` |
| `GET /products/category/{slug}` | 按分类获取商品 |
| `GET /products/{id}` | 商品详情 |
| `POST /carts/add` | 模拟提交订单（DummyJSON 不会真正保存） |
