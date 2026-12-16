// ACGNHub - 前端逻辑

// 版本信息（与 pwa/update.json 保持一致）
const APP_VERSION = '3.0.0';
const DATA_VERSION = '2026-12-16';

const CATEGORIES = [
  { key: 'all', title: '全部', color: '#ff5c9d' },
  { key: 'watch', title: '追番看番', color: '#ff8c42' },
  { key: 'manga', title: '漫画阅读', color: '#4a90e2' },
  { key: 'novel', title: '轻小说', color: '#9b6bd6' },
  { key: 'tool', title: '实用工具', color: '#43b581' },
  { key: 'ai', title: '二次元AI', color: '#5c6bc0' },
  { key: 'galgame', title: 'Galgame', color: '#e05252' },
  { key: 'game', title: '游戏', color: '#26a69a' },
  { key: 'adult', title: '成人向', color: '#c2185b' },
  { key: 'misc', title: '综合', color: '#95a5a6' },
];

const NEWS_CATEGORIES = [
  { key: 'all', title: '全部资讯' },
  { key: 'anime', title: '动画新番' },
  { key: 'movie', title: '剧场版' },
  { key: 'awards', title: '榜单奖项' },
  { key: 'bilibili', title: 'B站国创' },
  { key: 'novel', title: '轻小说' },
];
const NEWS_CAT_NAME = { anime:'动画新番', movie:'剧场版', awards:'榜单奖项', bilibili:'B站国创', novel:'轻小说' };

let allRepos = [];
let searchRepos = [];
let currentCat = 'all';
let isSearchMode = false;
let allNews = [];
let currentNewsCat = 'all';
let newsLoaded = false;
let currentTab = 'repos';
let visibleCount = 120;          // 当前已渲染的项目数量（分批加载）
const PAGE_SIZE = 120;

// ===== 个人化状态（持久化）=====
const STORE = {
  fav: 'acgnhub_favorites', hist: 'acgnhub_history',
  search: 'acgnhub_search_hist', theme: 'acgnhub_theme', sort: 'acgnhub_sort'
};
const readStore = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
const writeStore = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let favorites = readStore(STORE.fav, []);
let history = readStore(STORE.hist, []);
let searchHistory = readStore(STORE.search, []);
let sortBy = readStore(STORE.sort, 'stars');
let langFilter = '';
let currentView = 'repos';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtStars = n => n >= 1000 ? (n/1000).toFixed(1) + 'k' : String(n);
const langColor = l => ({swift:'#f05138',dart:'#0175c2',kotlin:'#a97bff',python:'#3572A5',
  javascript:'#f1e05a',typescript:'#3178c6',go:'#00ADD8',rust:'#dea584','c++':'#f34b7d',
  java:'#b07219',shell:'#89e051',html:'#e34c26',css:'#563d7c'}[(l||'').toLowerCase()] || '#95a5a6');
const catInfo = k => CATEGORIES.find(c => c.key === k) || CATEGORIES[CATEGORIES.length-1];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  $('searchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') doSearch();
  });
  $('clearBtn').addEventListener('click', clearSearch);
  $('searchInput').addEventListener('input', e => {
    $('clearBtn').style.display = e.target.value ? 'block' : 'none';
  });
  applyTheme(readStore(STORE.theme, 'light'));
  $('sortSelect').value = sortBy;
  renderSearchHistory();
  loadFeatured();
  loadNewsCount();
});

// ===== Tab 切换 =====
function switchTab(tab) {
  currentView = tab;
  const isRepos = tab === 'repos';
  $('viewRepos').style.display = isRepos ? 'block' : 'none';
  $('viewNews').style.display = isRepos ? 'none' : 'block';
  $('tabRepos').classList.toggle('active', isRepos);
  $('tabNews').classList.toggle('active', !isRepos);
  document.querySelector('.topbar-actions').style.visibility = isRepos ? 'visible' : 'hidden';
  const tb = document.querySelector('.toolbar');
  if (tb) tb.style.display = isRepos ? 'flex' : 'none';
  if (!isRepos && !newsLoaded) loadNews();
}

async function loadNewsCount() {
  try {
    const r = await fetch('/api/news');
    const d = await r.json();
    if (d.ok) $('newsBadge').textContent = d.count;
  } catch (e) { /* 忽略 */ }
}

