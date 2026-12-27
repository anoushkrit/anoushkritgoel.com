import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { search } from "../src/lib/search.mjs";

/** Paths listed in the sitemap. Its URLs carry the production domain, so keep only the path. */
async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

/** Collects uncaught errors and failed same-origin requests while the page is used. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const url = m.location().url;
    // Third-party failures (logo favicons, stock images) are reported but do not block a deploy.
    if (url.startsWith("http") && new URL(url).host !== new URL(page.url()).host) console.warn(`third-party: ${url}`);
    else errors.push(`console: ${m.text()} ${url}`);
  });
  page.on("response", (r) => {
    const sameOrigin = new URL(r.url()).host === new URL(page.url() || r.url()).host;
    if (sameOrigin && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

test.describe("every page", () => {
  test("loads without errors, has a title and heading, and fits the screen", async ({ page, request }) => {
    test.setTimeout(180_000);
    const paths = await sitemapPaths(request);
    expect(paths.length).toBeGreaterThan(10);
    const errors = watchErrors(page);
    for (const path of paths) {
      const response = await page.goto(path);
      expect.soft(response?.status(), path).toBe(200);
      await expect.soft(page, path).toHaveTitle(/Anoushkrit Goel/);
      await expect.soft(page.locator("h1").first(), path).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });

  test("internal links and images resolve", async ({ page, request }, info) => {
    test.skip(info.project.name !== "desktop", "same markup on both sizes");
    test.setTimeout(180_000);
    const targets = new Set<string>();
    for (const path of await sitemapPaths(request)) {
      await page.goto(path);
      const found = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement | HTMLImageElement>("a[href], img[src]")]
          .map((el) => (el instanceof HTMLAnchorElement ? el.href : el.src))
          .filter((u) => u.startsWith(location.origin))
          .map((u) => u.split("#")[0]),
      );
      found.forEach((u) => targets.add(u));
    }
    for (const url of targets) {
      expect.soft((await request.get(url)).status(), url).toBe(200);
    }
  });
});

test.describe("homepage", () => {
  test("facet tabs, publications, projects and roles respond to clicks", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: "Data Scientist", exact: true }).click();
    await expect(page.locator(".op-noun")).toHaveText("data scientist");

    await page.locator("#research button.op-card", { hasText: "TractoEmbed" }).click();
    await expect(page.locator("#research .op-pane h3")).toHaveText("TractoEmbed");
    await page.locator("#research").getByRole("button", { name: "Co-author", exact: true }).click();
    await expect(page.locator("#research button.op-card")).toHaveCount(2);

    await page.locator("#projects").getByRole("button", { name: "Industry", exact: true }).click();
    await page.locator("#projects button.op-card", { hasText: "Teresa Band" }).click();
    await expect(page.locator("#projects .op-pane h3")).toHaveText("Teresa Band");

    await page.locator("#experience button.op-card", { hasText: "Gamezop" }).click();
    await expect(page.locator("#experience .op-pane h3")).toHaveText("Gamezop");

    expect(errors).toEqual([]);
  });

  test("Google Scholar links carry a real profile ID", async ({ page }) => {
    for (const path of ["/"]) {
      await page.goto(path);
      const hrefs = await page.locator('a[href*="scholar.google"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      expect(hrefs.length, path).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(new URL(href).searchParams.get("user"), href).toMatch(/^[A-Za-z0-9_-]{12}$/);
      }
    }
  });
});

test.describe("served files", () => {
  test("security headers are set", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  test("crawler files are served and an unknown page is a 404", async ({ request }) => {
    for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/opengraph-image", "/blog/git-workflow-guide"]) {
      expect.soft((await request.get(path)).status(), path).toBe(200);
    }
    expect((await request.get("/no-such-page")).status()).toBe(404);
  });
});

// The counter lives in the Worker, so `next start` does not have it.
test.describe("visit counter", () => {
  const base = process.env.BASE_URL ?? "";
  test.skip(!base, "needs the Workers runtime");

  test("serves the badge and refuses other origins", async ({ request }) => {
    const badge = await request.get("/api/visits.svg");
    expect(badge.status()).toBe(200);
    expect(badge.headers()["content-type"]).toContain("image/svg+xml");
    expect((await request.post("/api/visit", { headers: { origin: "https://example.com" } })).status()).toBe(403);
  });

  // Writes a visit, so only against the local preview: the live total must stay real.
  test("adds a visit", async ({ request }, info) => {
    test.skip(!base.includes("localhost") || info.project.name !== "desktop", "local preview only");
    const count = async () => Number((await (await request.get("/api/visits.svg")).text()).match(/visits: ([\d,]+)/)![1].replace(/,/g, ""));
    const before = await count();
    expect((await request.post("/api/visit", { headers: { origin: new URL(base).origin } })).status()).toBe(204);
    expect(await count()).toBe(before + 1);
  });
});

test.describe("ask about my work", () => {
  test("ranks the expected source first and nothing for unrelated words", async ({ request }) => {
    const passages = await (await request.get("/ask-index.json")).json();
    expect(passages.some((p: { title: string }) => p.title === "TractoAware"), "submodule write-ups").toBe(true);
    for (const [question, expected] of [
      ["What is TractoEmbed?", /tractoembed/i],
      ["3D Slicer extension for tractography", /slicer/i],
      ["cardiac wearable with seismocardiogram", /teresa|tensr|cardiogram/i],
      ["breast cancer ultrasound app", /cadtnet/i],
      ["clickstream deposit prediction", /clickvision|gamezop/i],
      ["moon rover reinforcement learning", /vikram/i],
    ] as const) {
      expect.soft(search(passages, question)[0]?.title ?? "", question).toMatch(expected);
    }
    expect(search(passages, "banana pancake recipe")).toEqual([]);
  });

  // The answer endpoint is stubbed: tests must not spend the model allowance.
  test("shows sources and the answer", async ({ page }) => {
    await page.route("**/api/ask", (route) => route.fulfill({ json: { answer: "Stub answer [1]." } }));
    await page.goto("/ask", { waitUntil: "networkidle" });
    await page.getByLabel("Your question").fill("What is TractoEmbed?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByTestId("sources")).toContainText("TractoEmbed");
    await expect(page.getByText("Stub answer [1].")).toBeVisible();
  });

  test("the endpoint refuses other origins and empty questions", async ({ request }) => {
    const base = process.env.BASE_URL;
    test.skip(!base, "needs the Workers runtime");
    const origin = new URL(base!).origin;
    const foreign = await request.post("/api/ask", { headers: { origin: "https://example.com" }, data: { question: "TractoEmbed" } });
    expect(foreign.status()).toBe(403);
    expect((await request.post("/api/ask", { headers: { origin }, data: { question: "" } })).status()).toBe(400);
  });
});

test.describe("phone readability", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile", "phone only"));

  test("no text is under 12px, nothing is a placeholder and every page has its own title", async ({ page, request }) => {
    test.setTimeout(180_000);
    const titles = new Map<string, string>();
    for (const path of await sitemapPaths(request)) {
      await page.goto(path);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("body *")]
          .filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 1))
          .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12)
          .map((e) => e.textContent!.trim().slice(0, 30)),
      );
      expect.soft(small, path).toEqual([]);
      const title = await page.title();
      expect.soft(titles.get(title), `${path} shares its title`).toBeUndefined();
      titles.set(title, path);
    }
    await page.goto("/");
    expect(await page.locator(".op").innerText()).not.toMatch(/\[[^\]]+\]/);
  });

  test("tapping a card brings its details into view", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#research button.op-card", { hasText: "TractoEmbed" }).click();
    await expect(page.locator("#research .op-pane h3")).toBeInViewport();
  });
});
