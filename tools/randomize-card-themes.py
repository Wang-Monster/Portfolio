# -*- coding: utf-8 -*-
"""从参考表全部配色对中随机（固定种子洗牌，刷新结果稳定）取 N 对，
N 取 index.html 中 DATA.poems 的实际数量，替换 POEM_CARD_THEMES。"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "index.html")
pairs = json.load(open(os.path.join(ROOT, "assets", "colors", "card-colors.json"), encoding="utf-8"))
html0 = open(HTML, encoding="utf-8").read()
block = re.search(r"poems: \[\n(.*?)\n    \]", html0, re.S).group(1)
N = len(re.findall(r"title:", block))
assert N <= len(pairs)

def seeded(seed):
    state = seed
    def nxt():
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state ^ (state >> 15)
        t = (t * (1 | state)) & 0xFFFFFFFF
        t ^= t >> 7
        t = (t * (61 | t)) & 0xFFFFFFFF
        t ^= t >> 14
        return ((t & 0xFFFFFFFF) >> 0) / 4294967296
    return nxt

rnd = seeded(20261202)
deck = pairs[:]
# Fisher-Yates with seeded rng
for i in range(len(deck) - 1, 0, -1):
    j = int(rnd() * (i + 1))
    deck[i], deck[j] = deck[j], deck[i]
chosen = deck[:N]
bgs = [c["bg"] for c in chosen]
assert len(set(bgs)) == N

lit = "var POEM_CARD_THEMES = " + json.dumps(chosen, ensure_ascii=False) + ";"
html = open(HTML, encoding="utf-8").read()
html, n = re.subn(r"var POEM_CARD_THEMES = \[.*?\];", lit, html, count=1)
assert n == 1
open(HTML, "w", encoding="utf-8").write(html)
print("random themes:", len(chosen))
