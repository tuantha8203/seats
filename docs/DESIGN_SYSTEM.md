# Seats — Design system

Source of truth for the visual language in `web/`. All tokens live in
`web/src/styles/tokens.css` as CSS custom properties; components are plain CSS classes (no UI
framework), wrapped in small React components (`web/src/components/`) where they repeat, plus
`lucide-react` for icons. Update this doc whenever a token or shared class changes.

---

## 1. Color tokens

Defined on `:root`, redefined under `@media (prefers-color-scheme: dark)`. No component
ever hardcodes a hex value — always reference the variable.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | `#f8fafc` | `#0f172a` | page background |
| `--color-surface` | `#ffffff` | `#1e293b` | cards, inputs, nav |
| `--color-surface-hover` | `#f1f5f9` | `#263347` | hover background on neutral surfaces |
| `--color-border` | `#e2e8f0` | `#334155` | default borders, dividers |
| `--color-border-strong` | `#cbd5e1` | `#475569` | input borders, hover border |
| `--color-text` | `#0f172a` | `#f1f5f9` | body text |
| `--color-text-muted` | `#64748b` | `#94a3b8` | secondary text, labels |
| `--color-text-faint` | `#94a3b8` | `#64748b` | placeholders, disabled hints |
| `--color-primary` | `#2563eb` | `#60a5fa` | primary actions, links, brand mark |
| `--color-primary-hover` / `-active` | `#1d4ed8` / `#1e40af` | `#93c5fd` / `#3b82f6` | button hover/active |
| `--color-primary-soft` | `#eff6ff` | `#16233d` | text selection |
| `--color-ring` | `#60a5fa` | `#60a5fa` | focus ring on inputs |
| `--color-success` (+ `-bg`, `-border`) | `#15803d` / `#f0fdf4` / `#bbf7d0` | `#4ade80` / `#142a1c` / `#1f4a2d` | confirmed/open state |
| `--color-warning` (+ `-bg`, `-border`) | `#b45309` / `#fffbeb` / `#fde68a` | `#fbbf24` / `#2e2510` / `#4d3c14` | waitlisted/full state |
| `--color-danger` (+ `-hover`, `-bg`, `-border`) | `#dc2626` / `#b91c1c` / `#fef2f2` / `#fecaca` | `#f87171` / `#fca5a5` / `#2d1518` / `#4a2024` | destructive actions, errors |

