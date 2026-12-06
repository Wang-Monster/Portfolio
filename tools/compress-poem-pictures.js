/**
 * 批量压缩诗歌配图脚本
 *
 * 功能：将原图（D:\Works\4-个人材料\20261205-照片素材\pictures_raw_2r1）中的
 * 96 张 WebP 配图统一压缩：
 *   - 宽度超过 800px 的缩到 800px（等比缩放）
 *   - 宽度不足 800px 的保持原尺寸（不放大，避免损失质量）
 *   - 输出 WebP，质量 80%
 * 输出到 assets/pictures/（与 poem-pictures.json 同级）
 *
 * 用法：node tools/compress-poem-pictures.js
 */
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '..', 'pkgs', 'node_modules', 'sharp'));

const SRC_DIR = 'D:/Works/4-个人材料/20261205-照片素材/pictures_raw_2r1';
const OUT_DIR = 'D:/Programs/Pycharm/PersonalWebsite/assets/pictures';
const MAX_WIDTH = 800;
const QUALITY = 80;

function main() {
  if (!fs.existsSync(SRC_DIR)) {
    console.error('原图目录不存在:', SRC_DIR);
    process.exit(1);
  }
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const files = fs.readdirSync(SRC_DIR)
    .filter(f => /\.webp$/i.test(f))
    .sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, ''), 10);
      const nb = parseInt(b.replace(/\D/g, ''), 10);
      return na - nb;
    });

  console.log('待处理图片数:', files.length);
  console.log('目标宽度:', MAX_WIDTH, 'px | 质量:', QUALITY);
  console.log('');

  let totalIn = 0;
  let totalOut = 0;
  let resizedCount = 0;
  let keptCount = 0;
  const results = [];

  const tasks = files.map(async (file) => {
    const srcPath = path.join(SRC_DIR, file);
    const outPath = path.join(OUT_DIR, file);
    const inSize = fs.statSync(srcPath).size;

    const meta = await sharp(srcPath).metadata();
    let pipeline = sharp(srcPath);
    const needResize = meta.width > MAX_WIDTH;

    if (needResize) {
      pipeline = pipeline.resize({ width: MAX_WIDTH, withoutEnlargement: false });
      resizedCount++;
    } else {
      keptCount++;
    }

    const outBuffer = await pipeline.webp({ quality: QUALITY }).toBuffer();
    await fs.promises.writeFile(outPath, outBuffer);

    totalIn += inSize;
    totalOut += outBuffer.length;
    results.push({
      file,
      inKB: (inSize / 1024).toFixed(0),
      outKB: (outBuffer.length / 1024).toFixed(0),
      dim: meta.width + 'x' + meta.height,
      action: needResize ? '缩放' : '保持'
    });
  });

  Promise.all(tasks).then(() => {
    results.forEach(r => {
      console.log(
        r.file.padEnd(12),
        r.dim.padEnd(12),
        r.action.padEnd(4),
        (r.inKB + 'KB').padStart(8),
        '->',
        (r.outKB + 'KB').padStart(8)
      );
    });
    console.log('');
    console.log('=== 汇总 ===');
    console.log('缩放(>800px):', resizedCount, '张 | 保持原尺寸:', keptCount, '张');
    console.log('输入总大小:', (totalIn / 1024 / 1024).toFixed(2), 'MB');
    console.log('输出总大小:', (totalOut / 1024 / 1024).toFixed(2), 'MB');
    console.log('压缩率:', ((1 - totalOut / totalIn) * 100).toFixed(1) + '%');
    console.log('输出目录:', OUT_DIR);
  }).catch(e => {
    console.error('处理失败:', e);
    process.exit(1);
  });
}

main();
