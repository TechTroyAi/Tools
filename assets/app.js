/* Tools Hub — zero-dependency client logic */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const STORAGE = {
    theme: 'tools-hub-theme',
    favorites: 'tools-hub-favorites',
    recent: 'tools-hub-recent',
    usage: 'tools-hub-usage',
    view: 'tools-hub-view'
  };

  const TYPE_LABELS = {
    hosted: 'Hosted app',
    external: 'External link',
    repo: 'GitHub repo',
    wip: 'In progress'
  };
  const TYPE_NOTES = {
    hosted: 'Hosted right here on GitHub Pages — opens instantly in a new tab, no install or setup.',
    external: 'Opens an external site in a new tab.',
    repo: 'Opens the GitHub repository where this project lives.',
    wip: 'Still being built. No launch link yet.'
  };

  const state = {
    tools: [],
    search: '',
    category: 'all',
    status: 'all',
    sort: 'featured',
    view: safeGet(STORAGE.view, 'grid'),
    favorites: new Set(safeJson(STORAGE.favorites, [])),
    recent: safeJson(STORAGE.recent, []),
    usage: safeJson(STORAGE.usage, {}),
    activeTool: null,
    lastFocus: null
  };

  function safeGet(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }
  function safeJson(key, fallback) {
    try {
      const parsed = JSON.parse(safeGet(key, JSON.stringify(fallback)));
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (_) {}
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function accentOf(tool) {
    return /^#[\da-f]{3,8}$/i.test(tool.accent || '') ? tool.accent : '#7c6cff';
  }
  function urlOf(tool) {
    if (!tool.url || tool.type === 'wip') return null;
    try { return new URL(tool.url, location.href).href; } catch (_) { return null; }
  }
  function escapeForJs(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  /* ---------------------------------------------------------------- load */
  async function loadCatalog() {
    $('error-state').hidden = true;
    $('empty-state').hidden = true;
    try {
      const res = await fetch('./data/tools.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const raw = await res.json();
      if (!Array.isArray(raw)) throw new Error('Catalog must be a JSON array');
      state.tools = raw.map((t, i) => ({
        id: String(t.id || 'tool-' + i),
        name: String(t.name || 'Untitled'),
        description: String(t.description || ''),
        category: String(t.category || 'Other'),
        tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
        icon: String(t.icon || '🛠️'),
        accent: t.accent || '#7c6cff',
        type: ['hosted', 'external', 'repo', 'wip'].includes(t.type) ? t.type : 'external',
        url: t.url ? String(t.url) : '',
        repo: t.repo ? String(t.repo) : '',
        added: t.added ? String(t.added) : '',
        featured: Boolean(t.featured),
        example: Boolean(t.example)
      }));
      initUI();
    } catch (err) {
      console.error('Failed to load tools.json:', err);
      $('tool-grid').innerHTML = '';
      $('error-state').hidden = false;
      $('total-count').textContent = '— tools';
    }
  }

  function initUI() {
    $('total-count').textContent = state.tools.length + (state.tools.length === 1 ? ' tool' : ' tools');
    renderCategories();
    applyView();
    renderShortcuts();
    renderGrid();
    updateAddPreview();
  }

  /* -------------------------------------------------------------- search */
  function score(tool, q) {
    const name = tool.name.toLowerCase();
    const desc = tool.description.toLowerCase();
    const cat = tool.category.toLowerCase();
    const tags = tool.tags.join(' ').toLowerCase();
    if (name === q) return 100;
    if (name.startsWith(q)) return 80;
    if (name.includes(q)) return 60;
    if (tags.includes(q)) return 45;
    if (cat.includes(q)) return 35;
    if (desc.includes(q)) return 20;
    // multi-word: every token must appear somewhere
    const hay = name + ' ' + desc + ' ' + cat + ' ' + tags;
    return q.split(/\s+/).every((token) => hay.includes(token)) ? 10 : 0;
  }

  function visibleTools() {
    const q = state.search.trim().toLowerCase();
    let list = state.tools.filter((t) => {
      if (state.category !== 'all' && t.category !== state.category) return false;
      if (state.status !== 'all' && t.type !== state.status) return false;
      if (q && score(t, q) === 0) return false;
      return true;
    });
    if (q) {
      list = list.map((t) => ({ t, s: score(t, q) }))
        .sort((a, b) => b.s - a.s || Number(b.t.featured) - Number(a.t.featured) || a.t.name.localeCompare(b.t.name))
        .map((x) => x.t);
    } else {
      const sorters = {
        featured: (a, b) => Number(b.featured) - Number(a.featured) || Number(b.example) - Number(a.example) || a.name.localeCompare(b.name),
        recent: (a, b) => (b.added || '').localeCompare(a.added || '') || a.name.localeCompare(b.name),
        az: (a, b) => a.name.localeCompare(b.name),
        used: (a, b) => (state.usage[b.id] || 0) - (state.usage[a.id] || 0) || a.name.localeCompare(b.name)
      };
      list.sort(sorters[state.sort] || sorters.featured);
    }
    return list;
  }

  /* ------------------------------------------------------------ renderers */
  function renderCategories() {
    const counts = {};
    state.tools.forEach((t) => { counts[t.category] = (counts[t.category] || 0) + 1; });
    const container = $('category-chips');
    container.replaceChildren();
    const categories = ['all', ...Object.keys(counts).sort((a, b) => a.localeCompare(b))];
    categories.forEach((cat) => {
      const count = cat === 'all' ? state.tools.length : counts[cat];
      const chip = el('button', 'cat-chip' + (state.category === cat ? ' is-active' : ''));
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(state.category === cat));
      chip.append(el('span', '', cat === 'all' ? 'All' : cat), el('span', 'chip-count', String(count)));
      chip.addEventListener('click', () => {
        state.category = cat;
        renderCategories();
        renderGrid();
      });
      container.append(chip);
    });
  }

  function makeStatus(tool) {
    const status = el('span', 'status status-' + tool.type);
    status.append(el('span', 'status-dot'), el('span', '', TYPE_LABELS[tool.type] || tool.type));
    return status;
  }

  function makeOpenButton(tool) {
    const url = urlOf(tool);
    if (!url) {
      const btn = el('span', 'open-btn is-disabled', 'In progress');
      btn.setAttribute('aria-disabled', 'true');
      return btn;
    }
    const a = el('a', 'open-btn');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Open ' + tool.name);
    a.append(el('span', '', tool.type === 'repo' ? 'View repo' : 'Open'));
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrow.setAttribute('viewBox', '0 0 24 24');
    arrow.setAttribute('fill', 'none');
    arrow.setAttribute('stroke', 'currentColor');
    arrow.setAttribute('stroke-width', '2.2');
    arrow.setAttribute('stroke-linecap', 'round');
    arrow.setAttribute('stroke-linejoin', 'round');
    arrow.innerHTML = '<path d="M7 17 17 7M8 7h9v9"/>'; // static SVG, no user data
    a.append(arrow);
    a.addEventListener('click', () => recordOpen(tool.id));
    return a;
  }

  function makeStarButton(tool) {
    const fav = state.favorites.has(tool.id);
    const btn = el('button', 'star-btn' + (fav ? ' is-fav' : ''), fav ? '★' : '☆');
    btn.type = 'button';
    btn.title = fav ? 'Remove from favorites' : 'Add to favorites';
    btn.setAttribute('aria-label', (fav ? 'Unfavorite ' : 'Favorite ') + tool.name);
    btn.setAttribute('aria-pressed', String(fav));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.favorites.has(tool.id)) state.favorites.delete(tool.id);
      else state.favorites.add(tool.id);
      safeSet(STORAGE.favorites, JSON.stringify([...state.favorites]));
      renderShortcuts();
      renderGrid();
    });
    return btn;
  }

  function makeCard(tool) {
    const card = el('article', 'card');
    card.setAttribute('role', 'listitem');
    card.style.setProperty('--tool-accent', accentOf(tool));

    const top = el('div', 'card-top');
    top.append(el('div', 'card-avatar', tool.icon));

    const heading = el('div', 'card-heading');
    const title = el('h3', 'card-title');
    const titleBtn = el('button', 'card-title-btn', tool.name);
    titleBtn.type = 'button';
    titleBtn.addEventListener('click', () => openDrawer(tool));
    title.append(titleBtn);
    if (tool.example) title.append(el('span', 'example-badge', 'Example'));
    heading.append(title);
    top.append(heading, makeStarButton(tool));

    const content = el('div', 'card-content');
    content.append(top);
    content.append(el('p', 'card-desc', tool.description || 'No description yet.'));

    const tags = el('div', 'card-tags');
    tags.append(el('span', 'tag tag-cat', tool.category));
    tool.tags.slice(0, 3).forEach((tag) => tags.append(el('span', 'tag', tag)));
    content.append(tags);
    card.append(content);

    const footer = el('div', 'card-footer');
    footer.append(makeStatus(tool), makeOpenButton(tool));
    card.append(footer);

    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      openDrawer(tool);
    });
    return card;
  }

  function renderGrid() {
    const list = visibleTools();
    const grid = $('tool-grid');
    grid.replaceChildren(...list.map(makeCard));
    $('result-count').textContent = list.length + (list.length === 1 ? ' result' : ' results');
    const isFiltered = Boolean(state.search.trim() || state.category !== 'all' || state.status !== 'all');
    $('results-heading').textContent = isFiltered ? 'Matching tools' : 'All tools';
    $('empty-state').hidden = list.length > 0;
    if (!list.length) {
      $('empty-title').textContent = state.tools.length ? 'No tools match' : 'Your hub is empty';
      $('empty-text').textContent = state.tools.length
        ? 'Try a different search or clear your filters.'
        : 'Add your first entry to data/tools.json to see it here.';
      $('reset-filters').textContent = state.tools.length ? 'Clear filters' : 'How to add a tool';
    }
  }

  function renderShortcuts() {
    const byId = new Map(state.tools.map((t) => [t.id, t]));
    const favTools = [...state.favorites].map((id) => byId.get(id)).filter(Boolean);
    const recentTools = state.recent.map((id) => byId.get(id)).filter(Boolean).slice(0, 6);

    const favRow = $('favorites-row');
    const recentRow = $('recent-row');
    const favBox = $('favorites-chips');
    const recentBox = $('recent-chips');
    favBox.replaceChildren();
    recentBox.replaceChildren();

    favTools.forEach((tool) => {
      const chip = el('a', 'shortcut-chip');
      const url = urlOf(tool);
      if (url) { chip.href = url; chip.target = '_blank'; chip.rel = 'noopener noreferrer'; }
      else { chip.href = '#'; chip.addEventListener('click', (e) => { e.preventDefault(); openDrawer(tool); }); }
      chip.append(el('span', 'chip-emoji', tool.icon), el('span', '', tool.name), el('span', 'chip-arrow', '↗'));
      chip.addEventListener('click', () => recordOpen(tool.id));
      const remove = el('button', 'chip-remove', '×');
      remove.type = 'button';
      remove.title = 'Remove favorite';
      remove.setAttribute('aria-label', 'Remove ' + tool.name + ' from favorites');
      remove.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        state.favorites.delete(tool.id);
        safeSet(STORAGE.favorites, JSON.stringify([...state.favorites]));
        renderShortcuts();
        renderGrid();
      });
      chip.append(remove);
      favBox.append(chip);
    });

    recentTools.forEach((tool) => {
      const chip = el('a', 'shortcut-chip');
      const url = urlOf(tool);
      if (url) { chip.href = url; chip.target = '_blank'; chip.rel = 'noopener noreferrer'; }
      else { chip.href = '#'; chip.addEventListener('click', (e) => { e.preventDefault(); openDrawer(tool); }); }
      chip.append(el('span', 'chip-emoji', tool.icon), el('span', '', tool.name), el('span', 'chip-arrow', '↗'));
      chip.addEventListener('click', () => recordOpen(tool.id));
      recentBox.append(chip);
    });

    favRow.hidden = favTools.length === 0;
    recentRow.hidden = recentTools.length === 0;
    $('shortcuts-section').hidden = !favTools.length && !recentTools.length;
  }

  function recordOpen(id) {
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 8);
    state.usage[id] = (state.usage[id] || 0) + 1;
    safeSet(STORAGE.recent, JSON.stringify(state.recent));
    safeSet(STORAGE.usage, JSON.stringify(state.usage));
    setTimeout(() => { renderShortcuts(); if (state.sort === 'used') renderGrid(); }, 0);
  }

  /* ----------------------------------------------------------- overlays */
  function openOverlay(backdropId, panelId) {
    state.lastFocus = document.activeElement;
    $(backdropId).hidden = false;
    $(panelId).hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeOverlay(backdropId, panelId) {
    $(backdropId).hidden = true;
    $(panelId).hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') state.lastFocus.focus();
  }
  function closeAllOverlays() {
    if (!$('detail-drawer').hidden) closeOverlay('drawer-backdrop', 'detail-drawer');
    if (!$('add-modal').hidden) closeOverlay('add-backdrop', 'add-modal');
  }

  function openDrawer(tool) {
    state.activeTool = tool;
    const drawer = $('detail-drawer');
    drawer.style.setProperty('--tool-accent', accentOf(tool));
    $('drawer-avatar').textContent = tool.icon;
    $('drawer-title').textContent = tool.name;
    $('drawer-description').textContent = tool.description || 'No description yet.';

    const badges = $('drawer-badges');
    badges.replaceChildren(makeStatus(tool), el('span', 'tag tag-cat', tool.category));
    tool.tags.forEach((tag) => badges.append(el('span', 'tag', tag)));
    if (tool.example) badges.append(el('span', 'example-badge', 'Example'));

    const meta = $('drawer-meta');
    meta.replaceChildren();
    const rows = [['Type', TYPE_LABELS[tool.type] || tool.type]];
    if (tool.url) rows.push(['Launch path', tool.url]);
    if (tool.repo) rows.push(['Source', tool.repo]);
    if (tool.added) rows.push(['Added', tool.added]);
    rows.push(['Times opened', String(state.usage[tool.id] || 0)]);
    rows.forEach(([k, v]) => {
      const row = el('div', 'meta-row');
      row.append(el('dt', '', k), el('dd', '', v));
      meta.append(row);
    });

    const actions = $('drawer-actions');
    actions.replaceChildren();
    const url = urlOf(tool);
    if (url) {
      const launch = el('a', 'btn btn-primary');
      launch.href = url; launch.target = '_blank'; launch.rel = 'noopener noreferrer';
      launch.textContent = tool.type === 'repo' ? 'Open repository ↗' : 'Open tool ↗';
      launch.addEventListener('click', () => recordOpen(tool.id));
      actions.append(launch);
    }
    if (url) {
      const copy = el('button', 'btn btn-secondary', 'Copy link');
      copy.type = 'button';
      copy.addEventListener('click', () => copyText(url, 'Link copied'));
      actions.append(copy);
    }
    if (tool.repo && tool.type !== 'repo' && /^https?:\/\//.test(tool.repo)) {
      const src = el('a', 'btn btn-secondary', 'View source ↗');
      src.href = tool.repo; src.target = '_blank'; src.rel = 'noopener noreferrer';
      actions.append(src);
    }
    $('drawer-type-note').textContent = TYPE_NOTES[tool.type] || '';
    openOverlay('drawer-backdrop', 'detail-drawer');
    $('close-drawer').focus();
  }

  /* --------------------------------------------------------- add helper */
  let idManuallyEdited = false;
  function slugify(text) {
    return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function updateAddPreview() {
    const name = $('f-name').value.trim() || 'My New Tool';
    const id = $('f-id').value.trim() || slugify(name) || 'my-new-tool';
    const description = $('f-description').value.trim() || 'What does this tool do?';
    const category = $('f-category').value.trim() || 'Utilities';
    const icon = $('f-icon').value.trim() || '🛠️';
    const tags = $('f-tags').value.split(',').map((s) => s.trim()).filter(Boolean);
    const type = $('f-type').value;
    let url = $('f-url').value.trim();
    if (type === 'hosted' && !url) url = './tools/' + id + '/';
    const repo = $('f-repo').value.trim();

    const entry = { id, name, description, category, tags, icon, type };
    if (url) entry.url = url;
    if (repo) entry.repo = repo;
    entry.added = new Date().toISOString().slice(0, 10);
    $('json-preview').textContent = JSON.stringify(entry, null, 2);

    const folderHint = $('folder-hint');
    if (type === 'hosted') {
      folderHint.textContent = '';
      folderHint.append('Then copy ', el('code', '', 'tools/_template/'), ' to ', el('code', '', 'tools/' + id + '/'), ' and edit its index.html.');
    } else if (type === 'wip') {
      folderHint.textContent = 'No URL needed for work-in-progress tools. Add a repo link above if you have one.';
    } else {
      folderHint.textContent = 'No folder needed — paste the entry into data/tools.json and push to GitHub.';
    }
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(successMsg);
    } catch (_) {
      const ta = el('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); toast(successMsg); }
      catch (e) { toast('Copy failed — select the text manually'); }
      ta.remove();
    }
  }

  let toastTimer;
  function toast(msg) {
    const node = $('toast');
    node.textContent = msg;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.hidden = true; }, 2200);
  }

  /* ------------------------------------------------------------- events */
  function applyView() {
    const isList = state.view === 'list';
    $('tool-grid').classList.toggle('is-list', isList);
    $('view-grid').classList.toggle('is-active', !isList);
    $('view-list').classList.toggle('is-active', isList);
    $('view-grid').setAttribute('aria-pressed', String(!isList));
    $('view-list').setAttribute('aria-pressed', String(isList));
  }

  function setupEvents() {
    const search = $('search');
    search.addEventListener('input', () => {
      state.search = search.value;
      $('clear-search').hidden = !search.value;
      renderGrid();
    });
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = visibleTools()[0];
        const url = first && urlOf(first);
        if (url) { recordOpen(first.id); window.open(url, '_blank', 'noopener,noreferrer'); }
      }
    });
    $('clear-search').addEventListener('click', () => {
      search.value = ''; state.search = ''; $('clear-search').hidden = true; search.focus(); renderGrid();
    });
    $('status-filter').addEventListener('change', (e) => { state.status = e.target.value; renderGrid(); });
    $('sort-by').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
    $('view-grid').addEventListener('click', () => { state.view = 'grid'; safeSet(STORAGE.view, 'grid'); applyView(); });
    $('view-list').addEventListener('click', () => { state.view = 'list'; safeSet(STORAGE.view, 'list'); applyView(); });
    $('reset-filters').addEventListener('click', () => {
      if (!state.tools.length) { openAdd(); return; }
      state.search = ''; state.category = 'all'; state.status = 'all';
      search.value = ''; $('clear-search').hidden = true;
      $('status-filter').value = 'all';
      renderCategories(); renderGrid();
    });
    $('retry-load').addEventListener('click', loadCatalog);

    // Theme
    const syncThemeLabel = () => {
      $('theme-toggle').setAttribute('aria-label',
        document.documentElement.dataset.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    };
    syncThemeLabel();
    $('theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      safeSet(STORAGE.theme, next);
      syncThemeLabel();
    });

    // Drawer & modal
    $('close-drawer').addEventListener('click', () => closeOverlay('drawer-backdrop', 'detail-drawer'));
    $('drawer-backdrop').addEventListener('click', () => closeOverlay('drawer-backdrop', 'detail-drawer'));
    $('open-add').addEventListener('click', openAdd);
    $('close-add').addEventListener('click', () => closeOverlay('add-backdrop', 'add-modal'));
    $('add-backdrop').addEventListener('click', () => closeOverlay('add-backdrop', 'add-modal'));

    ['f-name', 'f-id', 'f-category', 'f-description', 'f-tags', 'f-icon', 'f-type', 'f-url', 'f-repo'].forEach((id) => {
      $(id).addEventListener('input', updateAddPreview);
      $(id).addEventListener('change', updateAddPreview);
    });
    $('f-name').addEventListener('input', () => {
      if (!idManuallyEdited) $('f-id').value = slugify($('f-name').value);
    });
    $('f-id').addEventListener('input', () => { idManuallyEdited = true; });
    $('f-type').addEventListener('change', () => {
      const type = $('f-type').value;
      const url = $('f-url');
      url.placeholder = type === 'hosted' ? './tools/my-cool-tool/' : type === 'wip' ? 'Not needed' : 'https://…';
      if (type === 'wip') url.value = '';
    });
    $('copy-json').addEventListener('click', () => {
      copyText($('json-preview').textContent, 'JSON copied — paste into data/tools.json');
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if ((e.key === '/' && !inField) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        closeAllOverlays();
        search.focus();
        search.select();
      } else if (e.key === 'Escape') {
        if (!$('add-modal').hidden || !$('detail-drawer').hidden) { closeAllOverlays(); }
        else if (document.activeElement === search && search.value) {
          search.value = ''; state.search = ''; $('clear-search').hidden = true; renderGrid();
        } else if (document.activeElement === search) { search.blur(); }
      }
    });
  }

  function openAdd() {
    updateAddPreview();
    openOverlay('add-backdrop', 'add-modal');
    $('f-name').focus();
  }

  setupEvents();
  loadCatalog();
})();
