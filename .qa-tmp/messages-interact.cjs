const { chromium } = require('playwright');
const path = require('path');
const BASE = 'http://localhost:5173';
const OUT = __dirname;

(async () => {
  const browser = await chromium.launch({ headless: true });

  // ---- Desktop dark ----
  let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  let page = await ctx.newPage();
  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'networkidle' });
  await page.click('button[aria-label^="Switch to"]').catch(() => {});
  await page.waitForTimeout(400);
  console.log('dark:', await page.evaluate(() => document.documentElement.classList.contains('dark')));
  await page.screenshot({ path: path.join(OUT, 'dark-thread.png') });
  await ctx.close();

  // ---- Desktop: fold check ----
  ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await ctx.newPage();
  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const fold = await page.evaluate(() => {
    const form = document.querySelector('form');
    const r = form.getBoundingClientRect();
    return { composerTop: Math.round(r.top), vh: window.innerHeight, belowFold: Math.round(r.top - window.innerHeight) };
  });
  console.log('DESKTOP FOLD', JSON.stringify(fold));

  // long thread on desktop
  await page.fill('textarea[aria-label="Your reply"]', 'One');
  await page.click('button[type="submit"]');
  for (let i = 2; i <= 8; i++) {
    await page.fill('textarea[aria-label="Your reply"]', `Message ${i} — a somewhat longer line to see how the stack behaves when there are many turns in the thread.`);
    await page.click('button[type="submit"]');
  }
  await page.waitForTimeout(500);
  const long = await page.evaluate(() => {
    const log = document.querySelector('[role="log"]');
    const form = document.querySelector('form');
    return {
      msgCount: log.querySelectorAll(':scope > div').length,
      logH: Math.round(log.getBoundingClientRect().height),
      scrollH: log.scrollHeight,
      clientH: log.clientHeight,
      atBottom: log.scrollHeight - log.clientHeight - log.scrollTop < 5,
      composerTop: Math.round(form.getBoundingClientRect().top),
      docH: document.documentElement.scrollHeight,
      vh: window.innerHeight,
      advisorAfterSend: (() => {
        const kids = Array.from(log.querySelectorAll(':scope > div'));
        const last = kids[kids.length - 1]?.querySelector('div')?.textContent ?? '';
        return last.slice(0, 40);
      })(),
    };
  });
  console.log('DESKTOP LONG', JSON.stringify(long, null, 2));
  await page.screenshot({ path: path.join(OUT, 'desktop-long.png') });
  await ctx.close();

  // ---- Mobile: long thread + tap targets ----
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page = await ctx.newPage();
  await page.goto(`${BASE}/messages?thread=thread-ISL-1042`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  for (let i = 0; i < 7; i++) {
    await page.fill('textarea[aria-label="Your reply"]', `Mobile message ${i} with enough words that it wraps across a few lines inside the bubble.`);
    await page.click('button[type="submit"]');
  }
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const log = document.querySelector('[role="log"]');
    const form = document.querySelector('form');
    const back = document.querySelector('button[aria-label="Back to all conversations"]');
    const send = document.querySelector('button[aria-label="Send message"]');
    const strip = Array.from(document.querySelectorAll('a')).find((a) => a.href.includes('/listings/') && a.textContent.includes('Sunrise'));
    const meta = strip?.querySelector('p:last-of-type');
    const rect = (el) => el ? (b => ({ top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width) }))(el.getBoundingClientRect()) : null;
    return {
      vh: window.innerHeight,
      docH: document.documentElement.scrollHeight,
      log: rect(log),
      logScroll: { scrollH: log.scrollHeight, clientH: log.clientHeight, atBottom: log.scrollHeight - log.clientHeight - log.scrollTop < 5 },
      composer: rect(form),
      back: rect(back),
      send: rect(send),
      stripMetaOverflow: meta ? { scrollW: meta.scrollWidth, clientW: meta.clientWidth, clipped: meta.scrollWidth > meta.clientWidth + 1, text: meta.textContent.trim().replace(/\s+/g, ' ') } : null,
      stripHeight: strip ? Math.round(strip.getBoundingClientRect().height) : null,
    };
  });
  console.log('MOBILE LONG', JSON.stringify(m, null, 2));
  await page.screenshot({ path: path.join(OUT, 'mobile-long.png') });

  // scroll the page to see if composer leaves the viewport
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
  const afterScroll = await page.evaluate(() => {
    const form = document.querySelector('form');
    const ta = document.querySelector('textarea[aria-label="Your reply"]');
    ta.focus();
    const r = form.getBoundingClientRect();
    return { composerTop: Math.round(r.top), composerBottom: Math.round(r.bottom), vh: window.innerHeight, scrollY: Math.round(window.scrollY) };
  });
  console.log('MOBILE AFTER SCROLL', JSON.stringify(afterScroll));
  await page.screenshot({ path: path.join(OUT, 'mobile-long-scrolled.png') });
  await ctx.close();

  await browser.close();
})();
