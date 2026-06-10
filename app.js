/* ══════════════════════════════════
   STATE
══════════════════════════════════ */
let posts        = JSON.parse(localStorage.getItem('blankpage_posts') || '[]');
let editId       = null;
let selEmoji     = '✍️';
let activeFilter = 'All';

const save = () => localStorage.setItem('blankpage_posts', JSON.stringify(posts));

/* ══════════════════════════════════
   ELEMENT REFERENCES
══════════════════════════════════ */
const grid         = document.getElementById('postsGrid');
const writeModal   = document.getElementById('writeModal');
const readModal    = document.getElementById('readModal');
const titleInput   = document.getElementById('postTitle');
const contentInput = document.getElementById('postContent');
const catInput     = document.getElementById('postCategory');
const titleCount   = document.getElementById('titleCount');
const contentCount = document.getElementById('contentCount');
const modalTitle   = document.getElementById('modalTitle');
const publishBtn   = document.getElementById('publishPost');
const filterBar    = document.getElementById('filterBar');
const searchInput  = document.getElementById('searchInput');

/* ══════════════════════════════════
   HELPERS
══════════════════════════════════ */
function escHtml(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

/* ══════════════════════════════════
   TOAST
══════════════════════════════════ */
function toast(msg, type = 'success') {
  const icon = type === 'success' ? 'check-circle' : 'x-circle';
  const el   = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="bi bi-${icon}"></i> ${msg}`;
  document.getElementById('toastShelf').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

/* ══════════════════════════════════
   HERO
══════════════════════════════════ */
function renderHero() {
  document.getElementById('statPosts').textContent = posts.length;
  const cats = new Set(posts.map(p => p.category));
  document.getElementById('statCats').textContent = cats.size;

  const box = document.getElementById('heroFeatured');
  if (!posts.length) {
    box.innerHTML = `<div style="opacity:.5;font-size:.85rem;">Write your first post to see it featured here.</div>`;
    return;
  }
  const p = posts[posts.length - 1];
  box.innerHTML = `
    <span class="tag">${escHtml(p.category)}</span>
    <h2>${escHtml(p.title)}</h2>
    <p>${escHtml(p.content.slice(0, 100))}…</p>
    <div class="meta"><span>${p.date}</span></div>
    <br>
    <a href="#" class="btn-read" onclick="openRead('${p.id}'); return false;">Read →</a>`;
}

/* ══════════════════════════════════
   FILTER BUTTONS
══════════════════════════════════ */
function renderFilters() {
  // Remove previously injected dynamic buttons
  filterBar.querySelectorAll('[data-filter]:not([data-filter="All"])').forEach(b => b.remove());

  const cats      = [...new Set(posts.map(p => p.category))];
  const searchWrap = document.getElementById('searchWrap');

  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className    = 'filter-btn' + (cat === activeFilter ? ' active' : '');
    btn.dataset.filter = cat;
    btn.textContent  = cat;
    filterBar.insertBefore(btn, searchWrap);
  });

  // Sync "All" active state
  const allBtn = filterBar.querySelector('[data-filter="All"]');
  allBtn.className = 'filter-btn' + (activeFilter === 'All' ? ' active' : '');
}

/* ══════════════════════════════════
   FILTERED POST LIST
══════════════════════════════════ */
function filteredPosts() {
  let list = activeFilter === 'All'
    ? posts
    : posts.filter(p => p.category === activeFilter);

  const q = searchInput.value.trim().toLowerCase();
  if (q) {
    list = list.filter(p =>
      p.title.toLowerCase().includes(q)    ||
      p.content.toLowerCase().includes(q)  ||
      p.category.toLowerCase().includes(q)
    );
  }
  return list;
}

/* ══════════════════════════════════
   POSTS GRID
══════════════════════════════════ */
function renderGrid() {
  const list = filteredPosts();
  grid.innerHTML = '';

  if (!list.length) {
    grid.innerHTML = `
      <div class="no-posts">
        <i class="bi bi-search"></i>
        ${posts.length
          ? 'No posts match your filter.'
          : 'Nothing here yet — click <strong>+ New Post</strong> to get started.'}
      </div>`;
    return;
  }

  // Newest first
  list.slice().reverse().forEach(post => {
    const excerpt = post.content.length > 120
      ? post.content.slice(0, 120) + '…'
      : post.content;

    const card = document.createElement('div');
    card.className = 'post-card';
    card.innerHTML = `
      <div class="card-cover-placeholder">${post.emoji}</div>
      <div class="card-body">
        <span class="card-tag">${escHtml(post.category)}</span>
        <h3 class="card-title">${escHtml(post.title)}</h3>
        <p class="card-excerpt">${escHtml(excerpt)}</p>
        <div class="card-footer">
          <div class="card-meta">${post.date}</div>
          <div class="card-actions">
            <button class="card-btn"        title="Read"   onclick="openRead('${post.id}')"><i class="bi bi-eye"></i></button>
            <button class="card-btn"        title="Edit"   onclick="openEdit('${post.id}')"><i class="bi bi-pencil"></i></button>
            <button class="card-btn delete" title="Delete" onclick="deletePost('${post.id}')"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

/* ══════════════════════════════════
   RENDER ALL
══════════════════════════════════ */
function renderAll() {
  renderHero();
  renderFilters();
  renderGrid();
}

/* ══════════════════════════════════
   EMOJI PICKER
══════════════════════════════════ */
function setEmoji(emoji) {
  selEmoji = emoji;
  document.querySelectorAll('.emoji-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.emoji === emoji);
  });
}

document.getElementById('emojiPicker').addEventListener('click', e => {
  const btn = e.target.closest('.emoji-btn');
  if (btn) setEmoji(btn.dataset.emoji);
});

/* ══════════════════════════════════
   WRITE MODAL — OPEN / CLOSE
══════════════════════════════════ */
function openWriteModal() {
  editId = null;
  modalTitle.textContent  = 'New Post';
  publishBtn.textContent  = 'Publish Post';
  titleInput.value        = '';
  contentInput.value      = '';
  catInput.value          = 'General';
  titleCount.textContent  = '0';
  contentCount.textContent = '0';
  setEmoji('✍️');
  writeModal.classList.add('open');
  titleInput.focus();
}

function closeWriteModal() {
  writeModal.classList.remove('open');
  editId = null;
}

/* ══════════════════════════════════
   EDIT
══════════════════════════════════ */
function openEdit(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  editId = id;
  modalTitle.textContent   = 'Edit Post';
  publishBtn.textContent   = 'Save Changes';
  titleInput.value         = post.title;
  contentInput.value       = post.content;
  catInput.value           = post.category;
  titleCount.textContent   = post.title.length;
  contentCount.textContent = post.content.length;
  setEmoji(post.emoji);
  writeModal.classList.add('open');
  titleInput.focus();
}

/* ══════════════════════════════════
   READ MODAL
══════════════════════════════════ */
function openRead(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  document.getElementById('readCover').textContent = post.emoji;
  document.getElementById('readTag').textContent   = post.category;
  document.getElementById('readTitle').textContent = post.title;
  document.getElementById('readMeta').textContent  = post.date;
  document.getElementById('readBody').textContent  = post.content;
  readModal.classList.add('open');
}

/* ══════════════════════════════════
   PUBLISH / UPDATE
══════════════════════════════════ */
publishBtn.addEventListener('click', () => {
  const title   = titleInput.value.trim();
  const content = contentInput.value.trim();

  if (!title)   { toast('Please add a title.',   'error'); return; }
  if (!content) { toast('Please write some content.', 'error'); return; }

  if (editId) {
    const idx = posts.findIndex(p => p.id === editId);
    posts[idx] = {
      ...posts[idx],
      title,
      content,
      category: catInput.value,
      emoji: selEmoji
    };
    toast('Post updated!');
  } else {
    posts.push({
      id:       uid(),
      title,
      content,
      category: catInput.value,
      emoji:    selEmoji,
      date:     fmtDate(Date.now())
    });
    toast('Post published!');
  }

  save();
  closeWriteModal();
  renderAll();
});

/* ══════════════════════════════════
   DELETE
══════════════════════════════════ */
function deletePost(id) {
  if (!confirm('Delete this post? This cannot be undone.')) return;
  posts = posts.filter(p => p.id !== id);
  save();
  renderAll();
  toast('Post deleted.');
}

/* ══════════════════════════════════
   FILTER BAR CLICKS
══════════════════════════════════ */
filterBar.addEventListener('click', e => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  activeFilter = btn.dataset.filter;
  renderFilters();
  renderGrid();
});

