# 巡礼帖 · JUNREI ATLAS

> 把故事里的日本，走成自己的地图。

一个面向动漫爱好者的日本圣地巡礼地图。当前收录 **《龙族Ⅲ：黑月之潮》**、**《名侦探柯南》** 与 **《你的名字。》** 三部作品的日本取景地：合计 **104 段故事、100 个地点、27 个都道府县**。地图按“全日本、无左侧栏”的全宽方式呈现，100 个地点各自显示为一枚图钉，点击图钉即可在右侧打开详情。

这不是通用地图套壳：47 个都道府县的边界、字体、图标与全部地点数据都随站点本地打包；高倍率下再按需叠加国土地理院的淡色街道 / 地形瓦片，不需要 API Key。

![桌面端全宽地图](docs/preview-desktop.png)

## 当前版本

- **《龙族Ⅲ：黑月之潮》**：45 个地点，横跨 14 个都道府县；从东京塔的雨夜到爱媛梅津寺的落日。
- **《名侦探柯南》**：40 个地点（37 个新地点 + 3 个复用地点），覆盖 18 个都道府县；以剧场版、修学旅行篇与动画原创旅行篇为主。
- **《你的名字。》**：19 个地点（18 个新增 + 复用名古屋站），覆盖东京都、岐阜县、长野县、秋田县、爱知县；从四谷须贺神社、飞驒古川与诹访湖的现实取景，到原型候选前田南站与虚构的糸守町。
- **四处共享地点**：东京塔、东京晴空塔、涩谷十字路口（《龙族》×《柯南》），名古屋站（《柯南》×《你的名字。》）。多部作品同时选中时，这些地点仍只有一枚图钉，详情里展示各作品的故事；只选一部，其他段自动隐去。
- **全宽地图，无左侧栏**：左侧的大标题、搜索框与地点列表已移除；地图占满工作区，作品筛选在右上角，详情从右侧滑出。
- **四种现实距离**：`实景可访`（76）、`原型联想`（12）、`虚构设定`（10）、`已不复在`（2）。合计 100 个唯一地点。
- **离线回退**：低倍率的矢量底图、行政区边界与标注全部随站点打包；放大到街道尺度后，联网时按需加载国土地理院淡色地图瓦片，网络不可用或瓦片加载失败时自动回退到本地矢量底图与全部图钉。安装 PWA 后，已缓存的页面外壳、字体、边界与访问过的详情插画可在断网时打开。除街道瓦片、Google 地图外链与「关于」里的来源链接外，不请求第三方服务。

![手机端全宽地图](docs/preview-mobile.png)

## 功能

