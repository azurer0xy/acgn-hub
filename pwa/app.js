// ACGNHub - 前端逻辑

// 版本信息（与 update.json 保持一致）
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
  fav: 'acgnhub_favorites',       // 收藏：id 数组
  hist: 'acgnhub_history',        // 浏览历史：id 数组
  search: 'acgnhub_search_hist',  // 搜索历史：关键词数组
  theme: 'acgnhub_theme',         // 主题
  sort: 'acgnhub_sort'            // 排序方式
};
const readStore = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
const writeStore = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let favorites = readStore(STORE.fav, []);
let history = readStore(STORE.hist, []);
let searchHistory = readStore(STORE.search, []);
let sortBy = readStore(STORE.sort, 'stars');
let langFilter = '';
let currentView = 'repos'; // repos | news —— 项目分类用 currentCat（含特殊值 fav/history）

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
  // 恢复主题与排序
  applyTheme(readStore(STORE.theme, 'light'));
  $('sortSelect').value = sortBy;
  renderSearchHistory();
  loadFeatured();
  loadNewsCount();

  // 注册 Service Worker（支持离线打开 / 添加到主屏幕）
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
});

// ===== Tab 切换 =====
function switchTab(tab) {
  currentView = tab;
  const isRepos = tab === 'repos';
  $('viewRepos').style.display = isRepos ? 'block' : 'none';
  $('viewNews').style.display = isRepos ? 'none' : 'block';
  $('tabRepos').classList.toggle('active', isRepos);
  $('tabNews').classList.toggle('active', !isRepos);
  // 搜索框与工具栏在项目视图才相关
  document.querySelector('.topbar-actions').style.visibility = isRepos ? 'visible' : 'hidden';
  const tb = document.querySelector('.toolbar');
  if (tb) tb.style.display = isRepos ? 'flex' : 'none';
  if (!isRepos && !newsLoaded) loadNews();
}

async function loadNewsCount() {
  try {
    const r = await fetch('data/news.json');
    const list = await r.json();
    $('newsBadge').textContent = list.length;
  } catch (e) { /* 忽略 */ }
}

async function loadNews() {
  newsLoaded = true;
  setNewsStatus('正在加载二次元新闻…');
  try {
    const r = await fetch('data/news.json');
    allNews = await r.json();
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
    const r = await fetch('data/featured_repos.json');
    allRepos = await r.json();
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
  // 个人化入口：收藏 / 历史（放在最前）
  [{ key: 'fav', title: '⭐ 我的收藏', n: favorites.length },
   { key: 'history', title: '🕐 浏览历史', n: history.length }].forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'chip personal' + (currentCat === item.key ? ' active' : '');
    btn.innerHTML = `${item.title} <span class="count">${item.n}</span>`;
    btn.onclick = () => { currentCat = item.key; visibleCount = PAGE_SIZE; renderCategories(); render(); };
    bar.appendChild(btn);
  });
  // 分隔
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

// 语言筛选栏：从当前分类的项目里统计高频语言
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

// 当前分类的原始列表（不含语言/排序）——收藏与历史在此解析
function getBaseList() {
  if (currentCat === 'fav') return favorites.map(id => allRepos.find(r => r.id === id)).filter(Boolean);
  if (currentCat === 'history') return history.map(id => allRepos.find(r => r.id === id)).filter(Boolean);
  return isSearchMode ? searchRepos
    : (currentCat === 'all' ? allRepos : allRepos.filter(x => x.category === currentCat));
}

