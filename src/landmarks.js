import * as THREE from 'three';
import { getGroundHeight } from './terrain.js';
import {
  createCurvedOctagonalRoof,
  createCurvedXieshanRoof,
  createPaintedFrieze,
  createOpenDoors,
  createPlaque,
  createPalaceLantern,
  createBronzeCenser,
} from './architecture.js';
import {
  createRichShrineAltar,
  createRichDragonThrone,
  createGuardianLion,
  createBronzeOx,
} from './interiors.js';
import { buildFoliage } from './foliage.js';

export function buildLandmarks(scene, textures, collision) {
  const root = new THREE.Group();
  const lanterns = [];
  const lanternLights = [];
  const candles = [];

  const mats = {
    red: new THREE.MeshStandardMaterial({ map: textures.wall, color: 0xbf3026, roughness: 0.72 }),
    goldRoof: new THREE.MeshStandardMaterial({ map: textures.roofGold, bumpMap: textures.roofBump, bumpScale: 0.08, color: 0xf4bc3d, roughness: 0.34, metalness: 0.36 }),
    snow: new THREE.MeshStandardMaterial({ map: textures.snow, bumpMap: textures.snowBump, bumpScale: 0.08, color: 0xf7faff, roughness: 0.88 }),
    marble: new THREE.MeshStandardMaterial({ map: textures.marble, bumpMap: textures.marbleBump, bumpScale: 0.03, color: 0xcfd6e0, roughness: 0.62 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x4c1d13, roughness: 0.76 }),
    goldMetal: new THREE.MeshStandardMaterial({ color: 0xebc156, roughness: 0.25, metalness: 0.78 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5e4c2e, roughness: 0.36, metalness: 0.74 }),
    suPaint: new THREE.MeshStandardMaterial({ map: textures.suPaint, roughness: 0.58 }),
    palaceFloor: new THREE.MeshStandardMaterial({ map: textures.palaceFloor, roughness: 0.32, metalness: 0.15 }),
    doorPanel: new THREE.MeshStandardMaterial({ map: textures.doorPanel, roughness: 0.52 }),
    winGlow: new THREE.MeshStandardMaterial({ map: textures.windowGlow, emissive: 0xffa83c, emissiveIntensity: 1.05, roughness: 0.38 }),
    lanternBody: new THREE.MeshStandardMaterial({ color: 0xe02c1c, emissive: 0xff5a1f, emissiveIntensity: 1.55, roughness: 0.38 }),
  };

  const balPosts = [];
  const octRoofs = [];
  const lanternBodyMeshes = [];
  function addLantern(x, y, z, scale = 1, withLight = false, lightRange = 18) {
    const l = createPalaceLantern(mats, textures.glowSprite, scale);
    l.group.position.set(x, y, z);
    lanterns.push({ group: l.group, halo: l.halo, baseScale: l.baseScale, scale, phase: x * 0.7 + z * 0.3 });
    if (withLight) {
      const pl = new THREE.PointLight(0xff9d40, 2.4, lightRange, 1.6);
      pl.position.set(0, -0.1, 0);
      l.group.add(pl);
      lanternLights.push(pl);
    }
    root.add(l.group);
  }

  // 1. Enterable 佛香阁 (Foxiaoge) at (0, 18.2, -90)
  const fx = new THREE.Group();
  fx.position.set(0, 18.2, -90);
  const fxPlinth = new THREE.Mesh(new THREE.CylinderGeometry(12.8, 13.6, 4.2, 8), mats.marble);
  fxPlinth.position.y = -2.1; fxPlinth.receiveShadow = true;
  const fxFloor = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, 0.14, 8), mats.palaceFloor);
  fxFloor.position.y = 0.04; fxFloor.rotation.y = Math.PI / 8; fxFloor.receiveShadow = true;
  const fxCeilMat = new THREE.MeshStandardMaterial({ color: 0x6e3320, roughness: 0.72 });
  const fxCeiling = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.1, 0.2, 8), fxCeilMat);
  fxCeiling.position.y = 5.22; fxCeiling.rotation.y = Math.PI / 8;
  const fxCoffer = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.14, 8), mats.goldMetal);
  fxCoffer.position.y = 5.14; fxCoffer.rotation.y = Math.PI / 8;
  const shrines = [];
  const fxAltar = createRichShrineAltar(mats, candles);
  shrines.push(fxAltar);
  fx.add(fxPlinth, fxFloor, fxCeiling, fxCoffer, fxAltar);
  for (let b = 0; b < 8; b++) {
    const ba = (b * Math.PI) / 4;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 6.2), mats.wood);
    beam.position.set(Math.sin(ba) * 4.8, 5.12, Math.cos(ba) * 4.8);
    beam.rotation.y = ba;
    fx.add(beam);
  }
  collision.addCircle(0, -90, 2.0, 18, 25);

  const verts = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    return [Math.sin(a) * 8.2, Math.cos(a) * 8.2];
  });
  for (let k = 0; k < 8; k++) {
    const [vx, vz] = verts[k];
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.4, 8), mats.red);
    col.position.set(vx, 2.7, vz); col.castShadow = true;
    fx.add(col);
    const [nx, nz] = verts[(k + 1) % 8];
    if (k < 7) {
      const len = Math.hypot(nx - vx, nz - vz);
      const ang = Math.atan2(nx - vx, nz - vz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.65, len + 0.12), mats.red);
      wall.position.set((vx + nx) * 0.5, 2.55, (vz + nz) * 0.5);
      wall.rotation.y = ang; wall.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.7, len * 0.68), mats.winGlow);
      win.position.copy(wall.position); win.position.y = 2.7; win.rotation.y = ang;
      fx.add(wall, win);
      collision.addSegment(vx, vz - 90, nx, nz - 90, 0.35, 18, 25);
    }
  }
  const fxDoors = createOpenDoors(4.6, 4.1, mats);
  fxDoors.position.set(0, 0, 7.55);
  const fxPlaque = createPlaque('佛香阁', 3.0);
  fxPlaque.position.set(0, 4.75, 7.85);
  fx.add(fxDoors, fxPlaque);

  const fxUpper = new THREE.Group();
  const fTier1Roof = createCurvedOctagonalRoof(11.6, 2.8, mats, false);
  fTier1Roof.position.y = 5.4;
  fxUpper.add(fTier1Roof);
  [
    { y: 8.6, r: 5.9, h: 4.5, roofR: 9.4, roofH: 2.5, fin: false },
    { y: 13.8, r: 4.3, h: 3.8, roofR: 7.4, roofH: 3.4, fin: true },
  ].forEach((t) => {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, t.h, 8), mats.red);
    core.position.y = t.y; core.rotation.y = Math.PI / 8; core.castShadow = true;
    const win = new THREE.Mesh(new THREE.CylinderGeometry(t.r + 0.08, t.r + 0.08, t.h * 0.56, 8), mats.winGlow);
    win.position.y = t.y; win.rotation.y = Math.PI / 8;
    const balc = new THREE.Mesh(new THREE.CylinderGeometry(t.r + 1.05, t.r + 1.05, 0.72, 8, 1, true), mats.marble);
    balc.material = mats.marble.clone(); balc.material.side = THREE.DoubleSide;
    balc.position.y = t.y - t.h * 0.42; balc.rotation.y = Math.PI / 8;
    const roof = createCurvedOctagonalRoof(t.roofR, t.roofH, mats, t.fin);
    roof.position.y = t.y + t.h * 0.46;
    fxUpper.add(core, win, balc, roof);
  });
  // Solid dark-wood octagonal soffit cones tucked inside fxUpper roof tiers so zero sky leaks from below
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0x4b1d14, roughness: 0.85, side: THREE.DoubleSide });
  for (const [sr, sh, sy] of [[11.4, 2.7, 6.65], [9.2, 2.4, 11.65], [7.2, 2.8, 16.75]]) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 8), soffitMat);
    cap.position.y = sy; cap.rotation.y = Math.PI / 8;
    fx.add(cap);
  }
  fx.add(fxUpper);
  root.add(fx);
  addLantern(-3.4, 21.6, -82.1, 1.15, true, 24);
  addLantern(3.4, 21.6, -82.1, 1.15, false);

  // 2. Carved Imperial Grand Staircases + Enterable 排云殿 (Paiyun Hall) + 排云门牌楼
  const danbiMat = new THREE.MeshStandardMaterial({
    map: textures.danbi, bumpMap: textures.marbleBump, bumpScale: 0.04, color: 0xdfe4ea, roughness: 0.56,
  });
  // Flat marble terrace landing outside 排云殿 rear doorway (z = -58.2..-60.4, top y = 8.42)
  const pyRearLanding = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.8, 2.5), mats.marble);
  pyRearLanding.position.set(0, 7.52, -59.35);
  pyRearLanding.receiveShadow = true;
  root.add(pyRearLanding);

  // True architectural palace stairs: horizontal treads + vertical risers + central 丹陛御路 + continuous marble balustrades
  const stairConfigs = [
    { zTop: -77.2, zBot: -60.4, yTop: 18.2, yBot: 8.4, steps: 36, halfW: 4.5, isUpper: true },
    { zTop: -49.5, zBot: -40.5, yTop: 8.4, yBot: 0.6, steps: 22, halfW: 4.5, isUpper: false },
  ];
  for (const sc of stairConfigs) {
    const run = sc.zBot - sc.zTop;
    const rise = sc.yTop - sc.yBot;
    const stepD = run / sc.steps;
    const stepH = rise / sc.steps;
    const slopeAng = Math.atan2(rise, run);
    const slopeLen = Math.hypot(run, rise);
    const zMid = (sc.zTop + sc.zBot) * 0.5;
    const yMid = (sc.yTop + sc.yBot) * 0.5;
    const fullW = sc.halfW * 2;

    // Solid inclined stone core tucked behind risers so zero dark gaps or sky leaks appear
    const core = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.1, 2.4, slopeLen + 0.45), mats.marble);
    core.position.set(0, yMid - 1.24, zMid);
    core.rotation.x = slopeAng;
    core.receiveShadow = true;
    root.add(core);

    // Genuine horizontal marble treads + crisp vertical stone risers (rotation.x = 0)
    const treadGeo = new THREE.BoxGeometry(fullW, stepH + 0.04, stepD + 0.08);
    const wingDustGeo = new THREE.BoxGeometry(1.05, 0.045, stepD * 0.62);
    for (let i = 0; i < sc.steps; i++) {
      const f = (i + 0.5) / sc.steps;
      const sz = sc.zBot - f * run;
      const topY = sc.yBot + (i + 1) * stepH;
      const tread = new THREE.Mesh(treadGeo, mats.marble);
      tread.position.set(0, topY - stepH * 0.5 - 0.01, sz);
      tread.receiveShadow = true;
      tread.castShadow = i % 2 === 0;
      root.add(tread);
      // Soft natural snow dusting along outer left/right step margins (clear worn center path)
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const dust = new THREE.Mesh(wingDustGeo, mats.snow);
          dust.position.set(side * (sc.halfW - 0.85), topY + 0.015, sz - stepD * 0.14);
          dust.receiveShadow = true;
          root.add(dust);
        }
      }
    }

    // Central carved imperial dragon-cloud stone slab (丹陛御路) proud of step noses + twin framed marble curbs
    const rampW = 1.92;
    const danbiMesh = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.28, slopeLen + 0.28), danbiMat);
    danbiMesh.position.set(0, yMid + 0.14, zMid);
    danbiMesh.rotation.x = slopeAng;
    danbiMesh.receiveShadow = true;
    root.add(danbiMesh);
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, slopeLen + 0.38), mats.marble);
      curb.position.set(side * (rampW * 0.5 + 0.09), yMid + 0.18, zMid);
      curb.rotation.x = slopeAng;
      curb.receiveShadow = true;
      root.add(curb);
    }

    // Solid flanking marble cheek walls, continuous sloped infill panels (栏板) & top handrails
    for (const side of [-1, 1]) {
      const sx = side * (sc.halfW + 0.18);
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.0, slopeLen + 0.65), mats.marble);
      cheek.position.set(sx, yMid - 1.32, zMid);
      cheek.rotation.x = slopeAng;
      cheek.receiveShadow = true;
      cheek.castShadow = true;
      root.add(cheek);
      const railPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, slopeLen + 0.1), mats.marble);
      railPanel.position.set(sx, yMid + 0.52, zMid);
      railPanel.rotation.x = slopeAng;
      railPanel.receiveShadow = true;
      root.add(railPanel);
      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, slopeLen + 0.3), mats.marble);
      handrail.position.set(sx, yMid + 0.90, zMid);
      handrail.rotation.x = slopeAng;
      handrail.receiveShadow = true;
      root.add(handrail);
    }

    // Carved lotus-bud 望柱 posts spaced evenly along the balustrade
    const postCount = sc.isUpper ? 10 : 6;
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const pz = sc.zBot - t * run;
      const py = sc.yBot + t * rise;
      for (const side of [-1, 1]) {
        const sx = side * (sc.halfW + 0.18);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.08, 0.28), mats.marble);
        post.position.set(sx, py + 0.56, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mats.marble);
        cap.position.set(sx, py + 1.15, pz);
        root.add(post, cap);
        balPosts.push({ x: sx, y: py + 0.04, z: pz, scale: 0.94, old: [post, cap] });
      }
    }
    collision.addSegment(-(sc.halfW + 0.2), sc.zTop, -(sc.halfW + 0.2), sc.zBot, 0.3, -1, 26);
    collision.addSegment(sc.halfW + 0.2, sc.zTop, sc.halfW + 0.2, sc.zBot, 0.3, -1, 26);
  }
  const py = new THREE.Group();
  py.position.set(0, 8.4, -54);
  const pyPlinth = new THREE.Mesh(new THREE.BoxGeometry(15.4, 11.4, 9.4), mats.marble);
  pyPlinth.position.y = -5.7; pyPlinth.receiveShadow = true;
  const pyFloor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.12, 8.6), mats.palaceFloor);
  pyFloor.position.y = 0.04; pyFloor.receiveShadow = true;
  const pyThrone = createRichDragonThrone(mats);
  py.add(pyPlinth, pyFloor, pyThrone);
  collision.addBox(-1.85, 1.85, -55.2, -52.8, 8.4, 14);

  for (const sz of [-4.2, 4.2]) {
    for (const sx of [-4.8, 4.8]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.6, 0.36), mats.red);
      wing.position.set(sx, 2.3, sz); wing.castShadow = true;
      const wWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.42), mats.winGlow);
      wWin.position.set(sx, 2.3, sz);
      py.add(wing, wWin);
      collision.addBox(sx - 2.6, sx + 2.6, -54 + sz - 0.3, -54 + sz + 0.3, 8.4, 14);
    }
    const doors = createOpenDoors(4.4, 3.8, mats);
    doors.position.set(0, 0, sz);
    if (sz < 0) doors.rotation.y = Math.PI;
    py.add(doors);
  }
  for (const sx of [-7.4, 7.4]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.6, 8.4), mats.red);
    side.position.set(sx, 2.3, 0);
    py.add(side);
    collision.addBox(sx - 0.3, sx + 0.3, -58.3, -49.7, 8.4, 14);
  }
  const pyPlaque = createPlaque('排云殿', 2.9);
  pyPlaque.position.set(0, 4.25, 4.45);
  const pyFrieze = createPaintedFrieze(15.6, 9.0, mats); pyFrieze.position.y = 4.65;
  const pyCeiling = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.2, 8.4), mats.wood); pyCeiling.position.y = 4.52;
  const pyRoof = createCurvedXieshanRoof(18.6, 12.2, 3.6, mats); pyRoof.position.y = 4.75;
  py.add(pyPlaque, pyFrieze, pyCeiling, pyRoof);
  root.add(py);
  addLantern(-4.2, 11.8, -49.4, 0.95, true, 20);
  addLantern(4.2, 11.8, -49.4, 0.95, false);

  const gate = new THREE.Group();
  gate.position.set(0, 0.6, -40.5);
  for (const gx of [-5.8, -2.5, 2.5, 5.8]) {
    const h = Math.abs(gx) < 3 ? 6.2 : 4.8;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.55, 10), mats.marble);
    drum.position.set(gx, 0.25, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 8), mats.red);
    col.position.set(gx, h * 0.5, 0);
    gate.add(drum, col);
    collision.addCircle(gx, -40.5, 0.44, 0.6, 7);
  }
  const midLint = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.48, 0.48), mats.suPaint);
  midLint.position.set(0, 5.75, 0);
  const gatePlaque = createPlaque('排云门', 2.6);
  gatePlaque.position.set(0, 5.45, 0.36);
  const midRoof = createCurvedXieshanRoof(6.2, 2.8, 1.4, mats); midRoof.position.y = 6.0;
  gate.add(midLint, gatePlaque, midRoof);
  for (const sx of [-4.15, 4.15]) {
    const sideLint = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.42, 0.44), mats.suPaint);
    sideLint.position.set(sx, 4.45, 0);
    const sideRoof = createCurvedXieshanRoof(3.9, 2.3, 1.1, mats);
    sideRoof.position.set(sx, 4.7, 0);
    gate.add(sideLint, sideRoof);
    addLantern(sx, 3.85, -40.5, 0.78, false);
  }
  root.add(gate);

  // 3. 十七孔桥 (Extruded 17-Arch Stone Bridge + Parapet Colliders)
  const b17Group = new THREE.Group();
  b17Group.position.set(18, 0, 18);
  const b17Len = Math.hypot(92 - 18, 14 - 18);
  const b17Ang = Math.atan2(14 - 18, 92 - 18);
  b17Group.rotation.y = -b17Ang;
  const deckAt = (x) => 0.25 + 5.15 * Math.sin((x / b17Len) * Math.PI);

  // Open-bottom CCW silhouette so ExtrudeGeometry emits outward/downward normals inside every arch vault
  const spanW = b17Len / 17;
  const wallShape = new THREE.Shape();
  wallShape.moveTo(0, -0.45);
  const archMeta = [];
  for (let i = 0; i < 17; i++) {
    const cx = (i + 0.5) * spanW;
    const maxTop = deckAt(cx) - 0.45;
    const r = Math.min(spanW * 0.37, Math.max(0.42, maxTop * 0.65));
    const springY = Math.max(-0.15, maxTop - r);
    wallShape.lineTo(cx - r, -0.45);
    wallShape.lineTo(cx - r, springY);
    wallShape.absarc(cx, springY, r, Math.PI, 0, true);
    wallShape.lineTo(cx + r, -0.45);
    archMeta.push({ cx, r, springY });
  }
  wallShape.lineTo(b17Len, -0.45);
  for (let i = 68; i >= 0; i--) { const x = (i / 68) * b17Len; wallShape.lineTo(x, deckAt(x) - 0.12); }
  wallShape.closePath();

  const bridgeFacade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(wallShape, { depth: 5.8, bevelEnabled: false, curveSegments: 16 }), mats.marble,
  );
  bridgeFacade.position.z = -2.9; bridgeFacade.castShadow = true; bridgeFacade.receiveShadow = true;
  b17Group.add(bridgeFacade);

  // Carved arch ring voussoir trim on both facades + pier cutwater plinths at water level
  for (const { cx, r, springY } of archMeta) {
    const trimGeo = new THREE.TorusGeometry(r + 0.04, 0.08, 6, 18, Math.PI);
    for (const tz of [-2.91, 2.91]) {
      const trim = new THREE.Mesh(trimGeo, mats.marble);
      trim.position.set(cx, springY, tz);
      b17Group.add(trim);
    }
  }
  const pierGeo = new THREE.BoxGeometry(0.95, 0.72, 6.28);
  for (let i = 1; i < 17; i++) {
    const pier = new THREE.Mesh(pierGeo, mats.marble);
    pier.position.set(i * spanW, -0.05, 0);
    pier.receiveShadow = true;
    b17Group.add(pier);
  }

  // Continuous curved deck & snow carpet ribbons (zero dark seam lines between arches)
  const makeBridgeRibbon = (yBotOff, yTopOff, depth, zOff, mat) => {
    const s = new THREE.Shape();
    s.moveTo(0, deckAt(0) + yBotOff);
    for (let k = 1; k <= 68; k++) { const x = (k / 68) * b17Len; s.lineTo(x, deckAt(x) + yBotOff); }
    for (let k = 68; k >= 0; k--) { const x = (k / 68) * b17Len; s.lineTo(x, deckAt(x) + yTopOff); }
    s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat);
    m.position.z = zOff; m.receiveShadow = true;
    return m;
  };
  b17Group.add(
    makeBridgeRibbon(-0.18, 0.02, 6.1, -3.05, mats.marble),
    makeBridgeRibbon(0.01, 0.13, 4.9, -2.45, mats.snow),
  );
  const cosA = Math.cos(b17Ang), sinA = Math.sin(b17Ang);
  const nx = -sinA, nz = cosA;
  for (let i = 0; i <= 17; i++) {
    const xL = i * spanW, yL = deckAt(xL);
    const px = 18 + xL * cosA, pz = 18 + xL * sinA;
    if (i >= 3 && i <= 14) {
      collision.addSegment(px - nx * 2.75, pz - nz * 2.75, px + nx * 2.75, pz + nz * 2.75, 0.5, -0.5, yL - 0.85);
    }

    if (i < 17) {
      const nxL = (i + 1) * spanW, nY = deckAt(nxL);
      const qx = 18 + nxL * cosA, qz = 18 + nxL * sinA;
      const isOuter = i <= 2 || i >= 14;
      const minParY = isOuter ? -0.5 : Math.min(yL, nY) + 0.15;
      const maxParY = Math.max(yL, nY) + 2.4;
      collision.addSegment(px + nx * 2.85, pz + nz * 2.85, qx + nx * 2.85, qz + nz * 2.85, 0.25, minParY, maxParY);
      collision.addSegment(px - nx * 2.85, pz - nz * 2.85, qx - nx * 2.85, qz - nz * 2.85, 0.25, minParY, maxParY);
    }
    for (const rz of [-2.85, 2.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), mats.marble);
      post.position.set(xL, yL + 0.52, rz);
      const lion = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), mats.marble);
      lion.position.set(xL, yL + 1.12, rz);
      b17Group.add(post, lion);
      const wx = 18 + xL * cosA - rz * sinA;
      const wz = 18 + xL * sinA + rz * cosA;
      balPosts.push({ x: wx, y: yL, z: wz, scale: 0.92, old: [post, lion] });
      if (i < 17) {
        const nY = deckAt((i + 1) * spanW);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.14, 0.14), mats.marble);
        rail.position.set(xL + spanW * 0.5, (yL + nY) * 0.5 + 0.72, rz);
        rail.rotation.z = Math.atan2(nY - yL, spanW);
        b17Group.add(rail);
      }
    }
  }
  root.add(b17Group);
  addLantern(18, 2.4, 18, 0.95, true, 20);
  addLantern(55, 7.0, 16, 1.08, true, 24);
  addLantern(92, 2.6, 14, 0.95, true, 20);

  // 4. Enterable 南湖岛龙王庙 (open west entrance facing bridge)
  const nhY = getGroundHeight(108, 12);
  const nanhu = new THREE.Group();
  nanhu.position.set(108, nhY, 12);
  const nhBase = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.0, 2.4, 8), mats.marble);
  nhBase.position.y = -1.15;
  const nhFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.12, 8), mats.palaceFloor);
  nhFloor.position.y = 0.04; nhFloor.rotation.y = Math.PI / 8;
  const nhAltar = createRichShrineAltar(mats, candles);
  nhAltar.rotation.y = -Math.PI / 2;
  nhAltar.scale.set(0.74, 0.74, 0.74);
  const dragonShrine = nhAltar; // Keep separate from fxAltar (Buddha) so 龙王庙 displays Dragon King!
  nanhu.add(nhBase, nhFloor, nhAltar);
  collision.addCircle(108, 12, 1.6, nhY, nhY + 5);

  const nhVerts = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    return [Math.sin(a) * 4.1, Math.cos(a) * 4.1];
  });
  for (let k = 0; k < 8; k++) {
    const [vx, vz] = nhVerts[k], [nxv, nzv] = nhVerts[(k + 1) % 8];
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.8, 8), mats.red);
    col.position.set(vx, 1.9, vz); nanhu.add(col);
    if (k !== 5) { // bay 5 faces West (-X) toward Seventeen-Arch Bridge
      const len = Math.hypot(nxv - vx, nzv - vz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.84, len + 0.06), mats.red);
      wall.position.set((vx + nxv) * 0.5, 1.92, (vz + nzv) * 0.5);
      wall.rotation.y = Math.atan2(nxv - vx, nzv - vz);
      nanhu.add(wall);
      collision.addSegment(108 + vx, 12 + vz, 108 + nxv, 12 + nzv, 0.28, nhY, nhY + 5);
    }
  }
  const nhDoors = createOpenDoors(2.5, 2.8, mats);
  nhDoors.position.set(-3.78, 0, 0); nhDoors.rotation.y = -Math.PI / 2;
  const nhPlaque = createPlaque('龙王庙', 2.0);
  nhPlaque.position.set(-4.05, 3.3, 0); nhPlaque.rotation.y = -Math.PI / 2;
  const nhCeiling = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.95, 0.16, 8), mats.wood);
  nhCeiling.position.y = 3.74; nhCeiling.rotation.y = Math.PI / 8;
  // Flush recessed crimson-and-gold octagonal coffer molding (no floating flat beige disc)
  const nhCofferRim = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.55, 8), mats.red);
  nhCofferRim.rotation.x = Math.PI / 2; nhCofferRim.rotation.z = Math.PI / 8; nhCofferRim.position.y = 3.655;
  const nhCofferInner = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 6, 8), mats.goldMetal);
  nhCofferInner.rotation.x = Math.PI / 2; nhCofferInner.rotation.z = Math.PI / 8; nhCofferInner.position.y = 3.65;
  const nhRoof = createCurvedOctagonalRoof(6.6, 2.8, mats, true);
  nhRoof.position.y = 3.8;
  octRoofs.push({ target: nhRoof, parent: nanhu, r: 6.6, y: 3.8 });
  nanhu.add(nhDoors, nhPlaque, nhCeiling, nhCofferRim, nhCofferInner, nhRoof);
  root.add(nanhu);
  addLantern(103.7, nhY + 2.85, 10.35, 0.78, false);
  addLantern(103.7, nhY + 2.85, 13.65, 0.78, false);

  // 5. 玉带桥 (Extruded Camelback Arch + Parapet Colliders)
  const jade = new THREE.Group();
  jade.position.set(-54, 0, 14);
  // Open-bottom CCW silhouette so ExtrudeGeometry emits outward/downward normals inside the camelback arch
  const jShape = new THREE.Shape();
  jShape.moveTo(0, -0.4);
  jShape.lineTo(3.8, -0.4);
  jShape.lineTo(3.8, 0.4);
  jShape.absarc(8, 0.4, 4.2, Math.PI, 0, true);
  jShape.lineTo(12.2, -0.4);
  jShape.lineTo(16, -0.4);
  for (let i = 24; i >= 0; i--) { const u = i / 24; jShape.lineTo(u * 16, 0.25 + 4.65 * Math.sin(u * Math.PI) - 0.12); }
  jShape.closePath();
  const jWall = new THREE.Mesh(new THREE.ExtrudeGeometry(jShape, { depth: 4.5, bevelEnabled: false, curveSegments: 24 }), mats.marble);
  jWall.position.z = -2.25; jWall.castShadow = true; jWall.receiveShadow = true;
  jade.add(jWall);
  const jTrimGeo = new THREE.TorusGeometry(4.24, 0.09, 6, 28, Math.PI);
  for (const tz of [-2.26, 2.26]) {
    const jTrim = new THREE.Mesh(jTrimGeo, mats.marble);
    jTrim.position.set(8, 0.4, tz);
    jade.add(jTrim);
  }
  for (let i = 0; i < 16; i++) {
    const u0 = i / 16, u1 = (i + 1) / 16;
    const y0 = 0.25 + 4.65 * Math.sin(u0 * Math.PI), y1 = 0.25 + 4.65 * Math.sin(u1 * Math.PI);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 4.7), mats.marble);
    step.position.set((u0 + u1) * 8, (y0 + y1) * 0.5 + 0.04, 0); step.rotation.z = Math.atan2(y1 - y0, 1);
    jade.add(step);
    const x0 = -54 + i, x1 = x0 + 1;
    const minJ = (i < 4 || i >= 12) ? -0.5 : Math.min(y0, y1) + 0.15;
    collision.addSegment(x0, 11.75, x1, 11.75, 0.24, minJ, Math.max(y0, y1) + 2.4);
    collision.addSegment(x0, 16.25, x1, 16.25, 0.24, minJ, Math.max(y0, y1) + 2.4);
    for (const rz of [-2.2, 2.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.2), mats.marble);
      p.position.set(u0 * 16, y0 + 0.45, rz); jade.add(p);
      balPosts.push({ x: -54 + u0 * 16, y: y0, z: 14 + rz, scale: 0.84, old: [p] });
    }
  }
  root.add(jade);
  addLantern(-46, 6.2, 14, 0.9, true, 18);

  // 6. 长廊 (Long Corridor with Pillar Colliders) & 八角临湖亭
  const corridorY = 0.6;
  for (const seg of [[-72, -10], [10, 72]]) {
    const len = seg[1] - seg[0], cx = (seg[0] + seg[1]) * 0.5;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 4.6), mats.marble);
    floor.position.set(cx, corridorY - 0.1, -38); floor.receiveShadow = true;
    const frieze = createPaintedFrieze(len, 4.2, mats); frieze.position.set(cx, corridorY + 3.45, -38);
    const roof = createCurvedXieshanRoof(len + 1.4, 5.4, 1.55, mats); roof.position.set(cx, corridorY + 3.65, -38);
    root.add(floor, frieze, roof);

    for (let px = seg[0]; px <= seg[1]; px += 4) {
      for (const pz of [-39.9, -36.1]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 3.4, 8), mats.red);
        pillar.position.set(px, corridorY + 1.7, pz); pillar.castShadow = true;
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.22, 8), mats.marble);
        plinth.position.set(px, corridorY + 0.11, pz);
        root.add(pillar, plinth);
        collision.addCircle(px, pz, 0.28, corridorY, corridorY + 4);
      }
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 3.85), mats.suPaint);
      crossBeam.position.set(px, corridorY + 3.22, -38);
      root.add(crossBeam);
      if (px % 12 === 0) addLantern(px, corridorY + 2.85, -38, 0.72, Math.abs(px) === 24, 16);
    }
  }
  for (const tx of [-42, 42]) {
    const pav = new THREE.Group(); pav.position.set(tx, corridorY, -38);
    const pavBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.35, 8), mats.marble); pavBase.position.y = 0.15;
    pav.add(pavBase);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const px = Math.cos(a) * 3.1, pz = Math.sin(a) * 3.1;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 3.85, 8), mats.red);
      p.position.set(px, 2.0, pz); pav.add(p);
      collision.addCircle(tx + px, -38 + pz, 0.28, corridorY, corridorY + 4);
    }
    const pf = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.45, 8), mats.suPaint); pf.position.y = 3.9;
    const pRoof = createCurvedOctagonalRoof(5.3, 2.3, mats, true); pRoof.position.y = 4.1;
    octRoofs.push({ target: pRoof, parent: pav, r: 5.3, y: 4.1 });
    pav.add(pf, pRoof);
    root.add(pav);
  }

  // 7. 红墙御堤 (South Imperial Terrace + Colliders)
  for (const wx of [-18, 18]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 1.1), mats.red);
    wall.position.set(wx, 1.1 + 2.1, 64); wall.castShadow = true; wall.receiveShadow = true;
    const coping = createCurvedXieshanRoof(16.8, 1.9, 0.65, mats);
    coping.position.set(wx, 1.1 + 4.2, 64);
    root.add(wall, coping);
    collision.addBox(wx - 8.1, wx + 8.1, 63.3, 64.7, 1.0, 6.0);
    addLantern(wx + (wx < 0 ? 7.6 : -7.6), 4.7, 62.9, 0.95, true, 18);
    // Smooth wind-piled snowdrifts along red wall base (extending softly to corners)
    for (const [k, sx, sy] of [[-6.8, 1.85, 0.24], [-3.8, 2.3, 0.34], [0, 2.4, 0.32], [3.8, 2.3, 0.35], [6.8, 1.85, 0.24]]) {
      const bank = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 14), mats.snow);
      bank.scale.set(sx, sy, 0.80);
      bank.position.set(wx + k, 1.07, 63.02 + (Math.abs(k) === 3.8 ? -0.08 : 0.04));
      bank.receiveShadow = true;
      root.add(bank);
    }
  }
  const censers = [];
  for (const cx of [-7.5, 7.5]) {
    const censer = createBronzeCenser(mats); censer.position.set(cx, 1.1, 56.2); root.add(censer);
    censers.push(censer);
    collision.addCircle(cx, 56.2, 0.95, 1.0, 4.0);
  }
  for (const rx of [-13.5, 13.5]) {
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(21, 0.16, 0.24), mats.marble);
    railBar.position.set(rx, 1.85, 53.2); root.add(railBar);
  }
  collision.addBox(-24.2, -2.9, 52.85, 53.55, -1.0, 5.0);
  collision.addBox(2.9, 24.2, 52.85, 53.55, -1.0, 5.0);
  collision.addCircle(-3.2, 53.2, 0.45, -1.0, 5.0);
  collision.addCircle(3.2, 53.2, 0.45, -1.0, 5.0);
  for (let rx = -24; rx <= 24; rx += 3) {
    if (Math.abs(rx) < 3) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), mats.marble); post.position.set(rx, 1.6, 53.2);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), mats.marble); ball.position.set(rx, 2.18, 53.2);
    root.add(post, ball);
    balPosts.push({ x: rx, y: 1.08, z: 53.2, scale: 0.96, old: [post, ball] });
  }
  for (const lx of [-3.0, 3.0]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.35, 8), mats.bronze);
    pole.position.set(lx, 2.75, 53.2);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.42), mats.bronze);
    arm.position.set(lx, 3.40, 53.04);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.goldMetal);
    cap.position.set(lx, 3.44, 53.2);
    root.add(pole, arm, cap);
    addLantern(lx, 2.98, 52.88, 0.80, true, 16);
  }

  // Guardian stone lions flanking 排云门 & 红墙御堤 entrance
  const lions = [];
  for (const [lx, ly, lz, rot] of [[-4.1, 0.6, -38.8, 0], [4.1, 0.6, -38.8, 0], [-4.8, 1.1, 54.6, Math.PI], [4.8, 1.1, 54.6, Math.PI]]) {
    const lion = createGuardianLion(mats);
    lion.position.set(lx, ly, lz); lion.rotation.y = rot;
    root.add(lion);
    lions.push(lion);
    collision.addCircle(lx, lz, 0.72, ly - 0.5, ly + 3.0);
  }

  // Iconic 镇水铜牛 (Bronze Ox) & dressed stone quay apron grounding bridge17 west end
  const oxQuay = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.72, 11.4), mats.marble);
  oxQuay.position.set(15.2, -0.02, 20.6); oxQuay.receiveShadow = true;
  root.add(oxQuay);
  const ox = createBronzeOx(mats);
  ox.position.set(14.5, 0.34, 22.8); ox.rotation.y = Math.PI * 0.88;
  root.add(ox);
  const oxPlqC = document.createElement('canvas'); oxPlqC.width = 512; oxPlqC.height = 128;
  const octx = oxPlqC.getContext('2d');
  octx.fillStyle = '#332615'; octx.fillRect(0, 0, 512, 128);
  octx.strokeStyle = '#d4ad4a'; octx.lineWidth = 6; octx.strokeRect(8, 8, 496, 112);
  octx.fillStyle = '#ecc55d'; octx.font = 'bold 58px serif'; octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.fillText('镇 水 铜 牛', 256, 66);
  const oxPlqTex = new THREE.CanvasTexture(oxPlqC); oxPlqTex.colorSpace = THREE.SRGBColorSpace;
  const oxPlqMat = new THREE.MeshStandardMaterial({ map: oxPlqTex, roughness: 0.36, metalness: 0.65 });
  for (const [pz, ry] of [[1.045, 0], [-1.045, Math.PI]]) {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 0.40), oxPlqMat);
    pm.position.set(0, 0.56, pz); pm.rotation.y = ry; ox.add(pm);
  }
  collision.addCircle(14.5, 22.8, 1.9, -0.5, 4.0);

  // Dressed stone lake quay walls (湖岸石驳岸)
  const quayMat = new THREE.MeshStandardMaterial({ color: 0x7b8594, roughness: 0.84 });
  const southQuay = new THREE.Mesh(new THREE.BoxGeometry(52, 1.25, 0.9), quayMat);
  southQuay.position.set(0, 0.26, 51.6); southQuay.receiveShadow = true;
  const northQuay = new THREE.Mesh(new THREE.BoxGeometry(152, 0.95, 0.8), quayMat);
  northQuay.position.set(0, 0.12, -35.2); northQuay.receiveShadow = true;
  root.add(southQuay, northQuay);

  // 长廊 wooden lakeside benches (美人靠 — warm lacquered rosewood so visible in shade)
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x7c2c1d, roughness: 0.62 });
  for (const bx of [-60, -52, -32, -24, 24, 32, 52, 60]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 0.55), benchMat);
    bench.position.set(bx, corridorY + 0.22, -36.55);
    root.add(bench);
  }

  // Iconic 清晏舫 (Marble Boat / 石舫) moored in the western cove
  const boat = new THREE.Group();
  boat.position.set(-66, 0, -24);
  boat.rotation.y = 0.22;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.45, 4.9), mats.marble);
  hull.position.y = 0.72; hull.castShadow = true; hull.receiveShadow = true;
  const bowShape = new THREE.Shape();
  bowShape.moveTo(0, -2.45);
  bowShape.quadraticCurveTo(2.4, -2.2, 3.4, 0);
  bowShape.quadraticCurveTo(2.4, 2.2, 0, 2.45);
  bowShape.closePath();
  const bowGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 1.45, bevelEnabled: false, curveSegments: 10 });
  bowGeo.rotateX(Math.PI / 2);
  const bow = new THREE.Mesh(bowGeo, mats.marble);
  bow.position.set(6.75, 1.45, 0);
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.7, 3.9), mats.marble);
  deck1.position.set(-0.4, 2.75, 0);
  const win1 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.65, 4.02), mats.winGlow);
  win1.position.set(-0.4, 2.8, 0);
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.1, 3.2), mats.red);
  deck2.position.set(-0.8, 5.1, 0);
  const win2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 3.32), mats.winGlow);
  win2.position.set(-0.8, 5.1, 0);
  const bRoof = createCurvedXieshanRoof(9.4, 4.6, 1.85, mats);
  bRoof.position.set(-0.8, 6.1, 0);
  const bPlaque = createPlaque('清晏舫', 2.4);
  bPlaque.position.set(-0.4, 4.22, 2.34);
  boat.add(hull, bow, deck1, win1, deck2, win2, bRoof, bPlaque);
  for (const wz of [-2.55, 2.55]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.36, 14), mats.marble);
    wheel.rotation.x = Math.PI / 2; wheel.position.set(-1.0, 0.92, wz);
    boat.add(wheel);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 9.5), mats.marble);
  plank.position.set(-64.5, 0.35, -31.5); plank.rotation.y = 0.2;
  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-3.6, 3.6]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.3, 8), mats.wood);
      piling.position.set(lx, -0.62, lz);
      plank.add(piling);
    }
  }
  const boatBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.9), mats.wood);
  boatBracket.position.set(-60.2, 3.58, -22.0);
  root.add(boat, plank, boatBracket);
  collision.addBox(-72.8, -59.2, -26.8, -21.2, -0.5, 8.0);
  addLantern(-60.2, 3.15, -21.55, 0.72, true, 16);

  // 8. Smooth Hills, Alpha-Frond Pines, Willows & Taihu Rocks
  const foliageInfo = buildFoliage(root, textures, mats, collision) || {};
  const barkMats = foliageInfo.barkMats || [];

  scene.add(root);
  return {
    root, mats, barkMats, censers, fxUpper, pyRoof, pyThrone, gate, octRoofs, balPosts,
    pagoda: foliageInfo.pagoda,
    boat, ox, lions, shrines, dragonShrine, pineInfo: foliageInfo.pineInfo, rockInfo: foliageInfo.rockInfo,
    plumInfo: foliageInfo.plumInfo, willowInfo: foliageInfo.willowInfo, lotusInfo: foliageInfo.lotusInfo,
    lanterns, lanternLights, candles,
  };
}
