const audio = document.getElementById('audio');
const listEl = document.getElementById('track-list');
const cvs = document.getElementById('visualizer');
const ctx = cvs.getContext('2d');

let tracks = [];
let currentIndex = -1;
let currentTab = 'all';
let favorites = JSON.parse(localStorage.getItem('pulse_favs') || '[]');
let audioCtx, analyser, dataArray, sourceConnected = false;

function createSynthDemo(name, artist, icon, color, freq) {
  const sr = 22050, dur = 10, n = sr * dur, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-(t % 0.5) * 6) * 0.7 + Math.sin(3 * Math.PI * freq * t) * 0.2;
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true);
  }
  return { id: name, title: name, artist, icon, color, isSaved: false, coverUrl: null, url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })) };
}

tracks.push(createSynthDemo('Night Pulse 808', 'PULSE Synth', '🌃', '#38bdf8', 55));
tracks.push(createSynthDemo('Subground Tape', 'Lo-Fi Engine', '📼', '#f43f5e', 65));

// Подгрузка всех сохранённых треков из IndexedDB при старте
(async function initSavedTracks() {
  if (!window.loadAllTracksFromDB) return;
  const saved = await window.loadAllTracksFromDB();
  if (saved.length) {
    tracks.push(...saved);
    renderList();
  }
})();

function initVisualizer() {
  if (sourceConnected) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const src = audioCtx.createMediaElementSource(audio);
  analyser = audioCtx.createAnalyser(); analyser.fftSize = 128;
  src.connect(analyser); analyser.connect(audioCtx.destination);
  dataArray = new Uint8Array(analyser.frequencyBinCount);
  sourceConnected = true;
  drawVisualizer();
}

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);
  analyser.getByteFrequencyData(dataArray);
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  const bars = 48, barW = cvs.width / bars;
  for (let i = 0; i < bars; i++) {
    const h = Math.max(4, (dataArray[i] / 255) * cvs.height);
    ctx.fillStyle = color;
    ctx.fillRect(i * barW + 2, cvs.height - h, barW - 4, h);
  }
}

async function handleFiles(files) {
  if (!files || !files.length) return;
  const colors = ['#1ed760', '#38bdf8', '#f59e0b', '#ec4899', '#8b5cf6'];
  const startIdx = tracks.length;
  for (let i = 0; i < files.length; i++) {
    const f = files[i], name = f.name.replace(/\.[^/.]+$/, ''), p = name.split(' - ');
    const fb = colors[(tracks.length + i) % colors.length];
    const coverUrl = window.readMp3Cover ? await window.readMp3Cover(f) : null;
    const coverBlob = coverUrl ? await fetch(coverUrl).then(r => r.blob()) : null;

    const tObj = {
      id: f.name + '_' + Date.now() + '_' + i,
      title: p.length > 1 ? p[1] : name,
      artist: p.length > 1 ? p[0] : 'Локальный трек',
      icon: '🎧', color: fb, isSaved: true, coverUrl,
      url: URL.createObjectURL(f)
    };
    if (window.saveTrackToDB) await window.saveTrackToDB(tObj, f, coverBlob);

    if (coverUrl && window.getCoverColor) {
      window.getCoverColor(coverUrl, fb, async c => {
        tObj.color = c;
        if (window.saveTrackToDB) await window.saveTrackToDB(tObj, f, coverBlob);
        if (tracks[currentIndex] === tObj) document.documentElement.style.setProperty('--accent', c);
      });
    }
    tracks.push(tObj);
  }
  document.getElementById('file-input').value = '';
  renderList();
  playTrack(startIdx);
}

async function removeTrack(idx, e) {
  if (e) e.stopPropagation();
  const t = tracks[idx];
  if (t.isSaved && window.deleteTrackFromDB) await window.deleteTrackFromDB(t.id);
  tracks.splice(idx, 1);
  if (currentIndex === idx) { audio.pause(); currentIndex = -1; }
  else if (currentIndex > idx) currentIndex--;
  renderList();
}

function setCoverUI(el, t) {
  el.innerHTML = t.coverUrl ? '<img src="' + t.coverUrl + '">' : t.icon;
}

function playTrack(idx) {
  if (idx < 0 || idx >= tracks.length) return;
  currentIndex = idx;
  const t = tracks[idx];
  document.documentElement.style.setProperty('--accent', t.color);
  setCoverUI(document.getElementById('cover'), t);
  document.getElementById('track-title').textContent = t.title;
  document.getElementById('track-artist').textContent = t.artist;
  setCoverUI(document.getElementById('mini-cover'), t);
  document.getElementById('mini-title').textContent = t.title;
  document.getElementById('mini-sub').textContent = t.artist;
  audio.src = t.url;
  initVisualizer();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  audio.play();
  document.getElementById('play-btn').textContent = '⏸';
  updateLikeUI(); renderList();
}

function togglePlay() {
  if (currentIndex === -1 && tracks.length) return playTrack(0);
  if (audio.paused) { audio.play(); document.getElementById('play-btn').textContent = '⏸'; }
  else { audio.pause(); document.getElementById('play-btn').textContent = '▶'; }
}

function nextTrack() { if (tracks.length) playTrack((currentIndex + 1) % tracks.length); }
function prevTrack() { if (tracks.length) playTrack((currentIndex - 1 + tracks.length) % tracks.length); }
audio.onended = nextTrack;
function setVolume(v) { audio.volume = v; }
function seekTo(v) { if (audio.duration) audio.currentTime = (v / 100) * audio.duration; }

audio.ontimeupdate = () => {
  const fmt = s => !s || isNaN(s) ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  document.getElementById('cur-time').textContent = fmt(audio.currentTime);
  document.getElementById('dur-time').textContent = fmt(audio.duration);
  if (audio.duration) document.getElementById('seek').value = (audio.currentTime / audio.duration) * 100;
};

function toggleLike(id, e) {
  if (e) e.stopPropagation();
  favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  localStorage.setItem('pulse_favs', JSON.stringify(favorites));
  updateLikeUI(); renderList();
}
function toggleCurrentLike() { if (currentIndex !== -1) toggleLike(tracks[currentIndex].id); }
function updateLikeUI() {
  document.getElementById('fav-count').textContent = favorites.length;
  if (currentIndex !== -1) document.getElementById('main-like').textContent = favorites.includes(tracks[currentIndex].id) ? '❤️' : '🤍';
}
function setTab(tab) {
  currentTab = tab;
  document.getElementById('tab-all').classList.toggle('active', tab === 'all');
  document.getElementById('tab-fav').classList.toggle('active', tab === 'fav');
  document.getElementById('list-heading').textContent = tab === 'all' ? 'Все треки' : 'Любимые треки';
  renderList();
}

function renderList() {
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
    acts.style.cssText = 'display:flex;gap:10px;align-items:center;';
    const btn = document.createElement('button');
    btn.className = 'like-btn';
    btn.textContent = favorites.includes(t.id) ? '❤️' : '🤍';
    btn.onclick = e => toggleLike(t.id, e);
    acts.appendChild(btn);
    if (t.isSaved) {
      const del = document.createElement('button');
      del.className = 'like-btn'; del.textContent = '🗑️'; del.title = 'Удалить из базы';
      del.onclick = e => removeTrack(idx, e);
      acts.appendChild(del);
    }
    row.append(left, acts);
    row.onclick = () => playTrack(idx);
    listEl.appendChild(row);
  });
  updateLikeUI();
}
renderList();
