const editModal = document.createElement('div');
editModal.className = 'modal-overlay';
editModal.innerHTML = `
  <div class="modal-card" style="width:360px;">
    <h3>Редактировать трек</h3>
    <p>Измени название или исполнителя:</p>
    <input id="ed-title" placeholder="Название трека" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--border);background:#09090d;color:#fff;margin-bottom:10px;outline:none;">
    <input id="ed-artist" placeholder="Исполнитель" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--border);background:#09090d;color:#fff;margin-bottom:16px;outline:none;">
    <div class="modal-btns">
      <button class="btn-cancel" id="ed-cancel">Отмена</button>
      <button class="btn-primary" id="ed-save">Сохранить</button>
    </div>
  </div>
`;
document.body.appendChild(editModal);

let pendingEditIdx = null;

function openEditTrack(idx, e) {
  if (e) e.stopPropagation();
  if (idx < 0 || idx >= tracks.length) return;
  pendingEditIdx = idx;
  const t = tracks[idx];
  document.getElementById('ed-title').value = t.title;
  document.getElementById('ed-artist').value = t.artist;
  editModal.style.display = 'flex';
  document.getElementById('ed-title').focus();
}

document.getElementById('ed-cancel').onclick = () => { editModal.style.display = 'none'; pendingEditIdx = null; };
editModal.onclick = e => { if (e.target === editModal) { editModal.style.display = 'none'; pendingEditIdx = null; } };

document.getElementById('ed-save').onclick = async () => {
  if (pendingEditIdx === null) return;
  const t = tracks[pendingEditIdx];
  const newTitle = document.getElementById('ed-title').value.trim();
  const newArtist = document.getElementById('ed-artist').value.trim();
  if (newTitle) t.title = newTitle;
  t.artist = newArtist || 'Неизвестный исполнитель';

  // Перезаписываем обновлённые теги в IndexedDB, если трек сохранён в базе
  if (t.isSaved && typeof openPulseDB === 'function') {
    const db = await openPulseDB();
    const tx = db.transaction('tracks', 'readwrite');
    const store = tx.objectStore('tracks');
    const req = store.get(t.id);
    req.onsuccess = () => {
      if (req.result) {
        req.result.title = t.title;
        req.result.artist = t.artist;
        store.put(req.result);
      }
    };
  }

  if (currentIndex === pendingEditIdx) {
    document.getElementById('track-title').textContent = t.title;
    document.getElementById('track-artist').textContent = t.artist;
    document.getElementById('mini-title').textContent = t.title;
    document.getElementById('mini-sub').textContent = t.artist;
  }

  editModal.style.display = 'none';
  pendingEditIdx = null;
  renderList();
};

// Клик по заголовку играющего трека в шапке тоже открывает редактирование
const heroTitle = document.getElementById('track-title');
heroTitle.style.cursor = 'pointer';
heroTitle.title = 'Нажми, чтобы переименовать трек';
heroTitle.onclick = () => { if (currentIndex !== -1) openEditTrack(currentIndex); };

// Добавляем кнопку карандаша ✏️ в каждую строку списка
const prevRenderList = renderList;
renderList = function() {
  prevRenderList();
  const rows = listEl.querySelectorAll('.track-row');
  const q = document.getElementById('search').value.toLowerCase();
  const activePl = currentTab === 'playlist' && typeof playlists !== 'undefined' ? playlists.find(p => p.id === activePlaylistId) : null;

  const visibleIndices = [];
  tracks.forEach((t, idx) => {
    if (currentTab === 'fav' && !favorites.includes(t.id)) return;
    if (activePl && !activePl.trackIds.includes(t.id)) return;
    if (!t.title.toLowerCase().includes(q) && !t.artist.toLowerCase().includes(q)) return;
    visibleIndices.push(idx);
  });

  rows.forEach((row, i) => {
    const realIdx = visibleIndices[i];
    if (realIdx === undefined) return;
    const acts = row.lastElementChild;
    const editBtn = document.createElement('button');
    editBtn.className = 'like-btn';
    editBtn.textContent = '✏️';
    editBtn.title = 'Переименовать';
    editBtn.onclick = e => openEditTrack(realIdx, e);
    acts.insertBefore(editBtn, acts.firstChild);
  });
};

renderList();
