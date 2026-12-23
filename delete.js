// Скрытые демо-треки запоминаем в localStorage, чтобы после удаления не вылезали снова
let hiddenDemos = JSON.parse(localStorage.getItem('pulse_hidden_demos') || '[]');
tracks = tracks.filter(t => !hiddenDemos.includes(t.id));
renderList();

// Создаём стильное модальное окно подтверждения
const delModal = document.createElement('div');
delModal.className = 'modal-overlay';
delModal.innerHTML = `
  <div class="modal-card">
    <h3>Удалить трек?</h3>
    <p id="del-track-name">Трек будет удалён из медиатеки.</p>
    <div class="modal-btns">
      <button class="btn-cancel" id="del-cancel">Отмена</button>
      <button class="btn-danger" id="del-confirm">Удалить</button>
    </div>
  </div>
`;
document.body.appendChild(delModal);

let pendingDeleteIdx = null;

function askDeleteTrack(idx, e) {
  if (e) e.stopPropagation();
  pendingDeleteIdx = idx;
  const t = tracks[idx];
  document.getElementById('del-track-name').textContent = `Точно удалить «${t.title}» из плеера?`;
  delModal.style.display = 'flex';
}

document.getElementById('del-cancel').onclick = () => {
  delModal.style.display = 'none';
  pendingDeleteIdx = null;
};

delModal.onclick = (e) => {
  if (e.target === delModal) {
    delModal.style.display = 'none';
    pendingDeleteIdx = null;
  }
};

document.getElementById('del-confirm').onclick = async () => {
  if (pendingDeleteIdx === null) return;
  const idx = pendingDeleteIdx;
  const t = tracks[idx];

  if (t.isSaved && window.deleteTrackFromDB) {
    await window.deleteTrackFromDB(t.id);
  } else {
    hiddenDemos.push(t.id);
    localStorage.setItem('pulse_hidden_demos', JSON.stringify(hiddenDemos));
  }

  favorites = favorites.filter(id => id !== t.id);
  localStorage.setItem('pulse_favs', JSON.stringify(favorites));

  tracks.splice(idx, 1);
  if (currentIndex === idx) {
    audio.pause();
    currentIndex = -1;
    document.getElementById('play-btn').textContent = '▶';
    document.getElementById('track-title').textContent = 'Трек удалён';
    document.getElementById('track-artist').textContent = 'Выбери другой трек';
    document.getElementById('mini-title').textContent = 'Нет активного трека';
    document.getElementById('mini-sub').textContent = 'Готов к запуску';
  } else if (currentIndex > idx) {
    currentIndex--;
  }

  delModal.style.display = 'none';
  pendingDeleteIdx = null;
  renderList();
};

// Переопределяем отрисовку списка, чтобы корзина 🗑️ была у КАЖДОГО трека с подтверждением
renderList = function() {
  const q = document.getElementById('search').value.toLowerCase();
  listEl.innerHTML = '';
  tracks.forEach((t, idx) => {
    if (currentTab === 'fav' && !favorites.includes(t.id)) return;
    if (!t.title.toLowerCase().includes(q) && !t.artist.toLowerCase().includes(q)) return;

    const row = document.createElement('div');
    row.className = 'track-row' + (idx === currentIndex ? ' playing' : '');

    const left = document.createElement('div');
    left.className = 'row-left';
    left.innerHTML = `<span class="row-num">${idx === currentIndex ? '▶' : idx + 1}</span><span>${t.icon}</span><div><div class="row-name">${t.title}</div><div style="font-size:12px;color:#9ca3af">${t.artist}</div></div>`;

    const acts = document.createElement('div');
    acts.style.cssText = 'display:flex;gap:12px;align-items:center;';

    const likeBtn = document.createElement('button');
    likeBtn.className = 'like-btn';
    likeBtn.textContent = favorites.includes(t.id) ? '❤️' : '🤍';
    likeBtn.onclick = e => toggleLike(t.id, e);

    const delBtn = document.createElement('button');
    delBtn.className = 'like-btn';
    delBtn.textContent = '🗑️';
    delBtn.title = 'Удалить трек';
    delBtn.onclick = e => askDeleteTrack(idx, e);

    acts.append(likeBtn, delBtn);
    row.append(left, acts);
    row.onclick = () => playTrack(idx);
    listEl.appendChild(row);
  });
  updateLikeUI();
};
renderList();
