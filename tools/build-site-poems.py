# -*- coding: utf-8 -*-
"""根据 诗歌合集.txt（内容）与 诗歌分组管理.xlsx（标签）构建网页诗歌数据。
输出 tools/poem-data.js 片段供核对，并直接改写 index.html 的 DATA.poems、
DATA.poemCollections 以及首页诗歌列表。"""
import json
import os
import re

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POEM_DIR = os.path.join(ROOT, "assets", "poems")
TXT = os.path.join(POEM_DIR, "诗歌合集.txt")
XLSX = os.path.join(POEM_DIR, "诗歌分组管理.xlsx")
HTML = os.path.join(ROOT, "index.html")

# ---------- 1. 解析 txt：标题 + 诗节（空行分节） ----------
with open(TXT, encoding="utf-8-sig") as f:
    raw_lines = [l.rstrip("\n") for l in f.readlines()]

poems = []
cur = None
for line in raw_lines:
    m = re.match(r"【(\d{4}-\d{2}-\d{2}) (.+)】", line.strip())
    if m:
        cur = {"date": m.group(1), "title": m.group(2).strip(), "stanzas": [[]]}
        poems.append(cur)
        continue
    if cur is None:
        continue
    if line.strip() == "":
        if cur["stanzas"][-1]:  # 非空诗节后才开新节
            cur["stanzas"].append([])
    else:
        cur["stanzas"][-1].append(line.strip())
# 去掉末尾空节
for p in poems:
    while p["stanzas"] and not p["stanzas"][-1]:
        p["stanzas"].pop()

# ---------- 2. 从 xlsx 取合集/体裁标签 ----------
wb = openpyxl.load_workbook(XLSX)
ws = wb.active
meta = {}
for r in ws.iter_rows(min_row=2, values_only=True):
    date, title, coll, genre, _body = r
    meta[(str(date), title)] = (coll or "", genre or "")

for p in poems:
    key = (p["date"], p["title"])
    if key not in meta:
        raise SystemExit(f"xlsx 中找不到匹配项：{key}")
    p["coll"], p["genre"] = meta[key]

# 合集（按首次出现顺序）
coll_order = []
for p in poems:
    if p["coll"] and p["coll"] not in coll_order:
        coll_order.append(p["coll"])
collections = []
for idx, name in enumerate(coll_order, start=1):
    idxs = [i for i, p in enumerate(poems) if p["coll"] == name]
    collections.append({"id": idx, "title": name, "poems": idxs})

# ---------- 3. 生成 JS 字面量 ----------
def js_poems():
    parts = []
    for p in poems:
        st = json.dumps(p["stanzas"], ensure_ascii=False)
        parts.append(
            f'      {{ title:{json.dumps(p["title"], ensure_ascii=False)}, '
            f'date:{json.dumps(p["date"], ensure_ascii=False)}, '
            f'coll:{json.dumps(p["coll"], ensure_ascii=False)}, '
            f'genre:{json.dumps(p["genre"], ensure_ascii=False)}, '
            f'stanzas:{st} }}'
        )
    return "poems: [\n" + ",\n".join(parts) + "\n    ]"

def js_collections():
    parts = []
    for c in collections:
        parts.append(
            f'      {{ id:{c["id"]}, title:{json.dumps(c["title"], ensure_ascii=False)}, '
            f'poems:{json.dumps(c["poems"])} }}'
        )
    return "poemCollections: [\n" + ",\n".join(parts) + "\n    ]"

poems_lit = js_poems()
coll_lit = js_collections()
with open(os.path.join(ROOT, "tools", "poem-data.js"), "w", encoding="utf-8") as f:
    f.write(poems_lit + ",\n\n" + coll_lit)

# ---------- 4. 改写 index.html ----------
html = open(HTML, encoding="utf-8").read()

def replace_block(src, start_marker, new_block):
    i = src.index(start_marker)
    j = src.index("\n    ],", i) + len("\n    ],")
    return src[:i] + new_block + "," + src[j:]

html = replace_block(html, "poems: [", poems_lit)
html = replace_block(html, "poemCollections: [", coll_lit)

# 首页诗歌列表
def home_date(date):
    y, m, d = date.split("-")
    return f"{int(y)}年{int(m)}月{int(d)}日"

li = []
for i, p in reversed(list(enumerate(poems))[-3:]):
    excerpt = "／".join(p["stanzas"][0][:2])
    li.append(
        '        <li>\n'
        '          <a class="row poem" href="#/poem/' + str(i + 1) + '">\n'
        '            <span class="year">' + home_date(p["date"]) + '</span>\n'
        '            <span class="body">\n'
        '              <span class="title">' + p["title"] + '</span>\n'
        '              <span class="excerpt">' + excerpt + '</span>\n'
        '            </span>\n'
        '            <span class="arrow">↗</span>\n'
        '          </a>\n'
        '        </li>'
    )
new_ul = '<ul class="fade-list" id="home-poem-list">\n' + "\n".join(li) + "\n      </ul>"
html = re.sub(r'<ul class="fade-list" id="home-poem-list">.*?</ul>',
              new_ul, html, count=1, flags=re.S)

open(HTML, "w", encoding="utf-8").write(html)
print("诗歌数:", len(poems), "| 合集:", coll_order)
print("体裁:", sorted({p["genre"] for p in poems}))
