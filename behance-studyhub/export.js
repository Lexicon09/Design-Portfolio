const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const exportsDir = path.join(__dirname, 'exports');
  fs.mkdirSync(exportsDir, { recursive: true });

  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 1000 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();

  const fileUrl = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/');
  await page.goto(fileUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);

  const slides = page.locator('.slide');
  const count = await slides.count();

  for (let i = 0; i < count; i++) {
    const slide = slides.nth(i);
    const name = await slide.getAttribute('data-export-name');
    const box = await slide.boundingBox();
    const outPath = path.join(exportsDir, `${name}.png`);
    await slide.screenshot({ path: outPath });
    console.log(`Exported ${name}.png (${Math.round(box.width)}x${Math.round(box.height)} CSS px -> ${Math.round(box.width * 2)}x${Math.round(box.height * 2)} px @2x)`);
  }

  await browser.close();
})();
