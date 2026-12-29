# Memos design spec (DESIGN.md)

Status: draft v0.1 (2026-12-29). The written standard every Memos screen is judged against. When this file and an opinion
disagree, this file wins; when this file is silent, ask the owner and add the answer here.

Built from: the `@usememos/ui` system already in the repo (tokens, type classes, components — the styling stack stays as is),
common B2B/SaaS conventions (Linear, Vercel Geist, Stripe, Notion, Polaris, Primer; 300+ shipped screens on Mobbin), and the
owner's taste below. Nothing here asks for a new dependency or a second styling system.

## 1. Principles

1. **Content first.** Notes are the product. Chrome is quiet: neutrals, ink emphasis, no decoration.
2. **One style per component.** One button hierarchy, one card, one tag chip, one list row, one empty state. If two
   screens show the same kind of thing, they show it the same way.
3. **Plain and confident.** Short sentence-case labels, one-line explanations. If a control needs two lines to explain, the
   control is wrong.
4. **Simple first.** Show what most people need; push the rest one click away.

## 2. Page frames

| Kind | Screens | Frame |
| --- | --- | --- |
| Content | Home, Explore, Space timeline, Archived, Memo detail, About, Sign in/up, 404 | Centered reading column, max 640px for notes (720px with a side panel), even margins |
| Tool | Settings, Attachments, Calendar, Map, Views, Inbox | Full width of the main area with 24px (desktop) / 16px (phone) padding; tables and grids use the width |

- The app sidebar is the only persistent navigation. At most one sticky element per view.
- Page title: one per page, `mu-title`, top-left of the main area, aligned with the content's left edge. Primary page action sits on the same line, right-aligned.

## 3. Color

- Use `mu-` tokens only (`bg-mu-surface`, `text-mu-text-secondary`, …). No raw hex, no Tailwind palette colors.
- Ink (near-black) is the only emphasis color. Grays for structure.
- **No orange or amber**, anywhere: not for accents, pins, highlights, links, badges or charts.
- Red only for errors and destructive actions; green only for success; yellow only for warnings.
- Avatars and generated illustrations stay neutral or muted; no saturated decorative color in chrome.

## 4. Type

- System font via `@usememos/ui`; type classes only (`mu-title`, `mu-label`, `mu-body`, `mu-caption`). No Tailwind text sizes.
- Hierarchy comes from weight and color, not size jumps. At most three sizes on one screen.
- Sentence case for every label, button, heading and menu item.

## 5. Components (one style each)

- **Buttons.** One primary (ink, filled) per view for the main action; secondary/ghost for the rest; destructive = red text
  inside a confirm. Icon-only buttons get a tooltip.
- **Cards.** A memo card is one surface: white on the canvas, one hairline or none — never border + shadow, never a card
  inside a card. Footer strips (comments, reactions) sit inside the card padding, not as a second gray band.
- **Tags.** One chip style everywhere (sidebar, memo body, settings). Same radius, fill and type.
- **Lists and tables.** Settings records (members, tokens, webhooks, storage) use the package `List`/`Table`: one row
  height, label left, meta in `mu-caption` gray, row actions in a trailing `…` menu.
- **Badges.** Status/role badges use one `Badge` style; don't mix outlined and filled badges in the same row.
- **Empty states.** One line saying what goes here + one action. Same layout on every screen.
- **Forms.** `Field` with label above, description below in `mu-caption`; errors under the field, never in a toast.

## 6. Spacing and alignment

- 4px scale. Shared left edge for title, filters and content. Equal gaps between repeated items.
- Settings: section title, then groups separated by space or a single separator — no stacked boxes.

## 7. Phone (390px)

- The page never scrolls sideways; chip rows may scroll inside themselves.
- Nothing clips, wraps mid-word or overlaps. Tap targets ≥ 40px.
- Sidebar becomes a drawer; the main action stays reachable without opening it.

## 8. Out of scope for redesign PRs

- Back-end, API, data model, copy changes beyond labels, and any new dependency.
- Redesign PRs are front-end only, keep every piece of information that was on screen (information parity), ship with no
  variant toggle (the new design replaces the old), and keep the existing stack (`@usememos/ui` + Tailwind v4).

## 9. Owner's calls (interview)

_Pending: folded in after the owner interview._
