import * as THREE from 'three';

const MOODS = {
  dusk: {
    zenith: 0x162947, horizon: 0x7084a6, glow: 0xf6a964,
    fog: 0x22324d, fogDensity: 0.0035, deepColor: 0x0d2233, snowColor: 0xcbd9ea,
    sunColor: 0xffb46e, sunIntensity: 0.95, sunPos: [75, 22, -90],
    hemiSky: 0x5c7eb0, hemiGround: 0x1e283b, hemiInt: 0.46,
    lanternGlow: 1.35, snowSpeed: 5.2, windX: 2.0, snowOpacity: 0.85, mistOpacity: 0.22, bloom: 0.24, night: 0.9,
  },
  sunny: {
    zenith: 0x3574b8, horizon: 0xdcedfc, glow: 0xfff5d8,
    fog: 0xd0e2f2, fogDensity: 0.0032, deepColor: 0x154463, snowColor: 0xe6effa,
    sunColor: 0xfff3dc, sunIntensity: 1.85, sunPos: [85, 78, 55],
    hemiSky: 0xcbe3fa, hemiGround: 0x5c7390, hemiInt: 0.52,
    lanternGlow: 0.25, snowSpeed: 2.5, windX: 0.6, snowOpacity: 0.45, mistOpacity: 0.1, bloom: 0.18, night: 0,
  },
  blizzard: {
    zenith: 0x0b1322, horizon: 0x25344d, glow: 0x455b7a,
    fog: 0x162235, fogDensity: 0.0095, deepColor: 0x081522, snowColor: 0x8096b2,
    sunColor: 0x89a8dc, sunIntensity: 0.65, sunPos: [-50, 65, -70],
    hemiSky: 0x425a80, hemiGround: 0x151e2e, hemiInt: 0.36,
    lanternGlow: 1.75, snowSpeed: 10.2, windX: 8.2, snowOpacity: 0.95, mistOpacity: 0.28, bloom: 0.32, night: 0.65,
  },
  dawn: {
    zenith: 0x4a6688, horizon: 0xe7d2c6, glow: 0xffd0a6,
    fog: 0x8ea0b5, fogDensity: 0.0038, deepColor: 0x163044, snowColor: 0xdde5ef,
    sunColor: 0xffd09a, sunIntensity: 1.15, sunPos: [95, 24, -40],
    hemiSky: 0x9cb4cf, hemiGround: 0x3b485c, hemiInt: 0.56,
    lanternGlow: 0.72, snowSpeed: 3.3, windX: 1.0, snowOpacity: 0.55, mistOpacity: 0.18, bloom: 0.20, night: 0,
  },
};