- **全日本互动地图**：47 都道府县的真实行政边界（本州、北海道、四国、九州为主图，冲绳为附图）；滚轮 / 双指缩放、拖拽平移、按钮缩放、一键回到全日本。
- **自由多选作品筛选**：右上角「筛选作品」可任意勾选、全选或清空。地图、图例、HUD 统计与已打开的详情会一起变化；全部取消会显示空地图，不擅自替用户选回来。
- **作品颜色**：单选时，图钉与图例使用该作品主色（《龙族》朱红，《柯南》深蓝）；多选时，单作品地点保持各自主色，共享地点按作品数量等分成色格：实景点用扇形色块，原型点用彩色圆弧，不再把两种颜色混在一起。
- **全部图钉直接显示**：不再使用绿色聚合圆点；全国视图下 100 个地点各占一枚图钉，放大后只为当前视口附近的图钉建模并绘制。选中的图钉会高亮并显示名称，放大到城市尺度后会自动展开互不碰撞的地点名。
- **分级地图细节**：全日本视图显示八大区域；放大到 2.35× 显示 47 个都道府县名；4.5× 起按层级显示 58 个城市与旅行地标；6.5× 起叠加上千个市区町村边界，10.5× 起显示互不碰撞的市区町村名；8.5× 起自动显示地点名，并按需叠加国土地理院淡色街道底图（道路、铁路、建筑轮廓、地形与日文注记）；最高可放大到 256×。
- **右侧详情抽屉**：点击图钉 → 详情从右侧滑出，地图把选中地点移到左侧可见区域中心；手机端详情改为整屏覆盖。详情里提供「想去 / 已去过」标记与「Google 地图」外链；关闭详情后清除选中并回到地图。
- **地点详情**：作品与具体场景、出处章节 / 集数、人物、情节概述、`书里 × 现实` 辨析、怎么去与小贴士。共享地点有独立的两套作品介绍与现实辨析。
- **AI 场景插画**：100 个地点详情各配一张 1024×640 的水彩 / 水粉风旅行插画，由 `gpt-image-2.6-flare` 按地点特征生成；图片明确标注「AI 生成场景插画（非实景照片）」，不是真实照片，也不是建筑或地形的精确参考。图片加载失败时回退到原有占位画面。每个作品场景仍保留独立的 `image` 字段。
- **可分享的地址**：作品筛选、当前地点会写入 URL 查询参数；可一键复制地点链接。浏览器前进 / 后退能恢复筛选与地点。
- **探索与搜索**：顶栏「探索」打开「找地点 / 我的清单 / 巡礼路线」面板。可按地点名、日文名、都道府县、作品、章节、人物或剧情关键词搜索；「实景可访 / 原型联想 / 虚构设定 / 已不复在」分类筛选同步作用于地图并写入 `?kind=`；搜索范围跟随当前作品筛选。
- **我的巡礼清单**：在任意地点详情标记「想去」或「已去过」，清单保存在浏览器 `localStorage`（键 `junrei-atlas:journey:v1`），刷新后仍在；面板统计进度、切换状态、移除条目或打开地点。
- **附近地点**：在探索面板主动点击「按距离排序」才请求定位权限；用 Haversine 直线距离从近到远排序并显示距离，位置只在本机计算、不上传。
- **巡礼路线**：从「想去 / 已去过 / 全部标记」生成一日或两日路线；按地区从北到南、同地区最近邻排序，两日路线从中间切分。每一天可打开 Google 地图路线链接；超过 10 站会自动分段，直线距离只用于排序参考。
- **打印 / PDF 巡礼清单**：在「我的清单」点「打印 / 存为 PDF」，浏览器打印时只输出 A4 双列手账页，包含每处 AI 插画、名称、地区、作品、状态勾选框与 AI 非实景说明。
- **PWA 离线**：提供 manifest、192 / 512 图标与 Service Worker。首次在线打开会预缓存页面外壳、字体、已加载的脚本样式和行政边界数据；访问过的插画按需进入运行时缓存，离线也能打开地图与已访问过的地点详情。可从浏览器「安装应用 / 添加到主屏幕」以独立窗口运行；高倍率 GSI 街道瓦片仍需联网。
- **键盘与无障碍**：图钉可聚焦并用 Enter / 空格操作；作品筛选、「关于」与探索面板支持 Esc、焦点归还与焦点陷阱；标记按钮使用 `aria-pressed`；支持 `prefers-reduced-motion`。
- **响应式**：从 320 宽的手机到 1920 宽的桌面都保持一屏全宽地图，无页面滚动条；详情抽屉在窄屏变为全屏；手机端品牌入口、关于、筛选、地图缩放、图例、详情工具和筛选批量操作等主要触控目标统一放大到至少 44×44 CSS px。

## 快速开始

环境：Node.js ≥ 22（开发时使用 Node 24）、npm。浏览器建议近两年的 Chrome / Edge / Safari / Firefox。

```bash
cd junrei-atlas
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # 静态构建 → dist/
npm run preview    # 预览构建产物 http://127.0.0.1:4173
npm run fonts:build # 可选：按 src 实际用字重新生成中文字体子集（需联网下载完整源字体）
npm run images:place # 可选：用本地 astrainy CLI 补齐缺失的地点原图（按张计费，已有则跳过）
```

常用校验：

```bash
npm test              # 26 个单元测试：文案筛选、AI 插画披露、标记持久化、距离 / 路线排序、Google 地图 URL 等
npm run typecheck
npm run validate      # 类型检查 + 单元测试 + 生产构建
```

浏览器端到端脚本需要先 `npm run preview`，并使用本机 Edge 或 Chrome：

```bash
npm run test:e2e       # 桌面 + 手机：原有地图回归 + 搜索 / 分类、标记持久化、附近排序、路线、打印样式、PWA 离线
npm run test:content   # 100 个地点 × 两种视口 = 200 次详情巡检
npm run test:viewport  # 9 个视口：一屏全宽、浮层不溢出、控件不互相遮盖
```

脚本会依次寻找 Windows Edge / Chrome、macOS 与 Linux 的 Chrome；也可以用 `EDGE_PATH` 指定浏览器可执行文件路径，用 `SITE_URL` 指定待测站点。本次验收记录见 [`docs/QA-REPORT.md`](docs/QA-REPORT.md)。

## 数据模型与地点去重

三张表通过 id 关联：

```text
works（作品）
  龙族 / 名侦探柯南
        │
        ▼
appearances（场景 / 出处）── locationId ──▶ locations（地点，经纬度只存一次）
《龙族》· 特别瞭望台上的刺杀                    东京塔（1 枚图钉，分格）
  《柯南》· 漆黑的追踪者：东京塔上的对决             ↑
                                                   └─ 同一 locationId
```

