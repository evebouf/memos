# Memos design spec (DESIGN.md)

Status: draft v0.2 (2026-12-29). The standard every Memos screen is judged against. It describes Memos's **own** design
language; it does not import another product's look. When this file is silent, ask the owner and add the answer here.

How it was built, in order of authority:
1. **Extracted from Memos itself**: the `@usememos/ui` system it ships (`web/node_modules/@usememos/ui/llms-full.txt`:
   tokens, type scale, components, patterns) and the 22 rendered screens. Section 1–6 restate those rules; section 7 lists
   where the app breaks them today.
2. **General product-UI conventions** to fill gaps (Linear, Stripe, Polaris, Primer; shipped-screen research).
3. **General taste**: fills over borders, one style per component, few fonts and sizes, nothing wraps or clips,
   tool pages use the width while reading pages keep margins, plain short copy.

Redesign PRs make Memos more consistent with itself and fix real breakage. They never rebrand it.

## 1. Character (from @usememos/ui)

Calm, dense and flat. "Ink on paper": a pale warm-gray canvas, white surfaces, near-black ink for emphasis. Work first:
content and editing get attention; navigation and controls recede. Hierarchy from alignment, spacing, text contrast and
surface lightness before borders or icons.

## 2. Color (Memos's own roles)

- Canvas warm gray (OKLCH hue 95), surfaces and keys white, ink `primary` for the primary button, checked marks and switch-on.
- `accent` is a quiet blue used **only for links and text selection**, never a fill. Blue at rest anywhere else is a bug.
- Status colors only for status: green success, **amber warning**, red danger. None is used for emphasis or decoration,
  and status color always comes with a word or icon.
- Brand hues never fill controls. Use `mu-` tokens only; no raw hex or Tailwind palette colors.

## 3. Type (Memos's own scale)

- System UI font. Four sizes: 13 (`caption`), 14 (`body`/`label`), 16, 20 (`heading`, page title only, once per page).
- Two weights, 400 and 500. Names and labels 500; values, rows and descriptions 400.
- Section titles are `label` (14/500), never larger than the text around them; space sets them apart.
- Sentence case everywhere; buttons start with a verb; no decorative emoji in labels.

## 4. Components and patterns (one style each)

- **Buttons**: 32px default, default-shape corners. `primary` ink (one per view), `neutral` key, `ghost`, `danger`. Pills only
  for compact reaction-style controls.
- **Entry (a memo, comment)**: header line in `caption` gray (who/when, visibility Badge, hover menu); body; footer with tags as
  neutral Badges, attachments, reactions. Lines `space-2` apart. **Entries are separated by `space-6` whitespace or a
  Separator, never by boxes.**
- **Tags**: one neutral Badge with a `Hash` icon, the same in sidebar, memo footer and settings.
- **Settings**: each section is a `label` title + one List of horizontal Fields (name left, control right); records (tokens,
  webhooks, members) in a List or bordered Table. Switches save at once; no stacked boxes.
- **Empty state**: centered, a title line saying what's missing, one line of help, at most one action, no illustration.
- **Confirmation**: destructive actions open an alert dialog naming object and outcome, ghost Cancel + danger Button.
- **Icons**: Lucide, one 1.25px stroke, 12/14/16px boxes.

## 5. Layout

- ≥1024px (`md`): a fixed, user-resizable sidebar, 272px by default (the app's `SIDEBAR_DEFAULT_WIDTH`, which overrides the
  package's 240px); below, a Drawer from a ghost button. Exact pixel widths are not judged.
- Auth pages (sign in/up) have no sidebar; the brand wordmark above the form is a brand mark, not a heading (AGENTS.md
  allows its own size).
- Page header: one `heading` with the page's one primary action at the right.
- **Reading pages** (Home, Explore, Space, Archived, Memo detail, About, Sign in/up, 404): content column ≤ 720px, padded
  16px phone / 24px desktop.
- **Tool pages** (Settings, Attachments, Calendar, Map, Views, Inbox): Memos currently caps these at 720px too. General taste
  says tool pages use the full width; pending owner call (section 8).
- 4px spacing scale; shared left edge for header, filters and content; equal gaps between repeated items.

## 6. Phone (390px)

Page never scrolls sideways; chip rows may scroll inside themselves. Nothing clips, overlaps or wraps mid-word. Controls keep
their size on touch; the main action is reachable without opening the drawer.

## 7. Where the app breaks its own system today (from the screens)

- Memos render as bordered/shadowed **cards**, and comment previews add a gray band under the card: the system says entries are
  separated by space, never boxes.
- **Checked task boxes are blue**: the system says checked marks are ink; blue is for links only.
- **Pinned memos get an amber folded corner** and default avatars are amber/gold: amber is reserved for warnings.
- Several screens have **no page heading** (Home, Explore, Space) or more than one heading-size element.
- Settings sections mix boxed groups with plain rows; some record lists don't use the List/Table pattern.
- Phone: long code lines and author/space labels clip in memo headers.

## 8. Owner's calls (interview)

_Pending._

## 9. Redesign PR guardrails

Front-end only; information parity (nothing that was on screen disappears); no variant toggle (the change replaces the old);
styling stack preserved (`@usememos/ui` + Tailwind v4, no new dependency); Memos brand and component library kept.
