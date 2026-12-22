import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createSpectacle } from './spectacle.js';
import { createInteractions } from './interactions.js';
import { createMinimap } from './minimap.js';
import { createTextures } from './textures.js';
import { createCollisionWorld } from './collision.js';
import { buildTerrain, LANDMARKS } from './terrain.js';
import { buildLandmarks } from './landmarks.js';
import { createEnvironment } from './environment.js';
import { createAudio } from './audio.js';
import { createPlayerController } from './player-controller.js';
import { createHud } from './hud.js';
import { applyPolyHavenPBR, loadGlbModel } from './pbr.js';

const wrap = document.getElementById('canvas-wrap');
window.addEventListener('asset-progress', (e) => {
  const { done, total } = e.detail;
  const bar = document.getElementById('load-bar');
  const text = document.getElementById('load-text');
  if (!bar || !text || !total) return;
  const pct = Math.min(100, Math.round((done / total) * 100));
  bar.style.width = `${Math.max(4, pct)}%`;
  text.textContent = pct >= 100 ? '雪已铺好，模型就绪' : `正在铺雪… 模型 ${done}/${total}`;
});

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
} catch (err) {
  document.getElementById('welcome-overlay')?.insertAdjacentHTML('beforeend',
    '<div style="position:absolute;inset:auto 16px 16px 16px;padding:14px 18px;border-radius:12px;background:rgba(60,10,10,.92);color:#ffe9e9;font-size:14px;line-height:1.7">当前浏览器无法创建 WebGL 上下文，雪景渲染不出来。请换用最新版 Chrome / Edge，或在浏览器设置里开启硬件加速后刷新。</div>');
  throw err;
}
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  const tip = document.createElement('div');
  tip.textContent = '显卡上下文已丢失（常见于显存不足或驱动重置），请刷新页面；若反复出现，按 Q 切到流畅画质。';
  tip.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99;padding:12px 20px;border-radius:12px;background:rgba(60,10,10,.92);color:#ffe9e9;font-size:14px';
  document.body.appendChild(tip);
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 480);

const textures = createTextures();
const collision = createCollisionWorld();
const { terrainMat, lakeUniforms, updateUnderwater } = buildTerrain(scene, textures);
const landmarkAssets = buildLandmarks(scene, textures, collision);
const env = createEnvironment(scene, renderer, textures, landmarkAssets, lakeUniforms);

// Upgrade materials with Poly Haven CC0 PBR maps & winter HDRI + swap in Blender GLB hero assets
applyPolyHavenPBR({
  mats: landmarkAssets.mats,
  terrainMat,
  barkMats: landmarkAssets.barkMats,
  onHdri: (hdr, moodKey) => env.setHdriEnv(hdr, moodKey),
});

function swapWithGlb(url, targets, { offsetY = 0, keepFn = null } = {}) {
  loadGlbModel(url).then((proto) => {
    for (const old of targets) {
      if (!old?.parent) continue;
      const inst = proto.clone(true);
      inst.position.copy(old.position);
      inst.position.y += offsetY;
      inst.rotation.copy(old.rotation);
      inst.scale.copy(old.scale);
      old.parent.add(inst);
      if (keepFn) {
        old.children.forEach((ch) => { if (!keepFn(ch)) ch.visible = false; });
      } else {
        old.visible = false;
      }
    }
  }).catch((e) => console.warn('GLB load skipped:', url, e));
}

swapWithGlb('./assets/models/imperial_censer.glb', landmarkAssets.censers);
swapWithGlb('./assets/models/bronze_ox.glb', [landmarkAssets.ox], {
  keepFn: (ch) => Boolean(ch.material?.map?.isCanvasTexture),
});
swapWithGlb('./assets/models/guardian_lion.glb', landmarkAssets.lions);
swapWithGlb('./assets/models/foxiangge_upper.glb', [landmarkAssets.fxUpper], { offsetY: 5.3 });
swapWithGlb('./assets/models/marble_boat.glb', [landmarkAssets.boat], {
  keepFn: (ch) => Boolean(ch.material?.map?.isCanvasTexture) && ch.material !== landmarkAssets.mats.winGlow,
});
const candleParts = new Set();
for (const c of landmarkAssets.candles || []) { candleParts.add(c.flame); if (c.stick) candleParts.add(c.stick); }
swapWithGlb('./assets/models/shrine_buddha.glb', landmarkAssets.shrines, {
  keepFn: (ch) => ch.isLight || candleParts.has(ch),
});
if (landmarkAssets.dragonShrine) {
  swapWithGlb('./assets/models/dragon_king.glb', [landmarkAssets.dragonShrine], {
    keepFn: (ch) => ch.isLight || candleParts.has(ch),
  });
}

