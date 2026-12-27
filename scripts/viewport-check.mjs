import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = process.env.SITE_URL || 'http://127.0.0.1:4173/';
const OUT = 'artifacts';
const EDGE =
  process.env.EDGE_PATH ||
  [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((candidate) => fs.existsSync(candidate));
if (!EDGE) throw new Error('未找到浏览器，请用 EDGE_PATH 指定 Chrome / Edge 的路径。');

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const viewports = [
  { name: 'desktop-1920', width: 1920, height: 1080, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
  { name: 'desktop-1366', width: 1366, height: 768, mobile: false },
  { name: 'desktop-1280', width: 1280, height: 720, mobile: false },
  { name: 'desktop-1024', width: 1024, height: 768, mobile: false },
  { name: 'tablet-768', width: 768, height: 1024, mobile: true },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
  { name: 'mobile-360', width: 360, height: 800, mobile: true },
  { name: 'mobile-320', width: 320, height: 700, mobile: true },
];
const report = [];
for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.map-prefecture');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(550);
  const metrics = await page.evaluate(() => {
    const box = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
      };
    };
    const works = document.querySelectorAll('.map-work-key__item').length;
    return {
      vw: innerWidth,
      vh: innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      bodyScrollWidth: document.body.scrollWidth,
      hero: document.querySelectorAll('.hero').length,
      cards: document.querySelectorAll('.place-card').length,
      topbar: box('.topbar'),
      workspace: box('.workspace'),
      mapShell: box('.map-shell'),
      mapPanel: box('.map-panel'),
      hud: box('.map-hud--top-left'),
      controls: box('.map-controls'),
      legend: box('.map-legend'),
      inset: box('.map-inset'),
      meta: box('.map-meta'),
      works,
      h1Font: getComputedStyle(document.querySelector('.map-heading')).fontSize,
    };
  });
  assert.equal(metrics.hero, 0, `${vp.name}: hero should not exist`);
  assert.equal(metrics.cards, 0, `${vp.name}: left place cards should not exist`);
  assert.equal(metrics.works, 3, `${vp.name}: all three works should be active by default`);
  assert.equal(metrics.scrollWidth <= metrics.vw + 1 && metrics.bodyScrollWidth <= metrics.vw + 1, true, `${vp.name}: horizontal overflow`);
  assert.equal(metrics.scrollHeight, vp.height, `${vp.name}: page should fill exactly one viewport without scrolling`);
  assert.equal(metrics.topbar.h, vp.mobile ? 60 : 72, `${vp.name}: topbar height`);
  const expectedPad = vp.mobile ? 10 : 16;
  assert.equal(metrics.mapPanel.x, expectedPad, `${vp.name}: map left padding`);
  assert.equal(metrics.mapPanel.right, vp.width - expectedPad, `${vp.name}: map right padding`);
  assert.equal(metrics.mapPanel.y, metrics.topbar.h + (vp.mobile ? 10 : 12), `${vp.name}: map top`);
  assert.equal(metrics.mapPanel.bottom, vp.height - (vp.mobile ? 12 : 16), `${vp.name}: map bottom`);
  for (const [name, box] of Object.entries({ hud: metrics.hud, controls: metrics.controls, legend: metrics.legend, inset: metrics.inset })) {
    assert.ok(box, `${vp.name}: ${name} missing`);
    assert.ok(box.x >= metrics.mapPanel.x && box.right <= metrics.mapPanel.right && box.y >= metrics.mapPanel.y && box.bottom <= metrics.mapPanel.bottom, `${vp.name}: ${name} outside map panel: ${JSON.stringify(box)}`);
  }
  // 地图主控件与 HUD 不应互相遮盖（避免宽屏全图在较窄桌面下挤在一起）
  if (metrics.controls && metrics.hud) {
    const overlaps = !(metrics.controls.x >= metrics.hud.right || metrics.hud.x >= metrics.controls.right || metrics.controls.y >= metrics.hud.bottom || metrics.hud.y >= metrics.controls.bottom);
    assert.equal(overlaps, false, `${vp.name}: HUD overlaps map controls`);
  }
  await page.screenshot({ path: `${OUT}/viewport-${vp.name}.png`, fullPage: false });

  // 筛选浮层必须完整落在视口内
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(300);
  const popover = await page.locator('.filter-popover').boundingBox();
  assert.ok(popover, `${vp.name}: filter popover missing`);
  assert.ok(popover.x >= -0.5 && popover.y >= 0 && popover.x + popover.width <= vp.width + 0.5 && popover.y + popover.height <= vp.height + 0.5, `${vp.name}: filter popover out of viewport: ${JSON.stringify(popover)}`);
  assert.equal(await page.locator('.filter-work').count(), 3);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.filter-popover', { state: 'detached' });

  assert.equal(errors.length, 0, `${vp.name}: page errors: ${errors.join('; ')}`);
  report.push({ name: vp.name, ...metrics, popover, errors });
  await context.close();
}
await browser.close();
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/viewport-report.json`, JSON.stringify(report, null, 2));
for (const r of report) {
  console.log(r.name, JSON.stringify({ viewport: `${r.vw}x${r.vh}`, map: [r.mapPanel.x, r.mapPanel.y, r.mapPanel.w, r.mapPanel.h], topbarH: r.topbar.h, hudFont: r.h1Font, popover: [Math.round(r.popover.x), Math.round(r.popover.y), Math.round(r.popover.width), Math.round(r.popover.height)] }));
}
console.log('VIEWPORT CHECKS PASSED');
