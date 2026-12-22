import { LANDMARKS, getSurfaceType } from './terrain.js';

const SURFACE_LABELS = {
  snow: '踏雪林径',
  ice: '昆明冰面',
  stone: '汉白玉阶',
  wood: '画廊木地板',
};

function getZoneLabel(x, z, y) {
  if (Math.hypot(x, z + 90) <= 7.8 && y >= 17.2) return '佛香阁殿内';
  if (Math.abs(x) <= 7.4 && z >= -58.5 && z <= -49.5 && y >= 7.6) return '排云殿内';
  if (Math.hypot(x - 108, z - 12) <= 4.8 && y >= 2.2) return '龙王庙内';
  if (z <= -34.8 && z >= -41.2 && Math.abs(x) <= 74 && Math.abs(x) >= 9 && y < 5.0) return '长廊雪檐';
  if (x >= 17 && x <= 93 && Math.abs(z - (18 - (x - 18) * (4 / 74))) <= 3.3 && y >= 0.4) return '十七孔桥';
  if (x >= -55 && x <= -37 && Math.abs(z - 14) <= 2.7 && y >= 0.4) return '玉带桥';
  if (Math.hypot(x + 60, z + 19) <= 13.5) return '清晏舫畔';
  if (z >= 52 && Math.abs(x) <= 23.5) return '红墙御堤';
  return null;
}

const CARDINALS = [
  { deg: 0, label: '北 N' }, { deg: 90, label: '东 E' },
  { deg: 180, label: '南 S' }, { deg: 270, label: '西 W' },
];