// Replace cone/stylized pines with instanced Poly Haven photoscanned pine_tree_01
if (landmarkAssets.pineInfo?.trees?.length) {
  loadGlbModel('./assets/models/ancient_pine.glb').then((proto) => {
    const { trees, oldMeshes } = landmarkAssets.pineInfo;
    const dummy = new THREE.Object3D();
    const parts = [];
    proto.updateMatrixWorld(true);
    proto.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m && (m.alphaMap || m.transparent || /needle|twig|leaf|branch|foliage/i.test(m.name || ''))) {
          m.alphaTest = 0.42;
          m.transparent = false;
          m.depthWrite = true;
          m.side = THREE.DoubleSide;
          m.needsUpdate = true;
        }
      }
      const mesh = new THREE.InstancedMesh(geo, o.material, trees.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parts.push(mesh);
    });
    trees.forEach(([x, y, z, s, lean], idx) => {
      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set(lean * 0.025, idx * 2.1, -lean * 0.025);
      dummy.scale.set(s * 0.92, s * 0.92, s * 0.92);
      dummy.updateMatrix();
      for (const m of parts) m.setMatrixAt(idx, dummy.matrix);
    });
    for (const m of parts) { m.instanceMatrix.needsUpdate = true; landmarkAssets.root.add(m); }
    for (const om of oldMeshes) om.visible = false;
  }).catch((e) => console.warn('Pine GLB load skipped:', e));
}

// Replace cartoon icosahedron Taihu rocks with Poly Haven photoscanned boulder_01
if (landmarkAssets.rockInfo?.length) {
  loadGlbModel('./assets/models/real_boulder.glb').then((proto) => {
    landmarkAssets.rockInfo.forEach((r, idx) => {
      const inst = proto.clone(true);
      inst.position.set(r.x, r.y, r.z);
      inst.rotation.y = idx * 1.37;
      const sc = idx === 2 ? 0.56 : 0.82 + (idx % 3) * 0.20;
      inst.scale.set(sc * 1.15, sc, sc * 1.05);
      landmarkAssets.root.add(inst);
      r.rock.visible = false;
      r.cap.visible = false;
    });
  }).catch((e) => console.warn('Boulder GLB load skipped:', e));
}

// Replace ping-pong-ball plum trees with gnarled 3D winter_plum.glb (blossoms anchored on twigs)
if (landmarkAssets.plumInfo?.items?.length) {
  loadGlbModel('./assets/models/winter_plum.glb').then((proto) => {
    landmarkAssets.plumInfo.items.forEach((p, idx) => {
      const inst = proto.clone(true);
      inst.position.set(p.x, p.y, p.z);
      inst.rotation.y = p.rot;
      const sc = 0.92 + (idx % 3) * 0.12;
      inst.scale.set(sc, sc, sc);
      landmarkAssets.root.add(inst);
      p.group.visible = false;
    });
    landmarkAssets.plumInfo.blossoms.visible = false;
  }).catch((e) => console.warn('Plum GLB load skipped:', e));
}

// Replace flat cardboard weeping willows with high-craft Blender 4.5 winter_willow.glb
const willowSwayMeshes = [];
if (landmarkAssets.willowInfo?.length) {
  loadGlbModel('./assets/models/winter_willow.glb').then((proto) => {
    landmarkAssets.willowInfo.forEach((w, idx) => {
      const inst = proto.clone(true);
      inst.position.set(w.x, w.y, w.z);
      inst.rotation.y = idx * 1.45;
      const sc = 0.95 + (idx % 3) * 0.14;
      inst.scale.set(sc, sc, sc);
      inst.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        let isFrond = /frond|curtain|foliage|leaf/i.test(o.name || '');
        for (const m of mats) {
          if (m && (m.transparent || /frond|curtain|foliage|leaf/i.test(m.name || ''))) {
            isFrond = true;
            m.alphaTest = 0.36;
            m.transparent = false;
            m.depthWrite = true;
            m.side = THREE.DoubleSide;
            m.roughness = 0.84;
            m.needsUpdate = true;
          }
        }
        if (isFrond) {
          o.castShadow = true;
          o.receiveShadow = true;
          willowSwayMeshes.push({ mesh: o, phase: idx * 1.37 });
        }
      });
      landmarkAssets.root.add(inst);
      w.group.visible = false;
    });
  }).catch((e) => console.warn('Willow GLB load skipped:', e));
}

