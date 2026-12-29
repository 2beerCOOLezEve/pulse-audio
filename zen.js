const zenBtn = document.createElement('button');
zenBtn.textContent = '⛶ Zen Mode';
zenBtn.style.cssText = 'background:rgba(255,255,255,0.78);border:1px solid #ffffff;color:#0f172a;padding:8px 14px;border-radius:20px;cursor:pointer;font-weight:700;font-size:12px;box-shadow:0 4px 14px rgba(15,23,42,0.06);';
document.querySelector('.topbar').appendChild(zenBtn);

const zenScreen = document.createElement('div');
zenScreen.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle at 20% 20%, rgba(196,181,253,0.45) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(165,243,252,0.5) 0%, transparent 48%), rgba(244,246,251,0.92);backdrop-filter:blur(32px) saturate(180%);-webkit-backdrop-filter:blur(32px) saturate(180%);display:none;flex-direction:column;align-items:center;justify-content:center;gap:22px;z-index:250;padding:30px;color:#0f172a;';
zenScreen.innerHTML = `
  <div id="zen-glow" style="position:absolute;width:460px;height:460px;border-radius:50%;background:var(--accent);opacity:0.25;filter:blur(100px);pointer-events:none;transition:background 0.6s;"></div>
  <button id="zen-close" style="position:absolute;top:24px;right:28px;background:rgba(255,255,255,0.85);border:1.5px solid #ffffff;color:#0f172a;padding:8px 16px;border-radius:20px;cursor:pointer;font-weight:800;font-size:12px;box-shadow:0 6px 20px rgba(15,23,42,0.08);">✕ Выйти (Esc)</button>
  <div id="zen-cover" style="width:240px;height:240px;border-radius:28px;background:linear-gradient(135deg,#ffffff,#e2e8f0);border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-size:90px;box-shadow:0 22px 55px rgba(15,23,42,0.14);overflow:hidden;transition:transform 0.06s ease-out;z-index:2;">🎵</div>
  <div style="text-align:center;z-index:2;max-width:600px;">
    <h1 id="zen-title" style="font-size:32px;font-weight:900;color:#0f172a;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Выбери трек</h1>
    <p id="zen-artist" style="color:#64748b;font-weight:600;font-size:16px;">PULSE Studio</p>
  </div>
  <canvas id="zen-vis" width="640" height="90" style="max-width:100%;z-index:2;"></canvas>
  <div style="display:flex;align-items:center;gap:22px;z-index:2;">
    <button class="ctrl-btn" onclick="prevTrack()" style="font-size:20px;color:#0f172a;">⏮</button>
    <button class="play-btn" id="zen-play" onclick="togglePlay()" style="width:54px;height:54px;font-size:18px;background:#0f172a;color:#ffffff;">▶</button>
    <button class="ctrl-btn" onclick="nextTrack()" style="font-size:20px;color:#0f172a;">⏭</button>
  </div>
`;
document.body.appendChild(zenScreen);

let zenOpen = false;
const zCvs = document.getElementById('zen-vis');
const zCtx = zCvs.getContext('2d');

function syncZenMeta() {
  if (currentIndex === -1) return;
  const t = tracks[currentIndex];
  const zCov = document.getElementById('zen-cover');
  zCov.innerHTML = t.coverUrl ? `<img src="${t.coverUrl}" style="width:100%;height:100%;object-fit:cover;">` : t.icon;
  document.getElementById('zen-title').textContent = t.title;
  document.getElementById('zen-artist').textContent = t.artist;
  document.getElementById('zen-play').textContent = audio.paused ? '▶' : '⏸';
}

zenBtn.onclick = () => { zenOpen = true; zenScreen.style.display = 'flex'; syncZenMeta(); };
document.getElementById('zen-close').onclick = () => { zenOpen = false; zenScreen.style.display = 'none'; };

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape' && zenOpen) { zenOpen = false; zenScreen.style.display = 'none'; }
  if (e.key.toLowerCase() === 'f') { zenOpen = !zenOpen; zenScreen.style.display = zenOpen ? 'flex' : 'none'; if (zenOpen) syncZenMeta(); }
});

function zenLoop() {
  requestAnimationFrame(zenLoop);
  if (!zenOpen) return;
  syncZenMeta();
  if (!analyser || !dataArray) return;

  const bass = (dataArray[0] + dataArray[1] + dataArray[2] + dataArray[3]) / (4 * 255);
  document.getElementById('zen-cover').style.transform = `scale(${1 + bass * 0.14})`;

  zCtx.clearRect(0, 0, zCvs.width, zCvs.height);
  const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  const bars = 64, bw = zCvs.width / bars;
  for (let i = 0; i < bars; i++) {
    const h = Math.max(4, (dataArray[i] / 255) * zCvs.height);
    zCtx.fillStyle = color;
    zCtx.fillRect(i * bw + 2, (zCvs.height - h) / 2, bw - 4, h);
  }
}
zenLoop();
