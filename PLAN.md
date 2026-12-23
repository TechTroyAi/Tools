# Tools Hub — Full Plan

> A single, fast, one-click home for every project and tool you build, hosted for free on GitHub Pages.

---

## 1. The problem this solves

Right now, to use one of your own tools you probably have to: remember where you put it, open GitHub, find the repo, clone it, install dependencies, run a dev server, and then finally open a browser tab. That is 5–10 steps before the tool even works.

**Goal:** turn that into **2 steps**: open your hub → click the tool.

Design principles that make this possible:

1. **Zero build, zero backend, zero secrets.** Everything is static HTML/CSS/JS. Pushing to GitHub is the entire deploy pipeline.
2. **One source of truth.** `data/tools.json` is the only file you edit to add, rename, or remove a tool.
3. **Tools work when opened.** Hosted tools live in their own folder as self-contained static pages, so clicking "Open" launches a working app immediately — no install, no server, no configuration.
4. **Add a project in under 60 seconds.** Drop a folder (optional) + add one JSON entry (required). That's it.
5. **Works from anywhere.** Public URL on GitHub Pages, no login required, fast on mobile.

---

## 2. Hosting architecture

| Decision | Choice | Why |
|---|---|---|
| Host | **GitHub Pages** (Deploy from branch `main`, root) | Free for public repos, already where your code lives, push = live in ~30s |
| Build step | **None** | No Node/npm install, no broken dependencies, no CI required for publishing |
| Site URL | `https://techtroyai.github.io/Tools/` | Project Pages URL for `TechTroyAi/Tools` |
| Custom domain (optional, Phase 2) | e.g. `tools.techtroy.ai` | Shorter URL; GitHub Pages auto-provisions HTTPS |
| Data | `data/tools.json`, fetched at runtime | Edit one file → every visitor sees the change on next load |
| Persistence | Browser `localStorage` only (favorites, recently opened, theme) | No database to maintain; personal to each device |
| Links | Relative (`./tools/<slug>/`) for hosted tools, absolute `https://…` for external | Works on `github.io/Tools/`, a custom domain, AND a local test server with zero path fixes |

### Live URL structure

```
https://techtroyai.github.io/Tools/                    ← the hub (index.html)
https://techtroyai.github.io/Tools/tools/<slug>/       ← each hosted tool
https://techtroyai.github.io/Tools/data/tools.json     ← the catalog
```

### How to enable GitHub Pages (one-time, ~1 minute)

1. Go to `https://github.com/TechTroyAi/Tools/settings/pages`.
2. **Build and deployment → Source:** `Deploy from a branch`.
3. **Branch:** `main`, **folder:** `/ (root)` → **Save**.
4. Wait ~1 minute, then visit `https://techtroyai.github.io/Tools/`.
5. (Optional) Add a CNAME in **Custom domain** and check **Enforce HTTPS**.

> `.nojekyll` is included at the repo root so folders starting with `_` (like `_template`) are served untouched.

---

## 3. Repository structure

```
Tools/
├── index.html                     # The hub UI (single page)
├── assets/
│   ├── styles.css                 # Design system + layout + themes
│   └── app.js                     # Catalog loading, search, filters, modal, favorites
├── data/
│   └── tools.json                 # ★ SINGLE SOURCE OF TRUTH — the catalog
├── tools/                         # ★ One folder per hosted (static) tool
│   ├── _template/index.html       # Copy this folder to start a new tool
│   ├── color-palette/index.html   # Working sample tool
│   ├── json-formatter/index.html  # Working sample tool
│   └── pomodoro/index.html        # Working sample tool
├── scripts/
│   └── validate-tools.mjs         # Checks catalog integrity (Node built-ins only)
├── .github/workflows/
│   └── validate.yml               # Runs the validator on every push / PR
├── .nojekyll
├── DESIGN.md                      # Visual design system & component specs
├── PLAN.md                        # This document
└── README.md                      # Quick start + "how to add a tool"
```

**Important:** the sample tools and entries flagged `"example": true` are there to demonstrate every launch type. Delete them whenever you're ready — nothing in the app depends on them.

---

