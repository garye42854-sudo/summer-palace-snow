import * as THREE from 'three';

function makeTex(w, h, srgb, repeat, drawFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

export function createPlaqueTexture(text) {
  return makeTex(512, 160, true, null, (ctx, w, h) => {
    ctx.fillStyle = '#152538';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e5bd5a';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = '#f5d276';
    ctx.font = 'bold 68px "Noto Serif SC", "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

function rand2(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTextures() {
  const snow = makeTex(512, 512, true, [14, 14], (ctx, w, h) => {
    const rnd = rand2(101);
    ctx.fillStyle = '#eff5fc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const cx = rnd() * w, cy = rnd() * h, r = 8 + rnd() * 22;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      const bright = rnd() > 0.45;
      g.addColorStop(0, bright ? 'rgba(255,255,255,0.22)' : 'rgba(196,215,238,0.16)');
      g.addColorStop(1, 'rgba(235,244,254,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * w, y = rnd() * h;
      ctx.fillStyle = rnd() > 0.35 ? 'rgba(255,255,255,0.75)' : 'rgba(190,210,234,0.35)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  });

  const snowBump = makeTex(512, 512, false, [14, 14], (ctx, w, h) => {
    const rnd = rand2(202);
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 450; i++) {
      const cx = rnd() * w, cy = rnd() * h, r = 10 + rnd() * 26;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      const v = rnd() > 0.5 ? 168 : 92;
      g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
      g.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 4800; i++) {
      const v = rnd() > 0.5 ? 175 : 90;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    }
  });

  const marble = makeTex(512, 512, true, [4, 2], (ctx, w, h) => {
    ctx.fillStyle = '#e7ecf1'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(182, 194, 208, 0.48)'; ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 0; x < w; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  });

  const wall = makeTex(512, 512, true, [3, 1], (ctx, w, h) => {
    ctx.fillStyle = '#8b211a'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, h * 0.8, 0, h);
    g.addColorStop(0, 'rgba(30,6,5,0)'); g.addColorStop(1, 'rgba(30,6,5,0.28)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.8, w, h * 0.2);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,215,195,0.06)' : 'rgba(35,5,5,0.08)';
      ctx.fillRect((i * 59) % w, (i * 113) % h, 2, 2);
    }
  });

  const roofGold = makeTex(256, 256, true, [6, 2], (ctx, w, h) => {
    ctx.fillStyle = '#c88e28'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = 'rgba(255, 230, 145, 0.34)'; ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = 'rgba(72, 40, 8, 0.32)'; ctx.fillRect(x + 11, 0, 4, h);
    }
  });

  const roofBump = makeTex(256, 256, false, [6, 2], (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x + 2, 0, 6, h);
      ctx.fillStyle = '#383838'; ctx.fillRect(x + 12, 0, 3, h);
    }
  });

  const suPaint = makeTex(512, 128, true, [4, 1], (ctx, w, h) => {
    ctx.fillStyle = '#1b5f5a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#19457a'; ctx.fillRect(0, 22, w, h - 44);
    ctx.strokeStyle = '#e5bd64'; ctx.lineWidth = 4; ctx.strokeRect(4, 6, w - 8, h - 12);
    for (let x = 32; x < w; x += 64) {
      ctx.fillStyle = '#a32920'; ctx.beginPath(); ctx.arc(x, h / 2, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f2d07a'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  });

  const windowGlow = makeTex(256, 256, true, null, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w * 0.65);
    g.addColorStop(0, '#ffe199'); g.addColorStop(1, '#e89335');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#47150f'; ctx.lineWidth = 7; ctx.strokeRect(3, 3, w - 6, h - 6);
    for (let i = 1; i < 4; i++) {
      const p = (i * w) / 4;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
  });

  const palaceFloor = makeTex(256, 256, true, [4, 4], (ctx, w, h) => {
    ctx.fillStyle = '#2d2926'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#463f38'; ctx.lineWidth = 3;
    for (let i = -w; i < w * 2; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  });

  const doorPanel = makeTex(256, 512, true, null, (ctx, w, h) => {
    ctx.fillStyle = '#7e1c16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#46100c'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#e5bd5a';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath(); ctx.arc(46 + c * 54, 70 + r * 62, 9, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = '#f2cf78'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(w * 0.78, h * 0.56, 18, 0, Math.PI * 2); ctx.stroke();
  });

  const pineFrond = makeTex(256, 256, true, null, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const r = 45 + (i % 5) * 14;
      const x = w / 2 + Math.cos(a) * (r * 0.55);
      const y = h * 0.58 + Math.sin(a) * (r * 0.35);
      ctx.strokeStyle = i % 3 === 0 ? '#183827' : '#244d35';
      ctx.lineWidth = 5;
      for (let n = -3; n <= 3; n++) {
        const na = a + n * 0.16;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(na) * 44, y + Math.sin(na) * 32 - 8); ctx.stroke();
      }
    }
    for (let i = 0; i < 28; i++) {
      const cx = 42 + ((i * 67) % (w - 84));
      const cy = 44 + ((i * 43) % (h * 0.55));
      ctx.fillStyle = 'rgba(244, 250, 255, 0.92)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 18 + (i % 3) * 6, 7, (i % 4) * 0.2 - 0.3, 0, Math.PI * 2); ctx.fill();
    }
  });

  const footprint = makeTex(256, 256, true, null, (ctx, w, h) => {
    const rnd = rand2(515);
    ctx.clearRect(0, 0, w, h);
    // Soft feathered displaced snow rim (subtle bright halo on upper-right edge)
    const drawSoftBlob = (cx, cy, rx, ry, col0, col1) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1.0);
      g.addColorStop(0, col0);
      g.addColorStop(0.68, col0.replace(/[\d.]+\)$/, (m) => `${(parseFloat(m) * 0.55).toFixed(2)})`));
      g.addColorStop(1, col1);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    // Raised soft white snow rim displaced around boot press
    drawSoftBlob(w * 0.51, h * 0.35, 58, 76, 'rgba(248, 252, 255, 0.36)', 'rgba(248, 252, 255, 0)');
    drawSoftBlob(w * 0.51, h * 0.72, 44, 52, 'rgba(248, 252, 255, 0.30)', 'rgba(248, 252, 255, 0)');
    // Soft cool-blue recessed winter boot depression (no hard outlines or sneaker tread bars!)
    drawSoftBlob(w * 0.49, h * 0.36, 48, 66, 'rgba(92, 120, 158, 0.64)', 'rgba(92, 120, 158, 0)');
    drawSoftBlob(w * 0.50, h * 0.55, 32, 34, 'rgba(104, 130, 166, 0.40)', 'rgba(104, 130, 166, 0)');
    drawSoftBlob(w * 0.49, h * 0.72, 38, 44, 'rgba(88, 116, 154, 0.62)', 'rgba(88, 116, 154, 0)');
    // Deeper compressed core shadow inside toe & heel
    drawSoftBlob(w * 0.48, h * 0.35, 32, 44, 'rgba(64, 92, 132, 0.54)', 'rgba(64, 92, 132, 0)');
    drawSoftBlob(w * 0.48, h * 0.73, 26, 30, 'rgba(64, 92, 132, 0.52)', 'rgba(64, 92, 132, 0)');
    // Fine granular snow-crunch speckles along inner edge
    for (let i = 0; i < 180; i++) {
      const a = rnd() * Math.PI * 2;
      const isToe = rnd() > 0.38;
      const r = (isToe ? 32 : 24) + rnd() * 18;
      const px = w * 0.5 + Math.cos(a) * r * 0.85;
      const py = (isToe ? h * 0.36 : h * 0.72) + Math.sin(a) * r * (isToe ? 1.25 : 1.0);
      ctx.fillStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.28)' : 'rgba(92,118,150,0.22)';
      ctx.beginPath(); ctx.arc(px, py, 1.5 + rnd() * 2.5, 0, Math.PI * 2); ctx.fill();
    }
  });

  const willowCanopy = makeTex(256, 256, true, null, (ctx, w, h) => {
    const rnd = rand2(303);
    ctx.clearRect(0, 0, w, h);
    // Soft dome crown of frosted willow foliage
    for (let i = 0; i < 42; i++) {
      const cx = w * 0.22 + rnd() * w * 0.56;
      const cy = h * 0.14 + rnd() * h * 0.24;
      const rx = 18 + rnd() * 20, ry = 10 + rnd() * 12;
      ctx.fillStyle = rnd() > 0.4 ? 'rgba(222, 234, 245, 0.92)' : 'rgba(170, 190, 206, 0.88)';
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, (rnd() - 0.5) * 0.4, 0, Math.PI * 2); ctx.fill();
    }
    // 85 organically curved tapering weeping-willow twigs & rime-frost leaves
    for (let i = 0; i < 85; i++) {
      const sx = w * 0.14 + rnd() * w * 0.72;
      const sy = h * 0.16 + rnd() * h * 0.14;
      const sway = (sx - w * 0.5) * 0.26 + (rnd() - 0.5) * 18;
      const len = h * (0.45 + rnd() * 0.36);
      const ex = sx + sway;
      const ey = Math.min(h - 6, sy + len);
      ctx.strokeStyle = rnd() > 0.35 ? 'rgba(196, 168, 112, 0.95)' : 'rgba(120, 138, 92, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sway * 0.7, sy + len * 0.52, ex, ey);
      ctx.stroke();
      for (let t = 0.12; t < 0.94; t += 0.12) {
        const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * (sx + sway * 0.7) + t * t * ex;
        const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * (sy + len * 0.52) + t * t * ey;
        ctx.fillStyle = t < 0.5 ? 'rgba(235, 244, 252, 0.88)' : 'rgba(195, 214, 230, 0.78)';
        ctx.beginPath();
        ctx.ellipse(px + (rnd() - 0.5) * 3, py, 3.6 - t * 1.6, 5.5 - t * 2.0, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const bark = makeTex(256, 256, true, [2, 3], (ctx, w, h) => {
    const rnd = rand2(404);
    ctx.fillStyle = '#3d251b'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      const dark = rnd() > 0.45;
      ctx.fillStyle = dark ? 'rgba(26,13,9,0.55)' : 'rgba(92,62,46,0.32)';
      ctx.fillRect(x, 0, 3 + rnd() * 3, h);
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(18,9,6,0.35)' : 'rgba(110,80,60,0.2)';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 12 + rnd() * 24);
    }
  });

  const glowSprite = makeTex(128, 128, true, null, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,220,140,0.95)'); g.addColorStop(0.35, 'rgba(255,130,50,0.45)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });

  const snowflake = makeTex(64, 64, true, null, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(235,245,255,0.65)');
    g.addColorStop(1, 'rgba(220,235,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });

  const mistCloud = makeTex(128, 128, true, null, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(225,238,250,0.34)'); g.addColorStop(0.55, 'rgba(200,220,240,0.12)');
    g.addColorStop(1, 'rgba(200,220,240,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });

  const petal = makeTex(64, 64, true, null, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.35);
    const g = ctx.createRadialGradient(0, -4, 2, 0, 0, 22);
    g.addColorStop(0, 'rgba(255, 198, 212, 0.98)');
    g.addColorStop(0.7, 'rgba(242, 118, 140, 0.92)');
    g.addColorStop(1, 'rgba(215, 76, 102, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-20, 8, -22, -16, -6, -18);
    ctx.quadraticCurveTo(0, -12, 6, -18);
    ctx.bezierCurveTo(22, -16, 20, 8, 0, 18);
    ctx.closePath();
    ctx.fill();
  });

  const danbi = makeTex(256, 512, true, null, (ctx, w, h) => {
    const rnd = rand2(909);
    // Warm imperial carved white-grey marble base
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#c8ccd2'); g.addColorStop(0.5, '#dfe3e8'); g.addColorStop(1, '#c4c8ce');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Subtle stone grain
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(90,98,110,0.09)';
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2);
    }
    // Carved outer imperial border frame (回纹边框)
    ctx.strokeStyle = '#7e8692'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#9aa2ae'; ctx.lineWidth = 3; ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.strokeRect(26, 26, w - 52, h - 52);
    // Central carved cloud-scroll & dragon-wave relief motifs (云龙海水纹)
    ctx.save();
    for (let y = 64; y < h - 48; y += 92) {
      // Swirling auspicious clouds
      ctx.strokeStyle = '#8b93a0'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.bezierCurveTo(96, y - 34, 160, y + 34, w - 46, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, y - 3);
      ctx.bezierCurveTo(96, y - 37, 160, y + 31, w - 46, y - 3);
      ctx.stroke();
      // Stylized relief medallion / pearl
      const mx = w * 0.5, my = y + 26;
      const mg = ctx.createRadialGradient(mx - 6, my - 6, 4, mx, my, 30);
      mg.addColorStop(0, '#f2f5f9'); mg.addColorStop(0.65, '#c2c9d2'); mg.addColorStop(1, '#848d9a');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.ellipse(mx, my, 42, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c8490'; ctx.lineWidth = 2.5; ctx.stroke();
      // Flame pearl core
      ctx.fillStyle = '#aeb6c2';
      ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#edf1f6';
      ctx.beginPath(); ctx.arc(mx - 2, my - 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Carved sea-wave arches along bottom margin (海水江崖)
    ctx.fillStyle = '#9aa3af';
    for (let x = 28; x < w - 28; x += 28) {
      ctx.beginPath(); ctx.arc(x + 14, h - 22, 14, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#edf1f6'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  });

  return {
    snow, snowBump, marble, marbleBump: snowBump, wall, roofGold, roofBump,
    suPaint, windowGlow, palaceFloor, doorPanel, pineFrond, willowCanopy, bark, footprint, danbi,
    glowSprite, snowflake, mistCloud, petal,
  };
}
