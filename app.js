import { CATEGORIES, GAMES } from './games.js';

const RECENT_STORAGE_KEY = 'limbigames_recent_v1';

const state = {
  category: 'all',
  query: '',
  sort: 'default',
  isRolling: false,
};

const els = {
  ambientGlow: document.getElementById('ambient-glow'),
  countBadge: document.getElementById('game-count-badge'),
  categoryPills: document.getElementById('category-pills'),
  gamesGrid: document.getElementById('games-grid'),
  emptyState: document.getElementById('empty-state'),
  searchInput: document.getElementById('search-input'),
  searchKbd: document.getElementById('search-kbd'),
  searchClear: document.getElementById('search-clear'),
  sortSelect: document.getElementById('sort-select'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  randomBtn: document.getElementById('random-game-btn'),
  toast: document.getElementById('roulette-toast'),
  toastTitle: document.getElementById('toast-game-title'),
  toastPlayLink: document.getElementById('toast-play-link'),
  toastCloseBtn: document.getElementById('toast-close-btn'),
};

function readRecentMap() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function recordPlayed(gameId) {
  try {
    const map = readRecentMap();
    map[gameId] = Date.now();
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function createGithubIcon() {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('fill-rule', 'evenodd');
  path.setAttribute('clip-rule', 'evenodd');
  path.setAttribute(
    'd',
    'M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z'
  );
  svg.appendChild(path);
  return svg;
}

function getFilteredGames() {
  const q = state.query.trim().toLocaleLowerCase('tr');
  const recentMap = readRecentMap();

  const filtered = GAMES.filter((game) => {
    const matchesCat =
      state.category === 'all' || game.categories.includes(state.category);
    if (!matchesCat) return false;
    if (!q) return true;

    const haystack = [
      game.title,
      game.subtitle,
      game.description,
      ...game.tags,
    ]
      .join(' ')
      .toLocaleLowerCase('tr');

    return haystack.includes(q);
  });

  if (state.sort === 'az') {
    return [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  }

  if (state.sort === 'recent') {
    return [...filtered].sort((a, b) => (recentMap[b.id] || 0) - (recentMap[a.id] || 0));
  }

  return filtered;
}

function renderCategories() {
  els.categoryPills.replaceChildren();

  for (const cat of CATEGORIES) {
    const count =
      cat.id === 'all'
        ? GAMES.length
        : GAMES.filter((g) => g.categories.includes(cat.id)).length;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-pill${state.category === cat.id ? ' active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.category === cat.id));

    const labelSpan = document.createElement('span');
    labelSpan.textContent = cat.label;

    const countSpan = document.createElement('span');
    countSpan.className = 'cat-pill-count';
    countSpan.textContent = String(count);

    btn.append(labelSpan, countSpan);
    btn.addEventListener('click', () => {
      state.category = cat.id;
      renderCategories();
      renderGames();
    });

    els.categoryPills.appendChild(btn);
  }
}

function buildGameCard(game, recentTimestamp) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.dataset.gameId = game.id;
  card.style.setProperty('--accent', game.accent);
  card.style.setProperty('--accent-2', game.accent2);

  // Hover/focus updates ambient glow
  const setGlow = () => {
    els.ambientGlow.style.setProperty('--glow-color', game.accent);
  };
  card.addEventListener('mouseenter', setGlow);
  card.addEventListener('focusin', setGlow);

  // Logo stage
  const stage = document.createElement('div');
  stage.className = `card-logo-stage${game.emblem ? ' is-emblem' : ''}`;

  const img = document.createElement('img');
  img.className = 'card-logo-img';
  img.src = game.logo;
  img.alt = `${game.title} logosu`;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 512;
  img.height = 512;
  stage.appendChild(img);

  if (recentTimestamp) {
    const recentBadge = document.createElement('span');
    recentBadge.className = 'recent-badge';
    recentBadge.textContent = 'Son oynanan';
    stage.appendChild(recentBadge);
  }

  const playPill = document.createElement('span');
  playPill.className = 'play-pill';
  playPill.setAttribute('aria-hidden', 'true');
  playPill.textContent = 'Oyna ↗';
  stage.appendChild(playPill);

  // Card body
  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h2');
  title.className = 'card-title';

  const playLink = document.createElement('a');
  playLink.className = 'card-play-link';
  playLink.href = game.playUrl;
  playLink.target = '_blank';
  playLink.rel = 'noopener noreferrer';
  playLink.setAttribute('aria-label', `${game.title} oyununu yeni sekmede aç`);
  playLink.textContent = game.title;

  const markPlayed = () => {
    recordPlayed(game.id);
    if (state.sort === 'recent') {
      renderGames();
    }
  };
  playLink.addEventListener('click', markPlayed);
  playLink.addEventListener('auxclick', markPlayed);

  title.appendChild(playLink);

  const subtitle = document.createElement('p');
  subtitle.className = 'card-subtitle';
  subtitle.textContent = game.subtitle;

  const desc = document.createElement('p');
  desc.className = 'card-desc';
  desc.textContent = game.description;

  // Footer
  const footer = document.createElement('div');
  footer.className = 'card-footer';

  const tagsWrap = document.createElement('div');
  tagsWrap.className = 'card-tags';
  for (const tag of game.tags) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';
    chip.textContent = tag;
    tagsWrap.appendChild(chip);
  }

  const repoLink = document.createElement('a');
  repoLink.className = 'repo-link';
  repoLink.href = game.repoUrl;
  repoLink.target = '_blank';
  repoLink.rel = 'noopener noreferrer';
  repoLink.setAttribute('aria-label', `${game.title} GitHub reposunu aç`);
  repoLink.appendChild(createGithubIcon());
  const repoLabel = document.createElement('span');
  repoLabel.textContent = 'GitHub';
  repoLink.appendChild(repoLabel);

  footer.append(tagsWrap, repoLink);
  body.append(title, subtitle, desc, footer);
  card.append(stage, body);
  return card;
}

function renderGames() {
  const games = getFilteredGames();
  const recentMap = readRecentMap();

  els.gamesGrid.replaceChildren();
  els.countBadge.textContent =
    games.length === GAMES.length
      ? `${GAMES.length} Oyun`
      : `${games.length} / ${GAMES.length} Oyun`;

  if (games.length === 0) {
    els.gamesGrid.classList.add('hidden');
    els.emptyState.classList.remove('hidden');
    return;
  }

  els.gamesGrid.classList.remove('hidden');
  els.emptyState.classList.add('hidden');

  const fragment = document.createDocumentFragment();
  for (const game of games) {
    fragment.appendChild(buildGameCard(game, recentMap[game.id]));
  }
  els.gamesGrid.appendChild(fragment);
}

function updateSearchUI() {
  const hasValue = state.query.length > 0;
  els.searchClear.classList.toggle('hidden', !hasValue);
  els.searchKbd.classList.toggle('hidden', hasValue);
}

function resetFilters() {
  state.category = 'all';
  state.query = '';
  state.sort = 'default';
  els.searchInput.value = '';
  els.sortSelect.value = 'default';
  updateSearchUI();
  renderCategories();
  renderGames();
}

function showPickedToast(game) {
  els.toastTitle.textContent = game.title;
  els.toastPlayLink.href = game.playUrl;
  els.toast.classList.remove('hidden');
}

function pickRandomGame() {
  if (state.isRolling) return;
  const visible = getFilteredGames();
  const pool = visible.length > 0 ? visible : GAMES;
  if (visible.length === 0) {
    resetFilters();
  }

  const cards = Array.from(els.gamesGrid.querySelectorAll('.game-card'));
  if (cards.length === 0) return;

  cards.forEach((c) => c.classList.remove('is-roulette', 'is-picked'));

  const targetGame = pool[Math.floor(Math.random() * pool.length)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || cards.length === 1) {
    const targetCard = cards.find((c) => c.dataset.gameId === targetGame.id) || cards[0];
    targetCard.classList.add('is-picked');
    targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    els.ambientGlow.style.setProperty('--glow-color', targetGame.accent);
    showPickedToast(targetGame);
    return;
  }

  state.isRolling = true;
  els.randomBtn.disabled = true;

  let step = 0;
  const totalSteps = 8;
  let lastIndex = -1;

  const timer = setInterval(() => {
    cards.forEach((c) => c.classList.remove('is-roulette'));
    let idx = Math.floor(Math.random() * cards.length);
    if (cards.length > 1 && idx === lastIndex) {
      idx = (idx + 1) % cards.length;
    }
    lastIndex = idx;
    cards[idx].classList.add('is-roulette');
    step += 1;

    if (step >= totalSteps) {
      clearInterval(timer);
      cards.forEach((c) => c.classList.remove('is-roulette'));
      const chosenCard = cards.find((c) => c.dataset.gameId === targetGame.id) || cards[0];
      chosenCard.classList.add('is-picked');
      chosenCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      els.ambientGlow.style.setProperty('--glow-color', targetGame.accent);
      showPickedToast(targetGame);
      state.isRolling = false;
      els.randomBtn.disabled = false;
    }
  }, 80);
}

// Event Listeners
els.searchInput.addEventListener('input', (e) => {
  state.query = e.target.value;
  updateSearchUI();
  renderGames();
});

els.searchClear.addEventListener('click', () => {
  state.query = '';
  els.searchInput.value = '';
  updateSearchUI();
  renderGames();
  els.searchInput.focus();
});

els.sortSelect.addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderGames();
});

els.resetFiltersBtn.addEventListener('click', resetFilters);
els.randomBtn.addEventListener('click', pickRandomGame);
els.toastCloseBtn.addEventListener('click', () => els.toast.classList.add('hidden'));
els.toastPlayLink.addEventListener('click', () => {
  const title = els.toastTitle.textContent;
  const game = GAMES.find((g) => g.title === title);
  if (game) recordPlayed(game.id);
});

document.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName;
  if (e.key === '/' && activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
    e.preventDefault();
    els.searchInput.focus();
  } else if (e.key === 'Escape' && document.activeElement === els.searchInput && state.query) {
    state.query = '';
    els.searchInput.value = '';
    updateSearchUI();
    renderGames();
  }
});

// Initial render
updateSearchUI();
renderCategories();
renderGames();
