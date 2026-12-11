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
check('poem collection 1 has 14 poem cards', (pcd.match(/class="poem-card"/g)||[]).length === 14);
check('poem collection 1 back link', pcd.includes('#/poem-collections'));
check('poem collection 5 not null', renderPoemCollection(5) !== null);
check('poem collection 99 is null', renderPoemCollection(99) === null);

// 3b. Genre pages
const gl = renderGenres();
check('genre list renders 3 cards', (gl.match(/agoll-card/g)||[]).length === 3);
check('genre animal covers unique', new Set(Object.values(genreCovers())).size === 3);
check('genre detail 现代诗 has 22 cards', (renderGenre('现代诗').match(/class="poem-card"/g)||[]).length === 22);
check('genre detail 古体诗 has 20 cards', (renderGenre('古体诗').match(/class="poem-card"/g)||[]).length === 20);
check('genre detail 短句 has 2 cards', (renderGenre('短句').match(/class="poem-card"/g)||[]).length === 2);

// 4. Poem detail: static top pager, wrapped in prose like book detail
const pd = renderPoem(2);
check('poem detail has top pager and body', /detail-pager pager-top[\s\S]*pd-body/.test(pd));
check('poem detail no side arrows', !pd.includes('side-arrow'));
check('poem detail wrapped in prose', /<article class="detail"><div class="prose">/.test(pd));
check('poem detail has picture above pager', /pd-picture[\s\S]*detail-pager pager-top/.test(pd));
check('poem detail no signature', !pd.includes('Wang Rui</'));

// 5. Photo detail arrows
const ph = renderPhoto(1);
check('photo stage has two arrows', (ph.match(/side-arrow/g)||[]).length === 2);

// 5b. Reading journal page
const nj = renderNoteJournal();
check('journal year selector removed', !nj.includes('id="journalYear"') && !nj.includes('journal-tools'));
check('journal year is wheel target', nj.includes('id="jYear"'));
check('journal has shelf entry', nj.includes('#/shelf'));
check('journal hero title', nj.includes('我的阅读手记'));
check('READING JOURNAL removed', !nj.includes('READING JOURNAL'));
check('journal strip renders all year books', (nj.match(/class="strip-book"/g)||[]).length === READING_DATA.yearInfo[2026].ordered.length);
check('journal has four frameless stats', (nj.match(/class="j-stat"/g)||[]).length === 4);
check('measure word inline with number', nj.includes('class="j-unit"'));
check('strip books uniform height, no scale', !nj.includes('scale('));
check('strip books uncropped, contain', /\.strip-book\{[^}]*object-fit:contain/.test(html));
check('default strip offset symmetric', defaultStripOffset(2026) === 1
  && defaultStripOffset(2020) === 4);
check('journal heatmap full-width grid', /\.heat-grid\{[^}]*width:100%/.test(html));
check('legend removed', !nj.includes('heat-legend'));
check('shelf removed from journal', !nj.includes('id="shelfGrid"'));

// 5b-2. Shelf standalone route
const sh = renderShelf();
check('shelf renders 64 books', (sh.match(/class="book-card"/g)||[]).length === 64);
check('shelf back to notes', sh.includes('#/notes'));
check('shelf filters removed', !sh.includes('id="bookCat"') && !sh.includes('id="bookView"'));
check('shelf covers uniform height', /\.book-cover\{height:18rem/.test(html));
check('shelf uses short title', sh.includes('class="book-title">十九日谈</span>')
  && !sh.includes('class="book-title">十九日谈：'));
check('shelf stats numbers removed', !/book-stats[\s\S]*<span>/.test(sh));
check('thoughts section before highlights', html.indexOf("bi('想法'") > -1
  && html.indexOf("bi('想法'") < html.indexOf("bi('划线'"));
check('short title field present', READING_DATA.books[1].shortTitle === '十九日谈'
  && READING_DATA.books[21].shortTitle === '檀香刑');
const nd1 = renderNote(1);
check('detail title keeps subtitle, no annotation', nd1.includes('<h1>十九日谈：《古诗十九首》里的生活与英雄</h1>')
  && !nd1.includes('READING JOURNAL'));
check('pager label strips annotation, keeps subtitle', nd1.includes('在轮下 →')
  && !nd1.includes('读客三个圈'));
check('detail shows full author', nd1.includes('bk-author">杨无锐 刘鑫'));
check('bk cover uncropped, fixed height', /\.bk-cover\{height:14rem;width:auto/.test(html)
  && !/\.bk-cover\{[^}]*object-fit:cover/.test(html));
check('reader paragraphs justified', html.includes('text-align:justify'));
check('reviews ordered first', html.includes("t.kind === '整本书评'"));
check('poem and prose share reader width', html.includes('--reader:42rem')
  && /\.prose\{max-width:var\(--reader\)/.test(html)
  && /\.poem-detail\{max-width:none/.test(html));

// 5c. Reading note detail shell
const nd = renderNote(0);
check('note detail shows cover', nd.includes('class="bk-cover"'));
check('note detail lazy-loads json', nd.includes('data-book-json="json/35239328.json"'));
check('note detail has pager', nd.includes('class="detail-pager"'));
check('note detail 99 is null', renderNote(99) === null);
check('heat level thresholds', heatLevel(0) === 0 && heatLevel(1) === 1 && heatLevel(10) === 4);

// 5d. Year info and strip ordering
const yi = READING_DATA.yearInfo[2026];
check('year info has stats and ordered list', yi && yi.ordered.length >= 3 && typeof yi.stats.notes === 'number');
check('top3 matches first three ordered', yi.top3.join(',') === yi.ordered.slice(0,3).join(','));
const sample = READING_DATA.books.find(b => b.title.includes('（'));
check('display title strips parentheses', sample && !sample.displayTitle.includes('（'));
const foreign = READING_DATA.books.find(b => b.author.includes('['));
check('display author strips country', foreign && !foreign.displayAuthor.includes('['));

// 6. Data integrity: poem collection indices valid
DATA.poemCollections.forEach(c => c.poems.forEach(i => check('poem index valid in ' + c.title, !!DATA.poems[i])));
DATA.collections.forEach(c => c.photos.forEach(i => check('photo index valid in ' + c.title, !!DATA.photos[i])));

// 7. CSS checks
check('CSS arrows default opacity 0', /\.side-arrow\{[^}]*opacity:0/.test(html));
check('CSS arrow-on reveals arrows', html.includes('.side-arrow.arrow-on'));
check('arrows fixed at viewport midpoint', /\.side-arrow\{[^}]*position:fixed/.test(html));
check('poem-detail no own width', /\.poem-detail\{max-width:none;margin:0\}/.test(html));
check('no side-stage remains', !html.includes('side-stage'));
check('pd-body no margin-top', !/\.pd-body\{margin-top/.test(html));

console.log(failures === 0 ? '\nALL SMOKE TESTS PASSED' : '\n' + failures + ' FAILURE(S)');
process.exit(failures === 0 ? 0 : 1);