async function loadNews() {
  newsLoaded = true;
  setNewsStatus('正在加载二次元新闻…');
  try {
    let news = await idbGet('news');
    if (!news) {
      const r = await fetch('/api/news');
      const d = await r.json();
      news = d.news || [];
    }
    allNews = news;
    setNewsStatus(`已收录 ${allNews.length} 条近期热门二次元资讯 · 点击卡片阅读原文`);
    renderNewsCats();
    renderNews();
  } catch (e) {
    setNewsStatus('新闻加载失败：' + e.message, true);
  }
}

function renderNewsCats() {
  const bar = $('newsCatBar');
  bar.innerHTML = '';
  NEWS_CATEGORIES.forEach(c => {
    const count = c.key === 'all' ? allNews.length : allNews.filter(n => n.category === c.key).length;
    if (count === 0 && c.key !== 'all') return;
    const btn = document.createElement('button');
    btn.className = 'chip' + (currentNewsCat === c.key ? ' active' : '');
    btn.innerHTML = `${esc(c.title)} <span class="count">${count}</span>`;
    btn.onclick = () => { currentNewsCat = c.key; renderNewsCats(); renderNews(); };
    bar.appendChild(btn);
  });
}

function renderNews() {
  const list = currentNewsCat === 'all' ? allNews : allNews.filter(n => n.category === currentNewsCat);
  const box = $('newsList');
  box.innerHTML = '';
  list.forEach(n => box.appendChild(buildNewsCard(n)));
}

function buildNewsCard(n) {
  const card = document.createElement('article');
  card.className = 'news-card' + (n.hot ? ' hot' : '');
  const catName = NEWS_CAT_NAME[n.category] || '资讯';
  card.innerHTML = `
    <div class="news-card-top">
      <span class="news-cat">${esc(catName)}</span>
      ${n.hot ? '<span class="news-hot">🔥 热门</span>' : ''}
      <span class="news-date">${esc(n.date)}</span>
    </div>
    <h3 class="news-title">${esc(n.title)}</h3>
    <p class="news-summary">${esc(n.summary)}</p>
    <div class="news-foot">
      <span class="news-source">📌 ${esc(n.source)}</span>
      <button class="news-link" onclick="openNews('${esc(n.url)}')">阅读原文 →</button>
    </div>`;
  return card;
}

function openNews(url) {
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

function setNewsStatus(text, error) {
  const el = $('newsStatus');
  el.textContent = text;
  el.className = 'status' + (error ? ' error' : '');
}

async function loadFeatured() {
  setStatus('正在加载精选项目…');
  try {
    let repos = await idbGet('featured');   // 优先用已更新的数据
    if (!repos) {
      const r = await fetch('/api/featured');
      const d = await r.json();
      repos = d.repos || [];
    }
    allRepos = repos;
    isSearchMode = false;
    setStatus(`已加载 ${allRepos.length} 个精选二次元项目 · 点击卡片查看详情`);
    renderCategories();
    render();
  } catch (e) {
    setStatus('加载失败：' + e.message, true);
  }
}

function renderCategories() {
  const bar = $('categoryBar');
  bar.innerHTML = '';
  [{ key: 'fav', title: '⭐ 我的收藏', n: favorites.length },
   { key: 'history', title: '🕐 浏览历史', n: history.length }].forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'chip personal' + (currentCat === item.key ? ' active' : '');
    btn.innerHTML = `${item.title} <span class="count">${item.n}</span>`;
    btn.onclick = () => { currentCat = item.key; visibleCount = PAGE_SIZE; renderCategories(); render(); };
    bar.appendChild(btn);
  });
  const sep = document.createElement('span');
  sep.className = 'cat-sep'; bar.appendChild(sep);
  CATEGORIES.forEach(c => {
    const count = c.key === 'all' ? allRepos.length : allRepos.filter(x => x.category === c.key).length;
    if (count === 0 && c.key !== 'all') return;
    const btn = document.createElement('button');
    btn.className = 'chip' + (currentCat === c.key ? ' active' : '');
    btn.innerHTML = `${esc(c.title)} <span class="count">${count}</span>`;
    btn.onclick = () => { currentCat = c.key; visibleCount = PAGE_SIZE; langFilter = ''; renderCategories(); renderLangBar(); render(); };
    bar.appendChild(btn);
  });
  renderLangBar();
}

