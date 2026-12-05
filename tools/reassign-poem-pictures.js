#!/usr/bin/env node
/**
 * reassign-poem-pictures.js
 * 以 index.html 内嵌的 DATA.poems（权威，43 首）为诗歌顺序，
 * 从 assets/pictures 素材中随机抽选配图（不重复），
 * 用固定种子保证「第一次抽选后固定不变」。
 * 结果同时写入 poem-pictures.json 与 index.html 的 POEM_PICTURES 区块。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PIC_DIR = path.join(ROOT, 'assets', 'pictures');
const HTML = path.join(ROOT, 'index.html');
const JSON_OUT = path.join(PIC_DIR, 'poem-pictures.json');

// 固定种子的可复现伪随机（mulberry32）
function mulberry32(seed){
  return function(){
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 素材文件（只取 cut*.WebP 等图片，排除 json）
const files = fs.readdirSync(PIC_DIR).filter(function(f){
  return /\.(webp|png|jpe?g)$/i.test(f);
}).sort();
if(files.length < 1) throw new Error('pictures 目录下没有可用素材');
console.log('素材总数:', files.length);

// 从 index.html 提取 DATA.poems 的标题顺序（权威）
const html = fs.readFileSync(HTML, 'utf8');
const poemArrMatch = html.match(/poems:\s*\[([\s\S]*?)\n\s*\],\s*projects:/);
if(!poemArrMatch) throw new Error('index.html 中找不到 poems 数组');
const titles = [];
const titleRe = /title:\s*"([^"]+)"/g;
let m;
while((m = titleRe.exec(poemArrMatch[1])) !== null) titles.push(m[1]);
if(titles.length < 1) throw new Error('未解析到任何诗歌标题');
console.log('诗歌数量:', titles.length);

if(files.length < titles.length){
  throw new Error('素材数量 ' + files.length + ' 少于诗歌数量 ' + titles.length);
}

// 固定种子：取一个稳定的随机值（首次运行固化），后续重跑结果不变
// 用固定字符串种子，保证可复现；这里用 20261205 之外的新种子重新抽选
const SEED = 20261205 + 7; // 新一次随机抽选的固定种子
const rnd = mulberry32(SEED);

// Fisher-Yates 洗牌，取前 N 张按诗歌顺序分配（不重复）
const shuffled = files.slice();
for(let i = shuffled.length - 1; i > 0; i--){
  const j = Math.floor(rnd() * (i + 1));
  const tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
}

const assignment = {};
titles.forEach(function(title, i){
  assignment[title] = 'assets/pictures/' + shuffled[i];
});

// 写入 poem-pictures.json
fs.writeFileSync(JSON_OUT, JSON.stringify(assignment, null, 2) + '\n');

// 写回 index.html 的 POEM_PICTURES 区块
const lines = Object.keys(assignment).map(function(title){
  return '  "' + title + '": "' + assignment[title] + '"';
});
const block = '/* POEM_PICTURES_START */\n  var POEM_PICTURES = {\n'
  + lines.join(',\n') + '\n  };\n  /* POEM_PICTURES_END */';

const re = /\/\* POEM_PICTURES_START \*\/[\s\S]*?\/\* POEM_PICTURES_END \*\//;
if(!re.test(html)) throw new Error('index.html 中找不到 POEM_PICTURES 区块');
fs.writeFileSync(HTML, html.replace(re, block));

console.log('已分配诗歌:', titles.length, '| 使用图片:', titles.length, '| 种子:', SEED);
