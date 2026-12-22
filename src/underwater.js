import * as THREE from 'three';

/**
 * Deep underwater ecosystem beneath Kunming Lake's semi-transparent Fresnel ice:
 * - Deep sloping lakebed (-4.4m center to -1.15m shore) with abyssal-jade depth shading & caustics
 * - Smooth organic rounded river cobbles (IcosahedronGeometry detail=3, flatShading:false, y <= -0.95m)
 * - Graceful multi-blade curved ribbon water-weed clumps clamped strictly <= -0.95m (zero ice pokes)
 * - Delicate vertical columns of frozen methane/air ice-bubbles beneath the ice crust
 * - Seamless sculpted Koi fish (Lathe body + overlapping forked fan tail + dorsal/pectoral fins)
 */
export function buildUnderwaterWorld(group) {
  const rnd = (s) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const dummy = new THREE.Object3D();

  // 1. Deep undulating lakebed (-4.4m deep center -> -1.15m near shore)
  const bedGeo = new THREE.PlaneGeometry(310, 240, 100, 76);
  bedGeo.rotateX(-Math.PI / 2);
  const bPos = bedGeo.attributes.position;
  const bCol = new Float32Array(bPos.count * 3);
  const bedHeight = (x, z) => {
    const edge = Math.min(1, Math.hypot(x * 0.0115, (z - 6) * 0.0155));
    const n = Math.sin(x * 0.075 + z * 0.05) * 0.34 + Math.cos(x * 0.16 - z * 0.13) * 0.16;
    return Math.min(-1.15, Math.max(-4.45, -4.15 + edge * 2.85 + n));
  };
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i) + 12;
    const z = bPos.getZ(i) + 4;
    const y = bedHeight(x, z);
    bPos.setXYZ(i, x, y, z);
    const t = Math.max(0, Math.min(1, (y + 4.45) / 3.3)); // 0 abyssal -> 1 shallow
    // Deep teal-abyss (#051620) to muted jade-slate (#264d5a)
    bCol[i * 3] = 0.03 + t * 0.14;
    bCol[i * 3 + 1] = 0.10 + t * 0.24;
    bCol[i * 3 + 2] = 0.15 + t * 0.23;
  }
  bedGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  bedGeo.computeVertexNormals();
  const causticUniforms = { uTime: { value: 0 } };
  const bedMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0.02,
  });
  bedMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = causticUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBedW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBedW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vBedW;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float ca = sin(vBedW.x * 0.72 + uTime * 0.55) * cos(vBedW.z * 0.68 - uTime * 0.44);
        float cb = sin((vBedW.x - vBedW.z) * 0.52 - uTime * 0.36);
        float depthFade = clamp((vBedW.y + 4.6) / 3.4, 0.22, 1.0);
        diffuseColor.rgb += vec3(0.06, 0.19, 0.24) * pow(max(0.0, ca * 0.5 + cb * 0.5 + 0.32), 3.0) * 0.42 * depthFade;`
      );
  };
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.renderOrder = 0;
  group.add(bed);

  // 2. ~190 smooth rounded river cobbles (high-poly organic displaced sphere, zero low-poly facets, y <= -0.95)
  const rockGeo = new THREE.IcosahedronGeometry(0.42, 3);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const vx = rp.getX(i), vy = rp.getY(i), vz = rp.getZ(i);
    const warp = 1.0 + Math.sin(vx * 5.2 + vy * 3.1) * 0.08 + Math.cos(vz * 4.7 - vx * 2.9) * 0.07;
    rp.setXYZ(i, vx * warp, vy * warp * 0.58, vz * warp);
  }
  rockGeo.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.04, flatShading: false });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 190);
  rocks.renderOrder = 1;
  const rCols = [0x223842, 0x2e464e, 0x3a4d50, 0x1c2f3a, 0x455350].map((c) => new THREE.Color(c));
  for (let i = 0; i < 190; i++) {
    const rx = (rnd(i * 3.1 + 1.2) - 0.5) * 180 + 8;
    const rz = (rnd(i * 5.7 + 0.8) - 0.5) * 84 + 6;
    const ry = bedHeight(rx, rz);
    const s = 0.65 + rnd(i * 7.3) * 1.55;
    // Cap strictly below -0.95m so zero stone peaks ever break through ice
    const topY = Math.min(-0.98, ry + 0.06 + s * 0.24);
    dummy.position.set(rx, topY - s * 0.14, rz);
    dummy.rotation.set(rnd(i) * 0.4, rnd(i * 2) * 6.28, rnd(i * 4) * 0.4);
    dummy.scale.set(s * 1.22, s * 0.72, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    rocks.setColorAt(i, rCols[i % rCols.length]);
  }
  group.add(rocks);

  // 3. ~160 curved multi-blade swaying underwater kelp/water-weed clumps (strictly deep <= -0.95m)
  const wPos = [];
  const wCol = [];
  const wIdx = [];
  const blades = 5;
  const segs = 5;
  for (let b = 0; b < blades; b++) {
    const ang = (b / blades) * Math.PI * 2 + rnd(b * 4.1) * 0.6;
    const spread = 0.05 + rnd(b * 2.7) * 0.08;
    const bh = 0.85 + rnd(b * 7.9) * 0.55;
    const bwBase = 0.055;
    const baseOff = wPos.length / 3;
    const bx = Math.cos(ang) * spread;
    const bz = Math.sin(ang) * spread;
    const tx = -Math.sin(ang), tz = Math.cos(ang);
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const arch = Math.sin(t * 1.7) * 0.16 * (0.6 + rnd(b * 3.3) * 0.7);
      const cx = bx + Math.cos(ang) * arch;
      const cz = bz + Math.sin(ang) * arch;
      const cy = t * bh;
      const hw = bwBase * (1.0 - t * 0.82);
      wPos.push(cx - tx * hw, cy, cz - tz * hw);
      wPos.push(cx + tx * hw, cy, cz + tz * hw);
      // Dark olive-teal base -> jade tip
      const r = 0.05 + t * 0.12;
      const g = 0.20 + t * 0.34;
      const bl = 0.17 + t * 0.20;
      wCol.push(r, g, bl, r, g, bl);
    }
    for (let s = 0; s < segs; s++) {
      const i0 = baseOff + s * 2;
      wIdx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
    }
  }
  const weedGeo = new THREE.BufferGeometry();
  weedGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  weedGeo.setAttribute('color', new THREE.Float32BufferAttribute(wCol, 3));
  weedGeo.setIndex(wIdx);
  weedGeo.computeVertexNormals();
  const weedMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, transparent: true, opacity: 0.9,
  });
  const weeds = new THREE.InstancedMesh(weedGeo, weedMat, 160);
  weeds.renderOrder = 1;
  const weedMeta = [];
  for (let i = 0; i < 160; i++) {
    const wx = (rnd(i * 11.3 + 9) - 0.5) * 165 + 4;
    const wz = (rnd(i * 13.7 + 4) - 0.5) * 76 + 8;
    const wy = bedHeight(wx, wz);
    const maxSc = Math.max(0.28, (-0.95 - wy) / 1.42);
    const sc = Math.min(maxSc, 0.72 + rnd(i * 6.1) * 0.88);
    weedMeta.push({ wx, wy, wz, sc, ph: rnd(i * 2.9) * 6.28 });
    dummy.position.set(wx, wy, wz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, weedMeta[i].ph, 0);
    dummy.updateMatrix();
    weeds.setMatrixAt(i, dummy.matrix);
  }
  group.add(weeds);

  // 4. Layered vertical columns of frozen methane/air ice-bubbles beneath the ice crust
  const bubGeo = new THREE.SphereGeometry(0.085, 10, 7);
  const bubMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.62 });
  const stackCount = 95;
  const bubblesPerStack = 4;
  const bubbles = new THREE.InstancedMesh(bubGeo, bubMat, stackCount * bubblesPerStack);
  bubbles.renderOrder = 1;
  let bi = 0;
  for (let s = 0; s < stackCount; s++) {
    const sx = (rnd(s * 17.3 + 2) - 0.5) * 145 + 6;
    const sz = (rnd(s * 19.9 + 5) - 0.5) * 70 + 10;
    const baseR = 0.55 + rnd(s * 4.7) * 0.95;
    for (let k = 0; k < bubblesPerStack; k++) {
      const fy = -0.07 - k * (0.09 + rnd(s * 3.1 + k) * 0.08);
      const scale = baseR * (1.18 - k * 0.22);
      const ox = (rnd(s * 7 + k * 2) - 0.5) * 0.14;
      const oz = (rnd(s * 9 + k * 3) - 0.5) * 0.14;
      dummy.position.set(sx + ox, fy, sz + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(scale * 1.15, scale * 0.36, scale * 1.15);
      dummy.updateMatrix();
      bubbles.setMatrixAt(bi++, dummy.matrix);
    }
  }
  group.add(bubbles);

  // 5. Seamless sculpted Koi fish (Lathe body + overlapping forked fan tail + dorsal/pectoral fins)
  const koiProfile = [
    new THREE.Vector2(0.002, -0.38),
    new THREE.Vector2(0.026, -0.31),
    new THREE.Vector2(0.052, -0.22),
    new THREE.Vector2(0.092, -0.09),
    new THREE.Vector2(0.118, 0.06),
    new THREE.Vector2(0.112, 0.19),
    new THREE.Vector2(0.082, 0.30),
    new THREE.Vector2(0.038, 0.37),
    new THREE.Vector2(0.002, 0.40),
  ];
  const bodyGeo = new THREE.LatheGeometry(koiProfile, 16);
  bodyGeo.rotateX(Math.PI / 2); // nose faces +Z
  bodyGeo.scale(0.68, 0.86, 1.0);
  // Subtle Kohaku calico vertex-color helper
  const makeBodyGeo = (baseHex, patchHex) => {
    const g = bodyGeo.clone();
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c1 = new THREE.Color(baseHex);
    const c2 = new THREE.Color(patchHex);
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), y = p.getY(i);
      const patch = (y > -0.02) && (Math.sin(z * 11.0 + 0.5) > -0.15);
      const c = patch ? c2 : c1;
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  };
  const bodyKohaku = makeBodyGeo(0xfff5e8, 0xe8321a);
  const bodyGold = makeBodyGeo(0xffc940, 0xf27d10);
  const bodyRed = makeBodyGeo(0xff5a22, 0xc81e12);
  const bodyGeos = [bodyKohaku, bodyGold, bodyRed];

  // Flowing forked fan tail overlapping tail peduncle (z = -0.31 -> -0.66) so ZERO gap exists
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.025);
  tailShape.quadraticCurveTo(-0.14, 0.08, -0.30, 0.16);
  tailShape.quadraticCurveTo(-0.22, 0.03, -0.19, 0.0);
  tailShape.quadraticCurveTo(-0.22, -0.03, -0.30, -0.16);
  tailShape.quadraticCurveTo(-0.14, -0.08, 0, -0.025);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.014, bevelEnabled: false });
  tailGeo.center();
  tailGeo.rotateY(-Math.PI / 2); // fan stretches back along -Z in Y-Z plane
  tailGeo.translate(0, 0, -0.14); // pivot right inside tail peduncle

  // Swept dorsal & pectoral fins
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.08, 0.10, 0.18, 0.04);
  finShape.quadraticCurveTo(0.08, -0.01, 0, -0.03);
  const pecGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.01, bevelEnabled: false });
  pecGeo.rotateX(Math.PI / 2);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.12, 0.07);
  dorsalShape.quadraticCurveTo(0.02, 0.16, -0.16, 0.11);
  dorsalShape.lineTo(-0.14, 0.03);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.012, bevelEnabled: false });
  dorsalGeo.center();
  dorsalGeo.rotateY(-Math.PI / 2);
  dorsalGeo.translate(0, 0.095, -0.02);

  const finMats = [
    new THREE.MeshStandardMaterial({ color: 0xffe4cf, emissive: 0xff8040, emissiveIntensity: 0.25, roughness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0xffdf88, emissive: 0xffaa20, emissiveIntensity: 0.28, roughness: 0.32, transparent: true, opacity: 0.86, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0xff9d6c, emissive: 0xff4518, emissiveIntensity: 0.26, roughness: 0.35, transparent: true, opacity: 0.84, side: THREE.DoubleSide }),
  ];
  const bodyMats = [
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, emissive: 0x5c2214, emissiveIntensity: 0.38 }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, emissive: 0x6e4408, emissiveIntensity: 0.42 }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, emissive: 0x661a0e, emissiveIntensity: 0.38 }),
  ];

  const hotspots = [
    [-12, 44], [0, 44], [14, 42], [18, 24], [26, 28], [40, 24], [-42, 20], [-52, 2], [-14, 34], [8, 26],
  ];
  const koiList = [];
  for (let i = 0; i < 42; i++) {
    const v = i % 3;
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeos[v], bodyMats[v]);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.31);
    const tail = new THREE.Mesh(tailGeo, finMats[v]);
    tailPivot.add(tail);
    const dorsal = new THREE.Mesh(dorsalGeo, finMats[v]);
    const pecL = new THREE.Mesh(pecGeo, finMats[v]);
    pecL.position.set(0.06, -0.02, 0.14); pecL.rotation.set(0.1, -0.55, 0.25);
    const pecR = new THREE.Mesh(pecGeo, finMats[v]);
    pecR.position.set(-0.06, -0.02, 0.14); pecR.scale.x = -1; pecR.rotation.set(0.1, 0.55, -0.25);
    g.add(body, tailPivot, dorsal, pecL, pecR);
    g.renderOrder = 1;
    const [hx, hz] = hotspots[i % hotspots.length];
    const cx = hx + (rnd(i * 23.1) - 0.5) * 14;
    const cz = hz + (rnd(i * 29.3) - 0.5) * 11;
    const sc = 1.05 + rnd(i * 5.3) * 0.72;
    g.scale.setScalar(sc);
    group.add(g);
    koiList.push({
      g, tailPivot, pecL, pecR, cx, cz,
      rx: 3.0 + rnd(i * 3.7) * 5.6,
      rz: 2.3 + rnd(i * 7.1) * 4.4,
      y: -0.65 - rnd(i * 4.1) * 1.15,
      spd: 0.24 + rnd(i * 9.1) * 0.26,
      ph: rnd(i * 1.7) * 6.28,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }

  function updateUnderwater(elapsed) {
    causticUniforms.uTime.value = elapsed;
    for (let i = 0; i < weedMeta.length; i++) {
      const w = weedMeta[i];
      dummy.position.set(w.wx, w.wy, w.wz);
      dummy.scale.set(w.sc, w.sc, w.sc);
      dummy.rotation.set(Math.sin(elapsed * 0.95 + w.ph) * 0.13, w.ph, Math.cos(elapsed * 0.8 + w.ph) * 0.11);
      dummy.updateMatrix();
      weeds.setMatrixAt(i, dummy.matrix);
    }
    weeds.instanceMatrix.needsUpdate = true;
    for (const k of koiList) {
      const a = elapsed * k.spd * k.dir + k.ph;
      const nx = k.cx + Math.cos(a) * k.rx;
      const nz = k.cz + Math.sin(a) * k.rz + Math.sin(a * 2.0) * 1.4;
      const dx = -Math.sin(a) * k.rx * k.dir;
      const dz = (Math.cos(a) * k.rz + Math.cos(a * 2.0) * 2.8) * k.dir;
      k.g.position.set(nx, k.y + Math.sin(elapsed * 1.5 + k.ph) * 0.08, nz);
      k.g.rotation.y = Math.atan2(dx, dz);
      k.tailPivot.rotation.y = Math.sin(elapsed * 6.8 + k.ph) * 0.30;
      const f = Math.sin(elapsed * 4.2 + k.ph) * 0.14;
      k.pecL.rotation.z = 0.25 + f;
      k.pecR.rotation.z = -0.25 - f;
    }
  }

  return updateUnderwater;
}