对应文件：

| 文件 | 作用 |
| --- | --- |
| [`src/data/types.ts`](src/data/types.ts) | `Work`、`Location`、`Appearance`、`ImageAsset` 等类型与分类文案 |
| [`src/data/works.ts`](src/data/works.ts) | 作品主表：`dragon-raja`、`conan` |
| [`src/data/locations.ts`](src/data/locations.ts) | 《龙族》的 45 个地点（也是共享地点的主记录） |
| [`src/data/conanLocations.ts`](src/data/conanLocations.ts) | 《柯南》新增的 37 个地点 |
| [`src/data/scenes/dragonRaja.ts`](src/data/scenes/dragonRaja.ts) | 《龙族》的 45 条场景 |
| [`src/data/scenes/conan.ts`](src/data/scenes/conan.ts) | 《柯南》的 40 条场景；其中 3 条复用已有 `locationId` |
| [`src/data/dataset.ts`](src/data/dataset.ts) | 汇总数据与两组作品的资料来源 |
| [`src/lib/catalog.ts`](src/lib/catalog.ts) | 校验、索引、作品筛选、全文搜索、去重逻辑 |

去重是数据结构与筛选的共同结果，而不是展示时把重复点藏起来：

1. `locations` / `conanLocations` 中 `id` 全局唯一，坐标只属于地点。`buildCatalog()` 拒绝重复地点 id、重复作品 id 与悬空引用。
2. 一个地点可以挂任意多条 `appearances`，用 `workId` 区分作品；`PlaceDetail` 只显示当前被选中作品下的场景，并按作品逐段排版。
3. 同时选中多部作品时，共享地点仍是 **一个 `PlaceView`、一枚图钉**；详情里展示各段“《作品》 · 场景”，共享提示会按实际段数显示。东京塔、东京晴空塔、涩谷十字路口（《龙族》×《柯南》）与名古屋站（《柯南》×《你的名字。》）都属于这种情况。
4. 只保留一部作品时，共享图钉仍在，但详情只展示那部作品的场景与 `realityCheck`（例如东京塔的龙族现实辨析不会出现在柯南段落里）。
5. 两部都取消后图钉与详情一起消失；重新勾选后恢复。
6. 单元测试用「甲、乙两部作品共用地点」的合成数据覆盖：单作品筛选、双作品合并、一份地点被同一部作品写多次、全部清空、重复 id、悬空引用；同时断言当前生产数据恰有 100 个唯一 id、100 组不重复坐标、104 条场景、4 个共享地点与 27 个都道府县。

## 添加一部新动漫 / 新作品

不需要改地图组件；按以下步骤接入，颜色、筛选、图钉与详情会自动生效。

**第一步：登记作品。** 在 [`src/data/works.ts`](src/data/works.ts) 的 `WORKS` 里追加：

```ts
{
  id: 'my-next-work',
  title: '下一部作品',
  originalTitle: '作品原名（可选）',
  subtitle: '第一季',
  creator: '作者',
  period: '2026',
  color: '#3d7a68',   // 该作品在图钉 / 图例中的主色
  tint: '#e0eee9',    // 筛选器与作品印记的浅色底
  mark: '下',          // 筛选器里的单字印记
  descriptor: '一句简短的介绍。',
}
```

**第二步：写它的场景。** 新建例如 `src/data/scenes/myNextWork.ts`：

```ts
import type { Appearance } from '../types';

export const MY_NEXT_WORK_APPEARANCES: Appearance[] = [
  {
    locationId: 'baishinji',          // ← 复用已有地点：不会新增图钉
    workId: 'my-next-work',
    sceneTitle: '黄昏的站台',
    synopsis: '这一段场景的原创概述……',
    chapters: ['第 3 话'],
    characters: ['主角'],
    realityCheck: '如有现实出入，写在这里；只属于这部作品的场景。',
  },
  {
    locationId: 'new-place',          // ← 新地点需要在地点文件中新增
    workId: 'my-next-work',
    sceneTitle: '新地点的故事',
    synopsis: '……',
    chapters: ['第 4 话'],
  },
];
```

如果新地点还不存在，在 `locations.ts` 或一部作品自己的地点文件里追加一条 `Location`，给它一个全局唯一的 `id`、正确的 `lat / lng`，并按实际情况选 `category`：

- `real`：现实存在且可去，图钉落在真实位置；
- `prototype`：现实街区 / 地标真实存在，但书里的具体设施或事件是虚构的；
- `fiction`：现实无对应地址，仅按文字描述放一个示意位置；
- `gone`：曾存在，或书中年代的模样已消失。

