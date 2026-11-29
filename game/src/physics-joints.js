// Joints that tie parts together: rope (max distance), spring (elastic),
// weld (rigid link) and axle (free spin around a shared point, for wheels).

let nextJointId = 1;

export class Joint {
  constructor(kind, a, b, ax, ay, bx, by) {
    this.id = nextJointId++;
    this.kind = kind; // "rope" | "spring" | "weld" | "axle"
    this.a = a;
    this.b = b;
    // Anchor offsets in each body's local frame.
    this.localA = worldToLocal(a, ax, ay);
    this.localB = worldToLocal(b, bx, by);
    const pa = localToWorld(a, this.localA);
    const pb = localToWorld(b, this.localB);
    this.restLength = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    this.stiffness = kind === "spring" ? 26 : 90;
    this.damping = kind === "spring" ? 1.6 : 6;
  }

  anchors() {
    return { pa: localToWorld(this.a, this.localA), pb: localToWorld(this.b, this.localB) };
  }
}

export function worldToLocal(body, wx, wy) {
  const dx = wx - body.x;
  const dy = wy - body.y;
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function localToWorld(body, local) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return { x: body.x + local.x * c - local.y * s, y: body.y + local.x * s + local.y * c };
}

export function solveJoint(joint, dt) {
  const { a, b } = joint;
  if (a.static && b.static) return;
  const { pa, pb } = joint.anchors();
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const nx = dx / dist;
  const ny = dy / dist;
  if (joint.kind === "rope" && dist <= joint.restLength) return;
  const stretch = dist - joint.restLength;
  const va = a.pointVelocity(pa.x, pa.y);
  const vb = b.pointVelocity(pb.x, pb.y);
  const relVel = (vb.x - va.x) * nx + (vb.y - va.y) * ny;
  const force = joint.stiffness * stretch + joint.damping * relVel;
  const impulse = force * dt;
  a.applyImpulse(impulse * nx, impulse * ny, pa.x, pa.y);
  b.applyImpulse(-impulse * nx, -impulse * ny, pb.x, pb.y);
  if (joint.kind === "weld" || joint.kind === "axle") {
    // Pull the anchors together positionally so welds feel rigid.
    const totalInv = a.invMass + b.invMass;
    if (totalInv > 0) {
      const corr = (stretch * 0.6) / totalInv;
      if (!a.static) { a.x += nx * corr * a.invMass; a.y += ny * corr * a.invMass; }
      if (!b.static) { b.x -= nx * corr * b.invMass; b.y -= ny * corr * b.invMass; }
    }
  }
}
