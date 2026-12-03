import { el, getTheme, createLogoMark } from './lib/dom.js';
import { renderMathElements } from './lib/loaders.js';
import { TOPICS, TOPIC_MAP } from './registry.js';

const mainEl = document.getElementById('main-content');
const topbarNavEl = document.getElementById('topbar-nav');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIconEl = document.getElementById('theme-icon');
const themeLabelEl = document.getElementById('theme-label');

let activeCleanup = null;
let routeVersion = 0;
let homeTagFilter = 'All';
let homeSearchQuery = '';

/* Per-topic dynamic module cache + hover/focus prefetch */
const topicModuleCache = new Map();
function loadTopicModule(slug) {
  if (!topicModuleCache.has(slug)) {
    const p = import(`./topics/${slug}.js`).catch((err) => {
      topicModuleCache.delete(slug);
      throw err;
    });
    topicModuleCache.set(slug, p);
  }
  return topicModuleCache.get(slug);
}

function preloadTopic(slug) {
  const meta = TOPIC_MAP.get(slug);
  if (meta && meta.status === 'ready') {
    loadTopicModule(slug).catch(() => {});
  }
}

/* Theme toggle */
function syncThemeButton() {
  const dark = getTheme() === 'dark';
  themeToggleBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  themeLabelEl.textContent = dark ? 'Light' : 'Dark';
  themeToggleBtn.title = dark ? 'Switch to light reading mode' : 'Switch to dark olive mode';
  themeIconEl.innerHTML = dark
    ? '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="3.2"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/></svg>'
    : '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13.3 9.7A5.5 5.5 0 0 1 6.3 2.7a5.5 5.5 0 1 0 7 7z"/></svg>';
}

themeToggleBtn.addEventListener('click', () => {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('mathosphere-theme', next); } catch (_) {}
  syncThemeButton();
  document.dispatchEvent(new CustomEvent('mathosphere-theme', { detail: next }));
});
syncThemeButton();

function unmountCurrent() {
  if (typeof activeCleanup === 'function') {
    try { activeCleanup(); } catch (_) {}
  }
  activeCleanup = null;
}

function renderTopbar(title) {
  topbarNavEl.replaceChildren();
  const brandKids = title
    ? [createLogoMark(24, 'ms-logo-topbar'), 'Mathosphere']
    : ['Mathosphere'];
  topbarNavEl.appendChild(el('a', { className: 'brand-link', href: '#' }, brandKids));
  if (title) {
    topbarNavEl.append(
      el('span', { className: 'crumb-sep', 'aria-hidden': 'true', textContent: '/' }),
      el('a', { className: 'back-link', href: '#', textContent: '← All topics' })
    );
  }
}

