import * as THREE from 'three';

export function createInteractions({ scene, textures, audio, spectacle, promptEl }) {
  const spots = [
    { x: -7.5, y: 1.1, z: 56.2, r: 4.0, label: '[E] 敬香祈福', type: 'incense' },
    { x: 7.5, y: 1.1, z: 56.2, r: 4.0, label: '[E] 敬香祈福', type: 'incense' },
    { x: 0, y: 18.2, z: -88.0, r: 5.5, label: '[E] 礼佛听钟', type: 'bell' },
    { x: 108, y: 3.5, z: 12.0, r: 5.0, label: '[E] 祈雨敬龙王', type: 'bell' },
    { x: 0, y: 1.1, z: 52.8, r: 4.2, label: '[E] 放飞孔明灯', type: 'lantern' },
    { x: -54, y: 0.0, z: -13.0, r: 5.0, label: '[E] 放飞孔明灯', type: 'lantern' },
    { x: 55, y: 5.4, z: 16.0, r: 6.5, label: '[E] 放飞孔明灯', type: 'lantern' },
  ];

  // Rising golden incense smoke plumes
  const plumes = [];
  const smokeMatBase = new THREE.SpriteMaterial({
    map: textures.mistCloud, color: 0xffe0aa, transparent: true, opacity: 0.5, depthWrite: false,
  });

  function spawnIncense(x, y, z) {
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Sprite(smokeMatBase.clone());
      sp.visible = false;
      sp.position.set(x + (Math.random() - 0.5) * 0.35, y + 1.45, z + (Math.random() - 0.5) * 0.35);
      sp.scale.set(0.45, 0.45, 1);
      scene.add(sp);
      plumes.push({ sp, age: -i * 0.14, life: 3.2, drift: (Math.random() - 0.5) * 0.4 });
    }
  }

  let activeSpot = null;
  let lastPlayerPos = new THREE.Vector3();

  function trigger() {
    if (!activeSpot) return;
    audio.ensureInit();
    if (activeSpot.type === 'incense') {
      spawnIncense(activeSpot.x, activeSpot.y, activeSpot.z);
      audio.playDiscoveryChime();
    } else if (activeSpot.type === 'bell') {
      audio.playTempleBell();
    } else if (activeSpot.type === 'lantern') {
      spectacle.spawnPlayerLantern(lastPlayerPos);
      audio.playDiscoveryChime();
    }
  }

  promptEl?.addEventListener('click', trigger);
  document.getElementById('touch-act')?.addEventListener('pointerdown', trigger);
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyE') trigger();
    if (e.code === 'KeyG') {
      audio.ensureInit();
      spectacle.burst();
    }
  });

  function update(dt, playerPos) {
    lastPlayerPos.copy(playerPos);
    activeSpot = null;
    for (const s of spots) {
      if (Math.hypot(playerPos.x - s.x, playerPos.z - s.z) <= s.r && Math.abs(playerPos.y - s.y) < 3.8) {
        activeSpot = s;
        break;
      }
    }
    if (promptEl) {
      if (activeSpot) {
        promptEl.textContent = activeSpot.label;
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }
    }

    for (let i = plumes.length - 1; i >= 0; i--) {
      const p = plumes[i];
      p.age += dt;
      if (p.age < 0) continue;
      p.sp.visible = true;
      const t = p.age / p.life;
      if (t >= 1) {
        scene.remove(p.sp);
        p.sp.material.dispose();
        plumes.splice(i, 1);
        continue;
      }
      p.sp.position.y += dt * 1.15;
      p.sp.position.x += dt * p.drift;
      const sc = 0.45 + t * 1.65;
      p.sp.scale.set(sc, sc, 1);
      p.sp.material.opacity = (1 - t) * 0.48;
    }
  }

  return { update, trigger, getActiveLabel: () => activeSpot?.label || null };
}