## 4. The catalog schema (`data/tools.json`)

A plain JSON array of tool objects. One object = one card in the hub.

```json
{
  "id": "color-palette",
  "name": "Color Palette Studio",
  "description": "Build and export color palettes with instant contrast checks.",
  "category": "Utilities",
  "tags": ["color", "design", "palette"],
  "icon": "🎨",
  "accent": "#7c6cff",
  "type": "hosted",
  "url": "./tools/color-palette/",
  "repo": "https://github.com/TechTroyAi/Tools",
  "added": "2026-12-23",
  "featured": true,
  "example": true
}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | ✅ | Unique kebab-case slug; used for favorites/recent history |
| `name` | ✅ | Tool title shown on the card |
| `description` | ✅ | 1–2 lines, what it does |
| `category` | ✅ | Any string; filter chips are generated automatically |
| `tags` | ✅ | Array of search keywords (`[]` is fine) |
| `icon` | ✅ | Any emoji — zero image assets to manage |
| `accent` | ➖ | Hex color for the card's glow/avatar (default: violet) |
| `type` | ✅ | `hosted` · `external` · `repo` · `wip` |
| `url` | ✅* | Where "Open" goes. Relative `./tools/<slug>/` for hosted, full `https://…` for external. *Not needed for `wip`* |
| `repo` | ➖ | GitHub source link, shown as a secondary action |
| `added` | ➖ | `YYYY-MM-DD`, used by "Recently added" sort |
| `featured` | ➖ | `true` pins it to the top of the default sort |
| `example` | ➖ | `true` shows an "Example" badge so demo entries are obvious |

### The four launch types

| Type | When to use it | "Open" button does |
|---|---|---|
| `hosted` | Tool is a static web app inside `tools/<id>/` | Opens `./tools/<id>/` instantly in a new tab |
| `external` | Tool lives on another site you control or use | Opens the external URL in a new tab |
| `repo` | Tool is a CLI/script/Python app hosted on GitHub | Opens its GitHub repository |
| `wip` | Idea or project in progress | Disabled "In progress" state (optionally shows repo link) |

---

## 5. "Add a project" workflow (the important part)

### A. Adding a **web tool** (hosted, works instantly)

1. Copy `tools/_template/` → `tools/my-new-tool/`.
2. Edit `tools/my-new-tool/index.html` — plain HTML/CSS/JS, self-contained (CDN libraries are fine if needed; no build step).
3. Add one object to `data/tools.json` with `"type": "hosted"` and `"url": "./tools/my-new-tool/"`.
4. Commit & push to `main`.

→ GitHub Pages publishes both the hub and the tool in ~30 seconds. **Your hub card now opens a working app with zero setup for you or anyone else.**

### B. Adding a **link, external app, or GitHub repo**

1. Add one object to `data/tools.json` with `"type": "external"` or `"type": "repo"` and its URL.
2. Commit & push to `main`.

That's the entire process. **No folder, no code, no config.**

### C. Built-in helper in the hub

Click **"+ Add tool"** in the hub. A form generates the exact JSON entry and the folder path to create, with a one-click **Copy JSON** button. Paste it into `data/tools.json` (before the closing `]`, after a comma). No memorizing the schema.

### Safety net

`scripts/validate-tools.mjs` runs automatically on every push and pull request via GitHub Actions. It catches:
- invalid JSON syntax or missing required fields
- duplicate `id`s
- bad `type` values or malformed URLs
- hosted tools whose `./tools/<id>/index.html` file doesn't exist yet

So a typo gives you a clear red check on GitHub instead of a broken card.

---

## 6. Web design overview (see `DESIGN.md` for full spec)

**Concept:** a personal *app launcher / command palette* — fast, calm, and a little bit playful.