export function createEnvironment(scene, renderer, textures, landmarkAssets, lakeUniforms) {
  let currentMood = 'dusk';
  const cfg = MOODS[currentMood];

  scene.fog = new THREE.FogExp2(cfg.fog, cfg.fogDensity);
  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiInt);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(...cfg.sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 300;
  const d = 115;
  sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
  sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2;
  scene.add(sun);

  const skyUniforms = {
    uZenith: { value: new THREE.Color(cfg.zenith) },
    uHorizon: { value: new THREE.Color(cfg.horizon) },
    uGlow: { value: new THREE.Color(cfg.glow) },
    uSunDir: { value: new THREE.Vector3(...cfg.sunPos).normalize() },
    uTime: { value: 0 },
    uNight: { value: 1 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
    vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uZenith, uHorizon, uGlow, uSunDir;
      uniform float uTime, uNight;
      varying vec3 vPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec3 dir = normalize(vPos);
        float h = clamp(dir.y * 1.35 + 0.08, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.6));
        float sunDot = max(dot(dir, uSunDir), 0.0);
        // wide atmospheric corona + bright disc
        col += uGlow * (pow(sunDot, 6.0) * 0.35 + pow(sunDot, 64.0) * 0.45 + smoothstep(0.9975, 0.9992, sunDot) * 0.9);
        // stars (fade out by day / near horizon)
        vec2 sp = dir.xz / max(dir.y, 0.05) * 160.0;
        float st = step(0.9965, hash(floor(sp))) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(floor(sp) + 3.1) * 40.0));
        col += vec3(0.9, 0.95, 1.0) * st * uNight * smoothstep(0.12, 0.5, dir.y);
        // full moon opposite-ish to the sun
        vec3 moonDir = normalize(vec3(-0.45, 0.42, -0.78));
        float md = dot(dir, moonDir);
        float moonFace = 0.85 + 0.15 * fbm(dir.xy * 90.0);
        col = mix(col, vec3(1.0, 0.97, 0.88) * moonFace * 1.6, smoothstep(0.99955, 0.9997, md) * uNight);
        col += vec3(0.75, 0.82, 1.0) * pow(max(md, 0.0), 180.0) * 0.6 * uNight;
        // layered drifting FBM clouds, lit from the sun side
        vec2 cp = dir.xz / (dir.y + 0.18) * 1.6 + vec2(uTime * 0.012, uTime * 0.004);
        float c = smoothstep(0.42, 0.78, fbm(cp) * 0.75 + fbm(cp * 2.7 - uTime * 0.01) * 0.35);
        vec3 cloudCol = mix(uHorizon * 0.55 + uZenith * 0.25, uGlow * 1.15 + 0.15, pow(sunDot, 3.0));
        col = mix(col, cloudCol, c * smoothstep(0.02, 0.22, dir.y) * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(290, 32, 20), skyMat);
  scene.add(sky);

  // Dynamic PMREM sky reflection generator for roofs, bronze & ice
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), skyMat));
  let envRT = null;
  let hdriRT = null;
  function refreshEnvMap() {
    if (hdriRT) {
      scene.environment = hdriRT.texture;
      return;
    }
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
  }
  const moodEnvInt = { dusk: 0.28, sunny: 0.52, blizzard: 0.24, dawn: 0.32 };
  const hdriBgMap = {};
  let hdriEq = {};
  function syncSkyBackdrop() {
    const tex = hdriBgMap[currentMood] || null;
    if (tex) {
      scene.background = tex;
      scene.backgroundBlurriness = 0.0;
      scene.backgroundIntensity = currentMood === 'dusk' ? 0.22 : currentMood === 'sunny' ? 0.92 : currentMood === 'dawn' ? 0.26 : 0.10;
      sky.visible = false;
    } else {
      scene.background = null;
      sky.visible = true;
    }
  }
  function setHdriEnv(hdrTex, moodKey = 'default') {
    const rt = pmrem.fromEquirectangular(hdrTex);
    if (moodKey === 'default') {
      if (hdriRT) hdriRT.dispose();
      hdriRT = rt;
      hdriBgMap.sunny = hdrTex;
      hdriBgMap.dawn = hdrTex;
      hdriEq.sunny = rt;
      hdriEq.dawn = rt;
      scene.environment = rt.texture;
    } else {
      if (!hdriRT) hdriRT = rt;
      hdriBgMap[moodKey] = hdrTex;
      hdriEq[moodKey] = rt;
      if (currentMood === moodKey) scene.environment = rt.texture;
    }
    scene.environmentIntensity = moodEnvInt[currentMood] ?? 0.45;
    syncSkyBackdrop();
  }

  function isUnderRoof(x, y, z) {
    if (Math.hypot(x, z + 90) < 9.4 && y < 34) return true; // 佛香阁
    if (Math.abs(x) < 8.8 && z > -59.2 && z < -48.8 && y < 17) return true; // 排云殿
    if (Math.hypot(x - 108, z - 12) < 5.2 && y < 11) return true; // 龙王庙
    if (((x > -73 && x < -9.2) || (x > 9.2 && x < 73)) && z > -41.2 && z < -34.8 && y < 5.4) return true; // 长廊
    if (Math.hypot(x + 42, z + 38) < 4.6 && y < 8) return true; // 西八角亭
    if (Math.hypot(x - 42, z + 38) < 4.6 && y < 8) return true; // 东八角亭
    return false;
  }

  function pushOutOfRoof(arr, ix) {
    const x = arr[ix], y = arr[ix + 1], z = arr[ix + 2];
    if (!isUnderRoof(x, y, z)) return;
    if (Math.hypot(x, z + 90) < 9.4 && y < 34) {
      const a = Math.atan2(z + 90, x || 0.01);
      arr[ix] = Math.cos(a) * 10.2;
      arr[ix + 2] = -90 + Math.sin(a) * 10.2;
    } else if (Math.abs(x) < 8.8 && z > -59.2 && z < -48.8 && y < 17) {
      arr[ix + 2] = z > -54 ? -48.4 : -59.6;
    } else if (Math.hypot(x - 108, z - 12) < 5.2 && y < 11) {
      const a = Math.atan2(z - 12, x - 108 || 0.01);
      arr[ix] = 108 + Math.cos(a) * 5.8;
      arr[ix + 2] = 12 + Math.sin(a) * 5.8;
    } else {
      arr[ix + 2] = z > -38 ? -34.2 : -41.8;
    }
  }

  function makeSnowLayer(count, size, boxXZ, boxY) {
    const posArr = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * boxXZ;
      posArr[i * 3 + 1] = Math.random() * boxY;
      posArr[i * 3 + 2] = (Math.random() - 0.5) * boxXZ;
      pushOutOfRoof(posArr, i * 3);
      seed[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({
      map: textures.snowflake, size, transparent: true, opacity: cfg.snowOpacity,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { geo, mat, seed, count, boxXZ, boxY };
  }
  const snowFar = makeSnowLayer(2600, 0.11, 130, 42);
  const snowNear = makeSnowLayer(650, 0.19, 46, 20);

  // Drifting crimson plum petals (红梅花瓣)
  const petalCount = 130;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 110;
    pPos[i * 3 + 1] = 1 + Math.random() * 16;
    pPos[i * 3 + 2] = Math.random() > 0.5 ? 46 + Math.random() * 20 : -44 + Math.random() * 16;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const petalPts = new THREE.Points(petalGeo, new THREE.PointsMaterial({
    map: textures.petal, color: 0xffd6de, size: 0.22, alphaTest: 0.05, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  scene.add(petalPts);

  // Drifting lake frost mist sprites
  const mistSprites = Array.from({ length: 28 }, (_, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.mistCloud, transparent: true, opacity: cfg.mistOpacity, depthWrite: false, fog: false,
    }));
    sp.position.set(((i * 47) % 160) - 80, 1.4 + (i % 3) * 0.6, ((i * 29) % 72) - 26);
    const sc = 16 + (i % 4) * 5;
    sp.scale.set(sc, sc * 0.38, 1);
    scene.add(sp);
    return { sp, baseX: sp.position.x, speed: 0.4 + (i % 5) * 0.15, phase: i };
  });

  // Smooth mood transition state (Gen 10)
  const cTmp = new THREE.Color();
  const vTmp = new THREE.Vector3();
  let curBloom = cfg.bloom, curNight = cfg.night, curLantern = cfg.lanternGlow;
  let curSnowSpeed = cfg.snowSpeed, curWindX = cfg.windX;
  let envDirty = false, envTimer = 0;

  function setMood(name, instant = false) {
    if (!MOODS[name]) return;
    currentMood = name;
    const m = MOODS[name];
    if (instant) {
      skyUniforms.uZenith.value.setHex(m.zenith);
      skyUniforms.uHorizon.value.setHex(m.horizon);
      skyUniforms.uGlow.value.setHex(m.glow);
      skyUniforms.uSunDir.value.set(...m.sunPos).normalize();
      skyUniforms.uNight.value = m.night ?? 0;
      scene.fog.color.setHex(m.fog); scene.fog.density = m.fogDensity;
      sun.color.setHex(m.sunColor); sun.intensity = m.sunIntensity; sun.position.set(...m.sunPos);
      hemi.color.setHex(m.hemiSky); hemi.groundColor.setHex(m.hemiGround); hemi.intensity = m.hemiInt;
      snowFar.mat.opacity = m.snowOpacity; snowNear.mat.opacity = m.snowOpacity * 0.72;
      mistSprites.forEach((ms) => { ms.sp.material.opacity = m.mistOpacity; });
      curBloom = m.bloom; curNight = m.night; curLantern = m.lanternGlow;
      curSnowSpeed = m.snowSpeed; curWindX = m.windX;
      if (lakeUniforms) {
        lakeUniforms.uSunDir.value.set(...m.sunPos).normalize();
        lakeUniforms.uSunColor.value.setHex(m.sunColor); lakeUniforms.uFogColor.value.setHex(m.fog);
        lakeUniforms.uFogDensity.value = m.fogDensity; lakeUniforms.uDeepColor.value.setHex(m.deepColor);
        lakeUniforms.uSnowColor.value.setHex(m.snowColor);
      }
      refreshEnvMap();
      syncSkyBackdrop();
      if (hdriEq[currentMood]) scene.environment = hdriEq[currentMood].texture;
      envDirty = false;
    } else {
      envDirty = true;
      envTimer = 1.1;
      syncSkyBackdrop();
      if (hdriEq[currentMood]) scene.environment = hdriEq[currentMood].texture;
    }
  }
  setMood('dusk', true);

  function update(dt, elapsed, playerPos) {
    const m = MOODS[currentMood];
    const k = Math.min(1, dt * 2.4);
    skyUniforms.uZenith.value.lerp(cTmp.setHex(m.zenith), k);
    skyUniforms.uHorizon.value.lerp(cTmp.setHex(m.horizon), k);
    skyUniforms.uGlow.value.lerp(cTmp.setHex(m.glow), k);
    vTmp.set(...m.sunPos).normalize();
    skyUniforms.uSunDir.value.lerp(vTmp, k).normalize();
    skyUniforms.uNight.value += (m.night - skyUniforms.uNight.value) * k;
    scene.fog.color.lerp(cTmp.setHex(m.fog), k);
    scene.fog.density += (m.fogDensity - scene.fog.density) * k;
    sun.color.lerp(cTmp.setHex(m.sunColor), k);
    sun.intensity += (m.sunIntensity - sun.intensity) * k;
    sun.position.lerp(vTmp.set(...m.sunPos), k);
    hemi.color.lerp(cTmp.setHex(m.hemiSky), k);
    hemi.groundColor.lerp(cTmp.setHex(m.hemiGround), k);
    hemi.intensity += (m.hemiInt - hemi.intensity) * k;
    snowFar.mat.opacity += (m.snowOpacity - snowFar.mat.opacity) * k;
    snowNear.mat.opacity += (m.snowOpacity * 0.72 - snowNear.mat.opacity) * k;
    mistSprites.forEach((ms) => { ms.sp.material.opacity += (m.mistOpacity - ms.sp.material.opacity) * k; });
    curBloom += (m.bloom - curBloom) * k;
    if (hdriRT) {
      const targetEnv = moodEnvInt[currentMood] ?? 0.65;
      scene.environmentIntensity += (targetEnv - scene.environmentIntensity) * k;
    }
    curNight += (m.night - curNight) * k;
    curLantern += (m.lanternGlow - curLantern) * k;
    curSnowSpeed += (m.snowSpeed - curSnowSpeed) * k;
    curWindX += (m.windX - curWindX) * k;
    if (lakeUniforms) {
      lakeUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);
      lakeUniforms.uSunColor.value.copy(sun.color);
      lakeUniforms.uFogColor.value.copy(scene.fog.color);
      lakeUniforms.uFogDensity.value = scene.fog.density;
      lakeUniforms.uDeepColor.value.lerp(cTmp.setHex(m.deepColor), k);
      lakeUniforms.uSnowColor.value.lerp(cTmp.setHex(m.snowColor), k);
    }
    if (envDirty) {
      envTimer -= dt;
      if (envTimer <= 0) { refreshEnvMap(); envDirty = false; }
    }

    const gust = 1 + Math.sin(elapsed * 0.42) * 0.35 + Math.cos(elapsed * 0.19) * 0.2;
    skyUniforms.uTime.value = elapsed;
    if (lakeUniforms) lakeUniforms.uTime.value = elapsed;
    sky.position.copy(playerPos);

    for (const layer of [snowFar, snowNear]) {
      const attr = layer.geo.attributes.position;
      const arr = attr.array;
      const half = layer.boxXZ * 0.5;
      for (let i = 0; i < layer.count; i++) {
        const ix = i * 3, s = layer.seed[i];
        arr[ix] += (curWindX * gust + Math.sin(elapsed * 0.9 + s) * 0.9) * dt;
        arr[ix + 1] -= curSnowSpeed * (0.75 + (i % 5) * 0.1) * dt;
        arr[ix + 2] += Math.cos(elapsed * 0.7 + s) * 0.6 * dt;
        if (arr[ix + 1] < 0) arr[ix + 1] += layer.boxY;
        while (arr[ix] - playerPos.x > half) arr[ix] -= layer.boxXZ;
        while (arr[ix] - playerPos.x < -half) arr[ix] += layer.boxXZ;
        while (arr[ix + 2] - playerPos.z > half) arr[ix + 2] -= layer.boxXZ;
        while (arr[ix + 2] - playerPos.z < -half) arr[ix + 2] += layer.boxXZ;
        pushOutOfRoof(arr, ix);
      }
      attr.needsUpdate = true;
    }

    const pAttr = petalGeo.attributes.position;
    for (let i = 0; i < petalCount; i++) {
      const ix = i * 3;
      pAttr.array[ix] += (0.85 * gust + Math.sin(elapsed * 1.4 + i) * 0.5) * dt;
      pAttr.array[ix + 1] -= (0.9 + (i % 3) * 0.25) * dt;
      if (pAttr.array[ix + 1] < 0.8) pAttr.array[ix + 1] = 14 + (i % 4);
      if (pAttr.array[ix] > 55) pAttr.array[ix] = -55;
      pushOutOfRoof(pAttr.array, ix);
    }
    pAttr.needsUpdate = true;

    for (const ms of mistSprites) {
      ms.sp.position.x = ms.baseX + Math.sin(elapsed * 0.08 * ms.speed + ms.phase) * 14;
    }

    const glow = curLantern;
    for (const l of landmarkAssets.lanterns) {
      const flick = 1 + Math.sin(elapsed * 4.2 + l.phase) * 0.07;
      l.halo.material.opacity = Math.min(0.75, 0.45 * glow * flick);
      const sc = l.baseScale * (0.85 + 0.15 * glow) * flick;
      l.halo.scale.set(sc, sc, 1);
      if (l.group) l.group.rotation.z = Math.sin(elapsed * 1.4 + l.phase) * 0.035 * gust;
    }
    for (const pl of landmarkAssets.lanternLights) pl.intensity = 2.4 * glow;
    return gust;
  }

  return {
    setMood, update, isUnderRoof, setHdriEnv,
    getMood: () => currentMood, getBloomStrength: () => curBloom,
    getNight: () => curNight, getSunDir: () => skyUniforms.uSunDir.value,
  };
}
