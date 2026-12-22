import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const texLoader = new THREE.TextureLoader();
const rgbeLoader = new RGBELoader();
const gltfLoader = new GLTFLoader();
let assetStarted = 0, assetDone = 0;
function assetTick(started) {
  if (started) assetStarted++; else assetDone++;
  window.dispatchEvent(new CustomEvent('asset-progress', { detail: { done: assetDone, total: assetStarted } }));
}

function loadTex(url, isColor, repeat) {
  return new Promise((resolve, reject) => {
    texLoader.load(url, (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
      tex.anisotropy = 4;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      resolve(tex);
    }, undefined, reject);
  });
}

async function loadPbrSet(name, repeat) {
  const base = `./assets/pbr/${name}`;
  const [map, normalMap, roughnessMap] = await Promise.all([
    loadTex(`${base}/diff.jpg`, true, repeat),
    loadTex(`${base}/nor.jpg`, false, repeat),
    loadTex(`${base}/rough.jpg`, false, repeat),
  ]);
  return { map, normalMap, roughnessMap };
}

function applySet(mat, set, { normalScale = 0.7, roughness = 1.0, bumpOff = true } = {}) {
  if (!mat || !set) return;
  mat.map = set.map;
  mat.normalMap = set.normalMap;
  mat.normalScale = new THREE.Vector2(normalScale, normalScale);
  mat.roughnessMap = set.roughnessMap;
  mat.roughness = roughness;
  if (bumpOff) { mat.bumpMap = null; mat.bumpScale = 0; }
  mat.needsUpdate = true;
}

export async function applyPolyHavenPBR({ mats, terrainMat, barkMats = [], onHdri }) {
  const jobs = [
    loadPbrSet('snow', [18, 18]).then((s) => {
      applySet(terrainMat, s, { normalScale: 0.58, roughness: 0.95 });
      applySet(mats.snow, s, { normalScale: 0.22, roughness: 0.95 });
    }).catch(() => {}),
    loadPbrSet('marble', [4, 2]).then((s) => {
      applySet(mats.marble, s, { normalScale: 0.45, roughness: 0.72 });
    }).catch(() => {}),
    loadPbrSet('wall', [3, 1.5]).then((s) => {
      applySet(mats.red, s, { normalScale: 0.55, roughness: 0.88 });
      mats.red.color.setHex(0xc83226);
    }).catch(() => {}),
    loadPbrSet('roof', [6, 3]).then((s) => {
      applySet(mats.goldRoof, s, { normalScale: 0.85, roughness: 0.55 });
      mats.goldRoof.color.setHex(0xffbe38);
      mats.goldRoof.metalness = 0.42;
    }).catch(() => {}),
    loadPbrSet('wood', [2, 2]).then((s) => {
      applySet(mats.wood, s, { normalScale: 0.6, roughness: 0.86 });
    }).catch(() => {}),
    loadPbrSet('bark', [2, 3]).then((s) => {
      for (const bm of barkMats) applySet(bm, s, { normalScale: 0.85, roughness: 1.0 });
    }).catch(() => {}),
    new Promise((resolve) => {
      const hdrMap = {
        sunny: 'kloofendal_48d_partly_cloudy_puresky_4k.hdr',
        dusk: 'evening_road_01_puresky_4k.hdr',
        dawn: 'qwantani_dawn_puresky_4k.hdr',
        blizzard: 'kloofendal_overcast_puresky_2k.hdr',
      };
      const startMood = new URLSearchParams(location.search).get('mood')
        || new URLSearchParams(location.hash.slice(1)).get('mood') || 'dusk';
      const firstKey = hdrMap[startMood] ? startMood : 'dusk';
      const loadOne = (k) => new Promise((res) => {
        rgbeLoader.load(`./assets/hdri/${hdrMap[k]}`, (hdr) => {
          hdr.mapping = THREE.EquirectangularReflectionMapping;
          if (onHdri) onHdri(hdr, k);
          res(hdr);
        }, undefined, () => res(null));
      });
      loadOne(firstKey).then((firstHdr) => {
        resolve(firstHdr);
        const rest = Object.keys(hdrMap).filter((k) => k !== firstKey);
        rest.reduce((p, k) => p.then(() => loadOne(k)), Promise.resolve());
      });
    }),
  ];
  await Promise.all(jobs);
}

export function loadGlbModel(url) {
  assetTick(true);
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          const nm = `${obj.name} ${obj.material?.name || ''}`;
          if (/leaf|leaves|crimson|blush|ivory|petal|frond|roof|eave|tile/i.test(nm) && obj.material) {
            obj.material.side = THREE.DoubleSide;
          }
          if (url.includes('imperial_censer') && obj.material && obj.material.metalness > 0.5) {
            obj.material.metalness = 0.48;
            obj.material.roughness = 0.46;
            if (obj.material.color) obj.material.color.multiplyScalar(1.45);
          }
        }
      });
      assetTick(false);
      resolve(gltf.scene);
    }, undefined, (e) => { assetTick(false); reject(e); });
  });
}
