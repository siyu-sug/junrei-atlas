// 生成界面所需的精简中文字体子集（结果提交到 src/assets/fonts，构建时不需要联网）。
// 运行：npm run fonts:build
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'src', 'assets', 'fonts');
const cacheDir = path.join(root, 'artifacts', 'font-sources');

const SOURCES = {
  sans: {
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
    cache: 'NotoSansSC-VF.ttf',
    output: 'noto-sans-sc.woff2',
  },
  serif: {
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',
    cache: 'NotoSerifSC-VF.ttf',
    output: 'noto-serif-sc.woff2',
  },
};

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (/\.(?:tsx?|css|html)$/.test(entry.name)) files.push(full);
  }
  return files;
}

async function download(url, cacheFile) {
  try {
    const cached = await readFile(cacheFile);
    if (cached.length > 1_000_000) return cached;
  } catch {
    // 第一次生成或缓存不存在时从 Google Fonts 仓库下载完整字体。
  }
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      console.log(`下载 ${path.basename(cacheFile)}（第 ${attempt} 次）…`);
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 1_000_000) throw new Error('字体文件不完整');
      await writeFile(cacheFile, buffer);
      return buffer;
    } catch (error) {
      console.warn(String(error));
      if (attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

await mkdir(outDir, { recursive: true });
await mkdir(cacheDir, { recursive: true });

const files = [...(await walk(path.join(root, 'src'))), path.join(root, 'index.html')];
const characters = new Set(Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)));
for (const file of files) {
  for (const character of await readFile(file, 'utf8')) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined && codePoint >= 0x20 && codePoint !== 0x7f) characters.add(character);
  }
}
const text = [...characters].join('');
console.log(`扫描 ${files.length} 个源文件，共 ${characters.size} 个字符`);

for (const [name, source] of Object.entries(SOURCES)) {
  const original = await download(source.url, path.join(cacheDir, source.cache));
  const subset = await subsetFont(original, text, { targetFormat: 'woff2' });
  await writeFile(path.join(outDir, source.output), subset);
  console.log(`${name}: ${(original.length / 1048576).toFixed(2)} MB → ${(subset.length / 1024).toFixed(0)} KB`);
}

// 拉丁展示字体只需 normal 的 latin 子集，不需要跟随 Fontsource 引入全部语种。
const cormorant = path.join(
  root,
  'node_modules',
  '@fontsource-variable',
  'cormorant-garamond',
  'files',
  'cormorant-garamond-latin-wght-normal.woff2',
);
await copyFile(cormorant, path.join(outDir, 'cormorant-garamond-latin.woff2'));