async function doSearch() {
  const q = $('searchInput').value.trim();
  if (!q) return;
  // 记录搜索历史（去重、最多 8 条）
  searchHistory = [q, ...searchHistory.filter(x => x !== q)].slice(0, 8);
  writeStore(STORE.search, searchHistory);
  renderSearchHistory();
  isSearchMode = true;
  setStatus('正在搜索 GitHub…');
  $('grid').innerHTML = '';
  try {
    const query = q + ' in:name,description,readme stars:>50';
    const apiURL = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(query)
      + '&sort=stars&order=desc&per_page=40';
    const r = await fetch(apiURL, { headers: { 'Accept': 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('GitHub 返回 HTTP ' + r.status);
    const data = await r.json();
    searchRepos = (data.items || []).map(it => ({
      id: it.id,
      name: it.name,
      fullName: it.full_name,
      owner: it.owner ? it.owner.login : '',
      ownerAvatar: it.owner ? it.owner.avatar_url : '',
      descEn: it.description || '',
      descZh: it.description || '',
      htmlUrl: it.html_url,
      stars: it.stargazers_count || 0,
      forks: it.forks_count || 0,
      language: it.language || '',
      topics: it.topics || [],
      category: inferCategory((it.name || '') + ' ' + (it.description || '')),
      defaultBranch: it.default_branch || 'main',
      pushedAt: it.pushed_at || ''
    }));
    setStatus(`搜索「${esc(q)}」找到 ${searchRepos.length} 个项目`);
    render();
  } catch (e) {
    setStatus('搜索失败：' + e.message, true);
  }
}

function inferCategory(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('manga') || t.includes('漫画')) return 'manga';
  if (t.includes('novel') || t.includes('小说')) return 'novel';
  if (t.includes('upscal') || t.includes('waifu2x') || t.includes('anime4k')) return 'tool';
  if (t.includes('anime') || t.includes('番') || t.includes('弹幕')) return 'watch';
  return 'misc';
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
  // 记录浏览历史（去重、最多 100 条）
  history = [repo.id, ...history.filter(id => id !== repo.id)].slice(0, 100);
  writeStore(STORE.hist, history);
}

function closeModal() { $('modal').style.display = 'none'; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function openGithub(target) {
  window.open(target, '_blank', 'noopener');
}

function downloadRepo(fullName, branch, btn) {
  btn.disabled = true;
  btn.textContent = '⏳ 准备下载…';
  const zipUrl = `https://github.com/${fullName}/archive/refs/heads/${encodeURIComponent(branch || 'main')}.zip`;
  const a = document.createElement('a');
  a.href = zipUrl;
  a.target = '_blank';
  a.rel = 'noopener';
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

// ==================== 一键检查更新（PWA 版）====================
const UPDATE_TAG = 'acgnhub_meta'; // localStorage key：记录已安装的数据版本

function getLocalMeta() {
  try { return JSON.parse(localStorage.getItem(UPDATE_TAG) || '{}'); } catch (e) { return {}; }
}
function setLocalMeta(meta) {
  try { localStorage.setItem(UPDATE_TAG, JSON.stringify(meta)); } catch (e) {}
}

function openUpdatePanel() {
  $('updateModal').style.display = 'flex';
  $('updateDot').style.display = 'none';
  renderUpdateIdle();
}

function closeUpdatePanel() { $('updateModal').style.display = 'none'; }

function renderUpdateIdle() {
  const meta = getLocalMeta();
  $('updateContent').innerHTML = `
    <div class="update-now">
      <div class="update-now-row"><span>当前程序版本</span><b>v${APP_VERSION}</b></div>
      <div class="update-now-row"><span>当前数据版本</span><b>${meta.dataVersion || DATA_VERSION}</b></div>
    </div>
    <button class="btn btn-primary update-check-btn" id="checkBtn" onclick="checkAllUpdates()">🔄 立即检查更新</button>
    <div class="update-tip">同时检查程序新版本与内置项目数据是否有更新</div>`;
}

async function checkAllUpdates() {
  const btn = $('checkBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ 正在检查…'; }
  $('updateContent').insertAdjacentHTML('beforeend', '<div id="checkProgress" class="update-tip">① 检查程序版本…</div>');
  const prog = $('checkProgress');

  let appResult, dataResult;
  // ① 程序更新：查 GitHub Releases
  try {
    appResult = await checkAppUpdatePWA();
  } catch (e) {
    appResult = { status: 'error', message: String(e.message || e) };
  }
  if (prog) prog.textContent = '② 检查数据版本…';

  // ② 数据更新：拉最新 update.json
  try {
    dataResult = await checkDataUpdatePWA();
  } catch (e) {
    dataResult = { status: 'error', message: String(e.message || e) };
  }
  if (prog) prog.remove();

  renderUpdateResults(appResult, dataResult);
}

async function checkAppUpdatePWA() {
  const resp = await fetch('https://api.github.com/repos/azurer0xy/acgn-hub/releases?per_page=100', {
    headers: { 'Accept': 'application/vnd.github+json' }
  });
  if (!resp.ok) throw new Error('GitHub 返回 HTTP ' + resp.status);
  const list = await resp.json();
  if (!Array.isArray(list) || !list.length) return { status: 'latest', current: APP_VERSION, latest: 'v' + APP_VERSION };
  // 取版本号最高的 release（而非时间最新，避免 Android v1.0 覆盖 Windows v2.1）
  const highest = list.reduce((best, r) => compareVersion(r.tag_name, best.tag_name) > 0 ? r : best, list[0]);
  const latest = (highest.tag_name || '').replace(/^v/i, '');
  if (compareVersion(latest, APP_VERSION) > 0) {
    return {
      status: 'available', latest: highest.tag_name, name: highest.name,
      body: highest.body || '', url: highest.html_url, publishedAt: highest.published_at
    };
  }
  return { status: 'latest', current: APP_VERSION, latest: highest.tag_name };
}

async function checkDataUpdatePWA() {
  // 加随机参数绕过 SW / CDN 缓存，取最新清单
  const resp = await fetch('update.json?t=' + Date.now(), { cache: 'no-store' });
  if (!resp.ok) throw new Error('无法读取更新清单 HTTP ' + resp.status);
  const manifest = await resp.json();
  const localMeta = getLocalMeta();
  const localDataVer = localMeta.dataVersion || DATA_VERSION;
  const newest = manifest.dataVersion;
  if (compareVersion(newest, localDataVer) > 0 || newest !== localDataVer) {
    return { status: 'available', newest, current: localDataVer, manifest };
  }
  return { status: 'latest', current: localDataVer, newest };
}

function renderUpdateResults(appR, dataR) {
  let html = '';

  // 程序更新区块
  html += '<div class="update-block">';
  html += '<div class="update-block-head"><span class="update-block-icon">📱</span><b>程序版本</b></div>';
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

  // 数据更新区块
  html += '<div class="update-block">';
  html += '<div class="update-block-head"><span class="update-block-icon">📊</span><b>内置数据</b></div>';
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

// 安装程序更新：PWA 先尝试刷新 SW，再引导到发布页下载对应平台包
async function installAppUpdate(releaseUrl) {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) await reg.update();
    }
  } catch (e) {}
  window.open(releaseUrl || 'https://github.com/azurer0xy/acgn-hub/releases', '_blank', 'noopener');
}

// 一键更新数据：拉最新 JSON → 更新内存 + SW 缓存 → 写版本标记
async function applyDataUpdate(ev) {
  const btn = ev && ev.target;
  if (btn) { btn.disabled = true; btn.textContent = '⏳ 更新中…'; }
  try {
    const manifest = window._pendingDataManifest || await (await fetch('update.json?t=' + Date.now(), { cache: 'no-store' })).json();
    const [reposResp, newsResp] = await Promise.all([
      fetch(manifest.dataFiles.featured + '?t=' + Date.now(), { cache: 'no-store' }),
      fetch(manifest.dataFiles.news + '?t=' + Date.now(), { cache: 'no-store' })
    ]);
    const repos = await reposResp.json();
    const news = await newsResp.json();
    allRepos = repos;
    allNews = news;
    // 更新 SW 缓存
    if ('caches' in window) {
      const c = await caches.open('acgnhub-v1');
      await c.put('data/featured_repos.json', new Response(JSON.stringify(repos)));
      await c.put('data/news.json', new Response(JSON.stringify(news)));
    }
    setLocalMeta({ dataVersion: manifest.dataVersion });
    setStatus(`数据已更新到 ${manifest.dataVersion} · 共 ${repos.length} 个项目`, false);
    render();
    if (newsLoaded) { renderNewsCats(); renderNews(); }
    // 刷新面板显示（显示最新已安装版本）
    openUpdatePanel();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = '⬆️ 一键更新数据'; }
    alert('数据更新失败：' + (e.message || e));
  }
}

// 版本号比较：返回 1(a>b) / -1(a<b) / 0(相等)，兼容日期串
function compareVersion(a, b) {
  const na = String(a || '').replace(/^v/i, '').split(/[.\-]/).map(x => parseInt(x, 10) || 0);
  const nb = String(b || '').replace(/^v/i, '').split(/[.\-]/).map(x => parseInt(x, 10) || 0);
  const len = Math.max(na.length, nb.length);
  for (let i = 0; i < len; i++) {
    const x = na[i] || 0, y = nb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

// ==================== 增强功能：收藏 / 主题 / 排序 / 复制 / 随机 / 历史词 ====================

// 轻量 Toast 提示
function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.style.display = 'none', 300); }, 2200);
}

