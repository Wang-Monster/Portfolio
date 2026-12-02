# -*- coding: utf-8 -*-
import json, os
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "assets", "colors", "卡片背景与字体颜色搭配参考表.xlsx")

wb = openpyxl.load_workbook(XLSX)
ws = wb["Sheet1"]
# 复用用户已设置好的示例字体名
FONT_NAME = ws.cell(row=2, column=3).font.name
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
    c.font = Font(name=FONT_NAME, color=fg.lstrip("#"), size=12)
    c.alignment = center
wb.save(XLSX)

out = [{"bg": b, "text": t} for b, t in pairs]
with open(os.path.join(ROOT, "assets", "colors", "card-colors.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
print("pairs:", len(pairs), "font:", FONT_NAME)