export function createHud({ env, player, audio, renderer, domElement }) {
  const discovered = new Set();
  let bannerTimer = null;
  let toastTimer = null;

  const track = document.getElementById('compass-track');
  const exploreEl = document.getElementById('explore-count');
  const surfaceEl = document.getElementById('surface-tag');
  const toastEl = document.getElementById('status-toast');
  const banner = document.getElementById('discovery-banner');
  const bannerName = document.getElementById('discovery-name');
  const bannerSub = document.getElementById('discovery-sub');
  const welcome = document.getElementById('welcome-overlay');

  const moodBtns = [...document.querySelectorAll('.pill[data-mood]')];
  const lmBtns = [...document.querySelectorAll('.lm-btn[data-lm]')];
  const btnFirework = document.getElementById('btn-firework');
  const btnMap = document.getElementById('btn-map');
  const btnQuality = document.getElementById('btn-quality');
  const btnView = document.getElementById('btn-view');
  const btnLantern = document.getElementById('btn-lantern');
  const btnSound = document.getElementById('btn-sound');
  const btnPhoto = document.getElementById('btn-photo');
  const btnShot = document.getElementById('btn-shot');
  const photoExit = document.getElementById('photo-exit');
  const photoSave = document.getElementById('photo-save');
  const photoFov = document.getElementById('photo-fov');
  const photoWm = document.getElementById('photo-wm');
  const mapClose = document.getElementById('map-close');
  let onFirework = null, onToggleMap = null, onToggleQuality = null;

  // Build compass elements once
  const compassNodes = [
    ...CARDINALS.map((c) => {
      const el = document.createElement('div');
      el.className = 'compass-item cardinal';
      el.textContent = c.label;
      track.appendChild(el);
      return { type: 'cardinal', deg: c.deg, el };
    }),
    ...LANDMARKS.map((lm) => {
      const el = document.createElement('div');
      el.className = 'compass-item lm';
      track.appendChild(el);
      return { type: 'lm', lm, el };
    }),
  ];

  function selectMood(mood) {
    env.setMood(mood);
    moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === mood));
    const autoOn = mood === 'dusk' || mood === 'blizzard';
    btnLantern.classList.toggle('active', player.toggleLantern(autoOn));
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 1600);
  }

  function showDiscovery(lm) {
    if (!welcome.classList.contains('hidden')) return; // don't fire behind the welcome card
    bannerName.textContent = lm.name;
    bannerSub.textContent = lm.subtitle;
    banner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.add('hidden'), 2800);
  }

  function teleportLandmark(id) {
    const lm = LANDMARKS.find((l) => l.id === id);
    if (!lm) return;
    player.teleportTo(lm.pos, lm.lookAt);
    lmBtns.forEach((b) => b.classList.toggle('active', b.dataset.lm === id));
    if (!discovered.has(lm.id)) {
      discovered.add(lm.id);
      exploreEl.textContent = `探索 ${discovered.size}/${LANDMARKS.length}`;
      audio.playDiscoveryChime();
    }
    showDiscovery(lm);
  }

  function togglePhotoMode() {
    const on = document.body.classList.toggle('photo-mode');
    if (on) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      if (photoFov) photoFov.value = Math.round(player.getBaseFov?.() || 62);
    }
  }

  function takeScreenshot(withWatermark = false) {
    const src = renderer.domElement;
    if (!withWatermark) {
      const a = document.createElement('a');
      a.download = `summer-palace-snow-${Date.now()}.png`;
      a.href = src.toDataURL('image/png');
      a.click();
      showToast('已保存雪景截图');
      return;
    }
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const pad = Math.round(c.width * 0.032);
    ctx.fillStyle = 'rgba(255, 246, 226, 0.92)';
    ctx.font = `bold ${Math.round(c.width * 0.022)}px "Noto Serif SC", "Songti SC", serif`;
    ctx.textAlign = 'right';
    ctx.fillText('颐和园 · 踏雪寻幽', c.width - pad, c.height - pad);
    ctx.fillStyle = '#9d2922';
    const sealSz = Math.round(c.width * 0.022);
    ctx.fillRect(c.width - pad - sealSz, c.height - pad - sealSz * 2.15, sealSz, sealSz);
    ctx.fillStyle = '#fce7bc'; ctx.font = `bold ${Math.round(sealSz * 0.6)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('颐', c.width - pad - sealSz * 0.5, c.height - pad - sealSz * 1.45);
    const a = document.createElement('a');
    a.download = `summer-palace-snow-${Date.now()}.png`;
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('已保存雪景截图');
  }

  moodBtns.forEach((b) => b.addEventListener('click', () => selectMood(b.dataset.mood)));
  lmBtns.forEach((b) => b.addEventListener('click', () => teleportLandmark(b.dataset.lm)));
  btnFirework?.addEventListener('click', () => onFirework?.());
  btnMap?.addEventListener('click', () => onToggleMap?.());
  mapClose?.addEventListener('click', () => onToggleMap?.(false));
  btnQuality?.addEventListener('click', () => {
    const hi = onToggleQuality?.();
    btnQuality.classList.toggle('active', !!hi);
    showToast(hi ? '画质：精良光影' : '画质：流畅性能');
  });
  btnView?.addEventListener('click', () => {
    const tp = player.toggleThirdPerson();
    btnView.classList.toggle('active', tp);
    showToast(tp ? '视角：第三人称（雪氅小人）' : '视角：第一人称');
  });
  btnLantern.addEventListener('click', () => btnLantern.classList.toggle('active', player.toggleLantern()));
  btnSound.addEventListener('click', () => {
    const m = audio.toggleMute();
    btnSound.textContent = m ? '🔇' : '🔊';
  });
  btnPhoto.addEventListener('click', togglePhotoMode);
  photoExit.addEventListener('click', togglePhotoMode);
  photoSave?.addEventListener('click', () => takeScreenshot(photoWm?.checked));
  photoFov?.addEventListener('input', () => player.setBaseFov?.(Number(photoFov.value)));
  btnShot.addEventListener('click', () => takeScreenshot(true));

  document.getElementById('enter-btn').addEventListener('click', () => {
    audio.ensureInit();
    welcome.classList.add('hidden');
    try { Promise.resolve(domElement.requestPointerLock?.()).catch(() => {}); } catch {}
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if (e.code === 'Digit1') selectMood('dusk');
    if (e.code === 'Digit2') selectMood('sunny');
    if (e.code === 'Digit3') selectMood('blizzard');
    if (e.code === 'Digit4') selectMood('dawn');
    if (e.code === 'KeyP') togglePhotoMode();
    if (e.code === 'KeyC') takeScreenshot(true);
    if (e.code === 'Tab') { e.preventDefault(); onToggleMap?.(); }
    if (e.code === 'KeyQ') {
      const hi = onToggleQuality?.();
      btnQuality?.classList.toggle('active', !!hi);
      showToast(hi ? '画质：精良光影' : '画质：流畅性能');
    }
    if (e.code === 'KeyT') {
      e.preventDefault();
      const tp = player.toggleThirdPerson();
      btnView?.classList.toggle('active', tp);
      showToast(tp ? '视角：第三人称（雪氅小人）' : '视角：第一人称');
    }
    if (e.code === 'KeyL') btnLantern.classList.toggle('active', player.toggleLantern());
    if (e.code === 'KeyM') {
      const m = audio.toggleMute();
      btnSound.textContent = m ? '🔇' : '🔊';
    }
  });

  function update(pos, yaw) {
    // Heading in degrees where 0 = North (-Z), 90 = East (+X)
    const heading = ((-yaw * 180) / Math.PI % 360 + 360) % 360;
    const lmPositions = [];
    for (const item of compassNodes) {
      let targetDeg = item.deg;
      let dist = 0;
      if (item.type === 'lm') {
        const dx = item.lm.pos[0] - pos.x;
        const dz = item.lm.pos[2] - pos.z;
        dist = Math.round(Math.hypot(dx, dz));
        targetDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
        item.el.textContent = `${item.lm.name.slice(0, 2)} ${dist}m`;
      }
      let diff = targetDeg - heading;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      const pct = 50 + (diff / 64) * 45;
      let visible = Math.abs(diff) <= 64;
      if (visible && item.type === 'lm') {
        if (lmPositions.some((p) => Math.abs(p - pct) < 19)) visible = false;
        else lmPositions.push(pct);
      }
      item.el.style.display = visible ? 'flex' : 'none';
      if (visible) item.el.style.left = `${pct}%`;
    }

    surfaceEl.textContent = getZoneLabel(pos.x, pos.z, pos.y) || SURFACE_LABELS[getSurfaceType(pos.x, pos.z, pos.y)] || '踏雪游园';

    for (const lm of LANDMARKS) {
      if (discovered.has(lm.id)) continue;
      if (Math.hypot(pos.x - lm.pos[0], pos.z - lm.pos[2]) <= lm.radius) {
        discovered.add(lm.id);
        exploreEl.textContent = `探索 ${discovered.size}/${LANDMARKS.length}`;
        audio.playDiscoveryChime();
        showDiscovery(lm);
        break;
      }
    }
  }

  return {
    update, selectMood, teleportLandmark,
    getDiscovered: () => [...discovered],
    bindActions: (a) => { onFirework = a.onFirework; onToggleMap = a.onToggleMap; onToggleQuality = a.onToggleQuality; },
  };
}
