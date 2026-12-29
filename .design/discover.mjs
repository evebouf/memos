// Find every screen with no manual list: crawl the running app (signed out, then signed in),
// following same-origin links, and collapse URLs that differ only by an id into one screen.
// Usage (from a dir that has @playwright/test or playwright): node discover.mjs <baseUrl> <out.json>
// Env: DESIGN_USER, DESIGN_PASSWORD, DESIGN_SIGNIN_PATH (default /auth), DESIGN_MAX (default 120 pages)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const req = createRequire(path.join(process.cwd(), "noop.js"));
let pw;
try { pw = req("@playwright/test"); } catch { pw = req("playwright"); }
const [base = "http://localhost:8081", out = "screens.discovered.json"] = process.argv.slice(2);
const MAX = Number(process.env.DESIGN_MAX || 120);
const origin = new URL(base).origin;

// An id-like path segment: long mixed token, uuid, or number.
const isId = (s) => /^[0-9]+$/.test(s) || /^[0-9a-f-]{20,}$/i.test(s) || (s.length >= 16 && /[A-Z]/.test(s) && /[a-z]/.test(s) && /^[A-Za-z0-9_-]+$/.test(s));
function pattern(u) {
  const url = new URL(u);
  const raw = url.pathname.split("/").filter(Boolean);
  // Date paths (.../2026/12 or .../2026/12/29) are one screen per depth: month view vs day view.
  const out = [];
  let dateParts = 0;
  for (const s of raw) {
    if (/^\d{4}$/.test(s) || (dateParts && /^\d{1,2}$/.test(s))) { dateParts++; continue; }
    out.push(isId(s) ? ":id" : s);
  }
  if (dateParts) out.push(dateParts >= 3 ? ":day" : ":month");
  // Keep word-like hashes (#preference = a settings section); drop id anchors (#comment-abc).
  const h = url.hash.slice(1);
  const keepHash = h && /^[a-z][a-z-]{1,30}$/.test(h) && !/comment/.test(h);
  return "/" + out.join("/") + (keepHash ? "#" + h : "");
}
const slug = (p) => (p === "/" ? "home" : p.replace(/^\//, "").replace(/[#/:]+/g, "-").replace(/-+$/, "")) || "home";

async function crawl(ctx, start, auth) {
  const seen = new Map();
  const queue = start.map((p) => origin + p);
  const page = await ctx.newPage();
  while (queue.length && seen.size < MAX) {
    const u = queue.shift();
    const pat = pattern(u);
    if (seen.has(pat)) continue;
    try { await page.goto(u, { waitUntil: "load", timeout: 15000 }); } catch { continue; }
    await page.waitForTimeout(900);
    const final = page.url();
    if (!final.startsWith(origin)) continue;
    const fpat = pattern(final);
    if (fpat !== pat && seen.has(fpat)) { seen.set(pat, { redirect: fpat }); continue; }
    seen.set(pat, { url: final.replace(origin, ""), auth, title: await page.title() });
    if (fpat !== pat) seen.set(fpat, seen.get(pat));
    const links = await page.$$eval("a[href]", (as) => as.map((a) => a.href));
    // Navigation that is done by buttons (section lists, tabs, sidebar items): click each one inside
    // navigation regions, record where it lands, come back. Never clicks inside the main content.
    const navSel = "nav button, aside button, [role=navigation] button, [role=tablist] [role=tab], nav [role=menuitem], aside [role=menuitem]";
    const count = await page.locator(navSel).count();
    for (let i = 0; i < Math.min(count, 40); i++) {
      const before = page.url();
      try {
        const el = page.locator(navSel).nth(i);
        if (!(await el.isVisible())) continue;
        const label = ((await el.textContent()) || "").toLowerCase();
        const aria = ((await el.getAttribute("aria-label")) || "").toLowerCase();
        if (/delete|remove|sign out|log out|archive/.test(label)) continue;
        if (/^\d|previous|next|#/.test(aria) || /^\d+$/.test(label.trim())) continue; // date cells, pagers, tag filters
        await el.click({ timeout: 2000 });
        await page.waitForTimeout(400);
        // A click may open a menu: follow its items' links too.
        for (const h of await page.$$eval("[role=menu] a[href]", (as) => as.map((a) => a.href))) links.push(h);
        if (page.url() !== before) links.push(page.url());
        await page.keyboard.press("Escape");
        if (page.url() !== before) { await page.goto(before, { waitUntil: "load" }); await page.waitForTimeout(500); }
      } catch {}
    }
    // Menus in navigation (account menu, space switcher): open each, click each item, record the landing URL.
    const trigSel = "nav [aria-haspopup], aside [aria-haspopup]";
    const trigs = await page.locator(trigSel).count();
    for (let t = 0; t < Math.min(trigs, 8); t++) {
      try {
        const trig = page.locator(trigSel).nth(t);
        if (!(await trig.isVisible())) continue;
        await trig.click({ timeout: 2000 });
        await page.waitForTimeout(400);
        // Popovers and menus often hold plain links (account menu, space switcher).
        for (const h of await page.$$eval("[role=dialog] a[href], [role=menu] a[href], [data-open] a[href]", (as) => as.map((a) => a.href))) links.push(h);
        const n = await page.locator("[role=menu] [role=menuitem]").count();
        await page.keyboard.press("Escape");
        for (let j = 0; j < Math.min(n, 15); j++) {
          const before = page.url();
          await page.locator(trigSel).nth(t).click({ timeout: 2000 });
          await page.waitForTimeout(300);
          const item = page.locator("[role=menu] [role=menuitem]").nth(j);
          const label = ((await item.textContent()) || "").toLowerCase();
          if (/delete|remove|sign out|log out|archive this|new |create/.test(label)) { await page.keyboard.press("Escape"); continue; }
          await item.click({ timeout: 2000 });
          await page.waitForTimeout(500);
          if (page.url() !== before) { links.push(page.url()); await page.goto(before, { waitUntil: "load" }); await page.waitForTimeout(500); }
          else await page.keyboard.press("Escape");
        }
      } catch {}
    }
    for (const l of links) {
      if (!l.startsWith(origin)) continue;
      if (/\/(file|api|o)\//.test(new URL(l).pathname) || /\.(png|jpe?g|webp|pdf|json|xml)$/i.test(l)) continue;
      if (!seen.has(pattern(l))) queue.push(l);
    }
  }
  await page.close();
  return seen;
}

const browser = await pw.chromium.launch();
const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const anonSeen = await crawl(anon, [process.env.DESIGN_SIGNIN_PATH || "/auth", "/"], false);
const auth = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const lp = await auth.newPage();
await lp.goto(base + (process.env.DESIGN_SIGNIN_PATH || "/auth"));
await lp.fill('input[type="text"], input[name="username"]', process.env.DESIGN_USER);
await lp.fill('input[type="password"]', process.env.DESIGN_PASSWORD);
await lp.keyboard.press("Enter");
await lp.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 20000 });
await lp.close();
const authSeen = await crawl(auth, ["/", "/404"], true);
await browser.close();

const screens = new Map();
for (const [pat, v] of [...anonSeen, ...authSeen]) {
  if (v.redirect || screens.has(pat)) continue;
  if (!v.auth && v.url && !v.url.startsWith("/auth") && authSeen.has(pat)) continue; // prefer signed-in version
  screens.set(pat, { id: slug(pat), pattern: pat, path: v.url, auth: v.auth });
}
const list = [...screens.values()];
fs.writeFileSync(out, JSON.stringify({ screens: list }, null, 2));
console.log(list.length, "screens");
for (const s of list) console.log(s.auth ? "A" : "-", s.pattern, "→", s.path);
