# 个人作品集网站（单文件 SPA）

原生 HTML/CSS/JS 单页应用，hash 路由，无构建步骤。站点署名风物长宜 / BroadSights。

## 目录结构

```
.
├── index.html              # 发布入口，全部逻辑与样式内联
├── assets/
│   ├── covers/             # 唱片封面母版（35 张，1000×1000 透明 PNG）
│   ├── animals/            # 体裁动物图标（4 张，1000×1000 透明 PNG）
│   ├── colors/             # 卡片配色参考表 xlsx、card-colors.json、旧色库备份
│   └── poems/              # 诗歌数据源：诗歌合集.txt、诗歌分组管理.xlsx、poems.json、原始照片
├── tests/
│   ├── smoke-test.js       # 渲染/数据/CSS 断言
│   └── route-test.js       # 路由断言
└── tools/                  # 构建与维护脚本（见下）
```

## tools 脚本说明

| 脚本 | 用途 |
| --- | --- |
| `static-server.js` | 本地预览服务器（端口 8791） |
| `build-site-poems.py` | 以 txt + xlsx 重建网页诗歌数据、合集与首页诗歌区 |
| `normalize-poem-xlsx.py` | 日期列统一为 YYYY-MM-DD 文本格式并取消筛选 |
| `export-poem-json.py` | xlsx 导出 `poems.json` |
| `process-animals.py` | 动物图标去底、统一 1000×1000 透明画布 |
| `build-color-table.py` | 补全配色参考表并生成示例 |
| `randomize-card-themes.py` | 固定种子洗牌，从参考表随机取 42 对卡片配色 |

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

## 豆包应用复发布

使用同一 app_id 覆盖发布，发布后轮询 release 状态至 `finished`：

```powershell
lark-cli apps +deploy --file-path ./index.html --app-id app_17k1z2gkep6
lark-cli apps +release-get --app-id app_17k1z2gkep6 --release-id <上一步返回的 release_id>
```

## 关键实现备注

- **诗歌数据**：43 首真实诗歌（数据源为用户核对的 `诗歌合集.txt` 与 `诗歌分组管理.xlsx`），5 个合集（闲且志、片景、心潮、金子组诗、怀柔组诗），3 个体裁（现代诗 22、古体诗 19、短句 2），体裁固定按现代诗、古体诗、短句排列。
- **现代诗分段**：按 txt 中的空行渲染诗节间距；古体诗与短句保持紧凑。
- **卡片配色**：以 `卡片背景与字体颜色搭配参考表.xlsx` 为唯一来源，`randomize-card-themes.py` 固定种子洗牌后随机取 42 对，背景色全部唯一且刷新后稳定；旧 758 色库已移除并备份。
- **卡片排序**：All Poems、合集详情、体裁详情的标题行右侧均有正/倒序切换（无框双箭头 ↑↓，深色箭头指示当前排序，默认倒序），选择写入 `localStorage`（键 `poem.sort.v1`），三个页面共用。
- **合集唱片封面**：已分配封面的合集永久固定，更新网页不重新洗牌；仅新增合集时从剩余封面随机抽取并持久化（键 `vcoll.assignment.v2`），hover 显示合集名称。
- **体裁动物图标**：同样随机分配且不重复，结果写入 `localStorage`（键 `genre.assignment.v2`），图标按 80% 显示，hover 显示体裁名称。
- **键盘操作**：照片与诗歌详情页支持 ← / → 方向键切换。
- **版面稳定**：`scrollbar-gutter: stable` 预留滚动条位置，切换页面时页眉与标题不位移。
- **日历**：4:5 格子，无照片日显示日期，首尾空缺格用斜线补齐；封面图等比 contain 并留内边距。
- **占位内容**：照片、活动、笔记、器材仍为占位素材，待后续替换。