**第三步：加入汇总。** 在 [`src/data/dataset.ts`](src/data/dataset.ts) 导入新的地点数组与场景数组，拼进 `DATASET.locations` / `DATASET.appearances`。筛选器、地点计数、颜色与地图会自动生效。

最后运行 `npm test` 与 `npm run typecheck`。测试会检查场景引用的作品与地点是否存在、是否有孤立地点。当前生产数据中 100 组坐标互不重复；新增地点时先在 `locations*.ts` 里确认是否已有同一现实地点，优先复用 `locationId`。同一个现实建筑里确实需要两个独立点位时（例如车站与站前公园），也可以保留两个不同的 `locationId`。

## 图片与生图流程

详情头图使用 [`PhotoSlot`](src/components/PhotoSlot.tsx)。当前 100 个地点各有一张本地 WebP 图片，位于 `public/images/places/<locationId>.webp`，由 `src/data/placeImages.ts` 映射到地点数据。所有图片统一标注 `AI ILLUSTRATION · 场景插画` 与 `AI 生成场景插画（非实景照片）· gpt-image-2.6-flare`；`kind: 'illustration'` 触发这层披露。没有图片、`src` 为空或加载失败时，会显示带太阳、等高线、山影的原创占位画面，不会出现破图。

图片由工作区 `tools/astrainy-image.cjs` 调用 `gpt-image-2.6-flare` 生成（1536×1024 原图，按张计费），用 Pillow 居中裁成 16:10、缩至 1024×640 并压成 WebP。逐地点的提示词与统一画风在 [`scripts/place-image-prompts.mjs`](scripts/place-image-prompts.mjs)；批处理脚本 [`scripts/generate-place-images.mjs`](scripts/generate-place-images.mjs) 会跳过已有原图，支持 `--only id,id` 与断点续跑。已提交的成品不需要重新生成；重新生成前请确认模型费用。插画是艺术演绎：无法保证与真实建筑、陈设或地形完全一致，也不要将画面中的虚构元素当成实地导航依据。全站未使用未经授权的剧照、漫画或动画截图。

**替换或添加图片**：在对应地点或场景的 `image` 中填写：

```ts
image: {
  src: './images/baishinji.jpg',          // 建议把文件放在 public/images/ 下
  alt: '梅津寺站海边站台与濑户内海',
  credit: '摄影：你的名字',
  license: 'CC BY-SA 4.0',
  sourceUrl: 'https://commons.wikimedia.org/…',
  // kind: 'illustration',                 // AI 插画才需要；会显示 AI 标识与非实景说明
}
```

**作品专属场景图片**：在 `appearances` 的相应条目里加同样结构的 `image`。多部作品写同一地点时，各自可以有各自的场景图，而地点头图（现实风景）可以共用。

上线前请确保图片为你自己拍摄、已获授权或采用兼容的开放许可，并在 `credit / license / sourceUrl` 中保留署名。图片地址失效或文件加载失败时，详情头图会自动回退到占位画面，作品场景图则会隐藏该图位，不会留下破图。若用 AI 插画替换，请保留 `kind: 'illustration'` 与非实景披露，避免访客把插画误认为实拍。

## 交互与 URL

- `?works=dragon-raja`：只看《龙族》；`?works=conan`：只看《柯南》；多部作品用逗号分隔，如 `?works=dragon-raja,conan`。省略 `works` 表示全选，`works=none` 表示清空。
- `?place=baishinji`：打开「梅津寺站」详情；`?place=tokyotower&works=conan`：只看柯南并打开东京塔的柯南段故事。若地点不属于当前已选作品，会被忽略。
- `?kind=fiction`：地图只显示「虚构设定」类型；`kind` 取 `real`、`prototype`、`fiction`、`gone`，省略或 `all` 表示全部。与 `works`、`place` 可以同时使用，切回全部后恢复。
- 详情右上角的分享按钮会复制一个只带当前作品筛选与 `place` 的干净链接。每次主动切换筛选或打开 / 关闭地点都会新增一条浏览器历史记录；前进 / 后退可恢复筛选、地点详情与地图定位。首次载入和非法参数校正只替换当前记录，筛选导致详情自动收起时也只新增一条记录。
- 地图操作：滚轮、触控板双指或双指捏合缩放，按住拖动平移；「+」会围绕当前选中的图钉或离视口中心最近的图钉放大，最高 256×。图钉均可 Tab 聚焦、Enter / 空格激活，悬停、聚焦或选中时显示地点名；放大后可看到市区町村边界与名称。
- 桌面端点击图钉：图钉高亮、详情抽屉从右侧滑出，选中点移到抽屉左侧可见区的中心；点击「返回地图」关闭详情并重新居中。

