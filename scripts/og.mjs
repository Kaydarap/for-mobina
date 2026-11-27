// Renders the link-preview image (heart scene) into public/og.png.
import puppeteer from 'puppeteer-core';
const url = process.argv[2] || 'http://localhost:4173/';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 5200));
await page.screenshot({ path: 'public/og.png' });
await browser.close();