function renderLangBar() {
  const bar = $('langBar');
  if (!bar) return;
  const base = getBaseList();
  const counts = {};
  base.forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
  const top = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, 10).map(x => x[0]);
  bar.innerHTML = '';
  const allBtn = document.createElement('button');
  allBtn.className = 'lang-chip' + (langFilter === '' ? ' active' : '');
  allBtn.textContent = '全部语言';
  allBtn.onclick = () => { langFilter = ''; visibleCount = PAGE_SIZE; renderLangBar(); render(); };
  bar.appendChild(allBtn);
  top.forEach(lang => {
    const b = document.createElement('button');
    b.className = 'lang-chip' + (langFilter === lang ? ' active' : '');
    b.innerHTML = `${esc(lang)} <span class="count">${counts[lang]}</span>`;
    b.onclick = () => { langFilter = lang; visibleCount = PAGE_SIZE; renderLangBar(); render(); };
    bar.appendChild(b);
  });
}

function getBaseList() {
  if (currentCat === 'fav') return favorites.map(id => allRepos.find(r => r.id === id)).filter(Boolean);
  if (currentCat === 'history') return history.map(id => allRepos.find(r => r.id === id)).filter(Boolean);
  return isSearchMode ? searchRepos
    : (currentCat === 'all' ? allRepos : allRepos.filter(x => x.category === currentCat));
}

async function doSearch() {
  const q = $('searchInput').value.trim();
  if (!q) return;
  searchHistory = [q, ...searchHistory.filter(x => x !== q)].slice(0, 8);
  writeStore(STORE.search, searchHistory);
  renderSearchHistory();
  isSearchMode = true;
  setStatus('正在搜索 GitHub…');
  $('grid').innerHTML = '';
  try {
    const r = await fetch('/api/search?q=' + encodeURIComponent(q));
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || '搜索失败');
    searchRepos = d.items || [];
    setStatus(`搜索「${esc(q)}」找到 ${searchRepos.length} 个项目`);
    render();
  } catch (e) {
    setStatus('搜索失败：' + e.message, true);
  }
}

function clearSearch() {
  $('searchInput').value = '';
  $('clearBtn').style.display = 'none';
  currentCat = 'all';
  visibleCount = PAGE_SIZE;
  loadFeatured();
}

function getCurrentList() {
  let list = getBaseList();
  if (langFilter) list = list.filter(x => x.language === langFilter);
  const sorted = list.slice();
  if (sortBy === 'updated') sorted.sort((a, b) => String(b.pushedAt || '').localeCompare(String(a.pushedAt || '')));
  else if (sortBy === 'name') sorted.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  else sorted.sort((a, b) => (b.stars || 0) - (a.stars || 0));
  return sorted;
}

function render() {
  const list = getCurrentList();
  const grid = $('grid');
  grid.innerHTML = '';
  $('empty').style.display = list.length ? 'none' : 'block';
  const slice = list.slice(0, visibleCount);
  slice.forEach(repo => grid.appendChild(buildCard(repo)));
  // 分批加载提示 / 加载更多按钮
  const old = $('loadMoreWrap');
  if (old) old.remove();
  if (list.length > visibleCount) {
    const wrap = document.createElement('div');
    wrap.id = 'loadMoreWrap';
    wrap.className = 'load-more-wrap';
    wrap.innerHTML = `<div class="load-more-info">已显示 ${slice.length} / ${list.length} 个项目</div>
      <button class="load-more-btn" onclick="loadMore()">加载更多 ↓</button>`;
    grid.parentNode.insertBefore(wrap, grid.nextSibling);
  }
}

function loadMore() {
  visibleCount += PAGE_SIZE;
  render();
}

function buildCard(repo) {
  const card = document.createElement('div');
  card.className = 'card';
  card.onclick = () => openDetail(repo);
  const c = catInfo(repo.category);
  const desc = repo.descZh || repo.descEn || '暂无描述';
  card.innerHTML = `
    <div class="card-head">
      <img class="avatar" src="${esc(repo.ownerAvatar)}" alt="" onerror="this.style.visibility='hidden'">
      <div class="card-title-area">
        <div class="card-name">${esc(repo.name)}</div>
        <div class="card-owner">@${esc(repo.owner)}</div>
      </div>
      <button class="fav-btn${favorites.includes(repo.id) ? ' faved' : ''}" title="收藏" onclick="event.stopPropagation();toggleFav(${repo.id})">${favorites.includes(repo.id) ? '★' : '☆'}</button>
      <span class="cat-tag" style="background:${c.color}22;color:${c.color}">${esc(c.title)}</span>
    </div>
    <div class="card-desc">${esc(desc)}</div>
    <div class="card-meta">
      <span class="stars">★ ${fmtStars(repo.stars)}</span>
      ${repo.language ? `<span><i class="lang-dot" style="background:${langColor(repo.language)}"></i>${esc(repo.language)}</span>` : ''}
      <span>⑂ ${fmtStars(repo.forks)}</span>
    </div>`;
  return card;
}

