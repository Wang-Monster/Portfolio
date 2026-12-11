# 个人作品集网站（单文件 SPA）

原生 HTML/CSS/JS 单页应用，hash 路由，无构建步骤。站点署名风物长宜 / BroadSight。

## 目录结构

```
.
├── index.html              # 发布入口，全部逻辑与样式内联
├── _headers                # Cloudflare Pages 缓存与安全头（随构建自动生效）
├── _redirects              # Cloudflare Pages 重定向规则（随构建自动生效）
├── publish.ps1             # 一键发布到 GitHub 的脚本（手动执行）
├── .gitignore              # 忽略 .idea、pkgs、.workbuddy 等
├── assets/
│   ├── covers/             # 唱片封面母版（35 张，1000×1000 透明 PNG；现已改用豆包 CDN 外链，本地副本留档）
│   ├── animals/            # 体裁动物图标（4 张，1000×1000 透明 PNG，运行时引用）
│   ├── colors/             # 卡片配色：card-colors.json（构建输入）、配色参考表 xlsx（人工维护源）
│   ├── pictures/           # 诗歌配图素材（205 张，2:1 WebP，宽≤800px）+ poem-pictures.json（配图映射）
│   ├── poems/              # 诗歌数据源：诗歌合集.txt、诗歌分组管理.xlsx、poems.json
│   └── books/              # 微信读书导出：index.json、json/（运行时详情）、markdown/ 等
├── tests/
│   ├── smoke-test.js       # 渲染/数据/CSS 断言
│   └── route-test.js       # 路由断言
└── tools/                  # 构建与维护脚本（见下）
```

> `pkgs/` 为本地运维类依赖（如压图工具 sharp 的 `node_modules`）存放目录，非网站发布依赖，已加入 `.gitignore` 与发布脚本排除，不随站点发布。

### 文件依赖与冗余说明

为便于管理发布，区分「运行时必需」「构建源」「可再生成 / 冗余」三类：

| 类别 | 文件/目录 | 说明 |
| --- | --- | --- |
| 运行时必需 | `index.html` | 发布入口，数据/样式/逻辑全部内联 |
| 运行时必需 | `assets/pictures/*.WebP`（205 张）+ `poem-pictures.json` | 诗歌配图及映射 |
| 运行时必需 | `assets/animals/*.png`（4 张） | 体裁动物图标 |
| 运行时必需 | `assets/books/json/*.json`（64 本） | 书籍详情，按需 fetch |
| 构建源 | `assets/poems/*`、`assets/colors/*`、`assets/books/index.json` | 各 tools 脚本的输入 |
| 可再生成 | `assets/books/reading-data.json` | `build-reading-notes.js` 输出，`index.html` 已内嵌 |
| 可再生成 | `tools/poem-data.js` | `build-site-poems.py` 输出片段 |
| 冗余留档 | `assets/covers/`（35 张）、`assets/books/markdown/`（64 个）、`assets/books/export-summary.md` | 已改用 CDN 或导出附带，无引用 |

> 上述「可再生成 / 冗余留档」文件当前均保留在仓库中，如需精简可随时删除，不影响网站运行。

## tools 脚本说明

| 脚本 | 用途 |
| --- | --- |
| `static-server.js` | 本地预览服务器（端口 8791） |
| `build-site-poems.py` | 以 txt + xlsx 重建网页诗歌数据、合集与首页诗歌区 |
| `normalize-poem-xlsx.py` | 日期列统一为 YYYY-MM-DD 文本格式并取消筛选 |
| `export-poem-json.py` | xlsx 导出 `poems.json` |
| `process-animals.py` | 动物图标去底、统一 1000×1000 透明画布 |
| `build-color-table.py` | 补全配色参考表并生成示例 |
| `randomize-card-themes.py` | 固定种子洗牌，按诗歌数量从参考表随机取卡片配色 |
| `build-reading-notes.js` | 读取 `assets/books` 微信读书导出，生成阅读数据并写入网页（概览/热力/书架） |
| `reassign-poem-pictures.js` | 以 `index.html` 内嵌的 `DATA.poems`（44 首）为权威顺序，固定种子洗牌随机分配配图，结果写入 `index.html` 与 `poem-pictures.json`，重跑保持不变 |
| `rebuild-picture-sizes.js` | 扫描 `poem-pictures.json` 中实际用到的配图，用 sharp 读取真实宽高，重新生成 `index.html` 的 `POEM_PICTURE_SIZES` 尺寸映射（新增照片后必须运行，否则新配图缺 `width`/`height` 引起布局抖动） |
| `compress-poem-pictures.js` | 用 Node `sharp` 批量压缩配图：从原图目录读 WebP，宽度 >800px 缩到 800px（≤800px 保持原尺寸不放大），输出 WebP 质量 80% 覆盖到 `assets/pictures/`。sharp 依赖放在 `pkgs/node_modules`（安装：`cd pkgs && npm install sharp`） |