/* O(n) in-place Fisher–Yates shuffle so every open/refresh lists topics in a fresh random order */
function shuffleTopics(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/* Prebuild home rows & lowercase search haystacks once per page load */
let homeNodesCache = null;
function getHomeNodes() {
  if (homeNodesCache) return homeNodesCache;

  const randomizedTopics = shuffleTopics(TOPICS);

  const intro = el('section', { className: 'reading-col' }, [
    el('div', { className: 'home-brand' }, [
      createLogoMark(54, 'ms-logo-home'),
      el('h1', { className: 'page-title', textContent: 'Mathosphere' })
    ]),
    el('p', {
      className: 'page-summary',
      textContent: 'A personal visual mathematics notebook made public — one interactive picture and a short explanation per topic.'
    })
  ]);

  const tags = ['All', ...new Set(TOPICS.map((t) => t.tag))];
  const tagTabs = el('div', { className: 'tag-tabs', role: 'group', 'aria-label': 'Filter topics by area' });
  const searchInput = el('input', {
    type: 'search',
    className: 'search-input',
    placeholder: 'Filter topics…',
    'aria-label': 'Filter topics by title or keyword'
  });

  const listEl = el('ul', { className: 'topic-list', 'aria-live': 'polite' });
  const emptyRow = el('li', { className: 'empty-list-msg', textContent: 'No topics match that filter.', hidden: true });

  const entries = randomizedTopics.map((meta) => {
    const isPlanned = meta.status === 'planned';
    const link = el('a', {
      className: 'topic-row-title',
      href: `#${meta.slug}`,
      textContent: meta.title
    });
    if (!isPlanned) {
      link.addEventListener('pointerenter', () => preloadTopic(meta.slug), { once: true });
      link.addEventListener('focus', () => preloadTopic(meta.slug), { once: true });
    }
    const row = el('li', { className: 'topic-row' + (isPlanned ? ' is-planned' : '') }, [
      el('div', { className: 'topic-row-main' }, [
        link,
        el('p', { className: 'topic-row-summary', textContent: meta.summary })
      ]),
      el('div', { className: 'topic-row-meta' }, [
        isPlanned ? el('span', { className: 'status-pill', textContent: 'planned' }) : null,
        el('span', { className: 'tag-label', textContent: meta.tag })
      ])
    ]);
    listEl.appendChild(row);
    return {
      row,
      tag: meta.tag,
      haystack: `${meta.title} ${meta.summary} ${meta.tag}`.toLowerCase()
    };
  });
  listEl.appendChild(emptyRow);

  function applyFilter() {
    const q = homeSearchQuery.trim().toLowerCase();
    let visibleCount = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const show =
        (homeTagFilter === 'All' || e.tag === homeTagFilter) &&
        (!q || e.haystack.includes(q));
      e.row.hidden = !show;
      if (show) visibleCount++;
    }
    emptyRow.hidden = visibleCount > 0;
  }

  for (const tag of tags) {
    const btn = el('button', {
      type: 'button',
      className: 'tag-tab',
      'aria-pressed': tag === homeTagFilter ? 'true' : 'false',
      textContent: tag
    });
    btn.addEventListener('click', () => {
      homeTagFilter = tag;
      for (const child of tagTabs.children) {
        child.setAttribute('aria-pressed', child.textContent === tag ? 'true' : 'false');
      }
      applyFilter();
    });
    tagTabs.appendChild(btn);
  }

  searchInput.addEventListener('input', () => {
    homeSearchQuery = searchInput.value;
    applyFilter();
  });

  const filterBar = el('div', { className: 'home-filters' }, [
    tagTabs,
    el('div', { className: 'search-wrap' }, [searchInput])
  ]);

  homeNodesCache = { intro, filterBar, listEl, searchInput, tagTabs, applyFilter };
  return homeNodesCache;
}

function renderHome() {
  renderTopbar(null);
  document.title = 'Mathosphere — A visual mathematics notebook';
  const nodes = getHomeNodes();
  nodes.searchInput.value = homeSearchQuery;
  for (const child of nodes.tagTabs.children) {
    child.setAttribute('aria-pressed', child.textContent === homeTagFilter ? 'true' : 'false');
  }
  nodes.applyFilter();
  mainEl.replaceChildren(nodes.intro, nodes.filterBar, nodes.listEl);
}

function buildRelations(meta) {
  const prereqs = (meta.prerequisites || []).map((s) => TOPIC_MAP.get(s)).filter(Boolean);
  const related = (meta.related || []).map((s) => TOPIC_MAP.get(s)).filter(Boolean);
  if (!prereqs.length && !related.length) return null;

  const wrap = el('nav', { className: 'relations', 'aria-label': 'Prerequisites and related topics' });
  const addRow = (label, items) => {
    if (!items.length) return;
    const row = el('div', { className: 'relations-row' }, [el('strong', { textContent: label })]);
    items.forEach((item, idx) => {
      const suffix = item.status === 'planned' ? ' (planned)' : '';
      const link = el('a', { href: `#${item.slug}`, textContent: `${item.title}${suffix}` });
      if (item.status === 'ready') {
        link.addEventListener('pointerenter', () => preloadTopic(item.slug), { once: true });
      }
      row.appendChild(link);
      if (idx < items.length - 1) row.appendChild(document.createTextNode('·'));
    });
    wrap.appendChild(row);
  };
  addRow('Prerequisites:', prereqs);
  addRow('Related:', related);
  return wrap;
}

