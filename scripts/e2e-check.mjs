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
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const summary = { desktop: {}, mobile: {}, features: {}, consoleErrors: [] };

async function preparePage(context) {
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') summary.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => summary.consoleErrors.push(`pageerror: ${error.message}`));
  return page;
}

async function ready(page) {
  await page.waitForSelector('.map-prefecture', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
}

async function mapState(page) {
  return page.evaluate(() => {
    const markers = [...document.querySelectorAll('.map-marker')];
    const clusters = [...document.querySelectorAll('.map-cluster')];
    return {
      markers: markers.length,
      clusters: clusters.length,
      nodeCount: markers.length + clusters.length,
      represented: markers.length,
      selected: document.querySelectorAll('.map-marker.is-selected').length,
      transform: document.querySelector('.map-viewport')?.getAttribute('transform') ?? '',
      countText: document.querySelector('.map-count')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      workKey: [...document.querySelectorAll('.map-work-key__item')].map((node) => node.textContent?.trim() ?? ''),
      empty: Boolean(document.querySelector('.map-empty')),
    };
  });
}

async function waitForPlaces(page, expected) {
  await page.waitForFunction(
    (count) => document.querySelector('.map-count strong')?.textContent === String(count),
    expected,
    { timeout: 6000 },
  );
}

function zoomFromTransform(transform) {
  return Number(transform.match(/scale\(([\d.]+)\)/)?.[1] ?? 0);
}

async function waitForHome(page, timeout = 5000) {
  await page.waitForFunction(
    () => document.querySelector('.map-viewport')?.getAttribute('transform') === 'translate(0,0) scale(1)',
    undefined,
    { timeout },
  );
}

// ───────────────────────── 桌面端 1440 × 900 ─────────────────────────
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await preparePage(context);
  const response = await page.goto(BASE, { waitUntil: 'networkidle' });
  assert.equal(response?.status(), 200);
  await ready(page);
  await shot(page, 'desktop-home-1440');

  // 全宽地图布局：没有左侧标题 / 地点列表
  const layout = await page.evaluate(() => {
    const map = document.querySelector('.map-panel')?.getBoundingClientRect();
    const topbar = document.querySelector('.topbar')?.getBoundingClientRect();
    return {
      hero: document.querySelectorAll('.hero').length,
      cards: document.querySelectorAll('.place-card').length,
      map: map ? { x: Math.round(map.x), y: Math.round(map.y), w: Math.round(map.width), h: Math.round(map.height) } : null,
      topbarH: topbar ? Math.round(topbar.height) : 0,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
    };
  });
  assert.equal(layout.hero, 0, 'left hero column should be removed');
  assert.equal(layout.cards, 0, 'left place list should be removed');
  assert.ok(layout.map && layout.map.x === 16 && layout.map.y === 84 && layout.map.w === 1408 && layout.map.h === 800, JSON.stringify(layout.map));
  assert.equal(layout.topbarH, 72);
  assert.equal(layout.sw, layout.iw);
  assert.equal(layout.sh, layout.ih);
  summary.desktop.layout = layout;

  // 初始数据与作品颜色
  const initial = await mapState(page);
  assert.equal(initial.represented, 100);
  assert.equal(initial.markers, 100);
  assert.equal(initial.clusters, 0);
  assert.equal(initial.nodeCount, 100);
  assert.equal(initial.selected, 0);
  assert.deepEqual(initial.workKey, ['龙族', '名侦探柯南', '你的名字。']);
  assert.ok(initial.countText.includes('100') && initial.countText.includes('3 部作品'));
  assert.match(initial.transform, /^translate\(0,0\) scale\(1\)$/);
  const colors = await page.evaluate(() => ({
    otaru: getComputedStyle(document.querySelector('.map-marker[aria-label^="小樽运河"] .marker__ring')).stroke,
    hachijo: getComputedStyle(document.querySelector('.map-marker[aria-label^="八丈岛"] .marker__ring')).fill,
    towerSegments: [...document.querySelectorAll('.map-marker[aria-label^="东京塔"] .marker__segment--slice')].map(
      (node) => getComputedStyle(node).fill,
    ),
    shibuyaSegments: [...document.querySelectorAll('.map-marker[aria-label^="涩谷十字路口"] .marker__segment--ring')].map(
      (node) => getComputedStyle(node).stroke,
    ),
    sugaRing: getComputedStyle(document.querySelector('.map-marker[aria-label^="须贺神社"] .marker__ring')).fill,
    nagoyaSegments: [...document.querySelectorAll('.map-marker[aria-label^="JR 名古屋站"] .marker__segment--slice')].map(
      (node) => getComputedStyle(node).fill,
    ),
    legend: getComputedStyle(document.querySelector('.map-legend .legend-glyph--real .legend-glyph__ring')).fill,
  }));
  assert.equal(colors.otaru, 'rgb(179, 58, 48)', 'Dragon Raja prototype marker should use its red work color as stroke');
  assert.equal(colors.hachijo, 'rgb(39, 93, 138)', 'Conan marker should use its blue work color');
  assert.deepEqual(colors.towerSegments, ['rgb(179, 58, 48)', 'rgb(39, 93, 138)'], 'shared real pin uses two color slices');
  assert.deepEqual(colors.shibuyaSegments, ['rgb(179, 58, 48)', 'rgb(39, 93, 138)'], 'shared prototype pin uses two color arcs');
  assert.equal(colors.sugaRing, 'rgb(107, 76, 154)', 'Your Name markers should use their violet work color');
  assert.deepEqual(colors.nagoyaSegments, ['rgb(39, 93, 138)', 'rgb(107, 76, 154)'], 'Nagoya Station shares blue Conan and violet Your Name slices');
  summary.desktop.initial = initial;
  summary.desktop.initialColors = colors;

  // 作品筛选：三部作品、单选、全清、全选与恢复
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(320);
  assert.equal(await page.locator('.filter-work').count(), 3);
  assert.equal(await page.locator('.filter-work input').evaluateAll((items) => items.every((item) => item.checked)), true);
  assert.deepEqual(await page.locator('.filter-work__count strong').allTextContents(), ['45', '40', '19']);
  const popoverBox = await page.locator('.filter-popover').boundingBox();
  assert.ok(popoverBox && popoverBox.x >= 0 && popoverBox.x + popoverBox.width <= 1440 && popoverBox.y >= 0 && popoverBox.y + popoverBox.height <= 900);
  await shot(page, 'desktop-filter-both');

  // 取消龙族 → 柯南 + 你的名字。
  await page.locator('.filter-work').nth(0).click();
  await waitForPlaces(page, 58);
  await page.waitForTimeout(250);
  assert.deepEqual((await mapState(page)).workKey, ['名侦探柯南', '你的名字。']);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  // 再取消你的名字。→ 仅柯南
  await page.locator('.filter-work').nth(2).click();
  await waitForPlaces(page, 40);
  await page.waitForTimeout(320);
  let state = await mapState(page);
  assert.equal(state.represented, 40);
  assert.deepEqual(state.workKey, ['名侦探柯南']);
  assert.ok(state.countText.includes('1 部作品'));
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan');
  assert.equal(state.clusters, 0);
  assert.equal(state.nodeCount, 40);
  const conanColors = await page.locator('.map-marker').evaluateAll((nodes) => [
    ...new Set(nodes.map((node) => node.style.getPropertyValue('--marker-color'))),
  ]);
  assert.deepEqual(conanColors, ['#275d8a'], 'Conan-only markers should turn blue');
  await shot(page, 'desktop-filter-conan-only');
  summary.desktop.conanOnly = { state, colors: conanColors };

  // 再加回龙族 → 龙族 + 柯南 82
  await page.locator('.filter-work').nth(0).click();
  await waitForPlaces(page, 82);
  // 取消柯南 → 仅龙族 45
  await page.locator('.filter-work').nth(1).click();
  await waitForPlaces(page, 45);
  await page.waitForTimeout(320);
  state = await mapState(page);
  assert.equal(state.represented, 45);
  assert.equal(state.markers, 45);
  assert.equal(state.clusters, 0);
  assert.deepEqual(state.workKey, ['龙族']);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'dragon-raja');
  const dragonColors = await page.locator('.map-marker').evaluateAll((nodes) => [
    ...new Set(nodes.map((node) => node.style.getPropertyValue('--marker-color'))),
  ]);
  assert.deepEqual(dragonColors, ['#b33a30'], 'Dragon-Raja-only markers should turn red');
  await shot(page, 'desktop-filter-dragon-only');

  // 清空 → 空地图；全选恢复；Esc 把焦点还给筛选按钮
  await page.locator('.filter-popover__bulk-actions button', { hasText: '清空' }).click();
  await page.waitForSelector('.map-empty');
  state = await mapState(page);
  assert.equal(state.represented, 0);
  assert.deepEqual(state.workKey, []);
  assert.equal(state.empty, true);
  assert.ok(state.countText.includes('0 个地点'));
  assert.equal(new URL(page.url()).searchParams.get('works'), 'none');
  assert.ok((await page.locator('.map-empty').innerText()).includes('请先在右上角选择'));
  await shot(page, 'desktop-filter-empty');
  await page.locator('.filter-popover__bulk-actions button', { hasText: '全选' }).click();
  await waitForPlaces(page, 100);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.filter-popover', { state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('filter-trigger')), true);

  // 没有聚合圆点：任何筛选下都直接渲染全部独立图钉；放大后数量不变。
  const beforeZoom = await mapState(page);
  assert.equal(beforeZoom.markers, 100);
  assert.equal(beforeZoom.clusters, 0);
  await page.locator('.map-control').first().click();
  await page.waitForTimeout(420);
  await page.locator('.map-control').first().click();
  await page.waitForTimeout(420);
  const afterZoom = await mapState(page);
  assert.ok(zoomFromTransform(afterZoom.transform) > 2);
  assert.ok(afterZoom.markers > 0 && afterZoom.markers <= 100);
  assert.equal(afterZoom.nodeCount, afterZoom.markers);
  assert.equal(afterZoom.clusters, 0);
  assert.ok(afterZoom.countText.includes('100 个地点'), 'HUD keeps the total country count while offscreen pins are culled');
  await shot(page, 'desktop-zoomed');
  await page.locator('.map-control').last().click();
  await waitForHome(page);
  assert.match((await mapState(page)).transform, /^translate\(0,0\) scale\(1\)$/);

  const firstMarker = page.locator('.map-marker[aria-label^="小樽运河"]');
  const firstMarkerLabel = (await firstMarker.getAttribute('aria-label')) ?? '';
  await firstMarker.locator('.marker__ring').click();
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(900);
  const openedTitle = await page.locator('.detail__title').innerText();
  assert.ok(openedTitle.length > 0);
  const drawerBox = await page.locator('.detail-drawer').boundingBox();
  assert.ok(
    drawerBox && Math.round(drawerBox.x) === 956 && Math.round(drawerBox.width) === 468 && Math.round(drawerBox.y) === 84,
    `drawer box: ${JSON.stringify(drawerBox)}`,
  );
  const selectedBox = await page.locator('.map-marker.is-selected').boundingBox();
  assert.ok(selectedBox && selectedBox.x + selectedBox.width < drawerBox.x - 40, 'selected marker should sit in the left, non-covered map area');
  assert.equal(await page.locator('.detail__back').innerText(), '返回地图');
  const heroImage = page.locator('.photo-slot--illustration img');
  assert.equal(await heroImage.count(), 1, 'the detail should show its generated illustration');
  await page.waitForFunction(() => {
    const img = document.querySelector('.photo-slot--illustration img');
    return Boolean(img && img.complete && img.naturalWidth === 1024 && img.naturalHeight === 640);
  });
  assert.match((await heroImage.getAttribute('alt')) ?? '', /AI 生成.*非实景照片/);
  assert.ok((await page.locator('.photo-slot--illustration .photo-slot__eyebrow').innerText()).includes('AI ILLUSTRATION'));
  assert.ok((await page.locator('.photo-slot--illustration figcaption').innerText()).includes('非实景照片'));
  assert.equal(await page.locator('.photo-slot--empty').count(), 0);
  assert.equal(await page.locator('.detail__locate').count(), 0, 'the in-page locate button should be removed');
  const externalMap = page.locator('.detail__external');
  assert.equal(await externalMap.count(), 1, 'the detail should keep the external map link');
  assert.match((await externalMap.getAttribute('href')) ?? '', /^https:\/\/www\.google\.com\/maps\//);
  assert.equal(await externalMap.getAttribute('target'), '_blank');
  await shot(page, 'desktop-detail-open');
  await page.locator('.detail__back').click();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.waitForTimeout(300);
  assert.equal((await mapState(page)).selected, 0);
  assert.equal(new URL(page.url()).searchParams.has('place'), false);
  summary.desktop.zoomAndMarker = { beforeZoom, afterZoom, clickedMarker: firstMarkerLabel, openedTitle };

  // 共享地点：东京塔 → 两段故事、两套现实辨析、一枚分格图钉
  await page.goto(`${BASE}?place=tokyotower`, { waitUntil: 'networkidle' });
  await ready(page);
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(800);
  assert.equal(await page.locator('.detail__title').innerText(), '东京塔');
  assert.equal(await page.locator('.appearance').count(), 2);
  assert.ok((await page.locator('.dedupe-note').innerText()).includes('2 段故事'));
  assert.equal(await page.locator('.reality-card').count(), 2);
  const sharedWorkNames = await page.locator('.appearance__work-name').allTextContents();
  assert.ok(sharedWorkNames[0].includes('龙族') && sharedWorkNames[1].includes('名侦探柯南'));
  assert.notEqual(await page.locator('.appearance .reality-card p').nth(0).innerText(), await page.locator('.appearance .reality-card p').nth(1).innerText());
  const sharedColors = await page
    .locator('.map-marker.is-selected .marker__segment--slice')
    .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fill));
  assert.deepEqual(sharedColors, ['rgb(179, 58, 48)', 'rgb(39, 93, 138)']);
  const sharedDrawer = await page.locator('.detail-drawer').boundingBox();
  const sharedMarker = await page.locator('.map-marker.is-selected').boundingBox();
  assert.ok(sharedMarker && sharedDrawer && sharedMarker.x + sharedMarker.width < sharedDrawer.x - 40);
  await shot(page, 'desktop-shared-tokyotower');
  summary.desktop.shared = { sharedColors, sharedDrawer: { x: sharedDrawer?.x, width: sharedDrawer?.width } };

  // 分享链接
  await page.locator('.icon-button[aria-label="复制这个地点的链接"]').click();
  await page.waitForSelector('.toast');
  const copiedLink = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(copiedLink.includes('place=tokyotower'), copiedLink);
  assert.ok(!copiedLink.includes('q='));

  // 共享地点详情打开时只取消《龙族》：柯南场景留下，图钉变成柯南蓝
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(280);
  await page.locator('.filter-work').nth(0).click();
  await page.waitForFunction(() => document.querySelectorAll('.appearance').length === 1, undefined, { timeout: 5000 });
  assert.equal(await page.locator('.detail__title').innerText(), '东京塔');
  assert.equal(await page.locator('.dedupe-note').count(), 0);
  assert.ok((await page.locator('.appearance__work-name').innerText()).includes('名侦探柯南'));
  assert.ok(!(await page.locator('.appearance__work-name').innerText()).includes('龙族'));
  const conanTowerColor = await page.locator('.map-marker.is-selected .marker__ring').evaluate((el) => getComputedStyle(el).fill);
  assert.equal(conanTowerColor, 'rgb(39, 93, 138)');
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  // 再取消《你的名字。》，只留下柯南。
  await page.locator('.filter-work').nth(2).click();
  await waitForPlaces(page, 40);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan');
  await shot(page, 'desktop-shared-conan-only');
  // 再取消柯南：全部清空，详情与选中状态一起收起
  await page.locator('.filter-work').nth(1).click();
  await page.waitForSelector('.map-empty');
  await page.waitForFunction(() => !document.querySelector('.detail-drawer'), undefined, { timeout: 5000 });
  assert.equal(new URL(page.url()).searchParams.get('works'), 'none');
  assert.equal(new URL(page.url()).searchParams.has('place'), false);
  await page.locator('.filter-popover__bulk-actions button', { hasText: '全选' }).click();
  await waitForPlaces(page, 100);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.filter-popover', { state: 'detached' });

  // 关于弹层：随数据更新、焦点与 Esc
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await page.locator('.about-trigger').click();
  await page.waitForSelector('.about-dialog');
  await page.waitForTimeout(350);
  const aboutText = (await page.locator('.about-dialog').innerText()).replace(/\s+/g, ' ');
  assert.ok(aboutText.includes('龙族') && aboutText.includes('名侦探柯南'));
  assert.ok(aboutText.includes('100 处故事地点') && aboutText.includes('3 部作品'));
  assert.ok(aboutText.includes('当前有 4 处现实地点'));
  assert.ok(aboutText.includes('项目地址') && aboutText.includes('github.com/siyu-sug/junrei-atlas'));
  assert.ok(aboutText.includes('342788389@qq.com'));
  assert.ok(aboutText.includes('QQ 群') && aboutText.includes('904538320'));
  assert.ok(aboutText.includes('街道底图') && aboutText.includes('国土地理院淡色地图'));
  assert.ok(aboutText.includes('场景插画') && aboutText.includes('AI 艺术演绎'));
  const projectLink = page.locator('.about-dialog a[href="https://github.com/siyu-sug/junrei-atlas"]');
  const emailLink = page.locator('.about-dialog a[href="mailto:342788389@qq.com"]');
  assert.equal(await projectLink.count(), 1);
  assert.equal(await projectLink.getAttribute('target'), '_blank');
  assert.match((await projectLink.getAttribute('rel')) ?? '', /noreferrer.*noopener/);
  assert.equal(await emailLink.count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('about-dialog__close')), true);
  await shot(page, 'desktop-about');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.about-dialog', { state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('about-trigger')), true);
  await context.close();
}