/* ══════════════════════════════════
   SEARCH
══════════════════════════════════ */
searchInput.addEventListener('input', renderGrid);

document.getElementById('toggleSearch').addEventListener('click', () => {
  const wrap = document.getElementById('searchWrap');
  wrap.classList.toggle('open');
  if (wrap.classList.contains('open')) {
    searchInput.focus();
  } else {
    searchInput.value = '';
    renderGrid();
  }
});

/* ══════════════════════════════════
   BUTTON WIRING
══════════════════════════════════ */
document.getElementById('openWrite').addEventListener('click', openWriteModal);
document.getElementById('closeWrite').addEventListener('click', closeWriteModal);
document.getElementById('cancelWrite').addEventListener('click', closeWriteModal);
document.getElementById('closeRead').addEventListener('click', () => readModal.classList.remove('open'));

// Close on backdrop click
[writeModal, readModal].forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('open');
  });
});

// Close on Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    writeModal.classList.remove('open');
    readModal.classList.remove('open');
  }
});

/* ══════════════════════════════════
   CHARACTER COUNTERS
══════════════════════════════════ */
titleInput.addEventListener('input',   () => titleCount.textContent   = titleInput.value.length);
contentInput.addEventListener('input', () => contentCount.textContent = contentInput.value.length);

/* ══════════════════════════════════
   INIT
══════════════════════════════════ */
renderAll();
