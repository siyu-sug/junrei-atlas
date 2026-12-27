// 可选工具：调用工作区隔壁的 astrainy 生图 CLI 生成当前全部地点插画（100 张）。
// 默认跳过 artifacts/place-images-raw 中已有的 PNG；重新生成会按张计费。
// 用法：node scripts/generate-place-images.mjs [--concurrency 3] [--only id,id]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACE_IMAGE_MODEL, PLACE_IMAGE_PROMPTS, PLACE_IMAGE_SIZE, PLACE_IMAGE_STYLE } from './place-image-prompts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const concurrency = Math.max(1, Math.min(Number(option('--concurrency', '3')) || 3, 6));
const only = new Set((option('--only', '') || '').split(',').filter(Boolean));
const rawDir = path.join(root, 'artifacts', 'place-images-raw');
const generator = path.resolve(root, '..', 'tools', 'astrainy-image.cjs');
const node = process.env.DSH_NODE_EXECUTABLE || process.execPath;
mkdirSync(rawDir, { recursive: true });

if (!existsSync(generator)) {
  console.error(`找不到本地生图 CLI：${generator}`);
  process.exit(1);
}

const queue = PLACE_IMAGE_PROMPTS.filter((item) => !only.size || only.has(item.id)).filter((item) => {
  const out = path.join(rawDir, `${item.id}.png`);
  if (existsSync(out) && statSync(out).size > 100_000) {
    console.log(`跳过已有：${item.id}`);
    return false;
  }
  return true;
});
console.log(`待生成 ${queue.length} 张，模型 ${PLACE_IMAGE_MODEL}，尺寸 ${PLACE_IMAGE_SIZE}，并发 ${concurrency}`);

const failures = [];
let completed = 0;
const total = queue.length;

async function generate(item) {
  const out = path.join(rawDir, `${item.id}.png`);
  const prompt = `${item.scene} ${PLACE_IMAGE_STYLE}`;
  const log = [];
  const code = await new Promise((resolve) => {
    const child = spawn(
      node,
      [generator, prompt, '--model', PLACE_IMAGE_MODEL, '--size', PLACE_IMAGE_SIZE, '--response-format', 'b64_json', '--out', out],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
    );
    child.stdout.on('data', (chunk) => log.push(chunk.toString()));
    child.stderr.on('data', (chunk) => log.push(chunk.toString()));
    child.on('error', (error) => {
      log.push(String(error));
      resolve(1);
    });
    child.on('close', (exitCode) => resolve(exitCode ?? 1));
  });
  completed += 1;
  writeFileSync(path.join(rawDir, `${item.id}.log`), log.join(''), 'utf8');
  if (code === 0 && existsSync(out) && statSync(out).size > 100_000) {
    const usage = /用量：(.+)/.exec(log.join(''))?.[1] ?? '';
    console.log(`[${completed}/${total}] 完成 ${item.id} ${usage}`);
  } else {
    failures.push(item.id);
    console.error(`[${completed}/${total}] 失败 ${item.id}（exit ${code}），详情见 ${item.id}.log`);
  }
}

const workers = Array.from({ length: Math.min(concurrency, Math.max(queue.length, 1)) }, async () => {
  while (queue.length) {
    const item = queue.shift();
    if (item) await generate(item);
  }
});
await Promise.all(workers);
console.log(failures.length ? `有 ${failures.length} 张失败：${failures.join(', ')}` : `全部完成：${completed} 张`);
if (failures.length) process.exitCode = 1;