// ───────────────────────── 键盘、滚轮与拖拽 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);

  await page.locator('.map-marker[aria-label^="小樽运河"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.detail-drawer .detail');
  assert.equal(await page.locator('.detail__title').innerText(), '小樽运河');
  await page.locator('.detail__back').click();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.waitForTimeout(900);
  await page.locator('.map-control').last().click();
  await waitForHome(page);

  const mapBox = await page.locator('.map-panel').boundingBox();
  assert.ok(mapBox);
  const initial = await mapState(page);
  assert.match(initial.transform, /^translate\(0,0\) scale\(1\)$/);
  await page.mouse.move(mapBox.x + mapBox.width * 0.5, mapBox.y + mapBox.height * 0.55);
  await page.mouse.wheel(0, -520);
  await page.waitForTimeout(450);
  const afterWheel = await mapState(page);
  assert.ok(zoomFromTransform(afterWheel.transform) > 1, 'wheel should zoom the map');
  await page.mouse.move(mapBox.x + mapBox.width * 0.5, mapBox.y + mapBox.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(mapBox.x + mapBox.width * 0.42, mapBox.y + mapBox.height * 0.54, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const afterDrag = await mapState(page);
  assert.notEqual(afterDrag.transform, afterWheel.transform, 'drag should pan the map');
  summary.desktop.wheelDrag = { initial: initial.transform, afterWheel: afterWheel.transform, afterDrag: afterDrag.transform };
  await context.close();
}

// ───────────────────────── 浏览器前进 / 后退 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  const initialHistoryLength = await page.evaluate(() => history.length);

  // 用户筛选是第一条可返回的历史记录。
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(280);
  await page.locator('.filter-work').nth(0).click();
  await waitForPlaces(page, 58);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.filter-popover', { state: 'detached' });
  await page.waitForTimeout(350);

  // 打开地点详情是第二条可返回的历史记录。
  const firstMarker = page.locator('.map-marker[aria-label^="八丈岛"]');
  const firstMarkerLabel = (await firstMarker.getAttribute('aria-label')) ?? '';
  await firstMarker.locator('.marker__ring').click();
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(800);
  const openedTitle = await page.locator('.detail__title').innerText();
  const detailSearch = new URL(page.url()).search;
  const placeId = new URL(page.url()).searchParams.get('place');
  assert.ok(placeId);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  const afterActionsHistoryLength = await page.evaluate(() => history.length);
  assert.equal(afterActionsHistoryLength, initialHistoryLength + 2);

  // 后退一次：关掉详情，筛选保持「柯南 + 你的名字。」。
  await page.goBack();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.waitForFunction(() => document.querySelectorAll('.map-marker').length === 58, undefined, { timeout: 5000 });
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  assert.equal(new URL(page.url()).searchParams.has('place'), false);
  assert.equal((await mapState(page)).represented, 58);

  // 再后退一次：恢复初始的三部作品。
  await page.goBack();
  await waitForPlaces(page, 100);
  await page.waitForTimeout(300);
  assert.equal(new URL(page.url()).search, '');
  assert.equal((await mapState(page)).selected, 0);

  // 前进两次：先恢复「柯南 + 你的名字。」，再恢复同一个地点详情。
  await page.goForward();
  await waitForPlaces(page, 58);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'conan,your-name');
  await page.goForward();
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.detail__title').innerText(), openedTitle);
  assert.equal(new URL(page.url()).search, detailSearch);
  assert.equal((await mapState(page)).selected, 1);

  // 取消柯南后，详情里的八丈岛失去所属作品而收起；这一步只应新增一条历史记录。
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(280);
  const beforeInvalidatingFilter = await page.evaluate(() => history.length);
  await page.locator('.filter-work').nth(1).click();
  await waitForPlaces(page, 19);
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.waitForTimeout(150);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'your-name');
  assert.equal(new URL(page.url()).searchParams.has('place'), false);
  assert.equal(await page.evaluate(() => history.length), beforeInvalidatingFilter + 1);

  // 返回后，筛选和被自动收起的详情一起恢复。
  await page.goBack();
  await page.waitForSelector('.detail-drawer .detail');
  assert.equal(new URL(page.url()).search, detailSearch);
  assert.equal(await page.locator('.detail__title').innerText(), openedTitle);
  summary.desktop.history = {
    initialHistoryLength,
    afterActionsHistoryLength,
    beforeInvalidatingFilter,
    marker: firstMarkerLabel,
    placeId,
    openedTitle,
  };
  await context.close();
}