## 目录结构

```text
junrei-atlas/
├─ public/
│  ├─ favicon.svg
│  ├─ japan-prefectures.geojson     # 47 都道府县高精度边界（约 1.7 MB）
│  └─ japan-municipalities.topojson # 1905 个市区町村边界（约 1.7 MB，按需加载）
├─ .github/workflows/deploy.yml      # push 到 main 后自动构建并发布 GitHub Pages
├─ src/
│  ├─ App.tsx                       # 全宽地图、URL、详情抽屉、分享与筛选状态
│  ├─ main.tsx / styles.css
│  ├─ components/
│  │  ├─ JapanMap.tsx               # D3 地图、分级标注、高倍率、作品配色
│  │  ├─ WorkFilter.tsx             # 作品多选浮层
│  │  ├─ PlaceDetail.tsx            # 详情抽屉内容
│  │  ├─ PhotoSlot.tsx              # 图片位 / 占位画面
│  │  ├─ AboutDialog.tsx            # 关于、数据口径、来源
│  │  └─ MarkerGlyph.tsx            # 图钉图例图标
│  ├─ data/
│  │  ├─ works.ts / types.ts / dataset.ts
│  │  ├─ locations.ts / conanLocations.ts
│  │  └─ scenes/dragonRaja.ts / scenes/conan.ts
│  └─ lib/
│     ├─ catalog.ts                 # 查询、筛选、去重与校验
│     ├─ geo.ts                     # 边界加载、绕向校正、标签锚点
│     ├─ format.ts                  # 坐标和外链
│     └─ useMediaQuery.ts
├─ scripts/
│  ├─ fetch-geodata.mjs             # 重新获取高精度都道府县边界
│  ├─ fetch-municipalities.mjs      # 重新获取市区町村 TopoJSON
│  ├─ e2e-check.mjs                 # 真实浏览器交互验收
│  ├─ content-check.mjs             # 全部地点详情巡检
│  └─ viewport-check.mjs            # 多视口全宽布局验收
├─ artifacts/                       # 验收脚本输出（已 gitignore，运行后生成）
├─ docs/                            # 预览图与验收报告
└─ dist/                            # npm run build 的静态产物
```

## 技术说明

- **技术栈**：React 19 + TypeScript + Vite 8；`d3-geo` 做投影与路径，`d3-zoom` 做缩放 / 平移，`d3-transition` 做飞行动画，`topojson-client` 解码市区町村边界；`lucide-react` 图标；字体使用按界面实际用字裁剪的 Noto Serif SC / Noto Sans SC 可变字体，加 Cormorant Garamond 的 latin 子集（本地 woff2，SIL OFL）。
- **地图底图**：大范围由自绘矢量行政边界构成，高倍率再叠加国土地理院淡色地图瓦片。47 个都道府县来自 Maderaojen Geodata Catalog 的 N03 2026-08-04.1 高精度版（约 8 万个顶点，文件约 1.7 MB）；主图过滤远洋离岛避免把日本缩小，冲绳县单独用附图呈现。放大到 6.5× 后再按需加载约 1.7 MB 的市区町村 TopoJSON，只为当前视口内的边界生成 SVG 路径，并缓存已生成的路径与标注点。8.5× 起在缩放停稳约 180ms 后按当前分辨率请求 GSI `pale` 瓦片（单次最多 180 张，按瓦片层级缓存），叠加道路、铁路、建筑轮廓、地形与日文注记；`<image>` 与本地矢量层处于同一个 D3 投影，瓦片失败时自动隐藏并保留本地底图。
- **绕向校正**：公共 GeoJSON 按 RFC 7946 的外环绕向与 d3-geo 的球面面积判断相反，[`src/lib/geo.ts`](src/lib/geo.ts) 会在加载时按 `geoArea > 2π` 检测并反转环的绕向；`fitExtent` 使用四角 `MultiPoint`，避免参照多边形被 d3 误判成地球另一侧。代码里保留了说明。
- **图钉与缩放**：全国视图下 100 个地点各有自己的 `.map-marker`，选中图钉最后绘制、浮在密集点之上。为提高高倍率流畅度，只挂载视口外扩 28px 内的图钉、都道府县路径与市区町村路径；缩小后离开屏幕的图钉会自动回来，HUD 上的地点总数仍始终为筛选后的总数。缩放范围 1×–256×；没有选中地点时，缩放按钮以离视口中心最近的图钉为锚点，避免连续放大漂向日本海空海面。每个地点仍保留自己的 `focusZoom`，点击后进入城市尺度的详情视野。
- **缩放性能**：D3 的 `zoom` 事件用 `requestAnimationFrame` 合并成每帧最多一次 React 渲染；高倍率下只绘制当前视口附近的图钉、县界与市町村界。4× 起关闭都道府县组的大范围 `drop-shadow`（它在高倍率下会生成巨大的离屏滤镜区域），6.5× 起不再绘制经纬网。实测见 QA 报告的「缩放性能复验」。
- **分级标注**：1×–2.35× 显示北海道、东北、关东、中部、近畿、中国、四国、九州八个区域名；2.35× 起显示都道府县名，8.5× 后让位给城市名；4.5× 起按 `minZoom` 分层显示 58 个城市与旅行地标；10.5× 起从 1905 个市区町村中挑选当前视野内面积较大、互不碰撞的名称（如金沢市、白山市、野々市市），并按屏幕边界框做碰撞避让；8.5× 起为不重叠的图钉自动展开名称。重叠的图钉仍可通过悬停、键盘聚焦或选中查看；同名县市只显示一次，城市标注绘制在图钉上层。
- **作品配色**：标记根据当前可见场景的作品颜色取色：单作品用自身主色；共享点按作品均分色格，实景点绘制扇形色块，原型点绘制等长彩色圆弧并留白分隔。只保留一部作品时，共享点恢复为该作品的纯色，图例也切到该作品的主色。
- **抽屉定位**：桌面端详情抽屉固定宽 468px，打开时地图中心点向左偏移 234px；缩放与平移边界仍由 D3 的 `translateExtent` 约束。手机端抽屉 `position: fixed; inset: 0`，关闭后清除选中并回到地图。
- **图片**：由 CSS `aspect-ratio` 与 `object-fit: cover` 控制，横向或竖向头图都会裁切得整齐。
- **无后端**：全部状态在浏览器内；刷新后可以通过 URL 恢复作品筛选与当前地点。