// 收藏 / 取消收藏
function toggleFav(id, fromDetail) {
  const i = favorites.indexOf(id);
  if (i >= 0) { favorites.splice(i, 1); toast('已取消收藏'); }
  else { favorites.unshift(id); toast('★ 已加入收藏'); }
  writeStore(STORE.fav, favorites);
  // 刷新卡片（若当前在收藏视图，重新渲染会移除卡片）
  if (currentCat === 'fav') { renderCategories(); render(); }
  else {
    document.querySelectorAll('.fav-btn').forEach(btn => {
      // 通过比较 onclick 里的 id 判断（简单方式：整体重渲染）
    });
    render();
  }
  if (fromDetail) {
    const b = document.querySelector('.fav-detail');
    if (b) { b.classList.toggle('faved', favorites.includes(id)); b.textContent = favorites.includes(id) ? '★ 已收藏' : '☆ 收藏项目'; }
  }
}

// 主题切换
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = $('themeBtn');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  writeStore(STORE.theme, next);
  toast(next === 'dark' ? '已切换深色模式' : '已切换浅色模式');
}

// 排序切换
function changeSort() {
  sortBy = $('sortSelect').value;
  writeStore(STORE.sort, sortBy);
  render();
  toast('排序已更新');
}

// 复制 git clone 命令
function copyClone(fullName) {
  const cmd = `git clone https://github.com/${fullName}.git`;
  copyText(cmd);
  toast('已复制：git clone 命令');
}
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else fallbackCopy(text);
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
}

// 随机发现一个项目并打开详情
function randomRepo() {
  const pool = getBaseList();
  if (!pool.length) { toast('当前没有可随机浏览的项目'); return; }
  const repo = pool[Math.floor(Math.random() * pool.length)];
  openDetail(repo);
}

// 渲染搜索历史词（搜索框下方 chips）
function renderSearchHistory() {
  const box = $('historyChips');
  if (!box) return;
  if (!searchHistory.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
  box.style.display = 'flex';
  box.innerHTML = '<span class="hist-label">最近搜索</span>' + searchHistory.map(q =>
    `<button class="hist-chip" onclick="fillSearch('${esc(q).replace(/'/g, "\\'")}')">${esc(q)}</button>`
  ).join('') + '<button class="hist-clear" onclick="clearSearchHistory()">清除</button>';
}
function fillSearch(q) { $('searchInput').value = q; $('clearBtn').style.display = 'block'; doSearch(); }
function clearSearchHistory() { searchHistory = []; writeStore(STORE.search, []); renderSearchHistory(); toast('已清除搜索历史'); }
