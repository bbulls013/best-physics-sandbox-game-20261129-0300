// Collision detection and impulse solving: circle-circle, circle-box and
// box-box (separating-axis test), ground contact, friction and restitution,
// with positional correction so stacks settle instead of sinking.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sum = a.r + b.r;
  if (dist >= sum || dist === 0) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  return { a, b, nx, ny, depth: sum - dist, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

export function collideCircleBox(circle, box, flip) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const hw = box.w / 2;
  const hh = box.h / 2;
  const qx = clamp(lx, -hw, hw);
  const qy = clamp(ly, -hh, hh);
  let ddx = lx - qx;
  let ddy = ly - qy;
  let distSq = ddx * ddx + ddy * ddy;
  if (distSq > circle.r * circle.r) return null;
  let depth;
  if (distSq === 0) {
    // Centre inside the box: push out along the shallowest face.
    const ox = hw - Math.abs(lx);
    const oy = hh - Math.abs(ly);
    if (ox < oy) { ddx = Math.sign(lx) || 1; ddy = 0; depth = ox + circle.r; }
    else { ddx = 0; ddy = Math.sign(ly) || 1; depth = oy + circle.r; }
  } else {
    const dist = Math.sqrt(distSq);
    depth = circle.r - dist;
    ddx /= dist;
    ddy /= dist;
  }
  const wc = Math.cos(box.angle);
  const ws = Math.sin(box.angle);
  let nx = ddx * wc - ddy * ws;
  let ny = ddx * ws + ddy * wc;
  const px = box.x + qx * wc - qy * ws;
  const py = box.y + qx * ws + qy * wc;
  if (flip) { nx = -nx; ny = -ny; return { a: box, b: circle, nx, ny, depth, px, py }; }
  return { a: circle, b: box, nx, ny, depth, px, py };
}

function projectOnto(points, ax, ay) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of points) {
    const v = p.x * ax + p.y * ay;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

export function collideBoxBox(a, b) {
  const pa = a.corners();
  const pb = b.corners();
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    axes.push([c, s], [-s, c]);
  }
  let bestDepth = Infinity;
  let bestAxis = null;
  for (const [ax, ay] of axes) {
    const [alo, ahi] = projectOnto(pa, ax, ay);
    const [blo, bhi] = projectOnto(pb, ax, ay);
    const overlap = Math.min(ahi, bhi) - Math.max(alo, blo);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) { bestDepth = overlap; bestAxis = [ax, ay]; }
  }
  let [nx, ny] = bestAxis;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: deepest corner of b inside a, else midpoint of centres.
  let px = (a.x + b.x) / 2;
  let py = (a.y + b.y) / 2;
  let deepest = -Infinity;
  for (const p of pb) {
    const v = (p.x - a.x) * nx + (p.y - a.y) * ny;
    if (v > deepest) { deepest = v; px = p.x; py = p.y; }
  }
  return { a, b, nx, ny, depth: bestDepth, px, py };
}

export function findContact(a, b) {
  if (a.shape === "circle" && b.shape === "circle") return collideCircleCircle(a, b);
  if (a.shape === "circle") return collideCircleBox(a, b, false);
  if (b.shape === "circle") return collideCircleBox(b, a, true);
  return collideBoxBox(a, b);
}

export function solveContact(contact, onImpact) {
  const { a, b, nx, ny, depth, px, py } = contact;
  const va = a.pointVelocity(px, py);
  const vb = b.pointVelocity(px, py);
  const rvx = vb.x - va.x;
  const rvy = vb.y - va.y;
  const velAlongNormal = rvx * nx + rvy * ny;
  const ra = { x: px - a.x, y: py - a.y };
  const rb = { x: px - b.x, y: py - b.y };
  const raCrossN = ra.x * ny - ra.y * nx;
  const rbCrossN = rb.x * ny - rb.y * nx;
  const denom = a.invMass + b.invMass + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
  if (denom === 0) return;
  if (velAlongNormal < 0) {
    const restitution = Math.min(a.restitution, b.restitution);
    const j = (-(1 + restitution) * velAlongNormal) / denom;
    a.applyImpulse(-j * nx, -j * ny, px, py);
    b.applyImpulse(j * nx, j * ny, px, py);
    // Friction along the tangent, capped by the normal impulse.
    const tx = -ny;
    const ty = nx;
    const va2 = a.pointVelocity(px, py);
    const vb2 = b.pointVelocity(px, py);
    const vt = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
    const raCrossT = ra.x * ty - ra.y * tx;
    const rbCrossT = rb.x * ty - rb.y * tx;
    const denomT = a.invMass + b.invMass + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;
    if (denomT > 0) {
      const mu = Math.sqrt(a.friction * b.friction);
      let jt = -vt / denomT;
      jt = clamp(jt, -j * mu, j * mu);
      a.applyImpulse(-jt * tx, -jt * ty, px, py);
      b.applyImpulse(jt * tx, jt * ty, px, py);
    }
    if (onImpact && velAlongNormal < -140) {
      onImpact(contact, -velAlongNormal);
      a.flash = 0.18;
      b.flash = 0.18;
    }
  }
  // Positional correction: split the penetration by inverse mass.
  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0 && depth > 0.01) {
    const corr = (depth * 0.8) / totalInv;
    if (!a.static) { a.x -= nx * corr * a.invMass; a.y -= ny * corr * a.invMass; }
    if (!b.static) { b.x += nx * corr * b.invMass; b.y += ny * corr * b.invMass; }
  }
}

export function collideWithGround(body, groundY, onImpact) {
  if (body.static) return;
  const points = body.shape === "circle"
    ? [{ x: body.x, y: body.y + body.r }]
    : body.corners();
  for (const p of points) {
    if (p.y > groundY) {
      const depth = p.y - groundY;
      const v = body.pointVelocity(p.x, p.y);
      if (v.y > 0) {
        const j = (v.y * (1 + body.restitution)) / Math.max(body.invMass, 1e-6) * body.invMass;
        body.applyImpulse(0, -j / Math.max(body.invMass, 1e-6) * body.invMass, p.x, p.y);
        const vt = body.pointVelocity(p.x, p.y).x;
        body.applyImpulse(-vt * body.friction * body.mass * 0.4, 0, p.x, p.y);
        if (onImpact && v.y > 220) onImpact({ a: body, b: null, px: p.x, py: groundY }, v.y);
        if (v.y > 140) body.flash = 0.15;
      }
      body.y -= depth;
    }
  }
  if (body.x < -80) body.x = -80;
  if (body.x > 1360) body.x = 1360;
}
