// 次元发现 ACGN Hub - 前端逻辑

const CATEGORIES = [
  { key: 'all', title: '全部', color: '#ff5c9d' },
  { key: 'watch', title: '追番看番', color: '#ff8c42' },
  { key: 'manga', title: '漫画阅读', color: '#4a90e2' },
  { key: 'novel', title: '轻小说', color: '#9b6bd6' },
  { key: 'bilibili', title: 'B站生态', color: '#26c6da' },
  { key: 'tool', title: '实用工具', color: '#43b581' },
  { key: 'ai', title: '二次元AI', color: '#5c6bc0' },
  { key: 'galgame', title: 'Galgame', color: '#e05252' },
  { key: 'game', title: '游戏', color: '#26a69a' },
  { key: 'misc', title: '综合', color: '#95a5a6' },
];

let allRepos = [];
let searchRepos = [];
let currentCat = 'all';
let isSearchMode = false;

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
  loadFeatured();
});

async function loadFeatured() {
  setStatus('正在加载精选项目…');
  try {
    const r = await fetch('/api/featured');
    const d = await r.json();
    allRepos = d.repos || [];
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
  CATEGORIES.forEach(c => {
    const count = c.key === 'all' ? allRepos.length : allRepos.filter(x => x.category === c.key).length;
    if (count === 0 && c.key !== 'all') return;
    const btn = document.createElement('button');
    btn.className = 'chip' + (currentCat === c.key ? ' active' : '');
    btn.innerHTML = `${esc(c.title)} <span class="count">${count}</span>`;
    btn.onclick = () => { currentCat = c.key; renderCategories(); render(); };
    bar.appendChild(btn);
  });
}

async function doSearch() {
  const q = $('searchInput').value.trim();
  if (!q) return;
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
  loadFeatured();
}

function render() {
  const list = isSearchMode ? searchRepos
    : (currentCat === 'all' ? allRepos : allRepos.filter(x => x.category === currentCat));
  const grid = $('grid');
  grid.innerHTML = '';
  $('empty').style.display = list.length ? 'none' : 'block';
  list.forEach(repo => grid.appendChild(buildCard(repo)));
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
    <div class="actions">
      <button class="btn btn-primary" onclick="openGithub('${esc(repo.htmlUrl)}')">🌐 在 GitHub 浏览</button>
      <button class="btn btn-secondary" id="dlBtn" onclick="downloadRepo('${esc(repo.fullName)}','${esc(repo.defaultBranch)}',this)">⬇ 下载源码 ZIP</button>
    </div>
    <div class="hint">下载的是项目源码压缩包，可直接在浏览器下载列表中找到</div>`;
  $('modal').style.display = 'flex';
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
