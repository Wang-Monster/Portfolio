#!/usr/bin/env node
/**
 * build-reading-notes.js
 * 读取 assets/books 下的微信读书导出数据（index.json + 各书 JSON），
 * 生成网页内嵌的阅读数据：
 *   - 书籍元数据（书架页）
 *   - 逐日记录计数（热力图）
 *   - 按年统计与年度前三本书（阅读手记页）
 * 单书完整划线/想法仍在详情页按需 fetch，不打包进 index.html。
 */
const fs = require('fs');
const path = require('path');

function stripAnnotation(title){
  return String(title)
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[【\[][^】\]]*[】\]]/g, '')
    .trim();
}

const ROOT = path.join(__dirname, '..', 'assets', 'books');
const HTML = path.join(__dirname, '..', 'index.html');
const OUT_JSON = path.join(ROOT, 'reading-data.json');

const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.json'), 'utf8'));

const dayCounts = {};
// yearBook[year][bookIdx] = 当年记录条数
const yearBook = {};

function bump(date, bookIdx) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  dayCounts[date] = (dayCounts[date] || 0) + 1;
  const year = date.slice(0, 4);
  if (!yearBook[year]) yearBook[year] = {};
  yearBook[year][bookIdx] = (yearBook[year][bookIdx] || 0) + 1;
}

const books = index.books.map(function (b, i) {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, b.json), 'utf8'));
  (full.highlights || []).forEach(function (h) { bump(h.createTime, i); });
  (full.thoughts || []).forEach(function (t) { bump(t.createTime, i); });
  return {
    idx: i,
    id: b.bookId,
    title: b.title,
    displayTitle: stripAnnotation(b.title),
    shortTitle: stripAnnotation(b.title).split(/[：:]/)[0].trim(),
    author: b.author,
    displayAuthor: b.author
      .replace(/[\[［][^\]］]*[\]］]/g, '')
      .trim()
      .split(/\s+/)[0],
    cover: b.cover,
    cats: b.category.split(/[；;]/).map(function (s) { return s.trim(); }).filter(Boolean),
    finished: full.markedStatus === 4,
    progress: full.markedStatus === 4 ? 100 : b.readingProgress,
    h: b.highlightCount,
    t: b.thoughtCount,
    json: b.json
  };
});

const catSet = new Set();
books.forEach(function (b) { b.cats.forEach(function (c) { catSet.add(c); }); });

// ===== 按年汇总 =====
const yearInfo = {};
Object.keys(yearBook).sort().forEach(function (year) {
  const active = Object.keys(yearBook[year]).map(Number);
  let notes = 0, days = 0;
  Object.keys(dayCounts).forEach(function (d) {
    if (d.slice(0, 4) === year) { days += 1; notes += dayCounts[d]; }
  });
  const finished = active.filter(function (i) { return books[i].finished; }).length;
  // 年度书籍排序：进度优先，其次想法数，再次当年记录数
  const ordered = active.slice().sort(function (a, b) {
    if (books[b].progress !== books[a].progress) return books[b].progress - books[a].progress;
    if (books[b].t !== books[a].t) return books[b].t - books[a].t;
    return yearBook[year][b] - yearBook[year][a];
  });
  yearInfo[year] = {
    stats: { books: active.length, finished: finished, days: days, notes: notes },
    ordered: ordered,
    top3: ordered.slice(0, 3)
  };
});

const payload = {
  exportTime: index.exportTime,
  totals: {
    books: index.bookCount,
    highlights: index.totalHighlights,
    thoughts: index.totalThoughts,
    reviews: index.totalBookReviews,
    categories: catSet.size
  },
  books: books,
  dayCounts: dayCounts,
  yearInfo: yearInfo
};

fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 1));

// 同步写入 index.html 的标记区块
const html = fs.readFileSync(HTML, 'utf8');
const block = '/* READING_DATA_START */\n  var READING_DATA = '
  + JSON.stringify(payload) + ';\n  /* READING_DATA_END */';
const re = /\/\* READING_DATA_START \*\/[\s\S]*?\/\* READING_DATA_END \*\//;
if (!re.test(html)) {
  console.error('index.html 中未找到 READING_DATA 标记区块，请先插入占位块。');
  process.exit(1);
}
fs.writeFileSync(HTML, html.replace(re, block));
console.log('books:', books.length, '| active days:', Object.keys(dayCounts).length,
  '| years:', Object.keys(yearInfo).length,
  '| payload KB:', Math.round(JSON.stringify(payload).length / 1024));
