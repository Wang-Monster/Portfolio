# -*- coding: utf-8 -*-
"""从 诗歌分组管理.xlsx 导出 poems.json（供构建网页数据使用）"""
import json
import os
from collections import Counter

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "assets", "poems", "诗歌分组管理.xlsx")
OUT = os.path.join(ROOT, "assets", "poems", "poems.json")

wb = openpyxl.load_workbook(XLSX)
ws = wb.active
rows = []
for r in ws.iter_rows(min_row=2, values_only=True):
    date, title, coll, genre, body = r
    lines = (body or "").split("\n")
    rows.append({
        "date": str(date),
        "title": title,
        "coll": coll or "",
        "genre": genre or "",
        "lines": [l for l in lines if l.strip()],
    })

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)

print("共", len(rows), "首")
print("合集:", Counter(x["coll"] for x in rows))
print("体裁:", Counter(x["genre"] for x in rows))