function openDetail(repo) {
  const c = catInfo(repo.category);
  const desc = repo.descZh || repo.descEn || '暂无描述';
  const topics = (repo.topics || []).slice(0, 8).map(t => `<span class="topic">#${esc(t)}</span>`).join('');
  $('modalContent').innerHTML = `
    <div class="modal-head">
      <img class="avatar" src="${esc(repo.ownerAvatar)}" alt="" onerror="this.style.visibility='hidden'">
      <div>
        <h2>${esc(repo.name)}</h2>
        <div class="fullname">${esc(repo.fullName)} · <span style="color:${c.color}">${esc(c.title)}</span></div>
      </div>
    </div>
    <div class="section-title">项目简介</div>
    <div class="modal-desc">${esc(desc)}</div>
    <div class="modal-stats">
      <div class="stat"><div class="v" style="color:#f5a623">★ ${fmtStars(repo.stars)}</div><div class="l">Stars</div></div>
      <div class="stat"><div class="v" style="color:#4a90e2">⑂ ${fmtStars(repo.forks)}</div><div class="l">Forks</div></div>
      <div class="stat"><div class="v" style="font-size:15px">${esc(repo.language || '—')}</div><div class="l">语言</div></div>
    </div>
    ${topics ? `<div class="section-title">话题标签</div><div class="topics">${topics}</div>` : ''}
    <div class="detail-actions">
      <button class="fav-detail${favorites.includes(repo.id) ? ' faved' : ''}" onclick="toggleFav(${repo.id},true)">${favorites.includes(repo.id) ? '★ 已收藏' : '☆ 收藏项目'}</button>
      <button class="copy-detail" onclick="copyClone('${esc(repo.fullName)}')">📋 复制 git clone 命令</button>
    </div>
    <div class="actions">
      <button class="btn btn-primary" onclick="openGithub('${esc(repo.htmlUrl)}')">🌐 在 GitHub 浏览</button>
      <button class="btn btn-secondary" id="dlBtn" onclick="downloadRepo('${esc(repo.fullName)}','${esc(repo.defaultBranch)}',this)">⬇ 下载源码 ZIP</button>
    </div>
    <div class="hint">下载的是项目源码压缩包，可直接在浏览器下载列表中找到</div>`;
  $('modal').style.display = 'flex';
  history = [repo.id, ...history.filter(id => id !== repo.id)].slice(0, 100);
  writeStore(STORE.hist, history);
}

function closeModal() { $('modal').style.display = 'none'; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

async function openGithub(target) {
  try { await fetch('/api/open?url=' + encodeURIComponent(target)); }
  catch (e) { window.open(target, '_blank'); }
}

function downloadRepo(fullName, branch, btn) {
  btn.disabled = true;
  btn.textContent = '⏳ 准备下载…';
  const a = document.createElement('a');
  a.href = `/api/download?repo=${encodeURIComponent(fullName)}&branch=${encodeURIComponent(branch||'main')}`;
  a.download = '';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => { btn.disabled = false; btn.textContent = '⬇ 下载源码 ZIP'; }, 2500);
}

function setStatus(text, error) {
  const el = $('status');
  el.textContent = text;
  el.className = 'status' + (error ? ' error' : '');
}


// ==================== 一键检查更新（Windows / Android 版）====================
const APP_REPO = 'azurer0xy/acgn-hub';
const RAW_BASE = 'https://raw.githubusercontent.com/azurer0xy/acgn-hub/main';
const UPDATE_JSON_URL = RAW_BASE + '/pwa/update.json';
const META_KEY = 'acgnhub_meta';

function getLocalMeta() {
  try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { return {}; }
}
function setLocalMeta(meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
}

