# -*- coding: utf-8 -*-
"""从 诗歌合集.md 生成：
1) 诗歌分组管理.xlsx（写作日期/诗歌名/合集标签/体裁类型/题跋）
2) 诗歌合集.txt（去标签、无空行、题目用【】括起）
用法： python tools/build-poem-assets.py
"""
import os
import re
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POEM_DIR = os.path.join(ROOT, "assets", "poems")
MD = os.path.join(POEM_DIR, "诗歌合集.md")
XLSX = os.path.join(POEM_DIR, "诗歌分组管理.xlsx")
TXT = os.path.join(POEM_DIR, "诗歌合集.txt")

with open(MD, encoding="utf-8-sig") as f:
    text = f.read()

poems = []
for chunk in re.split(r"(?m)^## ", text):
    if not chunk.startswith("##") and "　" not in chunk.splitlines()[0]:
        continue
    lines = chunk.splitlines()
    head = lines[0].strip()
    m = re.match(r"(\d{4}-\d{2}-\d{2})\u3000(.+)", head)
    if not m:
        continue
    date, title = m.group(1), m.group(2).strip()
    coll = genre = ""
    body = []
    for line in lines[1:]:
        tag = re.match(r"<small>\[(.+?) · (.+?)\]</small>", line.strip())
        if tag:
            coll, genre = tag.group(1), tag.group(2)
        elif line.strip():
            body.append(line.strip())
    poems.append((date, title, coll, genre, body))

# ---------- Excel ----------
wb = Workbook()
ws = wb.active
ws.title = "诗歌分组"
headers = ["写作日期", "诗歌名", "合集标签", "体裁类型", "题跋"]
header_fill = PatternFill("solid", fgColor="E7E3D8")
header_font = Font(bold=True, name="Microsoft YaHei", size=11)
body_font = Font(name="Microsoft YaHei", size=10)
wrap_top = Alignment(wrap_text=True, vertical="top")
center = Alignment(horizontal="center", vertical="top")

ws.append(headers)
for c in ws[1]:
    c.fill = header_fill
    c.font = header_font
    c.alignment = Alignment(horizontal="center", vertical="center")

for date, title, coll, genre, body in poems:
    ws.append([date, title, coll, genre, "\n".join(body)])

for row in ws.iter_rows(min_row=2):
    for i, cell in enumerate(row):
        cell.font = body_font
        cell.alignment = center if i < 4 else wrap_top

widths = [13, 22, 12, 10, 60]
for i, w in enumerate(widths, start=1):
    ws.column_dimensions[get_column_letter(i)].width = w
ws.freeze_panes = "A2"
ws.auto_filter.ref = f"A1:E{ws.max_row}"
wb.save(XLSX)

# ---------- TXT ----------
out = []
for date, title, coll, genre, body in poems:
    out.append(f"【{date} {title}】")
    out.extend(body)
with open(TXT, "w", encoding="utf-8-sig") as f:
    f.write("\n".join(out))

print(f"共 {len(poems)} 首")
print(XLSX)
print(TXT)
