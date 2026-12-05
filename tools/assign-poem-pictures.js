#!/usr/bin/env node
/**
 * assign-poem-pictures.js
 * 从 assets/pictures 下的素材中，为每首诗随机分配一张配图。
 * 素材已统一裁剪为 16:9，不再按篇幅匹配，直接固定种子洗牌随机分配：
 * 首次生成后结果写入 index.html 与 poem-pictures.json，重跑保持不变。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PIC_DIR = path.join(ROOT, 'assets', 'pictures');
const POEM_TXT = path.join(ROOT, 'assets', 'poems', '诗歌合集.txt');
const HTML = path.join(ROOT, 'index.html');

// 固定种子的可复现伪随机（mulberry32）
function mulberry32(seed){
  return function(){
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const files = fs.readdirSync(PIC_DIR).filter(function(f){
  return /\.(webp|png|jpe?g)$/i.test(f);
});
if(files.length < 1) throw new Error('pictures 目录下没有可用素材');

// 从权威 txt 取诗歌标题顺序
const txt = fs.readFileSync(POEM_TXT, 'utf8').replace(/\r/g, '').replace(/^\uFEFF/, '');
const titles = [];
txt.split('\n').forEach(function(line){
  var m = line.match(/^【\d{4}-\d{2}-\d{2}\s+(.+?)】$/);
  if(m) titles.push(m[1]);
});
if(files.length < titles.length){
  throw new Error('素材数量 ' + files.length + ' 少于诗歌数量 ' + titles.length);
}

// 固定种子洗牌（Fisher-Yates），取前 N 张按诗歌顺序分配
const rnd = mulberry32(20261205);
const shuffled = files.slice();
for(let i = shuffled.length - 1; i > 0; i--){
  const j = Math.floor(rnd() * (i + 1));
  const tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
}
const assignment = {};
titles.forEach(function(title, i){
  assignment[title] = 'assets/pictures/' + shuffled[i];
});

fs.writeFileSync(path.join(PIC_DIR, 'poem-pictures.json'), JSON.stringify(assignment, null, 2));

const lines = Object.keys(assignment).map(function(title){
  return '  ' + JSON.stringify(title) + ': ' + JSON.stringify(assignment[title]);
});
const block = '/* POEM_PICTURES_START */\n  var POEM_PICTURES = {\n'
  + lines.join(',\n') + '\n  };\n  /* POEM_PICTURES_END */';

const html = fs.readFileSync(HTML, 'utf8');
const re = /\/\* POEM_PICTURES_START \*\/[\s\S]*?\/\* POEM_PICTURES_END \*\//;
if(!re.test(html)) throw new Error('index.html 中找不到 POEM_PICTURES 区块');
fs.writeFileSync(HTML, html.replace(re, block));

console.log('poems:', titles.length, '| pictures used:', titles.length,
  '| pictures total:', files.length);