## 本地预览

```powershell
node tools/static-server.js
# 浏览器打开 http://localhost:8791
```

## 测试

```powershell
node tests/smoke-test.js
node tests/route-test.js
```

## 发布到 GitHub（手动）

> 发布为**手动操作**，不自动触发。执行前建议先跑一遍本地预览与测试确认无误。

**发布前检查清单：**

1. 本地预览：`node tools/static-server.js`，浏览器打开 http://localhost:8791，确认各页面（尤其诗歌配图、阅读笔记详情）正常。
2. 跑测试：`node tests/smoke-test.js`、`node tests/route-test.js` 全绿。
3. 确认 `index.html` 与 `assets/pictures/poem-pictures.json` 的配图映射一致（若改过配图需先跑 `node tools/reassign-poem-pictures.js`）。
4. 若改过缓存/安全头，确认根目录 `_headers`、`_redirects` 内容无误。

确认无误后，手动执行发布脚本：

```powershell
.\publish.ps1 "本次改动说明"
```

脚本自动完成同步到 Git 仓库副本（robocopy 镜像，排除 `.git`、`.idea`）、提交、带 3 次重试的推送。不传参数时使用带时间戳的默认提交说明；没有改动时自动跳过。依赖便携版 Git（`D:\Programs\PortableGit`），仓库副本位于 `D:\Programs\PortableGit\works\Portfolio`，远端为 https://github.com/Wang-Monster/Portfolio。

直连 GitHub 失败时使用本机代理（Clash 端口 7897），仅对仓库生效：

```powershell
git config http.proxy http://127.0.0.1:7897
git config https.proxy http://127.0.0.1:7897
# 取消代理：git config --unset http.proxy; git config --unset https.proxy
```

## Cloudflare Pages 部署与缓存（域名 broadsight.me）

站点采用 **GitHub 仓库 + Cloudflare Pages 原生 Git 集成**：代码存 GitHub，Cloudflare 监听 push 后在 Cloudflare 侧构建、托管与边缘分发。域名 `broadsight.me` 已绑定并配置 SSL。

**项目为纯静态站点**（无构建步骤），Cloudflare Pages 配置：

- Build command：留空（或 `exit 0`）
- Output directory：`/`（仓库根目录，即 `index.html` 所在处）

### `_headers` / `_redirects`（根目录，随构建自动生效）

两个文件放在仓库根目录，与 `index.html` 同级，推送后 Cloudflare Pages 自动读取，**无需在控制台点按钮**：

- **`_headers`**：缓存与安全头。核心是给插图设 `Cache-Control: public, max-age=31536000, immutable`（插图文件名 `cutN.WebP` 为内容寻址，改图即换名，永久缓存安全），解决插图首次加载慢、卡顿的问题。首页 HTML 设 `max-age=0, must-revalidate` 保证更新及时。其余含安全头（`X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`Content-Security-Policy`）。
- **`_redirects`**：重定向规则（`www` → 裸域等），当前以注释形式提供模板，按需启用。

> 注意：`_headers` 中的 CSP 已放行内联脚本/样式（`'unsafe-inline'`）与外链字体/图片域名，勿随意收紧，否则页面会白屏或字体/封面失效。HSTS（`Strict-Transport-Security`）建议在 Cloudflare 控制台 **SSL/TLS → Edge Certificates → HSTS** 配置，而非写入 `_headers`。

**发布后验证：**

```powershell
# 首页正常返回
curl -sI https://broadsight.me/ | findstr "HTTP CF-Cache-Status"