- **Dark-first** with a light-mode toggle (persisted). Deep ink canvas, frosted elevated cards, violet→cyan accent gradient, subtle glow behind the search bar.
- **Above the fold:** brand header, short headline, one big search input with `/` or `⌘K` shortcut hint.
- **Filter row:** auto-generated category chips + status filter + sort dropdown + grid/list view toggle.
- **Cards:** emoji avatar on a tinted tile, title, description, category + tag pills, and a prominent **Open ↗** action. Example entries carry a small `Example` badge.
- **Detail drawer:** click a card body for full details, big launch button, copy-link, and source link.
- **Personalization:** Favorites (star) and Recently Opened — both stored locally; no account needed.
- **Keyboard-first:** `/` or `⌘/Ctrl+K` to search, `↑`/`↓` + `Enter` to open the top result, `Esc` to close.
- **Responsive:** 3 columns on desktop, 2 on tablet, 1 on mobile; touch-friendly targets.
- **Zero external assets:** system font stack, inline SVG icons, emoji avatars → instant first paint and works offline-ish after load.

---

## 7. Feature roadmap

### Phase 1 — MVP (this build, ready now)
- [x] GitHub Pages hosting structure + `.nojekyll`
- [x] `data/tools.json` catalog with 4 launch types
- [x] Instant search (name, description, tags, category) with relevance ranking
- [x] Category chips, status filter, sort, grid/list toggle
- [x] One-click **Open** on every card, new tab
- [x] Favorites + Recently Opened (localStorage)
- [x] Detail drawer with copy-link and repo link
- [x] "+ Add tool" JSON generator helper
- [x] Dark/light theme toggle
- [x] Keyboard shortcuts, empty states, accessible markup
- [x] Catalog validation script + GitHub Action
- [x] 3 working sample hosted tools + `_template`

### Phase 2 — Polish (when you have ~10+ real tools)
- [ ] Pinned section on the homepage (up to 4 `featured` tools)
- [ ] Custom domain (`tools.techtroy.ai`) + HTTPS
- [ ] Manual "favorites order" drag-and-drop (stored locally)
- [ ] `manifest.webmanifest` + service worker → installable PWA, offline shell
- [ ] OG/social preview image for sharing your hub link
- [ ] Usage counter (local only) so most-used tools float up

### Phase 3 — Power features (only if needed)
- [ ] GitHub Issues as a "Request a tool" / feedback inbox
- [ ] GitHub Discussions for changelog
- [ ] Auto-generated `sitemap.xml` + per-tool landing pages via a GitHub Action
- [ ] Category pages / URL hash filters (`#category=Dev`) for shareable views
- [ ] Auth-gated private tools (requires a backend — intentionally out of scope for now)

---

## 8. Quality checks

| Area | Approach |
|---|---|
| Performance | No framework, no build, no web fonts, ~<40 KB of CSS+JS, JSON fetched once |
| Accessibility | Semantic landmarks, labelled inputs, visible focus rings, `aria-pressed` / `aria-modal`, `prefers-reduced-motion` |
| SEO | Descriptive `<title>` + meta description + JSON-LD `CollectionPage`; tools are real crawlable `/tools/<id>/` pages |
| Reliability | Validation CI; graceful error message if `tools.json` fails to load |
| Security | All external links use `rel="noopener noreferrer"`; no `eval`, no user-generated HTML injection (text escaped) |
| Portability | Relative paths everywhere → works on `github.io/Tools/`, custom domain, and local server |

---

## 9. Limitations to know up front

- **Public only.** GitHub Pages serves public files. Don't put private tools or secrets in this repo. (Private tools can still appear as `external` links to apps that have their own login.)
- **Static hosted tools only.** If a tool needs a server, database, or API keys, host that part elsewhere and link to it as `external`. The hub stays static.
- **GitHub Pages quota.** Fine for personal use (1 GB published size, soft 100 GB/month bandwidth). Avoid committing large datasets or binaries — keep heavy assets on a CDN.
- **Manual catalog entry.** Adding a tool means editing `tools.json`. Deliberately simple — no CMS to maintain.

---

## 10. Quick-start checklist

- [ ] Enable Pages: Settings → Pages → `main` / `(root)`
- [ ] Open `https://techtroyai.github.io/Tools/` and verify the 3 sample tools open
- [ ] Delete the sample entries (`"example": true`) from `data/tools.json` and their folders in `tools/` when ready
- [ ] Add your first real tool (Section 5A or 5B)
- [ ] Push → check the green validation action → open your tool from the hub
