import * as THREE from 'three';

// 孔明灯 rising over Kunming Lake + dual-style 烟花 (chrysanthemum & golden willow) with rocket trails.
export function createSpectacle(scene, textures, onBurst = null) {
  const N = 92;
  const lanternGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.62, 8, 1, true);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffa24a, side: THREE.DoubleSide, fog: false });
  const lanterns = new THREE.InstancedMesh(lanternGeo, lanternMat, N);
  lanterns.frustumCulled = false;
  const glowPos = new Float32Array(N * 3);
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glowMat = new THREE.PointsMaterial({
    map: textures.glowSprite, size: 4.2, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xffb56b, fog: false,
  });
  const glow = new THREE.Points(glowGeo, glowMat);
  glow.frustumCulled = false;
  scene.add(lanterns, glow);

  const L = Array.from({ length: N }, (_, i) => ({
    x: -70 + Math.random() * 170, z: -25 + Math.random() * 70,
    y: i >= 85 ? 85 : Math.random() * 70,
    speed: 0.9 + Math.random() * 1.1, phase: Math.random() * 6.28,
    personal: i >= 85,
  }));
  const dummy = new THREE.Object3D();
  let pLanternIdx = 85;

  function spawnPlayerLantern(pos) {
    const l = L[pLanternIdx];
    pLanternIdx = 85 + ((pLanternIdx - 84) % 7);
    l.x = pos.x + (Math.random() - 0.5) * 1.4;
    l.z = pos.z - 1.2 + (Math.random() - 0.5) * 1.4;
    l.y = Math.max(0.8, pos.y + 1.6);
    l.speed = 1.65;
  }

  // Rising firework rockets
  const rockets = [];
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3));
  const rPts = new THREE.Points(rGeo, new THREE.PointsMaterial({
    map: textures.glowSprite, color: 0xffdc96, size: 2.2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  rPts.frustumCulled = false;
  scene.add(rPts);

  // Firework bursts (chrysanthemum & weeping willow)
  const PER = 220, BURSTS = 10, FN = PER * BURSTS;
  const fPos = new Float32Array(FN * 3), fCol = new Float32Array(FN * 3);
  const fVel = new Float32Array(FN * 3), fBase = new Float32Array(FN * 3), fColBase = new Float32Array(FN * 3);
  const life = new Float32Array(BURSTS).fill(-1);
  const willowMode = new Uint8Array(BURSTS);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const fMat = new THREE.PointsMaterial({
    map: textures.snowflake, size: 1.5, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const fireworks = new THREE.Points(fGeo, fMat);
  fireworks.frustumCulled = false;
  scene.add(fireworks);

  const PALETTES = [[1, 0.25, 0.2], [1, 0.82, 0.35], [1, 0.95, 0.85], [0.95, 0.4, 0.72], [0.48, 0.82, 1], [1, 0.58, 0.16]];
  let nextBurst = 1.8, cursor = 0;

  function detonate(cx, cy, cz) {
    const b = cursor; cursor = (cursor + 1) % BURSTS;
    life[b] = 0;
    const isWillow = Math.random() < 0.42;
    willowMode[b] = isWillow ? 1 : 0;
    const c1 = isWillow ? [1, 0.84, 0.42] : PALETTES[(Math.random() * PALETTES.length) | 0];
    const c2 = isWillow ? [1, 0.62, 0.22] : PALETTES[(Math.random() * PALETTES.length) | 0];
    const speed = isWillow ? 13 + Math.random() * 6 : 15 + Math.random() * 9;
    for (let k = 0; k < PER; k++) {
      const i = (b * PER + k) * 3;
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u);
      const s = speed * (isWillow ? 0.6 + Math.random() * 0.4 : 0.85 + Math.random() * 0.15);
      fVel[i] = r * Math.cos(a) * s; fVel[i + 1] = u * s; fVel[i + 2] = r * Math.sin(a) * s;
      fPos[i] = fBase[i] = cx; fPos[i + 1] = fBase[i + 1] = cy; fPos[i + 2] = fBase[i + 2] = cz;
      const c = k % 3 ? c1 : c2;
      fColBase[i] = c[0]; fColBase[i + 1] = c[1]; fColBase[i + 2] = c[2];
    }
    if (onBurst) onBurst();
  }

  function burst() {
    const tx = (Math.random() - 0.5) * 76, ty = 46 + Math.random() * 20, tz = -95 + Math.random() * 30;
    rockets.push({ x: tx, y: 18, z: tz, ty, vy: 60 });
  }

  function update(dt, elapsed, night) {
    const visible = night < 0.1 ? 0 : Math.round(85 * night);
    for (let i = 0; i < N; i++) {
      const l = L[i];
      if (l.personal && l.y >= 82) {
        dummy.scale.setScalar(0); dummy.updateMatrix(); lanterns.setMatrixAt(i, dummy.matrix);
        glowPos[i * 3 + 1] = -999; continue;
      }
      l.y += l.speed * dt;
      if (!l.personal && l.y > 80) { l.y = 0.5; l.x = -70 + Math.random() * 170; l.z = -25 + Math.random() * 70; }
      const x = l.x + Math.sin(elapsed * 0.3 + l.phase) * 2.5 + l.y * 0.08;
      const z = l.z + Math.cos(elapsed * 0.25 + l.phase) * 1.5;
      const show = l.personal || i < visible;
      dummy.position.set(x, l.y + 0.6, z);
      dummy.rotation.set(Math.sin(elapsed + l.phase) * 0.08, 0, 0);
      dummy.scale.setScalar(show ? 1 : 0);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
      glowPos[i * 3] = x; glowPos[i * 3 + 1] = show ? l.y + 0.6 : -999; glowPos[i * 3 + 2] = z;
    }
    lanterns.instanceMatrix.needsUpdate = true;
    glowGeo.attributes.position.needsUpdate = true;
    glowMat.opacity = 0.35 + 0.5 * night;

    nextBurst -= dt;
    if (night > 0.2 && nextBurst <= 0) {
      burst();
      if (Math.random() < 0.35) burst();
      nextBurst = 1.6 + Math.random() * 2.8;
    }

    const rArr = rGeo.attributes.position.array;
    rArr.fill(-999);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy * dt;
      if (r.y >= r.ty) { detonate(r.x, r.ty, r.z); rockets.splice(i, 1); continue; }
      if (i < 10) { rArr[i * 3] = r.x; rArr[i * 3 + 1] = r.y; rArr[i * 3 + 2] = r.z; }
    }
    rGeo.attributes.position.needsUpdate = true;

    for (let b = 0; b < BURSTS; b++) {
      if (life[b] < 0) continue;
      life[b] += dt;
      const isW = willowMode[b] === 1;
      const maxLife = isW ? 3.4 : 2.6;
      const t = life[b], fade = Math.max(0, 1 - t / maxLife);
      const drag = (1 - Math.exp(-t * (isW ? 1.25 : 1.6))) / (isW ? 1.25 : 1.6);
      const grav = isW ? 6.2 : 4.5;
      for (let k = 0; k < PER; k++) {
        const i = (b * PER + k) * 3;
        fPos[i] = fBase[i] + fVel[i] * drag;
        fPos[i + 1] = fBase[i + 1] + fVel[i + 1] * drag - grav * t * t;
        fPos[i + 2] = fBase[i + 2] + fVel[i + 2] * drag;
        if (fade === 0) fPos[i + 1] = -999;
      }
      if (fade === 0) life[b] = -1;
      const tw = fade * fade * (0.8 + 0.2 * Math.sin(t * 40));
      for (let k = 0; k < PER; k++) {
        const i = (b * PER + k) * 3;
        fCol[i] = fColBase[i] * tw; fCol[i + 1] = fColBase[i + 1] * tw; fCol[i + 2] = fColBase[i + 2] * tw;
      }
      fGeo.attributes.color.needsUpdate = true;
    }
    fGeo.attributes.position.needsUpdate = true;
    fMat.size = 1.5 + night * 0.6;
  }

  return { update, burst, spawnPlayerLantern };
}
