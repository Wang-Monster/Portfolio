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

// 1. Poem list contains Collections and Genre actions
const pl = renderPoemList();
check('poem list has Collections link', pl.includes('#/poem-collections'));
check('poem list has Genre link', pl.includes('#/genres'));
check('poem list has Chinese title', pl.includes('全部诗歌'));

// 2. Poem collections list
const pcl = renderPoemCollections();
check('poem collections renders 5 cards', (pcl.match(/vcoll-card/g)||[]).length === 5);
check('poem collections links to #/poem-collection/1', pcl.includes('#/poem-collection/1'));
check('poem collection covers are vinyl urls', (pcl.match(/all_by_mount_point/g)||[]).length === 5);
check('poem collection cards hide poem count', !pcl.includes('首诗'));
check('vinyl cover library has 14 covers', VINYL_COVERS.length === 14);
check('vinyl covers unique', new Set(VINYL_COVERS).size === 14);

// 3. Poem collection detail
const pcd = renderPoemCollection(1);
check('poem collection 1 has 13 poem cards', (pcd.match(/class="poem-card"/g)||[]).length === 13);
check('poem collection 1 back link', pcd.includes('#/poem-collections'));
check('poem collection 5 not null', renderPoemCollection(5) !== null);
check('poem collection 99 is null', renderPoemCollection(99) === null);

// 3b. Genre pages
const gl = renderGenres();
check('genre list renders 3 cards', (gl.match(/agoll-card/g)||[]).length === 3);
check('genre animal covers unique', new Set(Object.values(genreCovers())).size === 3);
check('genre detail 现代诗 has 22 cards', (renderGenre('现代诗').match(/class="poem-card"/g)||[]).length === 22);
check('genre detail 古体诗 has 19 cards', (renderGenre('古体诗').match(/class="poem-card"/g)||[]).length === 19);
check('genre detail 短句 has 2 cards', (renderGenre('短句').match(/class="poem-card"/g)||[]).length === 2);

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
