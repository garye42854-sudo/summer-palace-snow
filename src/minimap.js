import { LANDMARKS } from './terrain.js';

export function createMinimap({ canvas, modal, onTeleport, getDiscovered }) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const toX = (x) => ((x + 115) / 245) * W;
  const toY = (z) => ((z + 112) / 184) * H; // covers player z range -112..72
  let open = false;

  function toggle(force) {
    open = force === undefined ? !open : !!force;
    modal.classList.toggle('hidden', !open);
    return open;
  }

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    const my = ((e.clientY - rect.top) / rect.height) * H;
    let best = null, bestD = 34;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(toX(lm.pos[0]) - mx, toY(lm.pos[2]) - my);
      if (d < bestD) { bestD = d; best = lm; }
    }
    if (best) { onTeleport(best.id); toggle(false); }
  });

  function draw(pos, yaw) {
    if (!open) return;
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(0, 0, W, H);

    // Subtle Kunming Lake wash
    ctx.fillStyle = '#b9cfdc';
    ctx.beginPath(); ctx.ellipse(toX(10), toY(10), 195, 110, 0, 0, Math.PI * 2); ctx.fill();

    // Longevity Hill contour
    ctx.fillStyle = '#d5d9ce';
    ctx.beginPath(); ctx.ellipse(toX(0), toY(-70), 165, 56, 0, 0, Math.PI * 2); ctx.fill();

    // Nanhu Island
    ctx.fillStyle = '#d6dace';
    ctx.beginPath(); ctx.arc(toX(108), toY(12), 28, 0, Math.PI * 2); ctx.fill();

    // Long Corridor line
    ctx.strokeStyle = '#9d2922'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(toX(-72), toY(-38)); ctx.lineTo(toX(-10), toY(-38));
    ctx.moveTo(toX(10), toY(-38)); ctx.lineTo(toX(72), toY(-38)); ctx.stroke();

    // Bridges
    ctx.strokeStyle = '#f8f5ef'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(toX(18), toY(18)); ctx.lineTo(toX(92), toY(14)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toX(-54), toY(14)); ctx.lineTo(toX(-38), toY(14)); ctx.stroke();

    // South red wall
    ctx.strokeStyle = '#8b241d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(toX(-26), toY(64)); ctx.lineTo(toX(-10), toY(64));
    ctx.moveTo(toX(10), toY(64)); ctx.lineTo(toX(26), toY(64)); ctx.stroke();

    // Landmarks with crimson seal stamps for discovered spots
    const disc = new Set(getDiscovered());
    ctx.font = 'bold 12px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    for (const lm of LANDMARKS) {
      const lx = toX(lm.pos[0]), ly = toY(lm.pos[2]);
      const ok = disc.has(lm.id);
      ctx.fillStyle = ok ? '#a1251d' : '#57606b';
      ctx.fillRect(lx - 7, ly - 7, 14, 14);
      ctx.fillStyle = '#fff6e5';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(ok ? '印' : '·', lx, ly + 3);
      ctx.fillStyle = '#2c221b';
      ctx.font = 'bold 12px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(lm.name, lx, lm.id === 'terrace' ? ly - 12 : ly + 21);
    }

    // Player direction arrow
    const px = toX(pos.x), py = toY(pos.z);
    ctx.save();
    ctx.translate(px, py); ctx.rotate(-yaw);
    ctx.fillStyle = '#18385c';
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  return { toggle, draw, isOpen: () => open };
}
