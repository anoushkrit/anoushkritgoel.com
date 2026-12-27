// Usage, from the repo root: node .claude/skills/deploy-website/screenshot.mjs <base-url> <out-dir>
import { chromium } from "@playwright/test";

const [base = "http://localhost:8787", out = "test-results/shots"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
for (const [name, path] of [["home", "/"], ["details", "/details"], ["blog-post", "/blog/git-workflow-guide"], ["og", "/opengraph-image"]]) {
  const response = await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(response.status(), path, `${out}/${name}.png`);
}
await browser.close();