## 部署到 GitHub Pages

仓库已包含 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)。流程是：**push 到 `main` → GitHub Actions 安装依赖并执行 `npm run build` → 把 `dist/` 作为 Pages 站点发布**。不需要把 `node_modules/` 或 `dist/` 提交上仓库；`.gitignore` 已忽略它们和 `artifacts/`。

### 首次上线

1. 在 GitHub 新建一个仓库，例如 `junrei-atlas`。免费账户的 GitHub Pages 需要仓库为 **Public**；不要勾选初始化 README / .gitignore，避免首次推送冲突。
2. 在本机终端进入本项目目录（是 `junrei-atlas` 文件夹，不是它的上一层），把项目推上去：

   ```bash
   cd junrei-atlas
   git init -b main
   git add .
   git commit -m "feat: 巡礼帖 龙族 × 名侦探柯南"
   git remote add origin https://github.com/<你的 GitHub 用户名>/junrei-atlas.git
   git push -u origin main
   ```

   如果这台机器还没有配置过 Git 提交身份，先执行一次：
   `git config --global user.name "你的名字"` 和 `git config --global user.email "你的邮箱"`。
   如果使用 SSH，也可以把 remote 换成 `git@github.com:<用户名>/junrei-atlas.git`。

3. 打开仓库的 **Actions** 标签，确认 `Deploy to GitHub Pages` 工作流正在运行或已成功。工作流会尝试自动启用 Pages；如果首次运行停在 `Configure Pages` 步骤并提示 Pages 未启用，请打开 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**，然后回到 Actions 页面点 **Re-run jobs**。首次部署通常需要 1–2 分钟。
5. 部署成功后，在 **Settings → Pages** 或 Actions 的部署记录里可以看到站点地址，通常是：

   ```text
   https://<你的 GitHub 用户名>.github.io/<仓库名>/
   ```

   例如仓库叫 `junrei-atlas`、用户名是 `alice`，地址就是 `https://alice.github.io/junrei-atlas/`。地址末尾建议保留 `/`。

> 本机的 `http://127.0.0.1:4173/` 只是本地预览，别人访问不到；GitHub Pages 才是公开地址。

### 以后更新

修改代码或数据后，在 `junrei-atlas` 目录里运行：

```bash
git add .
git commit -m "update: 更新巡礼地点或页面"
git push
```

推送后 Actions 会自动重新构建并发布，不需要手动上传 `dist/`。

### 命令行可选做法（GitHub CLI）

