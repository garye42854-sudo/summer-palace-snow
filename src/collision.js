export function createCollisionWorld() {
  const boxes = [];
  const circles = [];
  const segments = [];

  function addBox(minX, maxX, minZ, maxZ, minY = -5, maxY = 40) {
    boxes.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      minY,
      maxY,
    });
  }

  function addCircle(x, z, r, minY = -5, maxY = 40) {
    circles.push({ x, z, r, minY, maxY });
  }

  function addSegment(ax, az, bx, bz, halfThick, minY = -5, maxY = 40) {
    segments.push({ ax, az, bx, bz, halfThick, minY, maxY });
  }

  function overlapsY(c, pMinY, pMaxY) {
    return c.maxY > pMinY && c.minY < pMaxY;
  }

  function resolveCirclePush(pos, cx, cz, minDist) {
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return;
    if (distSq < 1e-8) {
      pos.z += minDist;
      return;
    }
    const dist = Math.sqrt(distSq);
    const push = (minDist - dist) / dist;
    pos.x += dx * push;
    pos.z += dz * push;
  }

  function resolve(pos, radius = 0.48, height = 1.7) {
    const pMinY = pos.y + 0.35;
    const pMaxY = pos.y + height;

    for (let iter = 0; iter < 3; iter++) {
      for (const b of boxes) {
        if (!overlapsY(b, pMinY, pMaxY)) continue;
        const cx = Math.max(b.minX, Math.min(b.maxX, pos.x));
        const cz = Math.max(b.minZ, Math.min(b.maxZ, pos.z));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0 && dSq < radius * radius) {
          const d = Math.sqrt(dSq);
          const push = (radius - d) / d;
          pos.x += dx * push;
          pos.z += dz * push;
        } else if (dSq === 0) {
          const left = pos.x - b.minX;
          const right = b.maxX - pos.x;
          const top = pos.z - b.minZ;
          const bot = b.maxZ - pos.z;
          const m = Math.min(left, right, top, bot);
          if (m === left) pos.x = b.minX - radius;
          else if (m === right) pos.x = b.maxX + radius;
          else if (m === top) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        }
      }

      for (const c of circles) {
        if (!overlapsY(c, pMinY, pMaxY)) continue;
        resolveCirclePush(pos, c.x, c.z, c.r + radius);
      }

      for (const s of segments) {
        if (!overlapsY(s, pMinY, pMaxY)) continue;
        const vx = s.bx - s.ax;
        const vz = s.bz - s.az;
        const lenSq = vx * vx + vz * vz;
        const t = lenSq > 1e-6
          ? Math.max(0, Math.min(1, ((pos.x - s.ax) * vx + (pos.z - s.az) * vz) / lenSq))
          : 0;
        resolveCirclePush(pos, s.ax + t * vx, s.az + t * vz, s.halfThick + radius);
      }
    }
  }

  return { addBox, addCircle, addSegment, resolve };
}
