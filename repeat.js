let repeatMode = localStorage.getItem('pulse_repeat') || 'all';
let shuffleMode = localStorage.getItem('pulse_shuffle') === 'true';

const repeatBtn = document.getElementById('repeat-btn');
const shuffleBtn = document.getElementById('shuffle-btn');

const svgRepeatAll = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
const svgRepeatOne = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><text x="12" y="15" font-size="8" font-weight="bold" text-anchor="middle" fill="currentColor" stroke="none">1</text></svg>`;

function updateControlsUI() {
  localStorage.setItem('pulse_repeat', repeatMode);
  localStorage.setItem('pulse_shuffle', shuffleMode);

  shuffleBtn.style.color = shuffleMode ? 'var(--accent)' : 'var(--muted)';
  shuffleBtn.style.background = shuffleMode ? 'rgba(255,255,255,0.08)' : 'transparent';

  if (repeatMode === 'all') {
    repeatBtn.innerHTML = svgRepeatAll;
    repeatBtn.title = 'Повтор: весь плейлист';
    repeatBtn.style.color = 'var(--accent)';
    repeatBtn.style.background = 'rgba(255,255,255,0.08)';
  } else if (repeatMode === 'one') {
    repeatBtn.innerHTML = svgRepeatOne;
    repeatBtn.title = 'Повтор: один трек';
    repeatBtn.style.color = 'var(--accent)';
    repeatBtn.style.background = 'rgba(255,255,255,0.12)';
  } else {
    repeatBtn.innerHTML = svgRepeatAll;
    repeatBtn.title = 'Повтор выключен';
    repeatBtn.style.color = 'var(--muted)';
    repeatBtn.style.background = 'transparent';
  }
}

shuffleBtn.onclick = () => {
  shuffleMode = !shuffleMode;
  updateControlsUI();
};

repeatBtn.onclick = () => {
  repeatMode = repeatMode === 'all' ? 'one' : repeatMode === 'one' ? 'off' : 'all';
  updateControlsUI();
};

function getNextIdx() {
  if (shuffleMode && tracks.length > 1) {
    let rnd;
    do { rnd = Math.floor(Math.random() * tracks.length); } while (rnd === currentIndex);
    return rnd;
  }
  return (currentIndex + 1) % tracks.length;
}

nextTrack = function() {
  if (tracks.length) playTrack(getNextIdx());
};

audio.onended = () => {
  if (!tracks.length) return;
  if (repeatMode === 'one') {
    audio.currentTime = 0;
    audio.play();
  } else if (repeatMode === 'all') {
    playTrack(getNextIdx());
  } else {
    if (currentIndex + 1 < tracks.length) playTrack(currentIndex + 1);
    else document.getElementById('play-btn').textContent = '▶';
  }
};

updateControlsUI();
