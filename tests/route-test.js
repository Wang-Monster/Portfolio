const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

const elStub = () => ({ hidden:false, innerHTML:'', addEventListener(){}, getBoundingClientRect:()=>({width:0,height:0,top:0,left:0,right:0}), classList:{add(){},remove(){}} });
const homeEl = elStub(), detailEl = elStub();
global.window = { addEventListener(){}, scrollTo(){}, innerWidth:1280 };
global.document = {
  addEventListener(){},
  getElementById: id => id === 'view-home' ? homeEl : id === 'view-detail' ? detailEl : elStub(),
  querySelectorAll: () => [],
  title:''
};
global.location = { hash:'#/' };
eval(script);

let failures = 0;
function run(hash, mustInclude, label){
  location.hash = hash;
  route();
  const ok = detailEl.innerHTML.includes(mustInclude) && detailEl.hidden === false && homeEl.hidden === true;
  console.log((ok ? 'ok: ' : 'FAIL: ') + label);
  if(!ok) failures++;
}
run('#/poem-collections', 'vcoll-grid', 'route poem collections list');
run('#/poem-collection/1', '闲且志', 'route poem collection 1');
run('#/poem-collection/5', '怀柔组诗', 'route poem collection 5');
run('#/genres', 'agoll-grid', 'route genre list');
run('#/genre/' + encodeURIComponent('现代诗'), '现代诗', 'route genre detail');
run('#/poems', '全部诗歌', 'route poem list');
run('#/poem/1', 'pd-body', 'route poem detail');

console.log(failures === 0 ? '\nALL ROUTE TESTS PASSED' : '\n' + failures + ' FAILURE(S)');
process.exit(failures === 0 ? 0 : 1);
