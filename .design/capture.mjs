// Capture every screen in .design/screens.json at desktop (1440) and phone (390).
// Usage: node .design/capture.mjs <baseUrl> <outDir>
// Env: DESIGN_USER / DESIGN_PASSWORD for the signed-in screens.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

// Resolve Playwright from the working directory (web/), where the app already installs it.
const { chromium } = createRequire(path.join(process.cwd(), "noop.js"))("@playwright/test");
const [base = "http://localhost:3001", out = "shots"] = process.argv.slice(2);
// Screens come from discover.mjs output (DESIGN_SCREENS) merged over screens.json (sign-in settings, hidden overlays).
const cfg = JSON.parse(fs.readFileSync(new URL("./screens.json", import.meta.url)));
if (process.env.DESIGN_SCREENS) cfg.screens = JSON.parse(fs.readFileSync(process.env.DESIGN_SCREENS)).screens;
const viewports = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
for (const [vpName, viewport] of Object.entries(viewports)) {
  const anon = await browser.newContext({ viewport, deviceScaleFactor: vpName === "phone" ? 2 : 1, colorScheme: "light" });
  const auth = await browser.newContext({ viewport, deviceScaleFactor: vpName === "phone" ? 2 : 1, colorScheme: "light" });
  // Sign in once per viewport through the real form.
  const lp = await auth.newPage();
  await lp.goto(base + (cfg.signInPath || "/auth"));
  await lp.fill('input[type="text"], input[name="username"]', process.env.DESIGN_USER || cfg.user);
  await lp.fill('input[type="password"]', process.env.DESIGN_PASSWORD || cfg.password);
  await lp.keyboard.press("Enter");
  await lp.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 20000 });
  await lp.close();
  for (const s of cfg.screens) {
    const page = await (s.auth === false ? anon : auth).newPage();
    try {
      await page.goto(base + s.path, { waitUntil: "load", timeout: 20000 });
    } catch {}
    // Dev-only overlays (e.g. React Query devtools) are not part of the product; hide them.
    if (cfg.hideSelectors?.length) await page.addStyleTag({ content: `${cfg.hideSelectors.join(",")}{display:none!important}` });
    await page.waitForTimeout(s.wait ?? 1200);
    const file = path.join(out, `${s.id}--${vpName}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log("captured", file);
    await page.close();
  }
}
await browser.close();
