function openAddToPlaylist(trackId, e) {
  if (e) e.stopPropagation();
  const body = document.getElementById('pl-modal-body');
  if (!playlists.length) {
    body.innerHTML = `<h3>Нет плейлистов</h3><p>Создай плейлист через «+» слева.</p><button class="btn-primary" onclick="plModal.style.display='none'">Ок</button>`;
    plModal.style.display = 'flex'; return;
  }
  body.innerHTML = `<h3>В какой плейлист?</h3><div style="max-height:200px;overflow-y:auto;margin:12px 0;">` + playlists.map(pl => `<div onclick="toggleTrackInPl('${pl.id}','${trackId.replace(/'/g, "\\'")}')" style="display:flex;justify-content:space-between;padding:10px;border-radius:10px;background:var(--panel);margin-bottom:6px;cursor:pointer;"><span>📁 ${pl.name}</span><span>${pl.trackIds.includes(trackId) ? '✅' : '➕'}</span></div>`).join('') + `</div><button class="btn-cancel" style="width:100%" onclick="plModal.style.display='none'">Готово</button>`;
  plModal.style.display = 'flex';
}

function toggleTrackInPl(plId, trackId) {
  const pl = playlists.find(p => p.id === plId); if (!pl) return;
  pl.trackIds = pl.trackIds.includes(trackId) ? pl.trackIds.filter(id => id !== trackId) : [...pl.trackIds, trackId];
  savePlaylists(); openAddToPlaylist(trackId); renderList();
}

function deletePlaylist(plId, e) {
  if (e) e.stopPropagation();
  playlists = playlists.filter(p => p.id !== plId);
  if (activePlaylistId === plId) { activePlaylistId = null; setTab('all'); }
  savePlaylists();
}

function selectPlaylist(plId) {
  activePlaylistId = plId; currentTab = 'playlist';
  document.getElementById('tab-all').classList.remove('active');
  document.getElementById('tab-fav').classList.remove('active');
  const pl = playlists.find(p => p.id === plId);
  document.getElementById('list-heading').innerHTML = pl ? `📁 ${pl.name} <button onclick="targetUploadPlId='${pl.id}';plFileInput.click()" style="margin-left:10px;background:var(--accent);color:#000;border:none;padding:5px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">+ Загрузить MP3 сюда</button>` : 'Плейлист';
  renderPlaylistsSidebar(); renderList();
}

function renderPlaylistsSidebar() {
  const box = document.getElementById('pl-list'); box.innerHTML = '';
  playlists.forEach(pl => {
    const item = document.createElement('div');
    item.className = 'nav-item' + (currentTab === 'playlist' && activePlaylistId === pl.id ? ' active' : '');
    item.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:8px 12px;';
    item.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📁 ${pl.name} (${pl.trackIds.length})</span><span onclick="deletePlaylist('${pl.id}',event)" style="font-size:12px;opacity:0.6;padding:2px 4px;">✕</span>`;
    item.onclick = () => selectPlaylist(pl.id);
    box.appendChild(item);
  });
}

function getActiveQueueIndices() {
  const activePl = currentTab === 'playlist' ? playlists.find(p => p.id === activePlaylistId) : null;
  const res = [];
  tracks.forEach((t, idx) => {
    if (currentTab === 'fav' && !favorites.includes(t.id)) return;
    if (activePl && !activePl.trackIds.includes(t.id)) return;
    res.push(idx);
  });
  return res.length ? res : tracks.map((_, i) => i);
}

getNextIdx = function() {
  const q = getActiveQueueIndices(); if (!q.length) return 0;
  if (typeof shuffleMode !== 'undefined' && shuffleMode && q.length > 1) {
    let r; do { r = q[Math.floor(Math.random() * q.length)]; } while (r === currentIndex); return r;
  }
  const p = q.indexOf(currentIndex);
  return p === -1 ? q[0] : q[(p + 1) % q.length];
};

prevTrack = function() {
  const q = getActiveQueueIndices(); if (!q.length) return;
  const p = q.indexOf(currentIndex);
  playTrack(p <= 0 ? q[q.length - 1] : q[p - 1]);
};

const origSetTab = setTab;
setTab = function(tab) { activePlaylistId = null; renderPlaylistsSidebar(); origSetTab(tab); };

renderList = function() {
  const q = document.getElementById('search').value.toLowerCase();
  listEl.innerHTML = '';
  const activePl = currentTab === 'playlist' ? playlists.find(p => p.id === activePlaylistId) : null;
  tracks.forEach((t, idx) => {
    if (currentTab === 'fav' && !favorites.includes(t.id)) return;
    if (activePl && !activePl.trackIds.includes(t.id)) return;
    if (!t.title.toLowerCase().includes(q) && !t.artist.toLowerCase().includes(q)) return;
    const row = document.createElement('div');
    row.className = 'track-row' + (idx === currentIndex ? ' playing' : '');
    const left = document.createElement('div'); left.className = 'row-left';
    left.innerHTML = `<span class="row-num">${idx === currentIndex ? '▶' : idx + 1}</span><span>${t.icon}</span><div><div class="row-name">${t.title}</div><div style="font-size:12px;color:#9ca3af">${t.artist}</div></div>`;
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:10px;align-items:center;';
    const b1 = document.createElement('button'); b1.className = 'like-btn'; b1.textContent = '➕'; b1.onclick = e => openAddToPlaylist(t.id, e);
    const b2 = document.createElement('button'); b2.className = 'like-btn'; b2.textContent = favorites.includes(t.id) ? '❤️' : '🤍'; b2.onclick = e => toggleLike(t.id, e);
    const b3 = document.createElement('button'); b3.className = 'like-btn'; b3.textContent = '🗑️'; b3.onclick = e => askDeleteTrack(idx, e);
    acts.append(b1, b2, b3); row.append(left, acts);
    row.onclick = () => playTrack(idx); listEl.appendChild(row);
  });
  updateLikeUI();
};

renderPlaylistsSidebar();
renderList();