The brand color is blue (`blue-600`/`blue-400`) — the one deliberately "branded" choice;
everything else is a neutral slate gray-scale (Tailwind's `slate-*`), chosen to be
genuinely hueless so it never competes with the primary color (flat, no gradients, light
shadows only). `public/favicon.svg` is a separate static asset and still uses the old
violet artwork; swap it separately if the tab icon should match.

Dark mode is automatic via `prefers-color-scheme` — there is no manual toggle. Every
color token has a dark counterpart, so no component needs its own dark-mode CSS.

## 2. Typography

- Font: **Inter**, loaded in `index.html` via Google Fonts (weights 400/500/600/650/700),
  falling back to `system-ui, -apple-system, 'Segoe UI', sans-serif`.
- Base size `16px`, line-height `1.55` on `body`.
- Headings use `font-weight: 650` and `letter-spacing: -0.01em`.
  - `h1`: `1.6rem` — page title, one per page.
  - `h2`: `1.05rem` — section title inside a card (usually paired with an icon via `.stack`).
- Labels (`label`) are `0.9rem`, `--color-text-muted`, weight `560`.

## 3. Spacing, radius, shadow

```
--space-1..8:  4  8  12  16  20  24  — —  32px
--radius-sm:   6px   (buttons, inputs)
--radius-md:  10px   (badges' container-level use, alerts)
--radius-lg:  16px   (cards, empty states)
--radius-full: 999px (badges, meter bar)
--shadow-sm:  resting card shadow
--shadow-md:  hover elevation (card links only)
--shadow-ring: 3px ring, `color-mix`-free box-shadow using --color-ring
```

Motion: `--transition-fast` (150ms) for hover/focus state changes, `--transition-base`
(200ms) for layout-ish changes like the seat meter width. Everything collapses to
~0ms under `@media (prefers-reduced-motion: reduce)` (global rule in `base.css`).

## 4. Layout

- `nav.top` is sticky, blurred (`backdrop-filter`), `760px`-max-width inner row with the
  brand mark (`Armchair` icon + "Seats").
- `main` is centered, `max-width: 760px`, responsive padding (`--space-6`/`--space-4`/`--space-8`).
  Add `.wide` (`max-width: 1200px`) on pages that need more horizontal room, like the
  events grid.
- `.row` — space-between flex row, used for page headers and card top lines. It wraps
  at `≤480px`; add `.align-start` to top-align its items.
- `.stack` — inline flex row with `--space-2` gap, used to pair an icon with text (dates,
  back-links, section headings).
- `.list` — the events grid: `repeat(4, 1fr)` down to `repeat(2, 1fr)` at `≤1024px` and
  `1fr` at `≤560px`. Each `<li>` stretches its `.card` to fill the cell
  (`a.card` is itself a column flexbox, so badge → title → date → waitlist stack evenly).

## 5. Components

### Buttons
```html
<button>Primary</button>                     <!-- --color-primary -->
<button class="secondary">Secondary</button> <!-- outline -->
<button class="danger">Destructive</button>
```
`<a class="button">` renders a link as a primary button (used for nav-level CTAs like
"Create event"). All variants share hover/active/disabled states and `gap: var(--space-2)`
so an icon + label never needs manual spacing.

### Badges (status pills)
```tsx
<Badge variant="success">...</Badge>  // Open / Confirmed
<Badge variant="warning">...</Badge>  // Full / Waitlisted
<Badge variant="neutral">...</Badge>  // Past / Cancelled
```
Never color-only: every badge pairs its color with a text label (and usually a small
16px icon) so status isn't conveyed by hue alone.

### Cards
`.card` is the base surface (border + `--radius-lg` + `--shadow-sm`). `a.card` adds a
hover lift (`translateY(-1px)` + `--shadow-md`) for clickable list items. `.card.notice`
is the success-tinted variant used for the post-signup confirmation.

### Seat meter
```html
<div class="meter"><span style="width: 42%" /></div>
<div class="meter full"><span /></div> <!-- turns warning-colored at capacity -->
```
A 6px capacity bar on the event page; purely decorative (a plain `div` with no role), the
real information is in the adjacent text ("X of Y seats left").

### Empty / loading / error states
- `.empty-state` — dashed border, centered icon + message + CTA (no events yet).
- `<Skeleton bars={n} />` (`.skeleton .bar`) — shimmering placeholder blocks while a page's data loads
  (`aria-busy="true" aria-live="polite"` on the wrapping container).
- `<ErrorMessage>` (`.error`) — inline danger-tinted banner, always icon (`WarningCircle`) + message, never
  color alone.

### Event date & back link
- `<EventDate iso={...} />` (`.event-date`) — calendar icon + date in the viewer's time zone;
  `large` for the event page header.
- `<BackLink />` (`.back-link`) — link back to the events list; add `className="page-top"` when
  it sits above the page title.

### Forms
Every input has a real `<label htmlFor>` (never placeholder-only). Inputs share one
focus treatment: border turns `--color-primary`, `box-shadow: var(--shadow-ring)`.

### Confirm bar
`.confirm-bar` — the inline "cancel your spot?" prompt (danger-tinted bar with the
message and two actions). Actions stack to full width under 480px via the
`@media (max-width: 480px)` rule at the bottom of `components.css`.

## 6. Icons

`lucide-react`, outline icons with the default stroke width; `strokeWidth={2.5}` only for the
plus icon in primary buttons. Import from the package root
(`import { Calendar } from 'lucide-react'`) — it's tree-shaken by Vite/Rollup,
so there's no per-icon subpath to remember.

Rules:
- Decorative or redundant with visible text → `aria-hidden="true"`.
- Never the *only* carrier of meaning — always paired with a text label.
- Standard sizes: `16`–`18px` inline with text, `20–22px` for nav/section icons, `32–48px`
  for empty-state / 404 illustrations.

## 7. Accessibility baseline

- Text contrast ≥ 4.5:1 in both themes (tokens above were picked to hold that ratio).
- Visible focus ring everywhere (`:focus-visible`, no removed outlines).
- All interactive controls are real `<button>`/`<a>` elements — nothing is a `<div onClick>`.
- Status is always color + icon + text together.
- `prefers-reduced-motion` disables all transitions/animations globally.

## 8. Responsive behavior

Single fluid column everywhere except the events grid (`.list`, 4 → 2 → 1 columns — see
§4), no fixed pixel widths beyond each page's `max-width`. Verified at 375 / 768 / 1024 /
1440px: cards and forms stack naturally, the confirm bar and header rows wrap instead of
overflowing, and nothing requires horizontal scrolling.

## 9. Files

| File | Purpose |
|---|---|
| `web/src/styles/tokens.css` | all design tokens, light and dark |
| `web/src/styles/base.css` | reset, base elements, reduced motion |
| `web/src/styles/layout.css` | nav, `main`, rows, stacks, events grid |
| `web/src/styles/components.css` | component classes (this doc mirrors it) |
| `web/src/components/*.tsx` | React components used by more than one page |
| `web/index.html` | Google Fonts `<link>`, `theme-color`, `color-scheme` meta |
| `web/src/App.tsx` | nav bar / brand mark, routes |
| `web/src/pages/` | page-level composition of the classes above |
