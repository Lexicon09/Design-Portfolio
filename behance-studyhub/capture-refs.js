const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  const urls = [
    {
      name: 'swiftpay',
      url: 'https://www.behance.net/gallery/187334383/SwiftPay-Banking-App-A-Comprehensive-Case-Study?tracking_source=project_owner_other_projects'
    },
    {
      name: 'groupsave',
      url: 'https://www.behance.net/gallery/213136627/Group-saving-app-comprehensive-case-study'
    }
  ];

  for (const item of urls) {
    console.log('Opening', item.name);
    await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(4000);

    // Dismiss any login/cookie modal if present
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(500);

    // Scroll down to load all lazy images
    for (let y = 0; y < 12000; y += 900) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
      await page.waitForTimeout(350);
    }

    const modules = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((im) => im.naturalWidth >= 700)
        .map((im, i) => ({
          i,
          w: im.naturalWidth,
          h: im.naturalHeight,
          alt: im.alt,
          src: im.src
        }));
    });

    console.log(item.name, 'title:', await page.title(), 'modules:', modules.length);
    for (const m of modules.slice(0, 12)) {
      console.log(`  [${m.i}] ${m.w}x${m.h} ${m.src.slice(0, 90)}`);
    }

    // Screenshot first 4 large image modules directly if possible
    const imgLocators = page.locator('img');
    const count = await imgLocators.count();
    let saved = 0;
    for (let idx = 0; idx < count && saved < 5; idx++) {
      const el = imgLocators.nth(idx);
      const box = await el.boundingBox().catch(() => null);
      if (box && box.width >= 700 && box.height >= 250) {
        await el.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await el.screenshot({ path: path.join(__dirname, 'refs', `${item.name}-m${saved + 1}.png`) });
        saved++;
      }
    }
    console.log('Saved screenshots for', item.name, ':', saved);
  }

  await browser.close();
})();