// Replace procedural lotus sticks with sculpted Blender 4.5 winter_lotus.glb
if (landmarkAssets.lotusInfo?.spots?.length) {
  loadGlbModel('./assets/models/winter_lotus.glb').then((proto) => {
    landmarkAssets.lotusInfo.spots.forEach(([lx, lz], idx) => {
      const inst = proto.clone(true);
      inst.position.set(lx, 0.0, lz);
      inst.rotation.y = idx * 1.9;
      const sc = 0.95 + (idx % 2) * 0.22;
      inst.scale.setScalar(sc);
      landmarkAssets.root.add(inst);
    });
    for (const om of landmarkAssets.lotusInfo.oldMeshes) om.visible = false;
  }).catch((e) => console.warn('Lotus GLB load skipped:', e));
}

// Gen 11-17: Architectural roofs, 牌楼 gate, dragon throne, pagoda, instanced balustrade posts & lanterns
swapWithGlb('./assets/models/paiyun_roof.glb', [landmarkAssets.pyRoof]);
swapWithGlb('./assets/models/paiyun_gate.glb', [landmarkAssets.gate], {
  keepFn: (ch) => Boolean(ch.material?.map?.isCanvasTexture),
});
swapWithGlb('./assets/models/imperial_throne.glb', [landmarkAssets.pyThrone], {
  keepFn: (ch) => ch.isLight,
});
swapWithGlb('./assets/models/distant_pagoda.glb', [landmarkAssets.pagoda]);

if (landmarkAssets.octRoofs?.length) {
  loadGlbModel('./assets/models/oct_pavilion_roof.glb').then((proto) => {
    for (const r of landmarkAssets.octRoofs) {
      const inst = proto.clone(true);
      inst.position.set(0, r.y, 0);
      inst.scale.set(r.r, r.r, r.r);
      r.parent.add(inst);
      r.target.visible = false;
    }
  }).catch((e) => console.warn('Oct roof GLB skipped:', e));
}

if (landmarkAssets.lanterns?.length) {
  loadGlbModel('./assets/models/palace_lantern.glb').then((proto) => {
    for (const l of landmarkAssets.lanterns) {
      const inst = proto.clone(true);
      const s = l.scale || 1;
      inst.scale.set(s, s, s);
      inst.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
      l.group.children.forEach((ch) => { if (!ch.isSprite && !ch.isLight) ch.visible = false; });
      l.group.add(inst);
    }
  }).catch((e) => console.warn('Palace lantern GLB skipped:', e));
}

if (landmarkAssets.balPosts?.length) {
  loadGlbModel('./assets/models/balustrade_post.glb').then((proto) => {
    const posts = landmarkAssets.balPosts;
    const dummy = new THREE.Object3D();
    const parts = [];
    proto.updateMatrixWorld(true);
    proto.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      const mesh = new THREE.InstancedMesh(geo, o.material, posts.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parts.push(mesh);
    });
    posts.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      for (const m of parts) m.setMatrixAt(idx, dummy.matrix);
      for (const om of p.old) om.visible = false;
    });
    for (const m of parts) { m.instanceMatrix.needsUpdate = true; landmarkAssets.root.add(m); }
  }).catch((e) => console.warn('Balustrade GLB skipped:', e));
}
const audio = createAudio();
const player = createPlayerController(camera, scene, renderer.domElement, audio, collision, textures, env.isUnderRoof);
loadGlbModel('./assets/models/hand_lantern.glb').then((m) => player.setLanternModel(m)).catch(() => {});
loadGlbModel('./assets/models/chibi_player.glb').then((m) => player.setAvatarModel(m)).catch((e) => console.warn('Chibi GLB skipped:', e));
const hud = createHud({ env, player, audio, renderer, domElement: renderer.domElement });
const spectacle = createSpectacle(scene, textures, () => audio.playFireworkBoom());
const interactions = createInteractions({
  scene, textures, audio, spectacle, promptEl: document.getElementById('interact-prompt'),
});
const minimap = createMinimap({
  canvas: document.getElementById('minimap-canvas'),
  modal: document.getElementById('map-modal'),
  onTeleport: (id) => { cancelIntro(); hud.teleportLandmark(id); },
  getDiscovered: () => hud.getDiscovered(),
});
let highQuality = true;
function toggleQuality() {
  highQuality = !highQuality;
  renderer.setPixelRatio(highQuality ? Math.min(window.devicePixelRatio || 1, 2) : 1.15);
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  return highQuality;
}
hud.bindActions({
  onFirework: () => { audio.ensureInit(); spectacle.burst(); },
  onToggleMap: (f) => { const open = minimap.toggle(f); if (open && document.pointerLockElement) document.exitPointerLock?.(); return open; },
  onToggleQuality: toggleQuality,
});

