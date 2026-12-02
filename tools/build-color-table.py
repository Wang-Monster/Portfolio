# -*- coding: utf-8 -*-
"""补全卡片配色参考表：
1. 已有行：补全示例（单元格填充背景色、字体色写“风物长宜”）；
2. 将 index.html 中 POEM_COLORS 色库按顺序追加为卡片背景；
3. 字体色按表中 khroma 样例规律（同色相深浅 / 对比色相）生成，并强制 WCAG 对比度 ≥ 4.5。
所有色值大写。"""
import colorsys
import os
import re

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "assets", "colors", "卡片背景与字体颜色搭配参考表.xlsx")
HTML = os.path.join(ROOT, "index.html")

# ---------- 读取 POEM_COLORS ----------
html = open(HTML, encoding="utf-8").read()
m = re.search(r"var POEM_COLORS = \[(.*?)\];", html, re.S)
lib = [x.upper() for x in re.findall(r"#[0-9A-Fa-f]{6}", m.group(1))]
assert len(lib) == 758, len(lib)

# ---------- 颜色工具 ----------
def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def rgb_hex(rgb):
    return "#" + "".join(f"{max(0,min(255,round(v))):02X}" for v in rgb)

def hsl(hexv):
    r, g, b = (v / 255 for v in hex_rgb(hexv))
    return colorsys.rgb_to_hls(r, g, b)  # h, l, s

def from_hsl(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h % 1, l, s)
    return rgb_hex((r * 255, g * 255, b * 255))

def luminance(hexv):
    def f(c):
        c /= 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (f(v) for v in hex_rgb(hexv))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def contrast(a, b):
    x, y = luminance(a), luminance(b)
    hi, lo = max(x, y), min(x, y)
    return (hi + 0.05) / (lo + 0.05)

WARM_WHITE = "#F7F5EF"
INK = "#1B1A17"

def font_for(bg):
    hh, ll, ss = hsl(bg)
    if ss < 0.12:  # 近中性：墨色 / 暖白，不达标则纯黑纯白
        text = INK if ll > 0.5 else WARM_WHITE
        if contrast(bg, text) < 4.5:
            text = max(["#000000", "#FFFFFF"], key=lambda c: contrast(bg, c))
    else:
        # 对比色相：按色相桶确定性选择色偏
        shifts = [0.5, 0.42, 0.58, 0.33, 0.67]
        th = (hh + shifts[round(hh * 360 / 30) % 5]) % 1
        ts = min(max(ss, 0.45), 0.85)
        if ll <= 0.32:
            tl = 0.88
        elif ll >= 0.72:
            tl = 0.22
        else:
            tl = 0.2 if ll > 0.5 else 0.88
        text = from_hsl(th, tl, ts)
        step = 0.03
        while contrast(bg, text) < 4.5 and 0.02 < tl < 0.98:
            tl += step if ll < 0.5 else -step
            text = from_hsl(th, tl, ts)
        if contrast(bg, text) < 4.5:  # 兜底：纯黑/纯白/中性色取对比度最高者
            cand = ["#000000", INK, "#FFFFFF", WARM_WHITE]
            text = max(cand, key=lambda c: contrast(bg, c))
    return text.upper()

# ---------- 读现有表 ----------
wb = openpyxl.load_workbook(XLSX)
ws = wb["Sheet1"]
existing = []
all_rows = list(ws.iter_rows(min_row=2, values_only=True))
for r in all_rows[:37]:  # 仅保留用户最初的 37 条 khroma 样例
    if r[0]:
        existing.append((r[0].upper(), r[1].upper() if r[1] else font_for(r[0].upper())))
pair_map = dict(existing)

# 追加色库中尚未出现的颜色
for bg in lib:
    if bg not in pair_map:
        pair_map[bg] = font_for(bg)
ordered_bg = [b for b, _ in existing] + [b for b in lib if b not in dict(existing)]

# ---------- 重写数据与示例 ----------
ws.delete_rows(1, ws.max_row)
ws.append(["卡片背景色值", "卡片字体色值", "示例"])
center = Alignment(horizontal="center", vertical="center")
for bg in ordered_bg:
    fg = pair_map[bg]
    ws.append([bg, fg, "风物长宜"])
    row = ws.max_row
    c = ws.cell(row=row, column=3)
    c.fill = PatternFill("solid", fgColor=bg.lstrip("#"))
    c.font = Font(color=fg.lstrip("#"), name="Noto Serif SC", size=12)
    c.alignment = center
ws.column_dimensions["A"].width = 16
ws.column_dimensions["B"].width = 16
ws.column_dimensions["C"].width = 18
ws.freeze_panes = "A2"

wb.save(XLSX)

# 校验
fails = [b for b in ordered_bg if contrast(b, pair_map[b]) < 4.5]
print("总行数:", len(ordered_bg), "| 色库覆盖:", sum(1 for c in lib if c in ordered_bg), "/ 758")
print("未达 4.5 对比度:", len(fails), fails[:10])