// ───────────────────────── 地图细节与高倍率 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  const page = await preparePage(context);
  const requestedUrls = [];
  page.on('request', (request) => requestedUrls.push(request.url()));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  const plus = page.locator('.map-control').first();
  const labelCounts = async () => ({
    regions: await page.locator('.map-region-label').count(),
    prefectures: await page.locator('.map-prefecture-label').count(),
    cities: await page.locator('.map-city-label').count(),
    municipalities: await page.locator('.map-municipality').count(),
    municipalityLabels: await page.locator('.map-municipality-label').count(),
    streetTiles: await page.locator('.map-street-tile').count(),
    autoMarkers: await page.locator('.marker-pill').evaluateAll(
      (nodes) => nodes.filter((node) => getComputedStyle(node).opacity === '1').length,
    ),
  });

  const initial = await mapState(page);
  assert.equal(initial.markers, 100);
  assert.equal(initial.clusters, 0);
  const initialLabels = await labelCounts();
  assert.equal(initialLabels.regions, 8);
  assert.equal(initialLabels.prefectures, 0);
  assert.equal(initialLabels.cities, 0);
  assert.equal(initialLabels.municipalities, 0);
  assert.equal(initialLabels.municipalityLabels, 0);
  assert.equal(initialLabels.streetTiles, 0);
  assert.equal(
    requestedUrls.some((url) => url.includes('japan-municipalities.topojson')),
    false,
    'the optional municipality layer must stay unloaded at country scale',
  );
  assert.equal(
    requestedUrls.some((url) => url.includes('cyberjapandata.gsi.go.jp')),
    false,
    'the street-level GSI tiles must stay unloaded before high zoom',
  );

  const waitForStreetTiles = async (expectedZoom) => {
    // 缩放动画结束后瓦片层级还会延迟 180ms 切换；等到目标层级的整批瓦片都加载完，
    // 避免把上一层级（已缩放）的旧瓦片截图下来。
    await page.waitForSelector(`.map-street-tile[href*="/pale/${expectedZoom}/"]`, { timeout: 20000 });
    await page.waitForFunction(
      (zoom) => {
        const tiles = Array.from(document.querySelectorAll('.map-street-tile'));
        return (
          tiles.length > 0 &&
          tiles.every(
            (tile) =>
              (tile.getAttribute('href') ?? '').includes(`/pale/${zoom}/`) &&
              (tile.hasAttribute('data-loaded') || tile.hasAttribute('data-failed')),
          )
        );
      },
      expectedZoom,
      { timeout: 30000 },
    );
    await page.waitForTimeout(300);
  };

  let prefectureZoom;
  let municipalityZoom;
  let cityZoom;
  let maxZoom;
  for (let index = 1; index <= 14; index += 1) {
    await plus.click();
    await page.waitForTimeout(420);
    const state = await mapState(page);
    assert.ok(state.markers > 0 && state.markers <= 100, 'visible markers are culled as the viewport tightens');
    assert.ok(state.countText.includes('100 个地点'), 'HUD keeps the total of 100 places');
    assert.equal(state.clusters, 0);
    if (index === 3) {
      prefectureZoom = { state, labels: await labelCounts() };
      assert.ok(prefectureZoom.labels.prefectures > 0, 'prefecture names should appear when zoomed in');
      await shot(page, 'desktop-detail-prefecture-zoom');
    }
    if (index === 5) {
      await page.waitForSelector('.map-municipality', { timeout: 15000 });
      municipalityZoom = { state, labels: await labelCounts() };
      assert.ok(municipalityZoom.labels.municipalities > 0, 'municipality boundaries should load at city scale');
      assert.equal(municipalityZoom.labels.streetTiles, 0, 'street tiles start only at 8.5x');
      assert.equal(
        requestedUrls.some((url) => url.includes('japan-municipalities.topojson')),
        true,
        'municipality layer should be fetched lazily when zoomed in',
      );
      await shot(page, 'desktop-detail-municipality-zoom');
    }
    if (index === 6) {
      await waitForStreetTiles(9);
      cityZoom = { state, labels: await labelCounts() };
      assert.ok(cityZoom.labels.cities > 0, 'city labels should appear at city scale');
      assert.ok(cityZoom.labels.municipalities > 0, 'municipality boundaries should stay visible');
      assert.ok(cityZoom.labels.municipalityLabels > 0, 'municipality names should appear at high zoom');
      assert.ok(cityZoom.labels.autoMarkers > 0, 'non-overlapping marker labels should open automatically');
      assert.ok(cityZoom.labels.streetTiles > 0, 'GSI pale street tiles should appear at high zoom');
      assert.equal(
        requestedUrls.some((url) => url.includes('cyberjapandata.gsi.go.jp')),
        true,
        'the street tile layer should be fetched on demand',
      );
      await shot(page, 'desktop-detail-city-zoom');
    }
    if (index === 14) {
      await waitForStreetTiles(14);
      maxZoom = { state, labels: await labelCounts() };
      assert.ok(zoomFromTransform(state.transform) >= 255.99, state.transform);
      assert.equal(await plus.isDisabled(), true);
      assert.ok(maxZoom.labels.cities > 0);
      assert.ok(maxZoom.labels.autoMarkers > 0);
      assert.ok(maxZoom.labels.municipalities > 0);
      assert.ok(maxZoom.labels.streetTiles > 0);
      await shot(page, 'desktop-max-zoom');
    }
  }

  await page.locator('.map-control').last().click();
  await waitForHome(page);
  assert.match((await mapState(page)).transform, /^translate\(0,0\) scale\(1\)$/);
  const resetLabels = await labelCounts();
  assert.equal(resetLabels.regions, 8);
  assert.equal(resetLabels.streetTiles, 0);
  summary.desktop.detailZoom = {
    initialLabels,
    prefectureZoom,
    municipalityZoom,
    cityZoom,
    maxZoom,
  };
  await context.close();
}

