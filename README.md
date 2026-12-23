# Tools — Your Personal Launchpad

A single-page hub for all your projects and tools, hosted for free on **GitHub Pages**. No backend, no build step, no install — click a tool and it opens instantly.

Live site (once Pages is enabled): **https://techtroyai.github.io/Tools/**

See [PLAN.md](PLAN.md) for the full roadmap and [DESIGN.md](DESIGN.md) for the design system.

---

## One-time setup: enable GitHub Pages

1. Open **Settings → Pages** in this repository.
2. **Build and deployment → Source:** `Deploy from a branch`.
3. **Branch:** `main`, **folder:** `/ (root)` → **Save**.
4. Your site goes live at `https://techtroyai.github.io/Tools/` in about a minute.

Every push to `main` updates the site automatically.

---

## Add a tool in 60 seconds

### Option A — Hosted web tool (opens a working app instantly)

1. Copy `tools/_template/` to `tools/your-tool-id/`.
2. Edit `tools/your-tool-id/index.html` (plain HTML/CSS/JS — no build step).
3. Add one entry to `data/tools.json`:

```json
{
  "id": "your-tool-id",
  "name": "My Cool Tool",
  "description": "What it does in one line.",
  "category": "Utilities",
  "tags": ["tag1", "tag2"],
  "icon": "🛠️",
  "accent": "#7c6cff",
  "type": "hosted",
  "url": "./tools/your-tool-id/",
  "added": "2026-12-23"
}
```

4. Commit and push to `main`. Done.

### Option B — External link or GitHub repo (no folder needed)

Add one entry with `"type": "external"` or `"type": "repo"` and `"url": "https://…"`, then push.

### Tip: use the built-in generator

Open the hub, click **+ Add tool**, fill the form, and copy the generated JSON. It also tells you the exact folder to create for hosted tools.

### What the validator checks

Every push/PR runs `node scripts/validate-tools.mjs`. It catches JSON typos, duplicate IDs, bad links, and missing `tools/<id>/index.html` files before anything breaks on your site.

---

## Sample content

The hub ships with 6 entries marked `"example": true` (3 working hosted tools, plus external / repo / WIP examples). They're there so you can see every state working right away. Delete their entries from `data/tools.json` and their folders in `tools/` whenever you're ready.

---

## Local testing

```bash
python3 -m http.server 8000
# open http://localhost:8000
```
(Use a local server instead of double-clicking `index.html`, because browsers block `fetch()` on `file://`.)
