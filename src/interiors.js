import * as THREE from 'three';

export function createRichShrineAltar(mats, candles = []) {
  const g = new THREE.Group();
  // Carved octagonal Sumeru pedestal
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.15, 0.45, 8), mats.marble);
  base1.position.y = 0.22;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.55, 0.42, 8), mats.red);
  waist.position.y = 0.65;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.48, 0.3, 8), mats.marble);
  base2.position.y = 1.01;
  g.add(base1, waist, base2);

  // Layered golden lotus petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.46, 5), mats.goldMetal);
    petal.position.set(Math.cos(a) * 0.92, 1.28, Math.sin(a) * 0.92);
    petal.rotation.z = -Math.cos(a) * 0.35;
    petal.rotation.x = Math.sin(a) * 0.35;
    g.add(petal);
  }
  const lotusSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.72, 0.28, 12), mats.goldMetal);
  lotusSeat.position.y = 1.28;
  g.add(lotusSeat);

  // Seated golden figure silhouette (crossed legs, robe torso, shoulders, head, crown)
  const legs = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 8), mats.goldMetal);
  legs.scale.set(1.15, 0.45, 0.85); legs.position.y = 1.62;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.15, 10), mats.goldMetal);
  torso.position.y = 2.22;
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mats.goldMetal);
  shoulders.scale.set(1.25, 0.52, 0.75); shoulders.position.y = 2.75;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.goldMetal);
  head.position.y = 3.22;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 8), mats.goldMetal);
  crown.position.y = 3.58;
  g.add(legs, torso, shoulders, head, crown);

  // Radial-spoke mandorla halo
  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.055, 8, 28), mats.goldMetal);
  haloOuter.position.set(0, 3.08, -0.26);
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.035, 6, 20), mats.goldMetal);
  haloInner.position.set(0, 3.16, -0.24);
  g.add(haloOuter, haloInner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.03), mats.goldMetal);
    spoke.position.set(Math.cos(a) * 0.52, 3.08 + Math.sin(a) * 0.52, -0.25);
    spoke.rotation.z = a + Math.PI / 2;
    g.add(spoke);
  }

  // Front offering table, bronze incense bowl & twin flickering candles
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.58), mats.wood);
  table.position.set(0, 0.33, 2.08);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.24, 10), mats.bronze);
  bowl.position.set(0, 0.78, 2.08);
  g.add(table, bowl);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd26e });
  const flamePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.036, 0.025),
    new THREE.Vector2(0.044, 0.065),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.012, 0.165),
    new THREE.Vector2(0.001, 0.195),
  ];
  const flameGeo = new THREE.LatheGeometry(flamePts, 12);
  for (const cx of [-0.72, 0.72]) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.34, 12), mats.red);
    stick.position.set(cx, 0.89, 2.08);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 1.055, 2.08);
    g.add(stick, flame);
    candles.push({ stick, flame, phase: cx * 7.3 });
  }
  const light = new THREE.PointLight(0xffaa44, 4.0, 20, 1.35);
  light.position.set(0, 2.6, 1.45);
  g.add(light);
  return g;
}

export function createRichDragonThrone(mats) {
  const g = new THREE.Group();
  // Imperial crimson silk carpet runner toward open front doorway
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x8d1b16, roughness: 0.82 });
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.03, 7.6), carpetMat);
  carpet.position.set(0, 0.118, 0.4);
  g.add(carpet);
  for (const bx of [-1.08, 1.08]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 7.6), mats.goldMetal);
    trim.position.set(bx, 0.136, 0.4);
    g.add(trim);
  }

  // Carved 3-step marble dais
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 2.8), mats.marble); d1.position.y = 0.11;
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 2.3), mats.marble); d2.position.y = 0.34;
  const d3 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.9), mats.goldMetal); d3.position.y = 0.56;
  g.add(d1, d2, d3);

  // 7-panel folding golden dragon screen
  for (let i = -3; i <= 3; i++) {
    const p = new THREE.Group();
    const ang = -i * 0.13;
    p.position.set(i * 0.48, 1.98, -0.78 + Math.abs(i) * 0.09);
    p.rotation.y = ang;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.49, 2.6 - Math.abs(i) * 0.12, 0.1), mats.wood);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.41, 2.4 - Math.abs(i) * 0.12, 0.12), mats.goldMetal);
    p.add(frame, panel);
    g.add(p);
  }

  // Carved imperial armchair throne
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.52, 0.96), mats.goldMetal); seat.position.set(0, 0.92, 0.12);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, 0.16), mats.goldMetal); back.position.set(0, 1.62, -0.28);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.8), mats.red); cushion.position.set(0, 1.22, 0.16);
  g.add(seat, back, cushion);
  for (const ax of [-0.66, 0.66]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.88), mats.goldMetal);
    arm.position.set(ax, 1.38, 0.12);
    const craneStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.35, 8), mats.bronze);
    craneStand.position.set(ax * 2.55, 0.68, 0.85);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mats.goldMetal);
    bowl.position.set(ax * 2.55, 1.42, 0.85);
    g.add(arm, craneStand, bowl);
  }
  const light = new THREE.PointLight(0xffb85e, 3.8, 20, 1.35);
  light.position.set(0, 3.1, 1.1);
  g.add(light);
  return g;
}

export function createGuardianLion(mats) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.05), mats.marble);
  ped.position.y = 0.48; ped.castShadow = true; ped.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.18), mats.marble);
  trim.position.y = 0.98;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.82), mats.marble);
  body.position.set(0, 1.32, -0.05); body.rotation.x = -0.22;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), mats.marble);
  chest.position.set(0, 1.48, 0.24);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), mats.marble);
  head.position.set(0, 1.84, 0.34);
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 7), mats.marble);
  mane.scale.set(1.08, 1.05, 0.88); mane.position.set(0, 1.86, 0.24);
  const snowCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mats.snow);
  snowCap.scale.set(1.1, 0.45, 1.0); snowCap.position.set(0, 2.1, 0.28);
  g.add(ped, trim, body, chest, head, mane, snowCap);
  return g;
}

export function createBronzeOx(mats) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 2.1), mats.marble);
  ped.position.y = 0.48; ped.castShadow = true; ped.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.2, 2.35), mats.marble);
  top.position.y = 1.02;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), mats.bronze);
  body.scale.set(1.42, 0.78, 0.82); body.position.set(-0.1, 1.62, 0); body.castShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 0.9, 10), mats.bronze);
  neck.position.set(0.98, 1.98, 0); neck.rotation.z = -0.65;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.52), mats.bronze);
  head.position.set(1.48, 2.24, 0); head.rotation.z = -0.25;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.42), mats.bronze);
  snout.position.set(1.86, 2.08, 0);
  const oxSnow = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 8), mats.snow);
  oxSnow.scale.set(1.3, 0.22, 0.7); oxSnow.position.set(-0.18, 2.28, 0);
  g.add(ped, top, body, neck, head, snout, oxSnow);
  for (const hz of [-0.28, 0.28]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.46, 6), mats.goldMetal);
    horn.position.set(1.4, 2.6, hz);
    horn.rotation.x = hz > 0 ? 0.48 : -0.48;
    horn.rotation.z = 0.25;
    g.add(horn);
  }
  return g;
}