// ───────────────────────── 手机端 390 × 844 ─────────────────────────
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
  });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await shot(page, 'mobile-map-390');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const mapBox = await page.locator('.map-panel').boundingBox();
  assert.ok(mapBox && Math.round(mapBox.x) === 10 && Math.round(mapBox.y) === 70 && Math.round(mapBox.width) === 370);
  assert.equal(await page.locator('.hero').count(), 0);
  assert.equal(await page.locator('.place-card').count(), 0);
  assert.equal((await mapState(page)).represented, 100);
  summary.mobile.mapBox = mapBox;
  const mobileTargets = await page
    .locator('.brand, .explore-trigger, .about-trigger, .filter-trigger, .map-control, .map-legend__toggle')
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          className: node.getAttribute('class'),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      }),
    );
  assert.deepEqual(
    mobileTargets.filter((target) => target.width < 44 || target.height < 44),
    [],
    'primary mobile controls should have at least 44px touch targets',
  );
  summary.mobile.touchTargets = mobileTargets;
  const mobileFonts = await page.evaluate(() => ({
    faces: [...document.fonts].map((face) => ({ family: face.family, status: face.status })),
    resources: performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.endsWith('.woff2'))
      .map((entry) => entry.name.split('/').pop()),
  }));
  assert.equal(mobileFonts.faces.length, 3);
  assert.ok(mobileFonts.faces.every((face) => face.status === 'loaded'));
  assert.equal(mobileFonts.resources.length, 3, 'the subset build should load exactly three font files');
  summary.mobile.fonts = mobileFonts;

  // 手机作品筛选
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.waitForTimeout(300);
  const popover = await page.locator('.filter-popover').boundingBox();
  assert.ok(popover && popover.x >= 0 && popover.x + popover.width <= 390 && popover.y >= 0 && popover.y + popover.height <= 844, JSON.stringify(popover));
  const bulkTargets = await page.locator('.filter-popover__bulk-actions button').evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { text: node.textContent.trim(), width: Math.round(rect.width), height: Math.round(rect.height) };
    }),
  );
  assert.equal(bulkTargets.length, 2);
  assert.ok(bulkTargets.every((target) => target.width >= 44 && target.height >= 44));
  await shot(page, 'mobile-filter-390');
  await page.locator('.filter-work').nth(0).click();
  await page.locator('.filter-work').nth(2).click();
  await waitForPlaces(page, 40);
  assert.deepEqual((await mapState(page)).workKey, ['名侦探柯南']);
  assert.deepEqual(
    await page.locator('.map-marker').evaluateAll((nodes) => [
      ...new Set(nodes.map((node) => node.style.getPropertyValue('--marker-color'))),
    ]),
    ['#275d8a'],
  );
  await shot(page, 'mobile-filter-conan-only');
  await page.locator('.filter-work').nth(0).click();
  await waitForPlaces(page, 82);
  await page.locator('.filter-popover__bulk-actions button', { hasText: '清空' }).click();
  await page.waitForSelector('.map-empty');
  await page.locator('.filter-popover__bulk-actions button', { hasText: '全选' }).click();
  await waitForPlaces(page, 100);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.filter-popover', { state: 'detached' });

  // 点击蓝色单点图钉（八丈岛）打开全屏详情
  await page.locator('.map-marker[aria-label^="八丈岛"] .marker__ring').click();
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.detail__title').innerText(), '八丈岛');
  await page.waitForFunction(() => {
    const img = document.querySelector('.photo-slot--illustration img');
    return Boolean(img && img.complete && img.naturalWidth === 1024 && img.naturalHeight === 640);
  });
  assert.equal(await page.locator('.photo-slot--illustration img').count(), 1);
  let drawer = await page.locator('.detail-drawer').boundingBox();
  assert.ok(drawer && Math.round(drawer.x) === 0 && Math.round(drawer.y) === 0 && Math.round(drawer.width) === 390 && Math.round(drawer.height) === 844);
  assert.equal(await page.locator('.detail-back').count(), 0);
  assert.equal(await page.locator('.detail__back').innerText(), '返回地图');
  const detailTargets = await page
    .locator('.detail__back, .detail__topbar .icon-button, .detail__external')
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return { className: node.getAttribute('class'), width: Math.round(rect.width), height: Math.round(rect.height) };
      }),
    );
  assert.ok(detailTargets.every((target) => target.width >= 44 && target.height >= 44));
  summary.mobile.detailTargets = detailTargets;
  await shot(page, 'mobile-detail-top-390');
  const scrollInfo = await page.evaluate(() => {
    const el = document.querySelector('.detail__scroll');
    return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
  });
  assert.ok(scrollInfo.scrollHeight > scrollInfo.clientHeight * 1.4, JSON.stringify(scrollInfo));
  await page.evaluate(() => {
    const el = document.querySelector('.detail__scroll');
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(300);
  const bottomOverflow = await page.evaluate(() => {
    const el = document.querySelector('.detail__scroll');
    return el.scrollWidth > el.clientWidth + 1;
  });
  assert.equal(bottomOverflow, false);
  await shot(page, 'mobile-detail-bottom-390');

  // 详情里只保留外部地图跳转；手机端用「返回地图」退出全屏详情。
  assert.equal(await page.locator('.detail__locate').count(), 0);
  assert.equal(await page.locator('.detail__external').count(), 1);
  await page.locator('.detail__back').click();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.waitForTimeout(300);
  const afterBack = await mapState(page);
  assert.equal(afterBack.selected, 0);
  assert.equal(new URL(page.url()).searchParams.has('place'), false);
  assert.equal(afterBack.transform.includes('scale(7.8)'), true);
  assert.equal(await page.locator('.map-marker[aria-label^="八丈岛"]').count(), 1);
  await shot(page, 'mobile-map-after-back-390');
  summary.mobile.afterBack = { state: afterBack };

  // 手机直接打开柯南详情（用深链接验证）并截图
  await page.goto(`${BASE}?place=kiyomizu-dera`, { waitUntil: 'networkidle' });
  await ready(page);
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.detail__title').innerText(), '清水寺');
  await shot(page, 'mobile-detail-kiyomizu-390');
  await page.locator('.detail__back').click();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });

  // 手机关于弹层
  await page.locator('.about-trigger').click();
  await page.waitForSelector('.about-dialog');
  await page.waitForTimeout(350);
  const aboutBox = await page.locator('.about-dialog').boundingBox();
  assert.ok(aboutBox && aboutBox.x >= 0 && aboutBox.x + aboutBox.width <= 390 && aboutBox.y >= 0 && aboutBox.y + aboutBox.height <= 844);
  assert.equal(await page.evaluate(() => document.querySelector('.about-dialog__scroll').scrollHeight > document.querySelector('.about-dialog__scroll').clientHeight), true);
  const aboutTargets = await page.locator('.about-dialog__close, .about-dialog__done').evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { className: node.getAttribute('class'), width: Math.round(rect.width), height: Math.round(rect.height) };
    }),
  );
  assert.ok(aboutTargets.length === 2 && aboutTargets.every((target) => target.width >= 44 && target.height >= 44));
  await shot(page, 'mobile-about-390');
  await page.locator('.about-dialog__done').click();
  await page.waitForSelector('.about-dialog', { state: 'detached' });
  await context.close();
}