async function renderTopic(meta, currentVersion) {
  renderTopbar(meta.title);
  document.title = `${meta.title} — Mathosphere`;
  mainEl.replaceChildren();

  const header = el('div', { className: 'reading-col' }, [
    el('p', { className: 'topic-kicker', textContent: meta.tag }),
    el('h1', { className: 'page-title', textContent: meta.title }),
    el('p', { className: 'page-summary', textContent: meta.summary })
  ]);
  mainEl.appendChild(header);

  if (meta.status === 'planned') {
    const box = el('div', { className: 'planned-box' }, [
      el('p', {
        style: 'margin:0 0 0.6rem;',
        textContent: 'This topic is currently marked as planned while the mathematics and interactive visual are being prepared.'
      }),
      el('a', { className: 'btn', href: '#', textContent: '← Return to topic list' })
    ]);
    mainEl.appendChild(box);
    const relEl = buildRelations(meta);
    if (relEl) mainEl.appendChild(relEl);
    return;
  }

  const stage = el('section', { className: 'stage', 'aria-label': `${meta.title} interactive visual` });
  const controls = el('section', { className: 'controls', 'aria-label': 'Visual controls' });
  const loading = el('div', { className: 'stage-status', textContent: 'Loading topic…' });
  stage.appendChild(loading);
  mainEl.append(stage, controls);

  let mod;
  try {
    mod = await loadTopicModule(meta.slug);
  } catch (_) {
    if (currentVersion !== routeVersion) return;
    loading.textContent = 'Could not load this topic module. Please refresh and try again.';
    return;
  }
  if (currentVersion !== routeVersion) return;

  loading.remove();

  const notesEl = el('article', { className: 'notes' });
  for (const block of mod.notes) {
    if (block.type === 'p') {
      notesEl.appendChild(el('p', { html: block.html }));
    } else if (block.type === 'formula') {
      const span = el('span', {
        className: 'math',
        'data-tex': block.tex,
        'data-display': 'true',
        textContent: block.fallback
      });
      notesEl.appendChild(el('div', { className: 'formula-block' }, [span]));
    }
  }
  mainEl.appendChild(notesEl);

  if (mod.tryThis) {
    mainEl.appendChild(
      el('aside', { className: 'try-this' }, [
        el('span', { className: 'try-this-label', textContent: 'Try this' }),
        document.createTextNode(mod.tryThis)
      ])
    );
  }

  const relEl = buildRelations(meta);
  if (relEl) mainEl.appendChild(relEl);

  if (meta.hasMath) {
    renderMathElements(notesEl);
  }

  const cleanup = await mod.mount(stage, controls);
  if (currentVersion !== routeVersion) {
    if (typeof cleanup === 'function') cleanup();
    return;
  }
  activeCleanup = cleanup;
}

function handleRoute() {
  routeVersion += 1;
  const myVersion = routeVersion;
  unmountCurrent();

  const raw = window.location.hash.replace(/^#/, '').trim();
  const slug = raw.replace(/^\/+/, '');
  if (!slug || slug === 'home') {
    renderHome();
  } else if (TOPIC_MAP.has(slug)) {
    renderTopic(TOPIC_MAP.get(slug), myVersion);
  } else {
    renderTopbar('Not found');
    document.title = 'Not found — Mathosphere';
    mainEl.replaceChildren(
      el('div', { className: 'reading-col' }, [
        el('h1', { className: 'page-title', textContent: 'Topic not found' }),
        el('p', { className: 'page-summary', textContent: `No topic matched “${slug}”.` }),
        el('a', { className: 'btn', href: '#', textContent: '← Back to all topics' })
      ])
    );
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', handleRoute);
handleRoute();
