// 从 诗歌合集.md 生成手机端可查看、可编辑、可导出的单文件 HTML
// 用法： node tools/build-mobile.js
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const mdPath = path.join(root, 'assets', 'poems', '诗歌合集.md');
const outPath = path.join(root, 'assets', 'poems', '诗歌合集-手机版.html');

const raw = fs.readFileSync(mdPath, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/);

const poems = [];
let intro = [];
let cur = null;
for (const line of lines) {
  if (line.startsWith('## ')) {
    cur = { heading: line.slice(3).trim(), coll: '', genre: '', body: [] };
    poems.push(cur);
  } else if (cur && /^<small>\[(.+?) · (.+?)\]<\/small>$/.test(line)) {
    cur.coll = RegExp.$1;
    cur.genre = RegExp.$2;
  } else if (cur) {
    cur.body.push(line);
  } else {
    intro.push(line);
  }
}
// 去掉正文首尾空行
for (const p of poems) {
  while (p.body.length && !p.body[0].trim()) p.body.shift();
  while (p.body.length && !p.body[p.body.length - 1].trim()) p.body.pop();
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const colls = [...new Set(poems.map(p => p.coll))];
const genres = [...new Set(poems.map(p => p.genre))];

const cards = poems.map((p, i) => `
  <details class="card" data-coll="${esc(p.coll)}" data-genre="${esc(p.genre)}" ${i === 0 ? 'open' : ''}>
    <summary>
      <span class="h" data-field="heading">${esc(p.heading)}</span>
      <span class="tags">
        <span class="tag" data-field="coll">${esc(p.coll)}</span>
        <span class="tag" data-field="genre">${esc(p.genre)}</span>
      </span>
    </summary>
    <div class="body" data-field="body">${esc(p.body.join('\n'))}</div>
  </details>`).join('');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>诗歌合集（手机版）</title>
<style>
  :root{
    --paper:#eae8e3; --surface:#f3f2ef; --ink:#1b1a17; --muted:#6f6e67;
    --rule:#c7c5bc; --accent:#7a6d54;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    background:var(--paper); color:var(--ink);
    font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;
    font-size:17px; line-height:1.85;
    padding-bottom:calc(88px + env(safe-area-inset-bottom));
  }
  header{
    position:sticky; top:0; z-index:10; background:rgba(234,232,227,.96);
    backdrop-filter:blur(8px); border-bottom:1px solid var(--rule);
    padding:12px 16px 10px;
  }
  header h1{font-size:19px; margin:0 0 8px; letter-spacing:.04em}
  .controls{display:grid; grid-template-columns:1fr 1fr; gap:8px}
  select,input,button{
    font:inherit; font-size:15px; color:var(--ink);
    background:var(--surface); border:1px solid var(--rule); border-radius:10px;
    padding:8px 10px; width:100%;
  }
  #search{grid-column:1 / -1}
  main{padding:14px 14px 0; max-width:640px; margin:0 auto}
  .card{
    background:var(--surface); border:1px solid var(--rule); border-radius:14px;
    margin-bottom:12px; padding:0 14px; overflow:hidden;
  }
  .card summary{
    list-style:none; cursor:pointer; padding:14px 0;
    display:flex; flex-direction:column; gap:4px;
  }
  .card summary::-webkit-details-marker{display:none}
  .h{font-size:17px; font-weight:700}
  .tags{display:flex; gap:8px; flex-wrap:wrap}
  .tag{
    font-size:12.5px; color:var(--muted); border:1px solid var(--rule);
    border-radius:999px; padding:1px 10px; line-height:1.6;
  }
  .body{
    padding:2px 0 16px; white-space:pre-wrap;
    font-family:"Noto Serif SC",Georgia,serif; font-size:16.5px;
  }
  .hidden{display:none !important}
  .toolbar{
    position:fixed; left:0; right:0; bottom:0; z-index:20;
    background:rgba(243,242,239,.97); border-top:1px solid var(--rule);
    padding:10px 16px calc(10px + env(safe-area-inset-bottom));
    display:flex; gap:10px;
  }
  .toolbar button{flex:1}
  button.primary{background:var(--accent); color:#fff; border-color:var(--accent)}
  body.editing [data-field]{outline:2px dashed var(--accent); outline-offset:3px; border-radius:6px}
  body.editing .card summary{cursor:default}
  .hint{font-size:13px; color:var(--muted); text-align:center; margin:4px 0 12px}
</style>
</head>
<body>
<header>
  <h1>诗歌合集 · 共 ${poems.length} 首</h1>
  <div class="controls">
    <input id="search" type="search" placeholder="搜索标题或诗句">
    <select id="f-coll"><option value="">全部合集</option>${colls.map(c => `<option>${esc(c)}</option>`).join('')}</select>
    <select id="f-genre"><option value="">全部体裁</option>${genres.map(g => `<option>${esc(g)}</option>`).join('')}</select>
  </div>
</header>
<main>
  <p class="hint">点击卡片展开阅读；点底部「编辑」可直接修改，改完「导出 MD」下载新文件。</p>
  ${cards}
</main>
<div class="toolbar">
  <button id="edit-btn">编辑</button>
  <button id="export-btn" class="primary">导出 MD</button>
</div>
<script>
const $ = s => document.querySelector(s);
const cards = [...document.querySelectorAll('.card')];

function applyFilter(){
  const coll = $('#f-coll').value, genre = $('#f-genre').value, q = $('#search').value.trim();
  for(const c of cards){
    let ok = (!coll || c.dataset.coll === coll) && (!genre || c.dataset.genre === genre);
    if(ok && q) ok = c.innerText.includes(q);
    c.classList.toggle('hidden', !ok);
  }
}
$('#f-coll').onchange = applyFilter;
$('#f-genre').onchange = applyFilter;
$('#search').oninput = applyFilter;

$('#edit-btn').onclick = () => {
  const on = document.body.classList.toggle('editing');
  document.querySelectorAll('[data-field]').forEach(el => el.contentEditable = on);
  $('#edit-btn').textContent = on ? '完成' : '编辑';
  if(on) cards.forEach(c => c.open = true);
};

$('#export-btn').onclick = () => {
  const parts = ['# 诗歌合集', '', '按写作时间排序，共 ' + cards.length + ' 首。', '', '---', ''];
  for(const c of cards){
    const get = f => c.querySelector('[data-field="' + f + '"]').innerText.trim();
    parts.push('## ' + get('heading'));
    parts.push('<small>[' + get('coll') + ' · ' + get('genre') + ']</small>');
    parts.push('');
    parts.push(get('body'));
    parts.push('');
  }
  const blob = new Blob(['\\uFEFF' + parts.join('\\n')], {type:'text/markdown;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '诗歌合集.md';
  a.click();
  URL.revokeObjectURL(a.href);
};
</script>
</body>
</html>`;

fs.writeFileSync(outPath, html, 'utf8');
console.log('已生成 ' + outPath + '，共 ' + poems.length + ' 首');