如果已经安装 [GitHub CLI](https://cli.github.com/) 并完成 `gh auth login`，上面第 1–2 步可以换成：

```bash
cd junrei-atlas
git init -b main
git add .
git commit -m "feat: 巡礼帖 龙族 × 名侦探柯南"
gh repo create junrei-atlas --public --source=. --remote=origin --push
```

随后在 Actions 页面确认部署；若 Pages 未自动启用，在 **Settings → Pages → Source** 选择 **GitHub Actions** 后重新运行工作流。本项目没有附带登录凭据，需要你用自己的 GitHub 账号授权首次推送。

### 常见问题

- **打开 Pages 地址显示 404 / 首次运行停在 `Configure Pages`**：确认仓库是 Public；到 **Settings → Pages → Build and deployment → Source** 选择 `GitHub Actions`，再在 Actions 页面点 **Re-run jobs**。确认部署任务已经变绿，刚部署完等 1–2 分钟再刷新。本项目的地址带仓库子路径（`/<仓库名>/`），使用自定义域名时请在 Pages 设置里重新确认域名与 DNS。
- **Actions 里没有运行部署**：确认默认分支叫 `main`（工作流只监听 `main`，重命名分支后请同步改 `.github/workflows/deploy.yml` 里的 `branches`）；确认仓库没有在 Settings → Actions 中禁用工作流。
- **样式 / 地图没加载出来**：本项目 `vite.config.ts` 的 `base` 是 `'./'`，字体、脚本与 `japan-prefectures.geojson` 都走相对路径，天然支持 `用户名.github.io/仓库名/`；不要把 `base` 改回 `'/'`。
- **是否需要提交 `dist/`**：不需要。`dist/` 在 `.gitignore` 里，由 GitHub Actions 每次构建；本地 `npm run preview` 用的仍是本地构建产物。
- **想绑定自己的域名**：部署成功后在 Settings → Pages 的 Custom domain 里填写并保存 DNS 记录即可；本项目使用相对路径，不需要改代码。
- **私有仓库能部署吗**：免费 GitHub 账户对私有仓库的 Pages 有限制，建议使用 Public 仓库；私有部署需账户套餐支持。
- **仓库改名了怎么办**：不需要改代码，因为资源路径是相对的；站点地址会变成 `https://<用户名>.github.io/<新仓库名>/`。

## 数据口径与限制

- **《龙族》**：覆盖《龙族Ⅲ：黑月之潮》日本篇的 45 个地点（14 个都道府县）。未加入“书外顺路”的纯旅游点。
- **《柯南》**：所选的是有明确现实对应、且能核对到具体剧场版 / TV 集数的 40 个代表地点（18 个都道府县）。这不是《名侦探柯南》全部日本取景地的穷举：米花町等虚构日常舞台没有收录；“东京塔”“晴空塔”等以虚构名称 / 原型形式出现的场景在详情里有说明。青山刚昌故乡馆是作品外的作者纪念馆，已明确标注为非剧情场景。志摩西班牙村是“热带乐园”的原型，归入 `prototype`。
- **分类统计**：实景可访 76、原型联想 12、虚构设定 10、已不复在 2，共 100 个唯一地点。按单部作品筛选时，会包含共享地点在该作品视角下的分类。
- **书里 × 现实**：
  - `real` / `prototype` / `gone` 尽量给出可用于 Google 地图检索的关键词；`prototype` 的检索词指向真实街区 / 地标 / 原型园区，点击前请读详情里的说明。
  - `fiction` 的坐标只是按原文描述放的示意点，不代表现实地址（《龙族》的红井、源氏重工、蛇岐八家神社、千鹤町、极乐馆、鹿取镇、观海木屋等）；这些地点不提供外部导航。
  - `realityCheck` 写在 `Appearance` 上，只属于具体作品场景，共享地点不会把《龙族》的辨析混到《柯南》里。
- **资料时效**：整理截至 2026 年 12 月。营业时间、票价、列车时刻、火山口与自卫队设施开放状态均可能变化；所有出行信息以官方最新公告为准。本站不提供实时导航或购票。
- **非官方**：本站是非官方粉丝项目，与《龙族》《名侦探柯南》《你的名字。》的任何版权方、出版方、动画制作方无关。

## 主要资料来源

### 《龙族》

- 江南《龙族Ⅲ：黑月之潮》上、中、下三册（情节、章节名与角色）。
- 江南：[《龙族旅游地图——日本篇》](https://m.sohu.com/a/136619459_661700/)（2017-04-26，搜狐）确认了 Chateau Joël Robuchon、海萤人工岛、G-Cans、明治神宫、歌舞伎座等现实关联。
- 社区考据项目：[eoncyrus-lab/longzu-map](https://github.com/eoncyrus-lab/longzu-map)。本站参考其逐章核对表与「书里 × 现实」辨析，并重新整理、重写文案与设计实现；该项目的实景照片、路线与仿写文案没有复制到本站。

### 《名侦探柯南》

- 青山刚昌《名侦探柯南》原作漫画、读卖电视台 / TMS 的 TV 动画与东宝发行的剧场版。场景按 TV 集数或剧场版标题整理，情节为原创概述；集数与译名可能因版本不同。
- [读卖电视台《名侦探柯南》官方作品页](https://www.ytv.co.jp/conan/)。
- にじめん：[《アニメ『名探偵コナン』に登場した全国の観光地まとめ》](https://nijimen.kusuguru.co.jp/topics/429461)（2025-08-20 更新），用于核对 TV 旅行篇 / 修学旅行篇与剧场版中的地点、集数。
- Anime!Anime!：[《劇場版『名探偵コナン』聖地巡礼スポットまとめ》](https://www.animatetimes.com/news/details.php?id=1753835695)（2025-08-02），用于核对剧场版取景地、原型说明与交通入口。
- 一般社团法人长野县观光机构：[《圣地巡礼～跟随柯南足迹走访长野县》](https://www.go-nagano.net/zh-hans/trip-idea/conan)，用于核对 M28 的野边山、长野站、长野县厅 / 县警本部等地点。
- 其他地点分别对照各设施 / 自治体公开信息核对，例如国立天文台野边山宇宙电波观测所、豪斯登堡、五棱郭、金泽市观光信息等；所有剧情陈述以原作为准。

### 《你的名字。》

- 新海诚执导、东宝发行的动画电影《你的名字。》（2016）；角色、剧情与场景理解为电影内容概述，非逐句引用。
- [Screen Pilgrimage《你的名字。》条目](https://screenpilgrimage.com/zh-Hans/title/your-name/)：用于核对须贺神社、四谷站、南元町天桥、国立新美术馆、飞驒古川站、飞驒市图书馆、气多若宫神社、诹访湖、立石公园等地点及参访提示。
- 维基百科[《你的名字。》](https://zh.wikipedia.org/wiki/%E4%BD%A0%E7%9A%84%E5%90%8D%E5%AD%97%E3%80%82)与公开资料：用于交叉核对取景地说明与制作背景。片中糸守町、宫水神社、御神体与陨石坑糸守湖是虚构设定；前田南站、气多若宫神社、立石公园等被标为粉丝原型候选，非官方逐一认定。请勿把原型联想当作官方取景地公告。

### 地图与字体

- 都道府县边界：国土交通省「国土数値情報（行政区域データ）」N03，2026-01-01 版；本站使用 [Maderaojen Geodata Catalog](https://geo.maderaojen.me/en/) 的 `jp-prefectures` v1 / 2026-08-04.1 高精度数据（CC BY 4.0），加载时只做范围过滤与绕向校正。
- 市区町村边界：[iHideck/geojson](https://github.com/iHideck/geojson) 的 `japan/municipalities` medium 版（源数据同为国土交通省 N03 2026 年、CC BY 4.0；用 Mapshaper 做约 200m 的拓扑保持简化），打包为约 1.7 MB 的 TopoJSON，只在放大到 6.5× 后由 `topojson-client` 转换并显示当前视野内的边界。更新边界数据：`npm run geodata:fetch`（需要联网）。
- 高倍率街道底图：放大到 8.5× 后按需加载日本国土地理院「淡色地图（pale）」瓦片，提供道路、铁路、建筑轮廓、地形与日文地名；底图页脚署名「国土地理院」，按[地理院地图利用规约](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)使用，瓦片加载失败或离线时自动回退到本地矢量底图。
- 字体：SIL Open Font License 1.1（Noto Serif SC、Noto Sans SC、Cormorant Garamond）。中文字体由 npm `subset-font`（HarfBuzz WASM）对可变字体裁剪：扫描 `src/` 与 `index.html` 的 2009 个用字，只保留界面实际用到的字形与完整字重轴；结果 `noto-sans-sc.woff2` 约 596,160 字节、`noto-serif-sc.woff2` 约 790,724 字节，Cormorant 仅保留 latin normal 约 36 KB。生成文件与 OFL 文本都在仓库内，普通构建不下载字体；新增文案后运行 `npm run fonts:build`（联网下载完整源字体到 `artifacts/font-sources/`）重新生成；许可文本见 `public/fonts/`。图标 Lucide（ISC License）。

## 项目与联系

- 项目地址：<https://github.com/siyu-sug/junrei-atlas>
- 邮箱：<342788389@qq.com>
- QQ 群：904538320

作品名称、角色与情节的权利归原作者与相关权利人所有；本站仅作非商业粉丝考据展示，上线部署前请遵守所在地法律与平台规则。