# 插图缓存头（应看到 immutable 与 CF-Cache-Status: HIT）
curl -sI https://broadsight.me/assets/pictures/cut9.WebP | findstr "Cache-Control CF-Cache-Status"
```

> 插图首次访问为 `CF-Cache-Status: MISS`（回源），之后再访问应为 `HIT`，即缓存生效、加载不再卡顿。

<!--
## 关键实现备注
- **诗歌数据**：44 首真实诗歌（数据源为用户核对的 `诗歌合集.txt` 与 `诗歌分组管理.xlsx`），5 个合集（闲且志 14、心潮 13、金子组诗 7、片景 6、怀柔组诗 4），3 个体裁（现代诗 22、古体诗 20、短句 2），体裁固定按现代诗、古体诗、短句排列。
- **现代诗分段**：按 txt 中的空行渲染诗节间距；古体诗与短句保持紧凑。
- **卡片配色**：以 `卡片背景与字体颜色搭配参考表.xlsx` 为唯一来源，`randomize-card-themes.py` 固定种子洗牌后随机取 44 对，背景色全部唯一且刷新后稳定；旧 758 色库已移除并备份。
- **卡片排序**：All Poems、合集详情、体裁详情的标题行右侧均有正/倒序切换（无框双箭头 ↑↓，深色箭头指示当前排序，默认倒序），选择写入 `localStorage`（键 `poem.sort.v1`），三个页面共用；诗歌详情页的左右切换箭头按同一顺序遍历——倒序时向右（→）进入时间更久远的一首，正序时向右进入更新的一首。
- **合集唱片封面**：已分配封面的合集永久固定，更新网页不重新洗牌；仅新增合集时从剩余封面随机抽取并持久化（键 `vcoll.assignment.v2`），hover 显示合集名称。
- **体裁动物图标**：同样随机分配且不重复，结果写入 `localStorage`（键 `genre.assignment.v2`），图标按 80% 显示，hover 显示体裁名称。
- **合集/体裁图标动效**：封面（`.vcoll-cover`）与体裁图标（`.agoll-cover`）的 `<img>` 带 `reveal-img` 类，加载完成后以「淡入 + 轻微缩放」入场（`revealZoom` 动画，起始 `scale(.88)`，时长 1s，缓动 `cubic-bezier(.22,.61,.36,1)`）；由 `wirePoemPictures` 统一监听 load/error + rAF 轮询 `complete` 兜底缓存竞态，确保命中缓存时动效也稳定触发。
- **键盘操作**：照片与诗歌详情页支持 ← / → 方向键切换。
- **版面稳定**：`scrollbar-gutter: stable` 预留滚动条位置，切换页面时页眉与标题不位移。
- **日历**：4:5 格子，无照片日显示日期，首尾空缺格用斜线补齐；封面图等比 contain 并留内边距。
- **阅读笔记**：数据源为微信读书导出的 64 本书（`assets/books`，含 4000 条划线、1439 条想法、50 条整本书评）。`#/notes` 为年度阅读手记：年份大数字本身是时间滚轴（鼠标滚轮在年份上切换 2017–2026，带淡入淡出）；衬线大标题「我的阅读手记」；年度书籍以条形叠放陈列——默认居中，当前一本完整居中，左右各本以条带状交叠、轻微倾斜并逐级降低透明度，所有封面固定同一高度（宽度随原图比例自适应、不裁切），在条带上滚轮可向左右逐本切换，点击任意封面进入详情；四项年度统计无外框，量词与数字同行；下方为通栏红色渐变热力图（前后补齐为完整矩形、无图例）。书架独立为 `#/shelf` 路由（64 本书固定网格；封面固定统一高度、宽度随原图比例自适应、不裁切；书名显示分三级统一：书架页只显示主标题（去评注再截冒号前部分）；详情页标题与翻页标签去除圆/方括号评注但保留完整主副标题，作者始终完整显示；书名与作者之间留空格；进度条仅保留图形、不显示数字）。书籍详情页封面固定高度、宽度按原比例缩放、不裁切；想法与划线段落两端对齐；整本书评在想法区置顶；正文区想法在前、划线在后。诗歌详情页与书籍详情页共用同一 `.prose` 容器与阅读宽度（42rem）；诗歌左右切换改为顶部静态翻页标签（与书籍详情同款，无动态显隐）。每首诗歌详情页在关闭栏与翻页标签之间插入一张配图：由 `tools/reassign-poem-pictures.js` 以固定种子从 `assets/pictures`（205 张，均为 2:1 WebP）洗牌随机分配，44 张互不重复，结果同时写入 `index.html` 的 POEM_PICTURES 常量与 `assets/pictures/poem-pictures.json`，重跑保持不变（「第一次抽选后固定不变」由固定种子保证）。配图经 `tools/compress-poem-pictures.js` 压缩至宽 ≤800px、WebP 质量 80%（原图备份在 `D:\Works\4-个人材料\20261205-照片素材\pictures_raw_2r1`）；`<img>` 标签带 `loading="lazy" decoding="async"` 与准确 `width`/`height`（由 `POEM_PICTURE_SIZES` 尺寸映射提供，新增照片后需跑 `tools/rebuild-picture-sizes.js` 重建该映射），消除布局抖动。
- **占位内容**：照片、活动、器材仍为占位素材，待后续替换。

-->