// ---- IndexedDB：持久化更新后的大数据 ----
let _idb = null;
function idbOpen() {
  return new Promise((resolve, reject) => {
    if (_idb) return resolve(_idb);
    if (!window.indexedDB) return reject(new Error('IndexedDB 不可用'));
    const req = indexedDB.open('acgnhub_data', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => { _idb = req.result; resolve(_idb); };
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  try {
    const db = await idbOpen();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('kv', 'readonly');
      const r = tx.objectStore('kv').get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
  } catch (e) { return null; }
}
async function idbSet(key, value) {
  const db = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function openUpdatePanel() {
  $('updateModal').style.display = 'flex';
  $('updateDot').style.display = 'none';
  const meta = getLocalMeta();
  $('updateContent').innerHTML = `
    <div class="update-now">
      <div class="update-now-row"><span>当前程序版本</span><b>v${APP_VERSION}</b></div>
      <div class="update-now-row"><span>当前数据版本</span><b>${meta.dataVersion || DATA_VERSION}</b></div>
    </div>
    <button class="btn btn-primary update-check-btn" id="checkBtn" onclick="checkAllUpdates()">🔄 立即检查更新</button>
    <div class="update-tip">同时检查程序新版本与内置项目数据是否有更新</div>`;
}
function closeUpdatePanel() { $('updateModal').style.display = 'none'; }

async function checkAllUpdates() {
  const btn = $('checkBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ 正在检查…'; }
  let appR, dataR;
  try { appR = await checkAppUpdate(); } catch (e) { appR = { status: 'error', message: String(e.message || e) }; }
  try { dataR = await checkDataUpdate(); } catch (e) { dataR = { status: 'error', message: String(e.message || e) }; }
  renderUpdateResults(appR, dataR);
}

async function checkAppUpdate() {
  const resp = await fetch(`https://api.github.com/repos/${APP_REPO}/releases?per_page=100`, {
    headers: { 'Accept': 'application/vnd.github+json' }
  });
  if (!resp.ok) throw new Error('GitHub 返回 HTTP ' + resp.status);
  const list = await resp.json();
  if (!Array.isArray(list) || !list.length) return { status: 'latest', latest: 'v' + APP_VERSION };
  const highest = list.reduce((best, r) => compareVersion(r.tag_name, best.tag_name) > 0 ? r : best, list[0]);
  const latest = (highest.tag_name || '').replace(/^v/i, '');
  if (compareVersion(latest, APP_VERSION) > 0) {
    return { status: 'available', latest: highest.tag_name, name: highest.name, body: highest.body || '', url: highest.html_url };
  }
  return { status: 'latest', latest: highest.tag_name };
}

async function checkDataUpdate() {
  const resp = await fetch(UPDATE_JSON_URL + '?t=' + Date.now(), { cache: 'no-store' });
  if (!resp.ok) throw new Error('无法读取更新清单 HTTP ' + resp.status);
  const manifest = await resp.json();
  const localMeta = getLocalMeta();
  const cur = localMeta.dataVersion || DATA_VERSION;
  if (manifest.dataVersion !== cur) {
    return { status: 'available', current: cur, newest: manifest.dataVersion, manifest };
  }
  return { status: 'latest', current: cur };
}

function renderUpdateResults(appR, dataR) {
  let html = '<div class="update-block"><div class="update-block-head"><span class="update-block-icon">📱</span><b>程序版本</b></div>';
  if (appR.status === 'available') {
    const notes = (appR.body || '').split('\n').filter(x => x.trim()).slice(0, 6)
      .map(x => `<div class="update-note">• ${esc(x.replace(/^[-*#\s]+/, ''))}</div>`).join('');
    html += `<div class="update-badge new">发现新版本 ${esc(appR.latest)}</div>
      ${notes ? `<div class="update-notes">${notes}</div>` : ''}
      <button class="btn btn-primary update-action" onclick="installAppUpdate('${esc(appR.url)}')">⬇ 下载并安装新版本</button>`;
  } else if (appR.status === 'error') {
    html += `<div class="update-badge err">检查失败：${esc(appR.message)}</div>`;
  } else {
    html += `<div class="update-badge ok">✓ 已是最新版本 (${esc(appR.latest || ('v' + APP_VERSION))})</div>`;
  }
  html += '</div>';

  html += '<div class="update-block"><div class="update-block-head"><span class="update-block-icon">📊</span><b>内置数据</b></div>';
  if (dataR.status === 'available') {
    html += `<div class="update-badge new">数据有更新：${esc(dataR.current)} → ${esc(dataR.newest)}</div>
      <button class="btn btn-secondary update-action" onclick="applyDataUpdate(event)">⬆️ 一键更新数据</button>`;
    window._pendingDataManifest = dataR.manifest;
  } else if (dataR.status === 'error') {
    html += `<div class="update-badge err">检查失败：${esc(dataR.message)}</div>`;
  } else {
    html += `<div class="update-badge ok">✓ 数据已是最新 (${esc(dataR.current)})</div>`;
  }
  html += '</div>';
  $('updateContent').innerHTML = html;
}

function installAppUpdate(url) {
  window.open(url || `https://github.com/${APP_REPO}/releases`, '_blank', 'noopener');
}

async function applyDataUpdate(ev) {
  const btn = ev && ev.target;
  if (btn) { btn.disabled = true; btn.textContent = '⏳ 更新中…'; }
  try {
    const m = window._pendingDataManifest || await (await fetch(UPDATE_JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })).json();
    const [rr, nr] = await Promise.all([
      fetch(RAW_BASE + '/' + m.dataFiles.featured + '?t=' + Date.now(), { cache: 'no-store' }),
      fetch(RAW_BASE + '/' + m.dataFiles.news + '?t=' + Date.now(), { cache: 'no-store' })
    ]);
    const repos = await rr.json();
    const news = await nr.json();
    await idbSet('featured', repos);
    await idbSet('news', news);
    setLocalMeta({ dataVersion: m.dataVersion });
    allRepos = repos; allNews = news;
    setStatus(`数据已更新到 ${m.dataVersion} · 共 ${repos.length} 个项目`, false);
    render();
    if (newsLoaded) { renderNewsCats(); renderNews(); }
    openUpdatePanel();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = '⬆️ 一键更新数据'; }
    alert('数据更新失败：' + (e.message || e));
  }
}

function compareVersion(a, b) {
  const na = String(a || '').replace(/^v/i, '').split(/[.\-]/).map(x => parseInt(x, 10) || 0);
  const nb = String(b || '').replace(/^v/i, '').split(/[.\-]/).map(x => parseInt(x, 10) || 0);
  const len = Math.max(na.length, nb.length);
  for (let i = 0; i < len; i++) { const x = na[i] || 0, y = nb[i] || 0; if (x > y) return 1; if (x < y) return -1; }
  return 0;
}

// ==================== 增强功能：收藏 / 主题 / 排序 / 复制 / 随机 / 历史词 ====================
function toast(msg) {
  const el = $('toast'); if (!el) return;
  el.textContent = msg; el.style.display = 'block'; el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.style.display = 'none', 300); }, 2200);
}
function toggleFav(id, fromDetail) {
  const i = favorites.indexOf(id);
  if (i >= 0) { favorites.splice(i, 1); toast('已取消收藏'); }
  else { favorites.unshift(id); toast('★ 已加入收藏'); }
  writeStore(STORE.fav, favorites);
  if (currentCat === 'fav') { renderCategories(); render(); }
  else render();
  if (fromDetail) {
    const b = document.querySelector('.fav-detail');
    if (b) { b.classList.toggle('faved', favorites.includes(id)); b.textContent = favorites.includes(id) ? '★ 已收藏' : '☆ 收藏项目'; }
  }
}
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = $('themeBtn'); if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  applyTheme(next); writeStore(STORE.theme, next);
  toast(next === 'dark' ? '已切换深色模式' : '已切换浅色模式');
}
function changeSort() { sortBy = $('sortSelect').value; writeStore(STORE.sort, sortBy); render(); toast('排序已更新'); }
function copyClone(fullName) { copyText(`git clone https://github.com/${fullName}.git`); toast('已复制：git clone 命令'); }
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  else fallbackCopy(text);
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
}
function randomRepo() {
  const pool = getBaseList();
  if (!pool.length) { toast('当前没有可随机浏览的项目'); return; }
  openDetail(pool[Math.floor(Math.random() * pool.length)]);
}
function renderSearchHistory() {
  const box = $('historyChips'); if (!box) return;
  if (!searchHistory.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
  box.style.display = 'flex';
  box.innerHTML = '<span class="hist-label">最近搜索</span>' + searchHistory.map(q =>
    `<button class="hist-chip" onclick="fillSearch('${esc(q).replace(/'/g, "\\'")}')">${esc(q)}</button>`
  ).join('') + '<button class="hist-clear" onclick="clearSearchHistory()">清除</button>';
}
function fillSearch(q) { $('searchInput').value = q; $('clearBtn').style.display = 'block'; doSearch(); }
function clearSearchHistory() { searchHistory = []; writeStore(STORE.search, []); renderSearchHistory(); toast('已清除搜索历史'); }
