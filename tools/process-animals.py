# -*- coding: utf-8 -*-
"""动物贴纸处理（与唱片封面同一管线）：
边缘泛洪去背景 → 双三次放大与轻度锐化 → alpha 边界检测 →
主体统一 920px 居中放入 1000×1000 透明画布。
原图移入 assets/animals/raw，成品输出到 assets/animals。"""
import os
from collections import deque

from PIL import Image, ImageFilter, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "assets", "animals")
RAW = os.path.join(DIR, "raw")
CANVAS = 1000
SUBJECT = 920
TOL = 46  # 背景泛洪色差阈值

os.makedirs(RAW, exist_ok=True)

def is_bg(r, g, b):
    # 浅色柔和渐变背景：通道都较高、色差小，但排除纯白（主体内部与白色描边）
    return min(r, g, b) >= 200 and max(r, g, b) - min(r, g, b) <= 35 and min(r, g, b) <= 248

def remove_bg(img):
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    exterior = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        idx = y * w + x
        if exterior[idx]:
            continue
        r, g, b, _ = px[x, y]
        if not is_bg(r, g, b):
            continue
        exterior[idx] = 1
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    for i in range(w * h):
        if exterior[i]:
            x, y = i % w, i // w
            r, g, b, _ = px[x, y]
            px[x, y] = (r, g, b, 0)
    return img

def keep_largest(img):
    w, h = img.size
    px = img.load()
    seen = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if seen[idx] or px[x, y][3] == 0:
                continue
            stack = [(x, y)]; comp = []
            seen[idx] = 1
            while stack:
                cx, cy = stack.pop()
                comp.append((cx, cy))
                for nx, ny in ((cx-1, cy), (cx+1, cy), (cx, cy-1), (cx, cy+1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        ni = ny * w + nx
                        if not seen[ni] and px[nx, ny][3] > 0:
                            seen[ni] = 1; stack.append((nx, ny))
            comps.append(comp)
    if not comps:
        return img
    keep = max(comps, key=len)
    keep_set = set(y * w + x for x, y in keep)
    for y in range(h):
        for x in range(w):
            if y * w + x not in keep_set:
                r, g, b, _ = px[x, y]
                px[x, y] = (r, g, b, 0)
    return img

def normalize(img):
    bbox = img.getbbox()
    sub = img.crop(bbox)
    scale = SUBJECT / max(sub.size)
    new_size = (max(1, round(sub.width * scale)), max(1, round(sub.height * scale)))
    sub = sub.resize(new_size, Image.BICUBIC).filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(sub, ((CANVAS - new_size[0]) // 2, (CANVAS - new_size[1]) // 2), sub)
    return canvas

names = [f for f in os.listdir(DIR) if f.lower().endswith(".png")]
for name in names:
    src = os.path.join(DIR, name)
    raw_path = os.path.join(RAW, name)
    if not os.path.exists(raw_path):
        os.replace(src, raw_path)
    img = Image.open(raw_path)
    # 先放大再处理，减少锯齿
    img = img.resize((img.width * 2, img.height * 2), Image.BICUBIC)
    img = remove_bg(img)
    img = keep_largest(img)
    out = normalize(img)
    out.save(os.path.join(DIR, name))
    print(name, "->", out.size)