// God rays + grade + vignette + grain, applied in linear HDR before tone mapping
const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uRay: { value: 0 },
    uTime: { value: 0 }, uAspect: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uRay, uTime, uAspect; varying vec2 vUv;
    float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (uRay > 0.001) {
        vec2 d = (vUv - uSun) / 32.0 * 0.9; float w = 1.0; vec3 acc = vec3(0.0);
        // per-pixel jitter removes the visible "bead" banding of discrete samples
        vec2 p = vUv - d * fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
        for (int i = 0; i < 32; i++) {
          p -= d; vec3 s = texture2D(tDiffuse, p).rgb;
          acc += s * smoothstep(1.0, 2.2, lum(s)) * w; w *= 0.94;
        }
        col += acc / 32.0 * uRay * 0.22;
      }
      // teal shadows / warm highlights split-tone
      float l = lum(col);
      col = mix(col, col * vec3(0.88, 0.97, 1.12), (1.0 - smoothstep(0.0, 0.45, l)) * 0.35);
      col = mix(col, col * vec3(1.1, 1.0, 0.86), smoothstep(0.5, 1.5, l) * 0.3);
      col = mix(vec3(l), col, 1.12);
      vec2 v = (vUv - 0.5) * vec2(uAspect, 1.0);
      col *= 1.0 - smoothstep(0.55, 1.15, length(v)) * 0.28;
      col += (fract(sin(dot(vUv * 1000.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.003;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// Opening crane shot: sweep past 佛香阁 across the frozen lake, then land at the player's eyes
const introCurve = new THREE.CatmullRomCurve3([
  [-75, 24, 62], [-58, 20, 5], [-22, 30, -28], [36, 26, -22], [48, 12, 34], [14, 5, 64], [0, 2.8, 60],
].map((p) => new THREE.Vector3(...p)));
const INTRO_LEN = 11;
let introT = -1;
function cancelIntro() {
  if (introT < 0 || introT >= 1) return;
  introT = 1;
  document.body.classList.remove('intro');
  document.getElementById('title-card').classList.remove('show');
  camera.children.forEach((c) => { c.visible = true; });
  player.teleportTo(LANDMARKS[0].pos, LANDMARKS[0].lookAt);
}
document.getElementById('enter-btn').addEventListener('click', (e) => {
  e.currentTarget.blur();
  introT = 0;
  document.getElementById('title-card').classList.add('show');
  document.body.classList.add('intro');
  setTimeout(() => { if (introT >= 0 && introT < 1) { spectacle.burst(); spectacle.burst(); } }, 2200);
});
window.addEventListener('keydown', (e) => {
  if (['Space', 'Escape', 'Enter', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && introT >= 0 && introT < 1) {
    e.preventDefault();
    cancelIntro();
  }
}, true);
renderer.domElement.addEventListener('mousedown', () => { if (introT >= 0 && introT < 1) cancelIntro(); });
document.querySelectorAll('.lm-btn').forEach((b) => b.addEventListener('click', cancelIntro));
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _look = new THREE.PerspectiveCamera();

player.teleportTo(LANDMARKS[0].pos, LANDMARKS[0].lookAt);

// URL query/hash camera & mood direct-jump for fast repeatable multi-angle visual audits
function applyAuditParams(rawStr) {
  const _params = new URLSearchParams(rawStr);
  if (_params.get('skipintro') === '1') {
    const wEl = document.getElementById('welcome-overlay');
    if (wEl) wEl.style.display = 'none';
    document.body.classList.remove('intro');
    introT = 1;
  }
  if (_params.has('lantern')) player.toggleLantern(_params.get('lantern') !== '0');
  if (_params.has('view')) {
    const tp = _params.get('view') === '3p';
    player.toggleThirdPerson(tp);
    document.getElementById('btn-view')?.classList.toggle('active', tp);
  }
  player.setOrbitDeg(_params.get('orbit') || 0);
  if (_params.get('mood')) {
    const mm = _params.get('mood');
    env.setMood(mm, true);
    document.querySelectorAll('.pill[data-mood]').forEach((b) => b.classList.toggle('active', b.dataset.mood === mm));
  }
  if (_params.get('cam')) {
    const _c = _params.get('cam').split(',').map(Number);
    if (_c.length === 6 && _c.every(Number.isFinite)) {
      player.teleportTo([_c[0], _c[1], _c[2]], [_c[3], _c[4], _c[5]]);
    }
  }
}
applyAuditParams(location.search);
if (location.hash.length > 1) applyAuditParams(location.hash.slice(1));
window.addEventListener('hashchange', () => applyAuditParams(location.hash.slice(1)));

// Cinematic GTAO contact shadows + Bloom post-processing with safe fallback
let composer = null;
let gtaoPass = null;
let bloomPass = null;
let cinePass = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  try {
    gtaoPass = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.38;
    if (gtaoPass.updateGtaoMaterial) {
      gtaoPass.updateGtaoMaterial({ radius: 0.48, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 16, distanceFallOff: 1.0 });
    }
    const isUnderCamera = (o) => {
      for (let p = o.parent; p; p = p.parent) if (p === camera) return true;
      return false;
    };
    const origOverride = gtaoPass.overrideVisibility.bind(gtaoPass);
    gtaoPass.overrideVisibility = () => {
      origOverride();
      scene.traverse((obj) => {
        if (!obj.visible) return;
        if (obj.isSprite || isUnderCamera(obj) || (obj.material && obj.material.transparent && !obj.material.alphaTest)) {
          gtaoPass._visibilityCache.set(obj, true);
          obj.visible = false;
        }
      });
    };
    composer.addPass(gtaoPass);
  } catch { gtaoPass = null; }
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.24, 0.42, 1.08);
  composer.addPass(bloomPass);
  cinePass = new ShaderPass(CinematicShader);
  composer.addPass(cinePass);
  composer.addPass(new OutputPass());
} catch {
  composer = null;
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  if (gtaoPass) gtaoPass.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const { pos, yaw } = player.update(dt);
  if (updateUnderwater) updateUnderwater(elapsed);
  const gust = env.update(dt, elapsed, pos);
  audio.update(dt, env.isUnderRoof(pos.x, pos.y + 1.5, pos.z), gust);
  interactions.update(dt, pos);
  minimap.draw(pos, yaw);
  if (landmarkAssets.candles) {
    for (const c of landmarkAssets.candles) {
      const f = 0.88 + Math.sin(elapsed * 11 + c.phase) * 0.14 + Math.cos(elapsed * 17 + c.phase) * 0.08;
      c.flame.scale.set(0.95 + (1 - f) * 0.15, f, 0.95 + (1 - f) * 0.15);
    }
  }
  for (const w of willowSwayMeshes) {
    w.mesh.rotation.z = Math.sin(elapsed * 0.85 + w.phase) * 0.018;
    w.mesh.rotation.x = Math.cos(elapsed * 0.62 + w.phase * 1.3) * 0.011;
  }
  hud.update(pos, yaw);
  spectacle.update(dt, elapsed, env.getNight());

  if (introT >= 0 && introT < 1) {
    introT = Math.min(1, introT + dt / INTRO_LEN);
    const e = introT * introT * (3 - 2 * introT);
    introCurve.getPointAt(e, _look.position);
    _look.lookAt(THREE.MathUtils.lerp(0, 0, e), THREE.MathUtils.lerp(22.5, 13, e), THREE.MathUtils.lerp(-90, -55, e));
    const w = THREE.MathUtils.smoothstep(introT, 0.82, 1);
    _p.copy(camera.position); _q.copy(camera.quaternion);
    camera.position.lerpVectors(_look.position, _p, w);
    camera.quaternion.copy(_look.quaternion).slerp(_q, w);
    camera.children.forEach((c) => { c.visible = introT > 0.9; });
    if (introT >= 1) document.body.classList.remove('intro');
  }

  if (cinePass) {
    const u = cinePass.uniforms;
    u.uTime.value = elapsed; u.uAspect.value = camera.aspect;
    _p.copy(env.getSunDir()).multiplyScalar(250).add(camera.position).project(camera);
    const facing = _p.z < 1 && Math.abs(_p.x) < 1.6 && Math.abs(_p.y) < 1.6;
    u.uSun.value.set(_p.x * 0.5 + 0.5, _p.y * 0.5 + 0.5);
    u.uRay.value = THREE.MathUtils.lerp(u.uRay.value, facing ? 1 : 0, Math.min(1, dt * 4));
  }
  if (bloomPass) bloomPass.strength = env.getBloomStrength();
  if (composer && highQuality) composer.render();
  else renderer.render(scene, camera);
}
animate();

window.__SUMMER_PALACE__ = {
  setMood: (m) => hud.selectMood(m),
  teleport: (id) => hud.teleportLandmark(id),
  teleportPos: (pos, lookAt) => { cancelIntro(); player.teleportTo(pos, lookAt); },
  throwSnowball: () => player.throwSnowball(),
  firework: () => spectacle.burst(),
  toggleLantern: (f) => player.toggleLantern(f),
  toggleView: (f) => player.toggleThirdPerson(f),
  getState: () => ({ ...player.getState(), mood: env.getMood(), discovered: hud.getDiscovered() }),
};
