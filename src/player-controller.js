import * as THREE from 'three';
import { getGroundHeight, getSurfaceType } from './terrain.js';

export function createPlayerController(camera, scene, domElement, audio, collision, textures, isUnderRoof = () => false) {
  camera.rotation.order = 'YXZ';
  const EYE_H = 1.65;
  let eyeHeight = EYE_H, baseFov = 62, breathTimer = 2.2;
  const pos = new THREE.Vector3(0, getGroundHeight(0, 58), 58);
  const vel = new THREE.Vector3();
  let yaw = 0, pitch = 0.06, grounded = true, stride = 0, stepSide = 1;
  let landDip = 0, dragging = false, lastX = 0, lastY = 0;
  const keys = new Set();

  // Snow footprints ring buffer (soft feathered winter-boot snow indentations)
  const fpGeo = new THREE.PlaneGeometry(0.20, 0.32);
  fpGeo.rotateX(-Math.PI / 2);
  const footprints = Array.from({ length: 110 }, () => {
    const m = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({
      map: textures?.footprint || null,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    m.visible = false;
    scene.add(m);
    return { mesh: m, age: 99 };
  });
  let fpIdx = 0;
  const UP = new THREE.Vector3(0, 1, 0);
  const tmpNorm = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  // Snowballs & bursts
  const snowballs = [];
  const bursts = [];
  const ballGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.9 });

  // Handheld swaying palace lantern attached to camera
  const handGroup = new THREE.Group();
  handGroup.position.set(0.34, -0.36, -0.58);
  handGroup.scale.setScalar(0.82);
  const hPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x3b170e, roughness: 0.92, metalness: 0.0 }));
  hPole.position.set(0, 0.08, 0.08);
  hPole.rotation.x = 0.5;
  const hPivot = new THREE.Group();
  hPivot.position.set(0, 0.14, -0.08);
  const hBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.06, 0.15, 6),
    new THREE.MeshStandardMaterial({ color: 0xe22c1b, emissive: 0xff6222, emissiveIntensity: 1.35, roughness: 0.55 }),
  );
  hBody.position.y = -0.14;
  const hCap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.05, 6), new THREE.MeshStandardMaterial({ color: 0xc89b3c, metalness: 0.35, roughness: 0.45 }));
  hCap.position.y = -0.05;
  const hLight = new THREE.PointLight(0xffa44c, 1.35, 15, 1.6);
  hLight.position.y = -0.14;
  hLight.castShadow = false;
  const hGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures?.mistCloud || null, color: 0xffb45e, transparent: true, opacity: 0.34,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  hGlow.scale.set(0.55, 0.55, 1);
  hGlow.position.y = -0.14;
  hPivot.add(hBody, hCap, hLight, hGlow);
  handGroup.add(hPole, hPivot);
  camera.add(handGroup);
  scene.add(camera);
  let lanternOn = true;
  let prevYaw = 0;

  // Third-person cute Q-version chibi avatar (雪氅团子小人)
  let thirdPerson = false;
  let avatarRoot = null;
  let camOrbitRad = 0;
  let walkPhase = 0, avatarYaw = 0;
  let lanternSwing = { x: 0, z: 0, vx: 0, vz: 0 };
  const avatarParts = {};
  const _camGoal = new THREE.Vector3();
  const _lookTarget = new THREE.Vector3();

  function attachLanternParent() {
    if (thirdPerson && avatarRoot) {
      if (avatarParts.armR) {
        avatarParts.armR.add(handGroup);
        handGroup.position.set(0.11, -0.22, -0.10);
      } else {
        avatarRoot.add(handGroup);
        handGroup.position.set(0.46, 0.72, -0.22);
      }
      handGroup.rotation.set(0, 0, 0);
      handGroup.scale.setScalar(0.95);
    } else {
      camera.add(handGroup);
      handGroup.position.set(0.34, -0.36, -0.58);
      handGroup.rotation.set(0, 0, 0);
      handGroup.scale.setScalar(0.82);
    }
  }

  function setAvatarModel(glbScene) {
    avatarRoot = new THREE.Group();
    glbScene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
      const n = o.name || '';
      if (/^Chibi_Head/i.test(n)) avatarParts.head = o;
      else if (/^Chibi_Torso/i.test(n)) avatarParts.torso = o;
      else if (/^Chibi_Cape/i.test(n)) avatarParts.cape = o;
      else if (/^Chibi_ArmL/i.test(n)) avatarParts.armL = o;
      else if (/^Chibi_ArmR/i.test(n)) avatarParts.armR = o;
      else if (/^Chibi_LegL/i.test(n)) avatarParts.legL = o;
      else if (/^Chibi_LegR/i.test(n)) avatarParts.legR = o;
    });
    glbScene.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.roughness = Math.min(o.material.roughness ?? 0.8, 0.62);
        o.material.envMapIntensity = 0.85;
      }
    });
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ color: 0x1a2436, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.02;
    blob.renderOrder = 1;
    avatarRoot.add(blob);
    avatarParts.blob = blob;
    avatarRoot.add(glbScene);
    avatarRoot.visible = thirdPerson;
    scene.add(avatarRoot);
    attachLanternParent();
  }

  function setThirdPerson(on) {
    thirdPerson = !!on;
    if (avatarRoot) avatarRoot.visible = thirdPerson;
    attachLanternParent();
    return thirdPerson;
  }

  function setLanternModel(glbScene) {
    hPole.visible = false; hBody.visible = false; hCap.visible = false;
    glbScene.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    hPivot.add(glbScene);
  }

  function setLantern(on) {
    lanternOn = on;
    handGroup.visible = on;
    hLight.intensity = on ? 1.35 : 0;
  }

  function spawnFootprint(x, y, z) {
    const fp = footprints[fpIdx];
    fpIdx = (fpIdx + 1) % footprints.length;
    const side = stepSide;
    stepSide *= -1;
    const off = side * 0.17;
    const fx = x + Math.cos(yaw) * off;
    const fz = z - Math.sin(yaw) * off;
    const fy = getGroundHeight(fx, fz, y);
    const hx = (getGroundHeight(fx - 0.25, fz, y) - getGroundHeight(fx + 0.25, fz, y)) * 2.0;
    const hz = (getGroundHeight(fx, fz - 0.25, y) - getGroundHeight(fx, fz + 0.25, y)) * 2.0;
    tmpNorm.set(hx, 1, hz).normalize();
    fp.mesh.position.set(fx, fy + 0.028, fz);
    fp.mesh.quaternion.setFromUnitVectors(UP, tmpNorm);
    tmpQuat.setFromAxisAngle(UP, yaw + side * 0.08);
    fp.mesh.quaternion.multiply(tmpQuat);
    fp.mesh.scale.set(side, 1, 1);
    fp.mesh.visible = true;
    fp.mesh.material.opacity = 0.78;
    fp.age = 0;
  }

  function throwSnowball() {
    audio.ensureInit();
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    const right = new THREE.Vector3(1, 0, 0).applyEuler(camera.rotation);
    mesh.position.copy(camera.position).addScaledVector(dir, 0.5).addScaledVector(right, 0.22);
    mesh.position.y -= 0.12;
    scene.add(mesh);
    const v = dir.multiplyScalar(23);
    v.y += 3.5;
    snowballs.push({ mesh, v, life: 0 });
  }

  function spawnBurst(pt) {
    const count = 14;
    const arr = new Float32Array(count * 3);
    const vels = [];
    for (let i = 0; i < count; i++) {
      arr[i * 3] = pt.x; arr[i * 3 + 1] = pt.y + 0.08; arr[i * 3 + 2] = pt.z;
      vels.push(new THREE.Vector3((Math.random() - 0.5) * 4.5, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4.5));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9 }));
    scene.add(pts);
    bursts.push({ pts, vels, age: 0 });
  }

  function teleportTo(targetPos, lookAt) {
    pos.set(targetPos[0], getGroundHeight(targetPos[0], targetPos[2]), targetPos[2]);
    vel.set(0, 0, 0);
    grounded = true;
    const eyeY = pos.y + EYE_H;
    const dx = lookAt[0] - pos.x, dy = lookAt[1] - eyeY, dz = lookAt[2] - pos.z;
    yaw = Math.atan2(-dx, -dz);
    pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz))));
    camera.position.set(pos.x, eyeY, pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  // Exhaled frost breath puffs & snowball trails
  const vapors = [];
  const vaporMatBase = new THREE.SpriteMaterial({
    map: textures?.mistCloud || null, color: 0xeef6ff, transparent: true, opacity: 0.28, depthWrite: false,
  });
  function spawnVapor(p, velVec, sc0, life) {
    const sp = new THREE.Sprite(vaporMatBase.clone());
    sp.position.copy(p); sp.scale.set(sc0, sc0, 1);
    scene.add(sp);
    vapors.push({ sp, v: velVec, age: 0, life, sc0 });
  }

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space' && grounded && !document.body.classList.contains('intro')) { vel.y = 6.2; grounded = false; }
    if (e.code === 'KeyF') throwSnowball();
  });
  const clearKeys = () => { keys.clear(); dragging = false; };
  window.addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });
  domElement.addEventListener('wheel', (e) => {
    baseFov = Math.max(28, Math.min(68, baseFov + Math.sign(e.deltaY) * 3));
  }, { passive: true });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  domElement.addEventListener('mousedown', (e) => {
    audio.ensureInit();
    if (e.button === 2) { throwSnowball(); return; }
    dragging = true;
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => { dragging = false; });
  domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  // Touch: left joystick moves, drag on canvas looks around
  window.__joy = { x: 0, y: 0 };
  const joyEl = document.getElementById('joy');
  const knob = document.getElementById('joy-knob');
  if (joyEl && knob) {
    let joyId = null;
    const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };
    joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId); });
    joyEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyId) return;
      const r = joyEl.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const m = Math.hypot(dx, dy), max = r.width / 2 - 8;
      if (m > max) { dx = dx / m * max; dy = dy / m * max; }
      window.__joy.x = dx / max; window.__joy.y = dy / max;
      setKnob(dx, dy);
    });
    const endJoy = (e) => { if (e.pointerId === joyId) { joyId = null; window.__joy.x = 0; window.__joy.y = 0; setKnob(0, 0); } };
    joyEl.addEventListener('pointerup', endJoy);
    joyEl.addEventListener('pointercancel', endJoy);
  }
  let lookId = null, lookX = 0, lookY = 0;
  domElement.style.touchAction = 'none';
  domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
  });
  domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' || e.pointerId !== lookId) return;
    yaw -= (e.clientX - lookX) * 0.0045;
    pitch = Math.max(-1.32, Math.min(1.32, pitch - (e.clientY - lookY) * 0.0045));
    lookX = e.clientX; lookY = e.clientY;
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  domElement.addEventListener('pointerup', endLook);
  domElement.addEventListener('pointercancel', endLook);
  document.getElementById('touch-jump')?.addEventListener('pointerdown', () => {
    if (grounded && !document.body.classList.contains('intro')) { vel.y = 6.2; grounded = false; }
  });
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === domElement) {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.32, Math.min(1.32, pitch - e.movementY * 0.0022));
    } else if (dragging) {
      yaw -= (e.clientX - lastX) * 0.0038;
      pitch = Math.max(-1.32, Math.min(1.32, pitch - (e.clientY - lastY) * 0.0038));
      lastX = e.clientX; lastY = e.clientY;
    }
  });

  function update(dt) {
    const joy = window.__joy || { x: 0, y: 0 };
    const fwd = ((keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)) - joy.y;
    const side = ((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)) + joy.x;
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const crouch = keys.has('ControlLeft') || keys.has('KeyV');
    const speed = crouch ? 3.2 : (sprint ? 12.2 : 6.4);
    eyeHeight += ((crouch ? 1.02 : EYE_H) - eyeHeight) * Math.min(1, dt * 9);

    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const moveX = -sinY * fwd + cosY * side;
    const moveZ = -cosY * fwd - sinY * side;
    const mag = Math.hypot(moveX, moveZ);
    const tx = mag > 0 ? (moveX / mag) * speed : 0;
    const tz = mag > 0 ? (moveZ / mag) * speed : 0;

    vel.x += (tx - vel.x) * Math.min(1, dt * 10);
    vel.z += (tz - vel.z) * Math.min(1, dt * 10);
    vel.y -= 16.5 * dt;

    pos.x = Math.max(-115, Math.min(125, pos.x + vel.x * dt));
    pos.z = Math.max(-112, Math.min(72, pos.z + vel.z * dt));
    if (collision) collision.resolve(pos, 0.48, 1.7);
    pos.y += vel.y * dt;

    const groundY = getGroundHeight(pos.x, pos.z, pos.y);
    if (pos.y <= groundY) {
      if (!grounded && vel.y < -3) landDip = -0.14;
      pos.y = groundY; vel.y = 0; grounded = true;
    } else if (pos.y - groundY > 0.25) {
      grounded = false;
    }

    const hSpeed = Math.hypot(vel.x, vel.z);
    const surface = getSurfaceType(pos.x, pos.z, pos.y);
    if (grounded && hSpeed > 0.7) {
      const prevPhase = Math.floor(stride / Math.PI);
      stride += hSpeed * dt * (sprint ? 1.55 : 1.75);
      if (Math.floor(stride / Math.PI) !== prevPhase) {
        audio.playFootstep(surface, sprint);
        if (surface === 'snow' || (surface === 'stone' && pos.z >= 50)) spawnFootprint(pos.x, groundY, pos.z);
      }
    }
    landDip += (0 - landDip) * Math.min(1, dt * 10);
    const bob = grounded && hSpeed > 0.7 ? Math.sin(stride * 2) * 0.045 : 0;

    const targetFov = sprint && hSpeed > 4 && !crouch ? Math.min(72, baseFov + 6) : baseFov;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }

    if (thirdPerson && avatarRoot) {
      const moveAmt = grounded ? Math.min(1, hSpeed / 6.0) : 0.35;
      // Walk phase tied to distance travelled: one full cycle ≈ 1.5 m of stride,
      // so feet/body stay in sync at any speed instead of buzzing at sprint.
      walkPhase += (grounded ? hSpeed * dt / 1.5 : dt * 0.6) * Math.PI * 2;
      const ph = walkPhase;
      const hop = Math.abs(Math.sin(ph)) * 0.045 * moveAmt;
      const idleBreath = (1 - moveAmt) * Math.sin(performance.now() * 0.0016) * 0.008;
      avatarRoot.position.set(pos.x, pos.y + hop + idleBreath, pos.z);
      avatarRoot.rotation.order = 'YXZ';
      // Face movement direction with smoothing; fall back to camera yaw when idle.
      const targetYaw = hSpeed > 0.4 ? Math.atan2(-vel.x, -vel.z) : yaw;
      let dyaw = targetYaw - avatarYaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      avatarYaw += dyaw * Math.min(1, dt * 10);
      avatarRoot.rotation.y = avatarYaw;
      // Gentle squash & stretch synced to the step, plus weight-shift sway.
      const squash = 1 + Math.sin(ph * 2) * 0.018 * moveAmt;
      avatarRoot.scale.set(2 - squash > 1.02 ? 1.02 : 1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      if (avatarParts.blob) {
        const air = Math.max(0, Math.min(1, (pos.y - getGroundHeight(pos.x, pos.z, pos.y)) / 1.2));
        avatarParts.blob.material.opacity = 0.28 * (1 - air * 0.65);
        const bs = 1 + air * 0.5;
        avatarParts.blob.scale.set(bs, bs, 1);
      }
      if (avatarParts.legL) {
        const sw = Math.sin(stride * 1.0) * 0.48 * moveAmt;
        avatarParts.legL.rotation.x = sw;
        if (avatarParts.legR) avatarParts.legR.rotation.x = -sw;
        if (avatarParts.armL) avatarParts.armL.rotation.x = -sw * 0.65;
        if (avatarParts.armR) avatarParts.armR.rotation.x = lanternOn ? -0.35 : sw * 0.65;
        if (avatarParts.cape) avatarParts.cape.rotation.x = Math.min(0.28, hSpeed * 0.032) + Math.abs(Math.sin(stride)) * 0.04 * moveAmt;
        if (avatarParts.head) avatarParts.head.rotation.x = pitch * 0.25;
        avatarRoot.rotation.z = 0; avatarRoot.rotation.x = 0;
      } else {
        // Single-mesh chibi: weight shift side to side + slight forward lean,
        // counter-rotation so it reads as walking, not sliding on ice.
        avatarRoot.rotation.z = Math.sin(ph) * 0.045 * moveAmt;
        avatarRoot.rotation.x = Math.min(0.10, hSpeed * 0.011) + Math.sin(ph * 2) * 0.012 * moveAmt;
      }
      // Trailing over-the-shoulder 3rd-person camera kept safely above terrain/snow
      const dist = 3.2;
      const camYaw = yaw + camOrbitRad;
      const cx = pos.x + Math.sin(camYaw) * Math.cos(pitch * 0.45) * dist;
      const cz = pos.z + Math.cos(camYaw) * Math.cos(pitch * 0.45) * dist;
      const cy = Math.max(getGroundHeight(cx, cz, pos.y + 1.5) + 0.45, pos.y + 1.55 - Math.sin(pitch) * 1.05);
      _camGoal.set(cx, cy, cz);
      camera.position.copy(_camGoal);
      _lookTarget.set(pos.x, pos.y + 0.88 + bob * 0.5, pos.z);
      camera.lookAt(_lookTarget);
    } else {
      camera.position.set(pos.x, pos.y + eyeHeight + bob + landDip, pos.z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
    }

    // Exhaled frost breath vapor outdoors
    if (!isUnderRoof(pos.x, pos.y + eyeHeight, pos.z) && !document.body.classList.contains('intro')) {
      breathTimer -= dt * (sprint ? 1.8 : 1.0);
      if (breathTimer <= 0) {
        breathTimer = sprint ? 1.5 : 3.2;
        const fwdV = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
        const start = camera.position.clone().addScaledVector(fwdV, 0.42);
        start.y -= 0.14;
        spawnVapor(start, fwdV.multiplyScalar(0.75).add(new THREE.Vector3(0, 0.18, 0)), 0.16, 1.35);
      }
    }

    if (lanternOn) {
      // Pendulum: spring toward rest + damping, kicked by turning and footsteps.
      const yawVel = (yaw - prevYaw) / Math.max(dt, 0.001);
      const stepKick = grounded && hSpeed > 0.7 ? Math.sin(walkPhase) * 0.55 * Math.min(1, hSpeed / 6) : 0;
      const ax = -lanternSwing.x * 26 - lanternSwing.vx * 3.2 + Math.min(0.22, hSpeed * 0.016) * 26 * 0.12 + stepKick;
      const az = -lanternSwing.z * 26 - lanternSwing.vz * 3.2 + Math.max(-0.3, Math.min(0.3, yawVel * 0.05)) * 26 * 0.12;
      lanternSwing.vx += ax * dt; lanternSwing.vz += az * dt;
      lanternSwing.x += lanternSwing.vx * dt; lanternSwing.z += lanternSwing.vz * dt;
      hPivot.rotation.x = lanternSwing.x;
      hPivot.rotation.z = lanternSwing.z;
      const flicker = 1 + Math.sin(performance.now() * 0.011) * 0.05 + Math.sin(performance.now() * 0.023 + 1.7) * 0.04;
      hLight.intensity = 1.35 * flicker;
      if (hGlow) hGlow.material.opacity = 0.32 * flicker;
      if (!thirdPerson) {
        handGroup.position.y = -0.36 + Math.sin(walkPhase * 2) * 0.008 * Math.min(1, hSpeed / 6);
      }
    }
    prevYaw = yaw;

    for (const fp of footprints) {
      if (!fp.mesh.visible) continue;
      fp.age += dt;
      fp.mesh.material.opacity = Math.max(0, 0.78 * (1 - fp.age / 26));
      if (fp.age >= 26) fp.mesh.visible = false;
    }
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const sb = snowballs[i];
      sb.life += dt;
      sb.v.y -= 13.5 * dt;
      sb.mesh.position.addScaledVector(sb.v, dt);
      if (Math.random() < 0.55) spawnVapor(sb.mesh.position, new THREE.Vector3(0, 0.12, 0), 0.12, 0.45);
      const gy = getGroundHeight(sb.mesh.position.x, sb.mesh.position.z);
      if (sb.mesh.position.y <= gy || sb.life > 4) {
        spawnBurst(sb.mesh.position);
        audio.playSnowballImpact();
        scene.remove(sb.mesh);
        snowballs.splice(i, 1);
      }
    }
    for (let i = vapors.length - 1; i >= 0; i--) {
      const v = vapors[i];
      v.age += dt;
      const t = v.age / v.life;
      if (t >= 1) { scene.remove(v.sp); v.sp.material.dispose(); vapors.splice(i, 1); continue; }
      v.sp.position.addScaledVector(v.v, dt);
      const sc = v.sc0 + t * 0.42; v.sp.scale.set(sc, sc, 1);
      v.sp.material.opacity = (1 - t) * 0.25;
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      const p = b.pts.geometry.attributes.position;
      for (let k = 0; k < b.vels.length; k++) {
        b.vels[k].y -= 9.5 * dt;
        p.setXYZ(k, p.getX(k) + b.vels[k].x * dt, p.getY(k) + b.vels[k].y * dt, p.getZ(k) + b.vels[k].z * dt);
      }
      p.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.age / 0.65);
      if (b.age >= 0.65) {
        scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose();
        bursts.splice(i, 1);
      }
    }
    return { pos, yaw, surface };
  }

  return {
    update, teleportTo, throwSnowball,
    setBaseFov: (f) => { baseFov = Math.max(28, Math.min(72, f)); },
    getBaseFov: () => baseFov,
    toggleLantern: (force) => { setLantern(force === undefined ? !lanternOn : !!force); return lanternOn; },
    isLanternOn: () => lanternOn,
    setLanternModel,
    setAvatarModel,
    toggleThirdPerson: (force) => setThirdPerson(force === undefined ? !thirdPerson : !!force),
    setOrbitDeg: (deg) => { camOrbitRad = ((Number(deg) || 0) * Math.PI) / 180; },
    isThirdPerson: () => thirdPerson,
    getState: () => ({ pos: pos.toArray(), yaw, pitch, lanternOn, thirdPerson, fov: Math.round(baseFov) }),
  };
}
