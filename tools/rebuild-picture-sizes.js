/**
 * 重新生成 POEM_PICTURE_SIZES 尺寸映射表
 * 扫描 poem-pictures.json 中实际用到的配图，用 sharp 读取真实宽高，
 * 写回 index.html 的 POEM_PICTURE_SIZES 区块。
 */
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '..', 'pkgs', 'node_modules', 'sharp'));

const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, 'index.html');
const PIC_JSON = path.join(ROOT, 'assets', 'pictures', 'poem-pictures.json');

async function main() {
  const assignment = JSON.parse(fs.readFileSync(PIC_JSON, 'utf8'));
  const usedPics = [...new Set(Object.values(assignment))].sort();

  // 读取每张图片的真实尺寸
  const sizes = {};
  for (const pic of usedPics) {
    const abs = path.join(ROOT, pic);
    if (!fs.existsSync(abs)) {
      console.error('找不到图片:', abs);
      continue;
    }
    const meta = await sharp(abs).metadata();
    sizes[pic] = { w: meta.width, h: meta.height };
  }

  // 生成 JS 字面量
  const lines = Object.keys(sizes).map(pic =>
    '  "' + pic + '": { w: ' + sizes[pic].w + ', h: ' + sizes[pic].h + ' }'
  );
  const block = '/* POEM_PICTURE_SIZES_START */\n  var POEM_PICTURE_SIZES = {\n'
    + lines.join(',\n') + '\n  };\n  /* POEM_PICTURE_SIZES_END */';

  const html = fs.readFileSync(HTML, 'utf8');
  const re = /\/\* POEM_PICTURE_SIZES_START \*\/[\s\S]*?\/\* POEM_PICTURE_SIZES_END \*\//;
  if (!re.test(html)) throw new Error('index.html 中找不到 POEM_PICTURE_SIZES 区块');
  fs.writeFileSync(HTML, html.replace(re, block));

  console.log('已更新 POEM_PICTURE_SIZES，共', Object.keys(sizes).length, '张配图尺寸');
}

main().catch(e => { console.error(e); process.exit(1); });