// ───────────────────────── 第三部作品《你的名字。》 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await page.locator('.filter-trigger').click();
  await page.waitForSelector('.filter-popover');
  await page.locator('.filter-work').nth(0).click();
  await page.locator('.filter-work').nth(1).click();
  await waitForPlaces(page, 19);
  await page.waitForTimeout(300);
  assert.deepEqual((await mapState(page)).workKey, ['你的名字。']);
  assert.equal(new URL(page.url()).searchParams.get('works'), 'your-name');
  const yourNameColors = await page.locator('.map-marker').evaluateAll((nodes) => [
    ...new Set(nodes.map((node) => node.style.getPropertyValue('--marker-color'))),
  ]);
  assert.deepEqual(yourNameColors, ['#6b4c9a']);
  await shot(page, 'desktop-filter-your-name');
  await page.keyboard.press('Escape');

  await page.goto(`${BASE}?place=suga-shrine`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForFunction(() => {
    const img = document.querySelector('.photo-slot--illustration img');
    return Boolean(img && img.complete && img.naturalWidth === 1024 && img.naturalHeight === 640);
  });
  assert.equal(await page.locator('.detail__title').innerText(), '须贺神社 · 男坂');
  assert.equal(await page.locator('.appearance').count(), 1);
  assert.match(await page.locator('.appearance__synopsis').innerText(), /彗星|泷|三叶/);
  await shot(page, 'desktop-your-name-suga');

  await page.goto(`${BASE}?place=itomori`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.detail-drawer .detail');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.detail__title').innerText(), '糸守町（架空）');
  assert.equal(await page.locator('.status-badge').innerText(), '虚构设定');
  assert.equal(await page.locator('.detail__external').count(), 0, 'fictional Itomori has no external map link');
  await shot(page, 'desktop-your-name-itomori');
  summary.features.yourName = { places: 19, color: '#6b4c9a', profile: 'suga-shrine', fictional: 'itomori' };
  await context.close();
}

