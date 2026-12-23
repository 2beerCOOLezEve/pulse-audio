let playlists = JSON.parse(localStorage.getItem('pulse_playlists') || '[]');
let activePlaylistId = null;

const plSection = document.createElement('div');
plSection.style.cssText = 'display:flex;flex-direction:column;gap:8px;overflow-y:auto;flex:1;border-top:1px solid var(--border);padding-top:14px;';
plSection.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:0 6px;"><span style="font-size:11px;font-weight:800;letter-spacing:1px;color:var(--muted);">ПЛЕЙЛИСТЫ</span><button id="new-pl-btn" style="background:var(--panel);border:1px solid var(--border);color:#fff;width:24px;height:24px;border-radius:6px;cursor:pointer;font-weight:bold;">+</button></div><div id="pl-list" style="display:flex;flex-direction:column;gap:4px;"></div>`;
document.querySelector('.sidebar').insertBefore(plSection, document.querySelector('.upload-box'));

const plFileInput = document.createElement('input');
plFileInput.type = 'file'; plFileInput.accept = 'audio/*'; plFileInput.multiple = true; plFileInput.hidden = true;
document.body.appendChild(plFileInput);

let targetUploadPlId = null;
plFileInput.onchange = async () => {
  if (!plFileInput.files.length || !targetUploadPlId) return;
  const before = tracks.length;
  await handleFiles(plFileInput.files);
  const pl = playlists.find(p => p.id === targetUploadPlId);
  if (pl) {
    for (let i = before; i < tracks.length; i++) if (!pl.trackIds.includes(tracks[i].id)) pl.trackIds.push(tracks[i].id);
    savePlaylists(); selectPlaylist(pl.id);
  }
  plFileInput.value = ''; targetUploadPlId = null;
};

const plModal = document.createElement('div');
plModal.className = 'modal-overlay';
plModal.innerHTML = `<div class="modal-card" id="pl-modal-body" style="width:360px;"></div>`;
document.body.appendChild(plModal);
plModal.onclick = e => { if (e.target === plModal) plModal.style.display = 'none'; };

function savePlaylists() {
  localStorage.setItem('pulse_playlists', JSON.stringify(playlists));
  renderPlaylistsSidebar();
}

document.getElementById('new-pl-btn').onclick = () => {
  const body = document.getElementById('pl-modal-body');
  body.innerHTML = `<h3>Новый плейлист</h3><input id="pl-name-inp" placeholder="Название подборки" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--border);background:#09090d;color:#fff;margin:10px 0;outline:none;"><div style="font-size:12px;color:var(--muted);margin-bottom:6px;text-align:left;">Сразу выбрать MP3 с ПК (необязательно):</div><input type="file" id="pl-modal-files" accept="audio/*" multiple style="width:100%;font-size:12px;color:var(--muted);margin-bottom:14px;"><div class="modal-btns"><button class="btn-cancel" onclick="plModal.style.display='none'">Отмена</button><button class="btn-primary" id="pl-create-confirm">Создать</button></div>`;
  plModal.style.display = 'flex';
  const inp = document.getElementById('pl-name-inp'); inp.focus();
  document.getElementById('pl-create-confirm').onclick = async () => {
    const name = inp.value.trim(); if (!name) return;
    const ids = [], files = document.getElementById('pl-modal-files').files, before = tracks.length;
    if (files && files.length) {
      await handleFiles(files);
      for (let i = before; i < tracks.length; i++) ids.push(tracks[i].id);
    }
    const newPl = { id: 'pl_' + Date.now(), name, trackIds: ids };
    playlists.push(newPl); savePlaylists(); plModal.style.display = 'none'; selectPlaylist(newPl.id);
  };
};
