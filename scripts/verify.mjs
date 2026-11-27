// Mobile-viewport smoke test: intro -> tap -> reveal -> replay, plus lite & reduced-motion modes.
// usage: node scripts/verify.mjs <url> <outDir>
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'shots';
fs.mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function run(tag, query = '', reduced = false, vp = { width: 390, height: 844 }) {
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewport({ ...vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1');
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(url + query, { waitUntil: 'networkidle0' });
  const r = { tag };
  r.webgl = await page.evaluate(() => !!document.querySelector('#stage > canvas'));
  r.lite = await page.evaluate(() => document.body.classList.contains('lite'));
  await sleep(1200); await page.screenshot({ path: `${out}/${tag}-1-emerging.png` });
  await sleep(2800); await page.screenshot({ path: `${out}/${tag}-2-idle.png` });
  r.hint = await page.evaluate(() => getComputedStyle(document.querySelector('#hint')).opacity);
  r.overflowX = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth);
  // tap the heart with a real touch event
  await page.touchscreen.tap(vp.width / 2, vp.height * 0.45);
  await sleep(150);
  r.stateAfterTap = await page.evaluate(() => window.__state);
  await sleep(450); await page.screenshot({ path: `${out}/${tag}-3-burst.png` });
  await sleep(1300); await page.screenshot({ path: `${out}/${tag}-4-writing.png` });
  await sleep(4300); await page.screenshot({ path: `${out}/${tag}-5-final.png` });
  r.name = await page.evaluate(() => [...document.querySelectorAll('#name .l')].map((s) => s.textContent).join(''));
  r.nameLabel = await page.evaluate(() => document.querySelector('#name').getAttribute('aria-label'));
  r.msgOpacity = await page.evaluate(() => getComputedStyle(document.querySelector('#msg')).opacity);
  r.replayVisible = await page.evaluate(() => getComputedStyle(document.querySelector('#replay')).visibility);
  r.stateFinal = await page.evaluate(() => window.__state);
  r.title = await page.title();
  // replay
  const b = await page.$eval('#replay', (el) => { const q = el.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
  await page.touchscreen.tap(b[0], b[1]);
  await sleep(200);
  r.stateAfterReplay = await page.evaluate(() => window.__state);
  r.nameHiddenAfterReplay = await page.evaluate(() => getComputedStyle(document.querySelector('#name')).visibility);
  await sleep(3800); await page.screenshot({ path: `${out}/${tag}-6-replayed.png` });
  await page.touchscreen.tap(vp.width / 2, vp.height * 0.45);
  await sleep(300);
  r.secondTap = await page.evaluate(() => window.__state);
  // fps sample in final state
  await sleep(6000);
  r.fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(Math.round(n / 2)); })(); }));
  r.errors = errors;
  console.log(JSON.stringify(r));
  await page.close();
}

await run('webgl');
await run('lite', '?lite');
await run('reduced', '', true);
await run('android', '', false, { width: 360, height: 780 });
await browser.close();