// ───────────────────────── 探索、清单、路线与打印 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await page.locator('.explore-trigger').click();
  await page.waitForSelector('.explore-panel');
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => document.activeElement?.matches('.explore-search input')), true);
  assert.equal(await page.locator('.explore-result').count(), 100);
  await page.locator('.explore-search input').fill('清水寺');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.explore-result').count(), 1);
  assert.match(await page.locator('.explore-result').innerText(), /清水寺[\s\S]*京都府/);
  await shot(page, 'explore-search-desktop');
  await page.locator('.explore-result').click();
  await page.waitForSelector('.detail-drawer .detail');
  assert.equal(await page.locator('.explore-panel').count(), 0);
  assert.equal(await page.locator('.detail__title').innerText(), '清水寺');
  await page.locator('.detail__back').click();
  await page.waitForSelector('.detail-drawer', { state: 'detached' });
  await page.locator('.explore-trigger').click();
  await page.locator('.explore-search__clear').click();
  await page.locator('.explore-chip').filter({ hasText: '虚构设定' }).click();
  await waitForPlaces(page, 10);
  assert.equal(await page.locator('.explore-result').count(), 10);
  assert.equal(await page.locator('.explore-chip[aria-pressed="true"]').innerText().then((text) => text.includes('虚构设定')), true);
  assert.equal(new URL(page.url()).searchParams.get('kind'), 'fiction');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.explore-panel', { state: 'detached' });
  assert.equal((await mapState(page)).countText.includes('10 个地点'), true);
  summary.features.search = { results: 10, category: 'fiction', url: page.url() };
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);

  // 想去 / 已去过：详情里标记、刷新后保留
  await page.goto(`${BASE}?place=tokyotower`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.detail-drawer .detail');
  await page.locator('.detail__mark--want').click();
  assert.equal(await page.locator('.detail__mark--want').getAttribute('aria-pressed'), 'true');
  await page.locator('.detail__mark--visited').click();
  assert.equal(await page.locator('.detail__mark--want').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('.detail__mark--visited').getAttribute('aria-pressed'), 'true');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.detail-drawer .detail');
  assert.equal(await page.locator('.detail__mark--visited').getAttribute('aria-pressed'), 'true');
  await page.goto(`${BASE}?place=kiyomizu-dera`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.detail-drawer .detail');
  await page.locator('.detail__mark--visited').click();
  await page.locator('.explore-trigger').click();
  await page.locator('.explore-tab').filter({ hasText: '我的清单' }).click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.explore-mark-row').count(), 2);
  assert.match((await page.locator('.explore-stats').innerText()).replace(/\s+/g, ' '), /已去过 2/);
  assert.equal(await page.locator('.detail-drawer').count(), 1, 'opening the overlay should not close the current detail');
  await shot(page, 'explore-list-desktop');

  // 打印 / 存为 PDF：虚拟清单只包含已标记地点
  await page.evaluate(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls += 1;
    };
  });
  await page.locator('.explore-print-button').click();
  assert.equal(await page.evaluate(() => window.__printCalls), 1);
  assert.equal(await page.locator('#pilgrimage-print-sheet .print-card').count(), 2);
  const printedText = await page.locator('#pilgrimage-print-sheet').innerText();
  assert.ok(printedText.includes('东京塔') && printedText.includes('清水寺'));
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.topbar').evaluate((node) => getComputedStyle(node).display), 'none');
  assert.equal(await page.locator('#pilgrimage-print-sheet').evaluate((node) => getComputedStyle(node).display), 'block');
  await page.emulateMedia({ media: 'screen' });

  // 路线：北 → 南地区顺序、Google 地图多站 URL、两日切分
  await page.locator('.explore-tab').filter({ hasText: '巡礼路线' }).click();
  await page.locator('.explore-route-controls button').filter({ hasText: '已去过' }).click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.explore-route-day').count(), 1);
  assert.deepEqual(await page.locator('.explore-route-stop strong').allInnerTexts(), ['东京塔', '清水寺']);
  const mapLink = await page.locator('.explore-map-link').first().getAttribute('href');
  const directions = new URL(mapLink ?? '');
  assert.equal(directions.hostname, 'www.google.com');
  assert.equal(directions.pathname, '/maps/dir/');
  assert.ok(directions.searchParams.get('origin')?.startsWith('35.658'));
  assert.ok(directions.searchParams.get('destination')?.startsWith('34.994'));
  assert.equal(directions.searchParams.get('travelmode'), 'driving');
  await shot(page, 'explore-route-desktop');
  await page.locator('.explore-route-controls button').filter({ hasText: /^2 天$/ }).click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.explore-route-day').count(), 2);
  assert.deepEqual(await page.locator('.explore-route-day').evaluateAll((nodes) => nodes.map((node) => node.querySelectorAll('.explore-route-stop').length)), [1, 1]);
  summary.features.marks = { stored: await page.evaluate(() => JSON.parse(localStorage.getItem('junrei-atlas:journey:v1') ?? '{}')), printed: 2 };
  summary.features.route = { oneDay: ['东京塔', '清水寺'], twoDays: [1, 1], googleMaps: mapLink };
  await context.close();
}

