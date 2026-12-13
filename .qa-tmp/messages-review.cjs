const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:5173';
const OUT = path.resolve(__dirname);
fs.mkdirSync(OUT, { recursive: true });

async function shot(page, name) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log('saved', name);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];

  // ---------- Desktop light ----------
  let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  let page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await shot(page, 'desktop-thread');
  await page.screenshot({ path: path.join(OUT, 'desktop-thread-full.png'), fullPage: true });

  // geometry report
  const geo = await page.evaluate(() => {
    const pick = (sel) => document.querySelector(sel);
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom) };
    };
    const log = pick('[role="log"]');
    const panel = log?.closest('.rounded-3xl');
    const cs = log ? getComputedStyle(log) : null;
    return {
      panel: box(panel),
      log: box(log),
      logMaxH: cs?.maxHeight,
      logScroll: log ? { scrollH: log.scrollHeight, clientH: log.clientHeight } : null,
      bubbles: Array.from(document.querySelectorAll('[role="log"] > div > div')).map((b) => ({
        bg: getComputedStyle(b).backgroundColor,
        color: getComputedStyle(b).color,
        fs: getComputedStyle(b).fontSize,
        w: Math.round(b.getBoundingClientRect().width),
      })),
    };
  });
  console.log('GEO', JSON.stringify(geo, null, 2));

  // empty-selection state
  await page.goto(`${BASE}/messages`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await shot(page, 'desktop-no-selection');

  // dark mode
  await ctx.close();
  ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await ctx.newPage();
  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.querySelector('button[aria-label*="theme" i], button[title*="theme" i]')?.click());
  await page.waitForTimeout(500);
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  console.log('dark toggled:', isDark);
  await shot(page, 'desktop-thread-dark');
  await ctx.close();

  // ---------- Mobile ----------
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page = await ctx.newPage();
  await page.goto(`${BASE}/messages`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await shot(page, 'mobile-list');
  await page.screenshot({ path: path.join(OUT, 'mobile-list-full.png'), fullPage: true });

  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await shot(page, 'mobile-thread');
  await page.screenshot({ path: path.join(OUT, 'mobile-thread-full.png'), fullPage: true });

  const mgeo = await page.evaluate(() => {
    const log = document.querySelector('[role="log"]');
    const form = document.querySelector('form');
    const tabbar = document.querySelector('nav[aria-label*="bottom" i], [class*="fixed bottom-0"]');
    const r = (el) => el ? (b => ({ top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }))(el.getBoundingClientRect()) : null;
    return {
      innerH: window.innerHeight,
      docH: document.documentElement.scrollHeight,
      log: r(log),
      logScroll: log ? { scrollH: log.scrollHeight, clientH: log.clientHeight } : null,
      composer: r(form),
      tabbarPresent: !!tabbar,
      tabbarRect: r(tabbar),
      stickyHeader: r(document.querySelector('[class*="sticky"]')),
    };
  });
  console.log('MGEO', JSON.stringify(mgeo, null, 2));
  await ctx.close();

  console.log('CONSOLE ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})();
