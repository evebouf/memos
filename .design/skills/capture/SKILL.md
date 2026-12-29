---
name: capture
description: Find and screenshot every screen of a web app (desktop 1440 + phone 390) with no hand-written list. Use before judging or redesigning a product.
---

# Capture every screen

Pass bar: 95%+ of the screens in the app's code are found with no manual help.

1. **Run a production build** with realistic seed data (several users, enough content that no list is empty, real
   images). Dev servers add overlays (devtools buttons) that pollute every screenshot.
2. **Discover**: `node .design/discover.mjs <baseUrl> discovered.json` (env `DESIGN_USER`, `DESIGN_PASSWORD`).
   It crawls signed out, then signed in: follows links, clicks navigation buttons, opens menus and popovers in the
   sidebar, and collapses URLs that differ only by an id or date into one screen. It never clicks inside main content
   and skips delete/sign-out.
3. **Check against the code**: list the routes from the router (and any hash/section lists) and mark each found or
   missed with a reason. Anything missed because the seed lacks it (e.g. a share link) means fix the seed.
4. **Capture**: `DESIGN_SCREENS=discovered.json node .design/capture.mjs <baseUrl> <outDir>` writes
   `<id>--desktop.png` and `<id>--phone.png`, full page, light theme.
5. Look at every image before using it. Blank maps, spinners or error toasts mean the capture is wrong, not the design.

Memos result (2026-12-29): 37 of 39 code routes found (95%). Missed: `/memos/shares/:token` (no share link in seed),
`/403` (never linked). Map tiles render blank in a sandbox without external tile access.