// ───────────────────────── 附近地点（模拟东京站定位） ─────────────────────────
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    geolocation: { latitude: 35.681236, longitude: 139.767125 },
    permissions: ['geolocation'],
  });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await page.locator('.explore-trigger').click();
  await page.waitForSelector('.explore-panel');
  await page.locator('.explore-nearby__button').click();
  await page.waitForSelector('.explore-result__distance');
  await page.waitForTimeout(250);
  const nearby = await page.locator('.explore-result').evaluateAll((nodes) =>
    nodes.map((node) => ({
      name: node.querySelector('strong')?.textContent ?? '',
      km: Number(node.querySelector('.explore-result__distance')?.getAttribute('data-distance-km')),
    })),
  );
  assert.equal(nearby.length, 100);
  assert.equal(nearby[0].name, 'JR 东京站');
  assert.ok(nearby.every((entry, index) => Number.isFinite(entry.km) && (index === 0 || entry.km >= nearby[index - 1].km)));
  assert.match(await page.locator('.explore-geo-message').innerText(), /位置只在本机计算/);
  await shot(page, 'explore-nearby-mobile');
  summary.features.nearby = { nearest: nearby[0], count: nearby.length };
  await context.close();
}

// ───────────────────────── PWA：外壳预缓存 + 完全离线打开详情 ─────────────────────────
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
  const page = await preparePage(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => {
    for (const key of await caches.keys()) {
      const cache = await caches.open(key);
      const urls = (await cache.keys()).map((request) => request.url);
      if (
        urls.some((url) => url.endsWith('/index.html')) &&
        urls.some((url) => /\/assets\/index-.+\.js$/.test(url)) &&
        urls.some((url) => url.endsWith('.woff2')) &&
        urls.some((url) => url.endsWith('/japan-prefectures.geojson'))
      ) {
        return true;
      }
    }
    return false;
  });
  const manifest = await page.evaluate(async () => {
    const response = await fetch('./manifest.webmanifest');
    return response.json();
  });
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.icons.length, 2);
  assert.equal(await page.locator('link[rel="manifest"]').count(), 1);
  await page.locator('.explore-trigger').click();
  await page.waitForSelector('.explore-panel');
  assert.ok((await page.locator('.explore-pwa-status').innerText()).includes('离线资源已缓存'));
  await page.keyboard.press('Escape');

  // 在线访问一次详情，使插画进入运行时缓存；然后彻底断网，新开页面读取同一深链接。
  await page.goto(`${BASE}?place=tokyotower`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.photo-slot--illustration img');
  await page.waitForFunction(() => {
    const img = document.querySelector('.photo-slot--illustration img');
    return Boolean(img && img.complete && img.naturalWidth === 1024);
  });
  await page.waitForTimeout(400);
  await context.setOffline(true);
  const offline = await preparePage(context);
  await offline.goto(`${BASE}?place=tokyotower`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await offline.waitForSelector('.detail__title', { timeout: 30000 });
  await offline.waitForSelector('.photo-slot--illustration img', { timeout: 30000 });
  await offline.waitForFunction(() => {
    const img = document.querySelector('.photo-slot--illustration img');
    return Boolean(img && img.complete && img.naturalWidth === 1024);
  });
  assert.equal(await offline.locator('.detail__title').innerText(), '东京塔');
  assert.ok((await offline.locator('.map-marker').count()) > 0);
  const offlineFonts = await offline.evaluate(() => [...document.fonts].map((face) => face.status));
  assert.deepEqual(offlineFonts, ['loaded', 'loaded', 'loaded']);
  await context.setOffline(false);
  summary.features.pwa = { manifest: manifest.name, icons: manifest.icons.length, offlineTitle: '东京塔', offlineFonts, cached: true };
  await context.close();
}

await browser.close();
assert.deepEqual(summary.consoleErrors, [], `browser console errors: ${summary.consoleErrors.join('\n')}`);
fs.writeFileSync(`${OUT}/e2e-summary.json`, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log('E2E CHECKS PASSED');
