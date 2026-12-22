import * as THREE from 'three';
import { createPlaqueTexture } from './textures.js';

export function createCurvedOctagonalRoof(radius, height, mats, withFinial = true) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector2(radius * (0.04 + 0.96 * Math.pow(t, 0.85)), height * Math.pow(1 - t, 1.55)));
  }
  mats.goldRoof.side = THREE.DoubleSide;
  const roof = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), mats.goldRoof);
  roof.rotation.y = Math.PI / 8;
  roof.castShadow = true; roof.receiveShadow = true;
  const soffitPts = pts.map((p) => new THREE.Vector2(p.x * 0.995, p.y - 0.06));
  const soffit = new THREE.Mesh(new THREE.LatheGeometry(soffitPts, 8), mats.wood);
  soffit.rotation.y = Math.PI / 8;
  const snowPts = pts.map((p, i) => new THREE.Vector2(p.x * (i === 8 ? 0.96 : 0.99), p.y + 0.12));
  const snow = new THREE.Mesh(new THREE.LatheGeometry(snowPts, 8), mats.snow);
  snow.rotation.y = Math.PI / 8; snow.receiveShadow = true;
  g.add(roof, soffit, snow);

  const ridgeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, height + 0.14, radius * 0.05),
    new THREE.Vector3(0, height * 0.36 + 0.14, radius * 0.5),
    new THREE.Vector3(0, 0.22, radius * 1.01),
  );
  const ridgeGeo = new THREE.TubeGeometry(ridgeCurve, 10, 0.08, 5, false);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    const rib = new THREE.Mesh(ridgeGeo, mats.goldMetal);
    rib.rotation.y = a;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 5), mats.goldMetal);
    tip.position.set(Math.sin(a) * radius * 1.01, 0.36, Math.cos(a) * radius * 1.01);
    tip.rotation.order = 'YXZ';
    tip.rotation.y = a;
    tip.rotation.x = -0.35;
    g.add(rib, tip);
  }
  if (withFinial) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.45, 8), mats.goldMetal);
    base.position.y = height + 0.2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 8), mats.goldMetal);
    spire.position.y = height + 1.3;
    g.add(base, spire);
  }
  return g;
}

export function createCurvedXieshanRoof(width, depth, height, mats) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const hd = depth * 0.5;
  shape.moveTo(-hd, 0.22);
  shape.quadraticCurveTo(-hd * 0.45, height * 0.22, 0, height);
  shape.quadraticCurveTo(hd * 0.45, height * 0.22, hd, 0.22);
  shape.lineTo(hd * 0.92, -0.05);
  shape.quadraticCurveTo(0, height * 0.35, -hd * 0.92, -0.05);
  shape.closePath();

  const ext = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 8 });
  ext.rotateY(Math.PI / 2);
  ext.translate(-width * 0.5, 0, 0);
  const roof = new THREE.Mesh(ext, mats.goldRoof);
  roof.castShadow = true; roof.receiveShadow = true;
  const snow = new THREE.Mesh(ext, mats.snow);
  snow.scale.set(0.98, 1.0, 0.96); snow.position.y = 0.14; snow.receiveShadow = true;
  g.add(roof, snow);

  const rafterCount = Math.max(6, Math.floor(width / 1.4));
  for (let i = 0; i <= rafterCount; i++) {
    const rx = -width * 0.48 + (i / rafterCount) * width * 0.96;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, depth * 0.95), mats.wood);
    rafter.position.set(rx, 0.02, 0);
    g.add(rafter);
  }

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.90, 0.24, 0.24), mats.goldMetal);
  ridge.position.y = height + 0.14;
  g.add(ridge);
  for (const sx of [-width * 0.44, width * 0.44]) {
    const chiwen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.22), mats.goldMetal);
    chiwen.position.set(sx, height + 0.34, 0);
    g.add(chiwen);
  }
  return g;
}

