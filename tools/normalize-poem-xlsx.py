# -*- coding: utf-8 -*-
"""统一诗歌分组管理表：
1. 日期列统一为 YYYY-MM-DD 文本并设为文本格式，避免后续手输导致格式漂移；
2. 取消自动筛选。"""
import datetime
import os

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "assets", "poems", "诗歌分组管理.xlsx")

wb = openpyxl.load_workbook(XLSX)
ws = wb.active
ws.auto_filter.ref = None  # 取消全表筛选

for r in range(2, ws.max_row + 1):
    c = ws.cell(r, 1)
    v = c.value
    if isinstance(v, datetime.datetime):
        v = v.strftime("%Y-%m-%d")
    elif isinstance(v, datetime.date):
        v = v.strftime("%Y-%m-%d")
    else:
        s = str(v).strip()
        # 兼容 2026/12/2 之类写法
        for sep in ("/", "."):
            if sep in s:
                y, m, d = s.split(sep)
                v = f"{int(y):04d}-{int(m):02d}-{int(d):02d}"
                break
        else:
            y, m, d = s.split("-")
            v = f"{int(y):04d}-{int(m):02d}-{int(d):02d}"
    c.value = v
    c.number_format = "@"  # 文本格式，输入不再被自动转换

wb.save(XLSX)
print("rows:", ws.max_row - 1, "| filter:", ws.auto_filter.ref)
