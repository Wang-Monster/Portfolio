const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

// Minimal DOM stubs
const elStub = () => ({ hidden:false, innerHTML:'', addEventListener(){}, getBoundingClientRect:()=>({width:0,height:0,top:0,left:0,right:0}), classList:{add(){},remove(){}} });
const fakeDoc = {
  addEventListener(){},
  getElementById: () => elStub(),
  querySelectorAll: () => [],
  title: ''
};
global.window = { addEventListener(){}, scrollTo(){}, innerWidth:1280 };
global.document = fakeDoc;
global.location = { hash:'#/' };

eval(script);

let failures = 0;
function check(name, cond, extra){
  if(!cond){ failures++; console.log('FAIL: ' + name + (extra ? ' — ' + extra : '')); }
  else console.log('ok: ' + name);
}

// 1. Poem list contains Collections action
const pl = renderPoemList();
check('poem list has Collections link', pl.includes('#/poem-collections'));
check('poem list has Chinese title', pl.includes('全部诗歌'));

// 2. Poem collections list
const pcl = renderPoemCollections();
check('poem collections renders 2 cards', (pcl.match(/vcoll-card/g)||[]).length === 2);
check('poem collections links to #/poem-collection/1', pcl.includes('#/poem-collection/1'));
check('poem collection covers are vinyl pngs', (pcl.match(/all_by_mount_point/g)||[]).length === 2);
check('poem collection cards hide poem count', !pcl.includes('首诗'));
check('vinyl cover library has 21 covers', VINYL_COVERS.length === 21);
check('vinyl covers unique', new Set(VINYL_COVERS).size === 21);

// 3. Poem collection detail
const pcd = renderPoemCollection(1);
check('poem collection 1 has 2 poem cards', (pcd.match(/class="poem-card"/g)||[]).length === 2);
check('poem collection 1 back link', pcd.includes('#/poem-collections'));
check('poem collection 2 not null', renderPoemCollection(2) !== null);
check('poem collection 99 is null', renderPoemCollection(99) === null);

// 4. Poem detail: arrows inside centered poem-detail, no old pager/side-stage
const pd = renderPoem(2);
check('poem detail no side-stage', !pd.includes('side-stage'));
check('poem detail contains arrows and body', /poem-detail[\s\S]*side-arrow prev[\s\S]*side-arrow next[\s\S]*pd-body/.test(pd));
check('poem detail no detail-pager', !pd.includes('detail-pager'));
check('poem detail no signature', !pd.includes('Wang Rui</'));

// 5. Photo detail arrows
const ph = renderPhoto(1);
check('photo stage has two arrows', (ph.match(/side-arrow/g)||[]).length === 2);

// 6. Data integrity: poem collection indices valid
DATA.poemCollections.forEach(c => c.poems.forEach(i => check('poem index valid in ' + c.title, !!DATA.poems[i])));
DATA.collections.forEach(c => c.photos.forEach(i => check('photo index valid in ' + c.title, !!DATA.photos[i])));

// 7. CSS checks
check('CSS arrows default opacity 0', /\.side-arrow\{[^}]*opacity:0/.test(html));
check('CSS arrow-on reveals arrows', html.includes('.side-arrow.arrow-on'));
check('arrows fixed at viewport midpoint', /\.side-arrow\{[^}]*position:fixed/.test(html));
check('poem-detail centered', /\.poem-detail\{max-width:42rem;margin:0 auto\}/.test(html));
check('no side-stage remains', !html.includes('side-stage'));
check('pd-body no margin-top', !/\.pd-body\{margin-top/.test(html));

console.log(failures === 0 ? '\nALL SMOKE TESTS PASSED' : '\n' + failures + ' FAILURE(S)');
process.exit(failures === 0 ? 0 : 1);
