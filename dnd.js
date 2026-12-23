const dropOverlay = document.createElement('div');
dropOverlay.style.cssText = 'position:fixed;inset:14px;border:2px dashed var(--accent);border-radius:22px;background:rgba(9,9,13,0.88);backdrop-filter:blur(10px);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:300;pointer-events:none;';
dropOverlay.innerHTML = `<div style="font-size:48px;">📥</div><div style="font-size:20px;font-weight:800;">Отпусти файлы, чтобы добавить в PULSE</div><div style="font-size:13px;color:var(--muted);">Поддерживаются MP3, WAV, OGG, FLAC</div>`;
document.body.appendChild(dropOverlay);

let dragCounter = 0;

window.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer || !e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  dragCounter++;
  dropOverlay.style.display = 'flex';
});

window.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dragCounter--;
  if (dragCounter <= 0) {
    dragCounter = 0;
    dropOverlay.style.display = 'none';
  }
});

window.addEventListener('dragover', (e) => {
  e.preventDefault();
});

window.addEventListener('drop', async (e) => {
  e.preventDefault();
  dragCounter = 0;
  dropOverlay.style.display = 'none';

  const files = Array.from(e.dataTransfer.files || []).filter(f => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|m4a)$/i.test(f.name));
  if (!files.length) return;

  const beforeLen = tracks.length;
  await handleFiles(files);

  // Если сейчас открыт конкретный плейлист — сразу привязываем новые треки к нему
  if (typeof activePlaylistId !== 'undefined' && activePlaylistId && typeof playlists !== 'undefined') {
    const pl = playlists.find(p => p.id === activePlaylistId);
    if (pl) {
      for (let i = beforeLen; i < tracks.length; i++) {
        if (!pl.trackIds.includes(tracks[i].id)) pl.trackIds.push(tracks[i].id);
      }
      savePlaylists();
      selectPlaylist(pl.id);
    }
  }
});
