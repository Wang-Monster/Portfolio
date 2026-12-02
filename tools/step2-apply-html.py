# -*- coding: utf-8 -*-
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "index.html")
COLOR_DIR = os.path.join(ROOT, "assets", "colors")

pairs = json.load(open(os.path.join(COLOR_DIR, "card-colors.json"), encoding="utf-8"))
html = open(HTML, encoding="utf-8").read()

# 备份旧色库
m = re.search(r"var POEM_COLORS = \[(.*?)\];", html, re.S)
old = [x.upper() for x in re.findall(r"#[0-9A-Fa-f]{6}", m.group(1))]
json.dump(old, open(os.path.join(COLOR_DIR, "POEM_COLORS-backup.json"), "w", encoding="utf-8"), indent=2)

# 用前 42 对字面量替换旧色库与旧配色函数块
lit = "var POEM_CARD_THEMES = " + json.dumps(pairs[:42], ensure_ascii=False) + ";\n  "
html, n = re.subn(r"  var POEM_COLORS = \[.*?\n  \}\n(  // ===== Data)",
                  "  " + lit + r"\1", html, count=1, flags=re.S)
assert n == 1

html = html.replace("  var POEM_CARD_THEMES = buildPoemCardThemes(DATA.poems.length);\n\n", "")
html = html.replace(
    "/* Card colors and text colors are assigned per poem in JS (POEM_COLORS + poemCardTheme) */",
    "/* Card colors are embedded as POEM_CARD_THEMES, sourced from the color reference workbook */")

# 诗歌详情元信息去掉体裁
old_meta = ("      + '<div class=\"pd-meta\"><span>' + formatPoemDate(d.date) + '</span>'\n"
            "      + '<span>' + esc(d.coll) + '</span><span>' + esc(d.genre) + '</span></div>'")
new_meta = ("      + '<div class=\"pd-meta\"><span>' + formatPoemDate(d.date) + '</span>'\n"
            "      + '<span>' + esc(d.coll) + '</span></div>'")
assert old_meta in html
html = html.replace(old_meta, new_meta)

# 键盘左右方向键切换
kbd = (
    "  document.addEventListener('keydown', function(e){\n"
    "    if(/^#\\/(poem|photo)\\/\\d+/.test(location.hash) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){\n"
    "      var a = document.querySelector('a.side-arrow.' + (e.key === 'ArrowLeft' ? 'prev' : 'next'));\n"
    "      if(a){ e.preventDefault(); a.click(); }\n"
    "    }\n"
    "  });\n"
)
anchor = "  window.addEventListener('hashchange', route);"
assert anchor in html
html = html.replace(anchor, kbd + anchor, 1)

open(HTML, "w", encoding="utf-8").write(html)
print("themes embedded:", len(pairs[:42]), "| old library backed up:", len(old))
