import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createWinterLakeShader } from './lake-shader.js';
import { buildUnderwaterWorld } from './underwater.js';

export const LANDMARKS = [
  { id: 'terrace', name: '红墙御堤', subtitle: '雪落宫墙映昆明', pos: [0, 1.1, 58], lookAt: [0, 13, -55], radius: 12 },
  { id: 'bridge17', name: '十七孔桥', subtitle: '踏雪长虹卧寒波', pos: [28, 0.0, 35], lookAt: [58, 3.5, 15], radius: 22 },
  { id: 'foxiaoge', name: '佛香阁', subtitle: '万寿琼阁可入观', pos: [0, 18.2, -76.5], lookAt: [0, 21.0, -90], radius: 14 },
  { id: 'corridor', name: '长廊雪檐', subtitle: '丹柱画梁缀宫灯', pos: [-24, 0.6, -38], lookAt: [28, 3, -38], radius: 14 },
  { id: 'jadebridge', name: '玉带桥', subtitle: '白玉飞拱锁寒烟', pos: [-44, 4.7, 15], lookAt: [0, 14, -55], radius: 12 },
  { id: 'marbleboat', name: '清晏舫', subtitle: '石舫泊雪映寒波', pos: [-54, 0.0, -13], lookAt: [-66, 3.8, -24], radius: 15 },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

function bridgeProjection(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  const u = ((x - ax) * vx + (z - az) * vz) / lenSq;
  const px = ax + u * vx, pz = az + u * vz;
  return { u, dist: Math.hypot(x - px, z - pz) };
}

function getSnowDrift(x, z, baseY) {
  if (baseY <= 0.18) return 0;
  if (Math.hypot(x, z + 90) <= 14.5) return 0;
  if (Math.abs(x) <= 10.5 && z >= -78 && z <= -40) return 0;
  if (z >= 52 && Math.abs(x) <= 23.5) return 0;
  if (z <= -33 && z >= -42.5 && Math.abs(x) <= 76) return 0;
  const d1 = Math.sin(x * 0.085 + z * 0.045) * Math.cos(z * 0.095 - x * 0.035);
  const d2 = Math.sin(x * 0.23 - z * 0.19) * Math.cos(x * 0.14 + z * 0.21);
  return d1 * 0.42 + d2 * 0.13;
}

export function getGroundHeight(x, z, currentY = 100) {
  let baseY = 0;
  if (z >= 48) baseY = Math.max(baseY, 1.1 * smooth((z - 48) / 4));
  if (x <= -78) baseY = Math.max(baseY, 1.4 * smooth((-78 - x) / 14));
  if (z <= -32 && z >= -42 && Math.abs(x) <= 78) {
    baseY = Math.max(baseY, 0.6 * smooth((-32 - z) / 3));
  }
  if (z < -41) {
    const t = smooth((-41 - z) / 49);
    const lat = Math.exp(-(x * x) / (58 * 58));
    baseY = Math.max(baseY, 0.6 + 17.6 * t * lat);
  }
  const rIsland = Math.hypot(x - 108, z - 12);
  if (rIsland < 21) {
    baseY = Math.max(baseY, 3.5 * Math.pow(clamp(1 - (rIsland / 21) ** 2, 0, 1), 0.75));
  }
  if (Math.abs(x) <= 8.4 && z >= -60.4 && z <= -49.8) {
    baseY = 8.4;
  }
  if (Math.abs(x) <= 5.2 && z >= -49.5 && z <= -40.5) {
    baseY = Math.max(baseY, 0.6 + 7.8 * clamp((-40.5 - z) / 9.0, 0, 1));
  }
  if (Math.abs(x) <= 5.6 && z >= -77.2 && z <= -60.4) {
    baseY = 8.4 + 9.8 * clamp((-60.4 - z) / 16.8, 0, 1);
  }
  if (Math.hypot(x, z + 90) <= 14.2) baseY = 18.2;
  baseY += getSnowDrift(x, z, baseY);

  let y = baseY;
  const b17 = bridgeProjection(x, z, 18, 18, 92, 14);
  if (b17.u >= -0.03 && b17.u <= 1.03 && b17.dist <= 3.1) {
    const uc = clamp(b17.u, 0, 1);
    const bridgeY = (b17.u < 0 || b17.u > 1 ? 0.25 * smooth(1 - Math.abs(b17.u - uc) / 0.03) : 0.25) + 5.15 * Math.sin(uc * Math.PI);
    if (bridgeY <= currentY + 0.9) y = Math.max(y, bridgeY);
  }
  const bJade = bridgeProjection(x, z, -54, 14, -38, 14);
  if (bJade.u >= -0.06 && bJade.u <= 1.06 && bJade.dist <= 2.4) {
    const uc = clamp(bJade.u, 0, 1);
    const bridgeY = (bJade.u < 0 || bJade.u > 1 ? 0.25 * smooth(1 - Math.abs(bJade.u - uc) / 0.06) : 0.25) + 4.65 * Math.sin(uc * Math.PI);
    if (bridgeY <= currentY + 0.9) y = Math.max(y, bridgeY);
  }
  return y;
}

export function getSurfaceType(x, z, currentY = 100) {
  if (Math.hypot(x, z + 90) <= 7.8) return 'wood';
  if (Math.abs(x) <= 7.2 && z >= -58 && z <= -50) return 'wood';
  if (Math.hypot(x, z + 90) <= 13.5 || (Math.abs(x) <= 5.2 && z >= -77.2 && z <= -40.5)) return 'stone';
  const b17 = bridgeProjection(x, z, 18, 18, 92, 14);
  if (b17.u >= 0 && b17.u <= 1 && b17.dist <= 3.1) {
    const bridgeY = 0.25 + 5.15 * Math.sin(b17.u * Math.PI);
    if (currentY >= bridgeY - 0.85) return 'stone';
  }
  const bJade = bridgeProjection(x, z, -54, 14, -38, 14);
  if (bJade.u >= 0 && bJade.u <= 1 && bJade.dist <= 2.4) {
    const bridgeY = 0.25 + 4.65 * Math.sin(bJade.u * Math.PI);
    if (currentY >= bridgeY - 0.85) return 'stone';
  }
  if (z <= -35 && z >= -41 && Math.abs(x) <= 74 && Math.abs(x) >= 9) return 'wood';
  if (z >= 52 && Math.abs(x) <= 22) return 'stone';
  if (getGroundHeight(x, z, currentY) <= 0.05) return 'ice';
  return 'snow';
}

export function buildTerrain(scene, textures) {
  const group = new THREE.Group();

  const updateUnderwater = buildUnderwaterWorld(group);
  const lake = new Reflector(new THREE.PlaneGeometry(420, 420), {
    clipBias: 0.004,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x88a4be,
    shader: createWinterLakeShader(),
  });
  lake.rotation.x = -Math.PI / 2;
  lake.material.transparent = true;
  lake.material.depthWrite = false;
  lake.renderOrder = 2;
  group.add(lake);

  const geo = new THREE.PlaneGeometry(290, 210, 160, 120);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 12;
    const z = pos.getZ(i) - 10;
    pos.setX(i, x);
    pos.setZ(i, z);
    const isBridge =
      (bridgeProjection(x, z, 18, 18, 92, 14).dist <= 3.4 && x >= 17 && x <= 93) ||
      (bridgeProjection(x, z, -54, 14, -38, 14).dist <= 2.8 && x >= -55 && x <= -37);
    const h = isBridge ? 0 : getGroundHeight(x, z);
    pos.setY(i, h > 0.03 ? h : -0.24);
    const d = clamp((getSnowDrift(x, z, Math.max(0, h)) + 0.5) / 1.0, 0, 1);
    colors[i * 3] = 0.85 + d * 0.15;
    colors[i * 3 + 1] = 0.90 + d * 0.10;
    colors[i * 3 + 2] = 0.96 + d * 0.04;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const snowMat = new THREE.MeshStandardMaterial({
    map: textures.snow,
    bumpMap: textures.snowBump,
    bumpScale: 0.12,
    vertexColors: true,
    color: 0xf4f8ff,
    roughness: 0.88,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(geo, snowMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  scene.add(group);
  return { group, terrainMat: snowMat, lakeUniforms: lake.material.uniforms, updateUnderwater };
}
