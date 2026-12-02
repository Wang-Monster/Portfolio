# 个人作品集网站（单文件 SPA）

原生 HTML/CSS/JS 单页应用，hash 路由，无构建步骤。

## 目录结构

```
.
├── index.html              # 发布入口，全部逻辑与样式内联
├── assets/
│   ├── covers/             # 唱片封面母版（1000×1000 透明 PNG）
│   ├── animals/            # 体裁动物图标（1000×1000 透明 PNG；raw/ 存原图）
│   └── colors/             # 卡片配色参考表与色库备份
├── tests/
│   ├── smoke-test.js       # 渲染/数据/CSS 断言
│   └── route-test.js       # 路由断言
├── tools/
│   └── static-server.js    # 本地预览服务器（端口 8791）
└── reference/
    └── english-fonts.css   # 早期英文排版方案留存（未被引用）
```

说明：线上图片均为持久 URL，页面不依赖 `assets/` 本地路径；该目录仅作封面母版归档，替换或重制封面时使用。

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

## 发布到 GitHub（一键脚本）

在本目录执行，自动完成同步到 Git 仓库副本、提交、推送：

```powershell
.\publish.ps1 "本次改动说明"
```

不传参数时使用带时间戳的默认提交说明；没有改动时自动跳过。脚本依赖便携版 Git（`D:\Programs\PortableGit`），仓库副本位于 `D:\Programs\PortableGit\works\Portfolio`。

## 豆包应用复发布

使用同一 app_id 覆盖发布，发布后轮询 release 状态至 `finished`：

```powershell
lark-cli apps +deploy --file-path ./index.html --app-id app_17k1z2gkep6
lark-cli apps +release-get --app-id app_17k1z2gkep6 --release-id <上一步返回的 release_id>
```

## 关键实现备注

- 诗歌卡片色库：758 个中国传统色，`poemCardTheme(bg)` 按 WCAG 对比度（≥4.5）自动生成文字色。
- 诗歌合集封面：进入页面时洗牌随机分配，结果写入 `localStorage`（键 `vcoll.assignment.v2`），首次分配后固定且不重复。
- 体裁动物图标：同样随机分配且不重复，结果写入 `localStorage`（键 `genre.assignment.v2`），hover 显示体裁名称；体裁固定按现代诗、古体诗、短句排列。
- 日历：4:5 格子，无照片日显示日期，首尾空缺格用斜线补齐；封面图等比 contain 并留内边距。
- 占位内容：照片、诗歌日期、合集归类等为占位素材，真实内容直接在 `index.html` 的 `DATA` 中替换。
