const zenBtn = document.createElement('button');
zenBtn.textContent = '⛶ Zen Mode';
zenBtn.style.cssText = 'background:var(--panel);border:1px solid var(--border);color:#fff;padding:8px 14px;border-radius:20px;cursor:pointer;font-weight:600;font-size:12px;';
document.querySelector('.topbar').appendChild(zenBtn);

const zenScreen = document.createElement('div');
zenScreen.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle at center, rgba(20,20,30,0.92) 0%, #050508 100%);backdrop-filter:blur(24px);display:none;flex-direction:column;align-items:center;justify-content:center;gap:22px;z-index:250;padding:30px;';
zenScreen.innerHTML = `
  <div id="zen-glow" style="position:absolute;width:420px;height:420px;border-radius:50%;background:var(--accent);opacity:0.22;filter:blur(100px);pointer-events:none;transition:background 0.6s;"></div>
  <button id="zen-close" style="position:absolute;top:24px;right:28px;background:var(--panel);border:1px solid var(--border);color:#fff;padding:8px 16px;border-radius:20px;cursor:pointer;font-weight:700;font-size:12px;">✕ Выйти (Esc)</button>
  <div id="zen-cover" style="width:240px;height:240px;border-radius:28px;background:linear-gradient(135deg,#1e293b,#0f172a);display:flex;align-items:center;justify-content:center;font-size:90px;box-shadow:0 20px 60px rgba(0,0,0,0.7);overflow:hidden;transition:transform 0.06s ease-out;z-index:2;">🎵</div>
  <div style="text-align:center;z-index:2;max-width:600px;">
    <h1 id="zen-title" style="font-size:32px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Выбери трек</h1>
    <p id="zen-artist" style="color:var(--muted);font-size:16px;">PULSE Studio</p>
  </div>
  <canvas id="zen-vis" width="640" height="90" style="max-width:100%;z-index:2;"></canvas>
  <div style="display:flex;align-items:center;gap:22px;z-index:2;">
    <button class="ctrl-btn" onclick="prevTrack()" style="font-size:20px;">⏮</button>
    <button class="play-btn" id="zen-play" onclick="togglePlay()" style="width:52px;height:52px;font-size:18px;">▶</button>
    <button class="ctrl-btn" onclick="nextTrack()" style="font-size:20px;">⏭</button>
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

  // Пульсация обложки от первых 4 полос низких частот (баса)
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
