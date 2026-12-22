import * as THREE from 'three';
import { getGroundHeight } from './terrain.js';

export function buildFoliage(root, textures, mats, collision) {
  // 1. Feathery Alpha-Frond Ancient Pines (古油松) via InstancedMesh
  const trees = [];
  for (let i = 0; i < 110; i++) {
    const rx = ((i * 73.1) % 162) - 81;
    const rz = -44 - ((i * 37.7) % 41);
    if (Math.abs(rx) < 16) continue;
    trees.push([rx, getGroundHeight(rx, rz), rz, 0.9 + (i % 5) * 0.16, (i % 7) - 3]);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 10.6 + (i % 3) * 3.0;
    const tx = 108 + Math.cos(a) * r, tz = 12 + Math.sin(a) * r;
    if (tx < 103.5 && Math.abs(tz - 12) < 6.8) continue; // Keep West temple entrance & bridge approach clear!
    if (tx > 97 || Math.abs(tz - 12) > 5.8) trees.push([tx, getGroundHeight(tx, tz), tz, 0.92, i % 4]);
  }
  for (let i = 0; i < 18; i++) {
    const tx = -86 - (i % 4) * 5, tz = -24 + i * 3.9;
    trees.push([tx, getGroundHeight(tx, tz), tz, 1.02, i % 5]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.15, 0.3, 3.6, 7);
  // Snow-laden conifer: 3 stacked ruffled cones (green) each capped with a snow cone
  const coneGeo = new THREE.ConeGeometry(1, 1, 9, 1);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.85, flatShading: true });
  const tiers = [[2.3, 2.5, 1.9], [1.8, 2.2, 3.3], [1.25, 1.9, 4.6]]; // radius, height, y
  const barkMat = new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.94 });
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, trees.length);
  const greens = new THREE.InstancedMesh(coneGeo, needleMat, trees.length * 3);
  const caps = new THREE.InstancedMesh(coneGeo, capMat, trees.length * 3);
  trunks.castShadow = greens.castShadow = true;
  const dummy = new THREE.Object3D();

  const palette = [0x2f5d44, 0x264f3b, 0x3a6b4c, 0x2b5a50].map((c) => new THREE.Color(c));
  trees.forEach(([x, y, z, s, lean], idx) => {
    collision.addCircle(x, z, 0.45 * s, y, y + 4);
    dummy.position.set(x, y + 1.6 * s, z);
    dummy.rotation.set(lean * 0.04, idx * 0.8, -lean * 0.05);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    tiers.forEach(([r, h, oy], t) => {
      const m = idx * 3 + t;
      dummy.rotation.set(0, idx * 1.3 + t, 0);
      dummy.position.set(x, y + oy * s, z);
      dummy.scale.set(r * s, h * s, r * s);
      dummy.updateMatrix(); greens.setMatrixAt(m, dummy.matrix); greens.setColorAt(m, palette[(idx + t) % 4]);
      dummy.position.set(x, y + (oy + h * 0.2) * s, z);
      dummy.scale.set(r * 0.66 * s, h * 0.66 * s, r * 0.66 * s);
      dummy.updateMatrix(); caps.setMatrixAt(m, dummy.matrix);
    });
  });
  root.add(trunks, greens, caps);


  // 红梅映雪: red plum trees (twisted dark trunks + blossom clusters)
  const plumSpots = [];
  for (const px of [-62, -52, -30, -18, 18, 30, 52, 62]) plumSpots.push([px, -33.4]);
  for (const px of [-34, -30, 30, 34, -6.5, 6.5]) plumSpots.push([px, 58 + (Math.abs(px) < 8 ? 3 : 0)]);
  const blossomGeo = new THREE.IcosahedronGeometry(0.065, 1);
  const blossoms = new THREE.InstancedMesh(blossomGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }), plumSpots.length * 26);
  const bark = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x6b5246, roughness: 0.95 });
  const reds = [0x9e1f30, 0xb83448, 0xd46a7d, 0xc79a38].map((c) => new THREE.Color(c));
  let bi = 0;
  const oldPlums = [];
  plumSpots.forEach(([px, pz], k) => {
    const py = getGroundHeight(px, pz);
    collision.addCircle(px, pz, 0.3, py, py + 3);
    const g = new THREE.Group(); g.position.set(px, py, pz); g.rotation.y = k * 1.7;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.8, 6), bark);
    trunk.position.y = 0.9; trunk.rotation.z = 0.12; g.add(trunk);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.57 + k;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.4, 5), bark);
      br.position.set(Math.cos(a) * 0.45, 2.0, Math.sin(a) * 0.45);
      br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); g.add(br);
    }
    root.add(g);
    oldPlums.push({ x: px, y: py, z: pz, rot: k * 1.7, group: g });
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + k, r = 0.3 + ((i * 37) % 10) / 10 * 1.1;
      dummy.position.set(px + Math.cos(a) * r, py + 2.0 + ((i * 53) % 10) / 10 * 1.2, pz + Math.sin(a) * r);
      dummy.rotation.set(i, i * 2, 0); const sc = 0.8 + ((i * 17) % 6) / 6;
      dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
      blossoms.setMatrixAt(bi, dummy.matrix); blossoms.setColorAt(bi, reds[(i + k) % 4]); bi++;
    }
  });
  root.add(blossoms);
  // 2. Graceful Painterly Frosted Weeping Willows (雾凇垂柳)
  const willowMat = new THREE.MeshStandardMaterial({
    map: textures.willowCanopy,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const willowCoords = [[-36, 51], [-28, 52], [28, 52], [38, 50], [-83, -18], [-82, 4], [95, 4], [100, 22]];
  const oldWillows = [];
  for (const [wx, wz] of willowCoords) {
    const wy = getGroundHeight(wx, wz);
    collision.addCircle(wx, wz, 0.45, wy - 0.5, wy + 4.5);
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const lowerT = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 2.2, 7), barkMat);
    lowerT.position.y = 1.05; lowerT.rotation.z = 0.1; lowerT.castShadow = true;
    const upperT = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 1.8, 7), barkMat);
    upperT.position.set(-0.14, 2.8, 0); upperT.rotation.z = 0.04;
    wg.add(lowerT, upperT);

    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + 0.35;
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.35, 5), mats.wood);
      limb.position.set(-0.18 + Math.cos(a) * 0.42, 3.65, Math.sin(a) * 0.42);
      limb.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      wg.add(limb);
    }
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.2), willowMat);
      card.position.set(-0.18, 3.15, 0);
      card.rotation.order = 'YXZ';
      card.rotation.y = a;
      card.rotation.x = (p % 2 === 0 ? 1 : -1) * 0.09;
      wg.add(card);
    }
    root.add(wg);
    oldWillows.push({ x: wx, y: wy, z: wz, group: wg });
  }

  // 3. Snow-capped Taihu Rocks (太湖雪岩) with collision & Frosted Reeds
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6675, roughness: 0.88 });
  const rockGeo = new THREE.IcosahedronGeometry(1.05, 1);
  const rockPos = [[-22, 50], [22, 50], [11.9, 25.0], [-35, 14], [94, 18], [-70, -34], [70, -34]];
  const oldRocks = [];
  for (const [rx, rz] of rockPos) {
    const ry = getGroundHeight(rx, rz);
    collision.addCircle(rx, rz, 1.25, ry - 0.5, ry + 2.5);
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, ry + 0.45, rz); rock.scale.set(1.4, 0.9, 1.1); rock.rotation.set(rx, rz, 0.3);
    const cap = new THREE.Mesh(rockGeo, mats.snow);
    cap.position.set(rx, ry + 0.72, rz); cap.scale.set(1.25, 0.45, 0.98);
    root.add(rock, cap);
    oldRocks.push({ x: rx, y: ry, z: rz, rock, cap });
  }

  // Withered winter lotus pods & frosted shoreline reeds (残荷听雪)
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x8f7e68, roughness: 0.92 });
  const podMat = new THREE.MeshStandardMaterial({ color: 0x4c3f34, roughness: 0.9 });
  const lotusSpots = [[-55, -26], [-14, 47], [14, 47], [96, 22]];
  const lotusOldMeshes = [];
  for (const [lx, lz] of lotusSpots) {
    for (let k = 0; k < 8; k++) {
      const rx = lx + Math.cos(k * 2.1) * (0.6 + (k % 3) * 0.6);
      const rz = lz + Math.sin(k * 2.1) * (0.6 + (k % 3) * 0.6);
      const h = 0.65 + (k % 4) * 0.22;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, h, 4), reedMat);
      stem.position.set(rx, h * 0.5, rz); stem.rotation.z = ((k % 3) - 1) * 0.22;
      root.add(stem);
      lotusOldMeshes.push(stem);
      if (k % 2 === 0) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.09, 6), podMat);
        pod.position.set(rx + Math.sin(stem.rotation.z) * -h * 0.45, h * 0.95, rz);
        root.add(pod);
        lotusOldMeshes.push(pod);
      }
    }
  }

  // 4. Smooth FBM Western Hills Ridge Ring (西山晴雪) + 玉泉山玉峰塔
  const hillGeo = new THREE.CylinderGeometry(238, 248, 62, 128, 12, true);
  const hPos = hillGeo.attributes.position;
  const colors = new Float32Array(hPos.count * 3);
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    const ang = Math.atan2(z, x);
    const tY = (y + 31) / 62; // 0 at base, 1 at crest
    const northWeight = Math.max(0.15, Math.min(1, (-z + 60) / 180));
    const ridge =
      (Math.sin(ang * 3 + 0.6) * 0.45 + Math.cos(ang * 7 - 0.8) * 0.28 + Math.sin(ang * 13) * 0.14 + 1.0) *
      28 * northWeight;
    const ny = tY > 0.05 ? tY * ridge - 3 : -4;
    hPos.setY(i, ny);
    const snowMix = Math.max(0, Math.min(1, tY * 1.15 - 0.15));
    colors[i * 3] = 0.52 + snowMix * 0.42;
    colors[i * 3 + 1] = 0.6 + snowMix * 0.36;
    colors[i * 3 + 2] = 0.72 + snowMix * 0.25;
  }
  hillGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  hillGeo.computeVertexNormals();
  const hillMesh = new THREE.Mesh(
    hillGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.BackSide }),
  );
  root.add(hillMesh);

  const pagoda = new THREE.Group();
  pagoda.position.set(-165, 22, -140);
  for (let t = 0; t < 6; t++) {
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(1.9 - t * 0.2, 2.1 - t * 0.2, 2.2, 8), mats.marble);
    tier.position.y = t * 2.3;
    const eave = new THREE.Mesh(new THREE.ConeGeometry(2.9 - t * 0.28, 1.0, 8), mats.snow);
    eave.position.y = t * 2.3 + 1.3;
    pagoda.add(tier, eave);
  }
  root.add(pagoda);
  return {
    barkMats: [barkMat, bark],
    pineInfo: { trees, oldMeshes: [trunks, greens, caps] },
    rockInfo: oldRocks,
    plumInfo: { items: oldPlums, blossoms },
    willowInfo: oldWillows,
    lotusInfo: { spots: lotusSpots, oldMeshes: lotusOldMeshes },
    pagoda,
  };
}