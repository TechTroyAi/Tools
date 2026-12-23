# Tools Hub — Design System

**Concept:** Personal app launcher / command palette. Dark-first, sharp, fast, with a violet-to-cyan signature accent. Everything is built with plain CSS custom properties — no external font or icon packs.

---

## 1. Color tokens

### Dark theme (default)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0a0c14` | Page canvas |
| `--bg-elevated` | `#111522` | Cards, panels |
| `--bg-hover` | `#171c2c` | Card hover, chips hover |
| `--bg-input` | `#0e1220` | Search & form inputs |
| `--border` | `rgba(255,255,255,0.09)` | Hairline borders |
| `--border-strong` | `rgba(255,255,255,0.18)` | Focus / active borders |
| `--text` | `#eef1fb` | Primary text |
| `--text-muted` | `#96a0ba` | Secondary text |
| `--text-subtle` | `#68738f` | Metadata, hints |
| `--accent` | `#7c6cff` | Primary accent (violet) |
| `--accent-2` | `#22d3ee` | Secondary accent (cyan) |
| `--accent-soft` | `rgba(124,108,255,0.14)` | Tinted fills |
| `--success` | `#34d399` | Live / hosted status |
| `--warning` | `#fbbf24` | Example / WIP status |
| `--danger` | `#fb7185` | Validation errors |

### Light theme (`[data-theme="light"]`)

| Token | Value |
|---|---|
| `--bg` | `#f6f7fc` |
| `--bg-elevated` | `#ffffff` |
| `--bg-hover` | `#f0f2fa` |
| `--bg-input` | `#ffffff` |
| `--border` | `rgba(15,23,42,0.10)` |
| `--border-strong` | `rgba(15,23,42,0.22)` |
| `--text` | `#131828` |
| `--text-muted` | `#5a6580` |
| `--text-subtle` | `#8a94ab` |
| `--accent` | `#635bff` |
| `--accent-2` | `#0891b2` |
| `--accent-soft` | `rgba(99,91,255,0.10)` |

**Signature detail:** a soft radial glow (`--accent` + `--accent-2` at ~10% opacity) behind the hero and a faint dot grid across the canvas.

---

## 2. Typography

| Role | Font | Size / Weight / Line-height |
|---|---|---|
| Display | `Inter`, `system-ui`, `-apple-system`, `Segoe UI`, sans-serif | clamp(1.9rem, 4vw, 3.1rem) / 750 / 1.1 / -0.035em |
| Section title | same | 1rem / 650 / 1.3 |
| Card title | same | 1.02rem / 650 / 1.3 |
| Body | same | 0.9rem / 400 / 1.55 |
| Metadata / chips | same | 0.75rem / 550 |
| Code / keys / URLs | `ui-monospace`, `SFMono-Regular`, `Menlo`, monospace | 0.76rem |

No web fonts are downloaded → instant render, no FOUT, works offline after first load.

---

## 3. Layout & spacing

- **Max content width:** `1180px`, centered, `24px` side padding (`16px` on mobile).
- **Spacing scale:** `4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64` px.
- **Radius scale:** `10px` (chips/inputs), `16px` (cards), `20px` (panels/modals), `999px` (pills).
- **Card grid:** `repeat(auto-fill, minmax(290px, 1fr))` with `18px` gap → 3 columns desktop, 2 tablet, 1 mobile.
- **Sticky header:** translucent `backdrop-filter: blur(16px)`, 64px tall.

---

## 4. Component specs

### Header
- Left: 32px gradient app-mark (2×2 dot grid SVG) + "Tools" wordmark + small `HUB` mono label.
- Right: tool count pill (`6 tools`), theme toggle button, `+ Add tool` primary button.

### Hero + search
- Centered eyebrow (`YOUR PERSONAL LAUNCHPAD`), headline ("Everything you build, one click away."), one-line subtext.
- Search bar: full width up to `640px`, 56px tall, magnifier icon left, `/` + `⌘K` kbd hints right, subtle accent glow on focus.
- Below search: shortcut hint line ("Press Enter to open the first match").

### Filter bar
- Row 1: horizontally scrollable category chips (`All`, `Utilities`, `Dev`, …) with counts.
- Row 2: status select (`All statuses`, `Hosted`, `External`, `Repo`, `In progress`), sort select (`Featured`, `Recently added`, `A → Z`, `Most used`), grid/list toggle.

### Tool card
```
┌──────────────────────────────────────────┐
│  ┌────┐  Title                      ★   │
│  │ 🎨 │  Short one-line description     │
│  └────┘                                 │
│  [Utilities]  [color]  [design]          │
│  ──────────────────────────────────────  │
│  ● Live                    Open ↗        │
└──────────────────────────────────────────┘
```
- **Avatar:** 44×44px, radius 12px, background `color-mix(in srgb, var(--tool-accent) 16%, transparent)`, 1px tinted border, emoji centered at 22px.
- **Status dot:** green `hosted`, cyan `external`, violet `repo`, amber `wip`.
- **Favorite star:** top-right, toggles on click without triggering card navigation.
- **Open button:** `background: var(--text); color: var(--bg)` in dark mode (high-contrast inverted pill) → becomes accent gradient on hover. For `wip`, rendered as a muted disabled "In progress" pill.
- **Hover:** translateY(-3px), stronger border, soft accent shadow. Focus-visible: 2px accent outline.

### Detail drawer
- Right-side slide-over (desktop, 440px) / bottom sheet (mobile), dimmed backdrop, `Esc` to close.
- Shows large avatar, name, description, status badge, category, tags, added date, type explanation.
- Primary full-width **Open tool ↗**, secondary **Copy link** and **View source** (if `repo` present).

### "+ Add tool" modal
- Centered dialog, 560px max width.
- Fields: Name, ID (auto-slug from name), Category, Description, Tags, Icon, Type, URL/Path, Repo (optional).
- Live-generated JSON preview in a mono code block + exact folder path if `hosted` + **Copy JSON** button.

### Empty states
- Friendly icon + message + one action ("Clear filters" or "+ Add your first tool").

---

## 5. Interactions & animation

| Interaction | Behavior |
|---|---|
| Search input | Filters on every keystroke (no debounce needed for <500 tools), relevance-ranked |
| `/` or `⌘/Ctrl + K` | Focuses search, selects existing text |
| `Enter` in search | Opens top visible result if any |
| `Esc` | Closes open modal/drawer, otherwise clears search |
| Click card body | Opens detail drawer |
| Click "Open" | Launches tool in a new tab (`rel="noopener noreferrer"`), records in Recently Opened |
| Theme toggle | Swaps `data-theme` on `<html>`, saves to `localStorage` |
| Transitions | `160–220ms cubic-bezier(.2,.8,.2,1)`; disabled under `prefers-reduced-motion: reduce` |

---

## 6. Responsive breakpoints

| Width | Layout |
|---|---|
| ≥ 1024px | 3-column grid, side-by-side filter controls, 440px drawer |
| 640–1023px | 2-column grid, wrapped filter controls |
| < 640px | 1-column grid, compact header (label hidden), full-width bottom-sheet drawer, horizontal-scrolling chips |

---

## 7. Accessibility rules

- `lang="en"`, descriptive `<title>` and meta description, skip-to-content link.
- Search has an associated `<label class="sr-only">`.
- Icon-only buttons have `aria-label`.
- Modals/drawer use `role="dialog" aria-modal="true"`, trap focus minimally, restore focus on close, close on backdrop click.
- Chips use `aria-pressed`; toggle controls expose state.
- Color never carries meaning alone (status always has a text label).
- Contrast ≥ 4.5:1 for body text in both themes.
