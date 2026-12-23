// 1. Клик по большой обложке — выбор своей картинки с ПК
const coverEl = document.getElementById('cover');
coverEl.style.cursor = 'pointer';
coverEl.title = 'Нажми, чтобы поставить свою обложку';

const imgInput = document.createElement('input');
imgInput.type = 'file';
imgInput.accept = 'image/*';
imgInput.hidden = true;
document.body.appendChild(imgInput);

coverEl.onclick = () => { if (currentIndex !== -1) imgInput.click(); };
imgInput.onchange = () => {
  const f = imgInput.files[0];
  if (!f || currentIndex === -1) return;
  const url = URL.createObjectURL(f);
  tracks[currentIndex].coverUrl = url;
  setCoverUI(coverEl, tracks[currentIndex]);
  setCoverUI(document.getElementById('mini-cover'), tracks[currentIndex]);
  if (window.getCoverColor) {
    window.getCoverColor(url, tracks[currentIndex].color, c => {
      tracks[currentIndex].color = c;
      document.documentElement.style.setProperty('--accent', c);
    });
  }
};

// 2. Выдвижная панель эффектов (Slowed, Bass, Reverb)
const fxDrawer = document.createElement('div');
fxDrawer.style.cssText = 'position:fixed;right:24px;bottom:100px;width:270px;background:rgba(15,15,22,0.95);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:18px;backdrop-filter:blur(16px);display:none;flex-direction:column;gap:12px;z-index:50;box-shadow:0 15px 40px rgba(0,0,0,0.6);';
fxDrawer.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px;">
    <span>🎛 STUDIO FX</span>
    <button onclick="resetPulseFX()" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:12px;">Сброс</button>
  </div>
  <label style="font-size:12px;color:#9ca3af;display:flex;flex-direction:column;gap:4px;">
    <span>Speed / Pitch: <b id="fx_spd_v" style="color:#fff">1.00x</b></span>
    <input id="fx_spd" type="range" min="0.7" max="1.3" step="0.02" value="1" oninput="updPulseFX()">
  </label>
  <label style="font-size:12px;color:#9ca3af;display:flex;flex-direction:column;gap:4px;">
    <span>Bass Boost: <b id="fx_bas_v" style="color:#fff">0 dB</b></span>
    <input id="fx_bas" type="range" min="0" max="18" step="1" value="0" oninput="updPulseFX()">
  </label>
  <label style="font-size:12px;color:#9ca3af;display:flex;flex-direction:column;gap:4px;">
    <span>Space Reverb: <b id="fx_rev_v" style="color:#fff">0%</b></span>
    <input id="fx_rev" type="range" min="0" max="0.8" step="0.05" value="0" oninput="updPulseFX()">
  </label>
  <button onclick="presetSlowRev()" style="background:var(--panel);border:1px solid var(--border);color:#fff;padding:8px;border-radius:8px;cursor:pointer;font-weight:600;font-size:12px;">✨ Slowed + Reverb</button>
`;
document.body.appendChild(fxDrawer);

// Кнопка открытия FX в шапке
const fxBtn = document.createElement('button');
fxBtn.textContent = '🎛 FX Микшер';
fxBtn.style.cssText = 'background:var(--panel);border:1px solid var(--border);color:#fff;padding:8px 14px;border-radius:20px;cursor:pointer;font-weight:600;font-size:12px;';
fxBtn.onclick = () => { fxDrawer.style.display = fxDrawer.style.display === 'none' ? 'flex' : 'none'; };
document.querySelector('.topbar').appendChild(fxBtn);

// Подключение аудио-фильтров
let bassNode, revNode, revGain, fxConnected = false;
const origInitVis = initVisualizer;
initVisualizer = function() {
  origInitVis();
  if (fxConnected || !audioCtx) return;
  fxConnected = true;

  bassNode = audioCtx.createBiquadFilter();
  bassNode.type = 'lowshelf';
  bassNode.frequency.value = 130;

  const len = audioCtx.sampleRate * 2.2, imp = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = imp.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  revNode = audioCtx.createConvolver();
  revNode.buffer = imp;
  revGain = audioCtx.createGain();
  revGain.gain.value = 0;
  revNode.connect(revGain);

  analyser.disconnect();
  analyser.connect(bassNode);
  bassNode.connect(audioCtx.destination);
  bassNode.connect(revNode);
  revGain.connect(audioCtx.destination);
  updPulseFX();
};

function updPulseFX() {
  const s = parseFloat(document.getElementById('fx_spd').value);
  const b = parseFloat(document.getElementById('fx_bas').value);
  const r = parseFloat(document.getElementById('fx_rev').value);
  document.getElementById('fx_spd_v').textContent = s.toFixed(2) + 'x';
  document.getElementById('fx_bas_v').textContent = b + ' dB';
  document.getElementById('fx_rev_v').textContent = Math.round(r * 100) + '%';

  audio.preservesPitch = false;
  audio.playbackRate = s;
  if (fxConnected) {
    bassNode.gain.value = b;
    revGain.gain.value = r;
  }
}

function presetSlowRev() {
  document.getElementById('fx_spd').value = 0.84;
  document.getElementById('fx_bas').value = 6;
  document.getElementById('fx_rev').value = 0.45;
  updPulseFX();
}

function resetPulseFX() {
  document.getElementById('fx_spd').value = 1;
  document.getElementById('fx_bas').value = 0;
  document.getElementById('fx_rev').value = 0;
  updPulseFX();
}
