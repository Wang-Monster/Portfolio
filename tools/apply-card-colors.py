# -*- coding: utf-8 -*-
"""以 卡片背景与字体颜色搭配参考表.xlsx 为唯一配色来源：
1. 补全 xlsx 示例（思源宋体 CN Heavy）；
2. 备份旧 POEM_COLORS，并将网页卡片配色改为 xlsx 前 42 对；
3. 诗歌详情元信息去掉体裁；
4. 照片/诗歌详情支持键盘左右方向键切换。"""
import json
import os
import re

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "assets", "colors", "卡片背景与字体颜色搭配参考表.xlsx")
HTML = os.path.join(ROOT, "index.html")
HEAVY = "思源宋体 CN Heavy"

# ---------- 1. 补全 xlsx ----------
wb = openpyxl.load_workbook(XLSX)
ws = wb["Sheet1"]
pairs = []
center = Alignment(horizontal="center", vertical="center")
for r in range(2, ws.max_row + 1):
    bg = ws.cell(r, 1).value
    fg = ws.cell(r, 2).value
    if not bg:
        continue
    bg, fg = bg.upper(), fg.upper()
    ws.cell(r, 1).value = bg
    ws.cell(r, 2).value = fg
    pairs.append((bg, fg))
    c = ws.cell(r, 3)
    c.value = "风物长宜"
    c.fill = PatternFill("solid", fgColor=bg.lstrip("#"))
    c.font = Font(name=HEAVY, color=fg.lstrip("#"), size=12)
    c.alignment = center
wb.save(XLSX)

bgs = [b for b, _ in pairs]
assert len(bgs) == len(set(bgs)), "背景色存在重复"
first42 = pairs[:42]
assert len(first42) == 42

with open(os.path.join(ROOT, "assets", "colors", "card-colors.json"), "w", encoding="utf-8") as f:
    json.dump([{"bg": b, "text": t} for b, t in pairs], f, ensure_ascii=False, indent=2)

# ---------- 2. 改写 index.html ----------
html = open(HTML, encoding="utf-8").read()

# 备份旧色库
m = re.search(r"var POEM_COLORS = \[(.*?)\];", html, re.S)
old = re.findall(r"#[0-9A-Fa-f]{6}", m.group(1))
with open(os.path.join(ROOT, "assets", "colors", "POEM_COLORS-backup.json"), "w", encoding="utf-8") as f:
    json.dump([x.upper() for x in old], f, indent=2)

# 用字面量替换旧色库与配色工具函数（保留 DATA 注释）
lit = "var POEM_CARD_THEMES = " + json.dumps(
    [{"bg": b, "text": t} for b, t in first42], ensure_ascii=False) + ";\n  "
html = re.sub(r"  var POEM_COLORS = \[.*?\n  \}\n(  // ===== Data)",
              "  " + lit + r"\1", html, count=1, flags=re.S)

# 删除旧的 POEM_CARD_THEMES 赋值行
html = html.replace("  var POEM_CARD_THEMES = buildPoemCardThemes(DATA.poems.length);\n\n", "")

html = html.replace(
    "/* Card colors and text colors are assigned per poem in JS (POEM_COLORS + poemCardTheme) */",
    "/* Card colors come from 卡片背景与字体颜色搭配参考表.xlsx, embedded as POEM_CARD_THEMES */")

# ---------- 3. 诗歌详情去掉体裁 ----------
html = html.replace(
    """      + '<div class="pd-meta"><span>' + formatPoemDate(d.date) + '</span>'
      + '<span>' + esc(d.coll) + '</span><span>' + esc(d.genre) + '</span></div>'""",
    """      + '<div class="pd-meta"><span>' + formatPoemDate(d.date) + '</span>'
      + '<span>' + esc(d.coll) + '</span></div>'""")

# ---------- 4. 键盘左右切换 ----------
kbd = (
    "  document.addEventListener('keydown', function(e){\n"
    "    if(/^#\\/(poem|photo)\\/\\d+/.test(location.hash) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){\n"
    "      var a = document.querySelector('a.side-arrow.' + (e.key === 'ArrowLeft' ? 'prev' : 'next'));\n"
    "      if(a){ e.preventDefault(); a.click(); }\n"
    "    }\n"
    "  });\n"
)
html = html.replace("  window.addEventListener('hashchange', route);",
                    kbd + "  window.addEventListener('hashchange', route);", 1)

open(HTML, "w", encoding="utf-8").write(html)
print("配色对数:", len(pairs), "| 卡片使用前 42 对，旧色库已备份")
