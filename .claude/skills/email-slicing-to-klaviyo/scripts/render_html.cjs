#!/usr/bin/env node
// Screenshot an HTML email mockup at 3x so it can be sliced like a Figma export.
//   node render_html.cjs <input.html> <output.png> [width=600] [scale=3]
// Needs Playwright (npm i playwright && npx playwright install chromium).
// Clip to the email's real height afterwards if the page has extra background below it.
const { chromium } = require('playwright');
const { resolve } = require('node:path');

(async () => {
  const [input, output, width = '600', scale = '3'] = process.argv.slice(2);
  if (!input || !output) {
    console.error('usage: node render_html.cjs <input.html> <output.png> [width] [scale]');
    process.exit(1);
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +width, height: 900 }, deviceScaleFactor: +scale });
  await page.goto('file://' + resolve(input));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.screenshot({ path: output, fullPage: true });
  await browser.close();
  console.log(`wrote ${output} (${width * scale}px wide)`);
})();