export function createPaintedFrieze(width, depth, mats) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.48, depth), mats.suPaint));
  const count = Math.max(4, Math.floor(width / 1.5));
  for (let i = 0; i <= count; i++) {
    const x = -width * 0.46 + (i / count) * width * 0.92;
    for (const sz of [-depth * 0.48, depth * 0.48]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.32), mats.goldMetal);
      b.position.set(x, 0.18, sz);
      g.add(b);
    }
  }
  return g;
}

export function createOpenDoors(width, height, mats) {
  const g = new THREE.Group();
  const leafW = width * 0.48;
  const leafGeo = new THREE.BoxGeometry(leafW, height, 0.12);
  leafGeo.translate(leafW * 0.5, height * 0.5, 0);
  const left = new THREE.Mesh(leafGeo, mats.doorPanel);
  left.position.set(-width * 0.5, 0, 0);
  left.rotation.y = 1.95; // swung open inward
  const rightGeo = new THREE.BoxGeometry(leafW, height, 0.12);
  rightGeo.translate(-leafW * 0.5, height * 0.5, 0);
  const right = new THREE.Mesh(rightGeo, mats.doorPanel);
  right.position.set(width * 0.5, 0, 0);
  right.rotation.y = -1.95;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.36, 0.42), mats.wood);
  lintel.position.set(0, height + 0.18, 0);
  g.add(left, right, lintel);
  return g;
}

export function createPlaque(text, width = 2.8) {
  const mat = new THREE.MeshStandardMaterial({ map: createPlaqueTexture(text), roughness: 0.45 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, width * 0.32, 0.12), mat);
  return mesh;
}

export function createShrineAltar(mats) {
  const g = new THREE.Group();
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.95, 8), mats.marble);
  dais.position.y = 0.48;
  const lotus = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.72, 0.48, 12), mats.goldMetal);
  lotus.position.y = 1.18;
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.85, 10), mats.goldMetal);
  body.position.y = 2.3;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mats.goldMetal);
  head.position.y = 3.35;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 20), mats.goldMetal);
  halo.position.set(0, 3.3, -0.2);
  const light = new THREE.PointLight(0xffaa44, 3.6, 18, 1.4);
  light.position.set(0, 2.8, 1.1);
  g.add(dais, lotus, body, head, halo, light);
  return g;
}

export function createDragonThrone(mats) {
  const g = new THREE.Group();
  const dais = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 2.2), mats.marble);
  dais.position.y = 0.28;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.7, 0.16), mats.goldMetal);
  screen.position.set(0, 1.9, -0.75);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.95), mats.goldMetal);
  seat.position.set(0, 0.98, 0.15);
  const light = new THREE.PointLight(0xffb55c, 3.2, 18, 1.4);
  light.position.set(0, 3.0, 0.8);
  g.add(dais, screen, seat, light);
  return g;
}

export function createPalaceLantern(mats, glowTex, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * scale, 0.19 * scale, 0.46 * scale, 6), mats.lanternBody);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 0.16 * scale, 6), mats.goldMetal);
  cap.position.y = 0.28 * scale;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.13 * scale, 0.1 * scale, 6), mats.goldMetal);
  base.position.y = -0.26 * scale;
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.05 * scale, 0.32 * scale, 5), mats.red);
  tassel.position.y = -0.45 * scale;
  g.add(body, cap, base, tassel);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffb35c, transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  halo.scale.set(2.8 * scale, 2.8 * scale, 1);
  g.add(halo);
  return { group: g, halo, baseScale: 2.8 * scale };
}

export function createBronzeCenser(mats) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.65, 8), mats.marble);
  ped.position.y = 0.32;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), mats.bronze);
  bowl.scale.set(1, 0.75, 1); bowl.position.y = 1.18;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 8, 14), mats.bronze);
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.48;
  g.add(ped, bowl, rim);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6), mats.bronze);
    leg.position.set(Math.cos(a) * 0.36, 0.85, Math.sin(a) * 0.36);
    g.add(leg);
  }
  return g;
}
