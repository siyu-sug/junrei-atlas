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

function readLocations(file) {
  const text = fs.readFileSync(file, 'utf8');
  return [...text.matchAll(/id: "([^"]+)",\n    name: "([^"]+)",/g)].map((match) => ({
    id: match[1],
    name: match[2],
    file,
  }));
}

const locations = [...readLocations('src/data/locations.ts'), ...readLocations('src/data/conanLocations.ts')];
assert.equal(locations.length, 82, 'expected 82 unique source locations');
assert.equal(new Set(locations.map((location) => location.id)).size, 82);
const sharedIds = new Set(['tokyotower', 'skytree', 'shibuya']);

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const report = { checked: 0, viewports: [], failures: [] };

async function checkViewport(name, viewport, mobile) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'zh-CN',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.map-prefecture');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  for (const expected of locations) {
    await page.evaluate((locationId) => {
      const url = new URL(window.location.href);
      url.searchParams.delete('works');
      url.searchParams.set('place', locationId);
      window.history.pushState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, expected.id);
    await page.waitForFunction(
      ({ locationId, title }) => {
        const url = new URL(window.location.href);
        return (
          url.searchParams.get('place') === locationId &&
          document.querySelector('.detail__title')?.textContent === title
        );
      },
      { locationId: expected.id, title: expected.name },
      { timeout: 5000 },
    );
    await page.waitForTimeout(110);

    const metrics = await page.evaluate((locationId) => {
      const drawer = document.querySelector('.detail-drawer');
      const scroll = document.querySelector('.detail__scroll');
      const content = document.querySelector('.detail__content');
      const drawerRect = drawer.getBoundingClientRect();
      const outOfBounds = [];
      if (content) {
        for (const el of content.querySelectorAll('*')) {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (rect.right > drawerRect.right + 1 || rect.left < drawerRect.left - 1) {
            const cls = String(el.className?.baseVal ?? el.className ?? '').split(' ')[0];
            outOfBounds.push(`${el.tagName}.${cls} [${Math.round(rect.left)},${Math.round(rect.right)}]`);
          }
        }
      }
      const badge = document.querySelector('.status-badge')?.textContent?.trim() ?? '';
      return {
        id: locationId,
        title: document.querySelector('.detail__title')?.textContent ?? '',
        badge,
        appearanceCount: document.querySelectorAll('.appearance').length,
        chapterCount: document.querySelectorAll('.chapter-list li').length,
        hasPlaceholder: Boolean(document.querySelector('.photo-slot')),
        hasConceptPlaceholder: Boolean(document.querySelector('.photo-slot--concept')),
        hasExternal: Boolean(document.querySelector('.detail__external')),
        hasDedupeNote: Boolean(document.querySelector('.dedupe-note')),
        workBar: document.querySelector('.appearance__work-name')?.textContent ?? '',
        docOverflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollOverflowX: scroll.scrollWidth > scroll.clientWidth + 1,
        drawer: {
          x: Math.round(drawerRect.x),
          y: Math.round(drawerRect.y),
          w: Math.round(drawerRect.width),
          h: Math.round(drawerRect.height),
        },
        outOfBounds: [...new Set(outOfBounds)].slice(0, 5),
      };
    }, expected.id);

    const issues = [];
    if (!metrics.title) issues.push('missing title');
    if (metrics.appearanceCount < 1) issues.push('missing appearance');
    if (metrics.chapterCount < 1) issues.push('missing chapter');
    if (!metrics.hasPlaceholder) issues.push('missing image slot');
    if (metrics.docOverflowX || metrics.scrollOverflowX) issues.push('horizontal overflow');
    if (metrics.outOfBounds.length) issues.push(`content outside drawer: ${metrics.outOfBounds.join('; ')}`);
    if (metrics.badge === '虚构设定') {
      if (metrics.hasExternal) issues.push('fiction place exposes an external navigation link');
      if (!metrics.hasConceptPlaceholder) issues.push('fiction place missing concept-art slot');
    } else if (!metrics.hasExternal) {
      issues.push('real-world-adjacent place missing external map link');
    }
    if (sharedIds.has(expected.id)) {
      if (metrics.appearanceCount !== 2) issues.push(`shared place should show 2 works, got ${metrics.appearanceCount}`);
      if (!metrics.hasDedupeNote) issues.push('shared place missing dedupe note');
    } else if (metrics.appearanceCount !== 1) {
      issues.push(`single-work place should show 1 appearance, got ${metrics.appearanceCount}`);
    }
    if (mobile) {
      if (metrics.drawer.x !== 0 || metrics.drawer.y !== 0 || metrics.drawer.w !== 390 || metrics.drawer.h !== 844) {
        issues.push(`mobile drawer not full-screen: ${JSON.stringify(metrics.drawer)}`);
      }
    } else if (metrics.drawer.w !== 468 || metrics.drawer.x !== 956 || metrics.drawer.y !== 84) {
      issues.push(`desktop drawer bounds wrong: ${JSON.stringify(metrics.drawer)}`);
    }
    if (issues.length) report.failures.push({ viewport: name, ...metrics, issues });
    report.checked += 1;
  }
  report.viewports.push({ name, count: locations.length, pageErrors });
  await context.close();
}

try {
  await checkViewport('desktop-1440x900', { width: 1440, height: 900 }, false);
  await checkViewport('mobile-390x844', { width: 390, height: 844 }, true);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/content-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ checked: report.checked, viewports: report.viewports, failureCount: report.failures.length, failures: report.failures.slice(0, 5) }, null, 2));
  assert.equal(report.failures.length, 0, 'content check failures');
  console.log('CONTENT CHECKS PASSED');
} finally {
  await browser.close();
}
