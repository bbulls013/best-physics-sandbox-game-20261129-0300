// Rigid bodies for the Tumbleworks engine: circles and oriented boxes with
// position, velocity, spin, mass and inertia, plus the integrator that moves
// them under gravity, buoyancy and motor torque.

import { MATERIALS } from "./config.js";

let nextBodyId = 1;

export class Body {
  constructor(part, x, y, angle = 0) {
    const mat = MATERIALS[part.material] || MATERIALS.wood;
    this.id = nextBodyId++;
    this.partId = part.id;
    this.material = part.material;
    this.shape = part.shape;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.friction = mat.friction;
    this.restitution = mat.restitution;
    this.wheel = Boolean(part.wheel);
    this.motor = Boolean(part.motor);
    this.explosive = Boolean(part.explosive);
    this.buoyant = Boolean(part.buoyant);
    this.orb = Boolean(part.orb);
    this.static = Boolean(part.static);
    this.sleeping = false;
    this.sleepTimer = 0;
    this.flash = 0; // impact highlight timer, seconds
    if (part.shape === "circle") {
      this.r = part.r;
      const area = Math.PI * part.r * part.r;
      this.mass = this.static ? Infinity : Math.max(0.2, (area / 900) * mat.density);
      this.inertia = this.static ? Infinity : 0.5 * this.mass * part.r * part.r;
    } else {
      this.w = part.w;
      this.h = part.h;
      const area = part.w * part.h;
      this.mass = this.static ? Infinity : Math.max(0.2, (area / 900) * mat.density);
      this.inertia = this.static ? Infinity : (this.mass * (part.w * part.w + part.h * part.h)) / 12;
    }
    this.invMass = this.static ? 0 : 1 / this.mass;
    this.invInertia = this.static ? 0 : 1 / this.inertia;
  }

  // World-space corners of a box body, clockwise from top-left.
  corners() {
    const hw = this.w / 2;
    const hh = this.h / 2;
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const local = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    return local.map(([lx, ly]) => ({
      x: this.x + lx * c - ly * s,
      y: this.y + lx * s + ly * c,
    }));
  }

  // Velocity of a world point on this body (linear + rotational part).
  pointVelocity(px, py) {
    const rx = px - this.x;
    const ry = py - this.y;
    return { x: this.vx - this.spin * ry, y: this.vy + this.spin * rx };
  }

  applyImpulse(jx, jy, px, py) {
    if (this.static) return;
    this.vx += jx * this.invMass;
    this.vy += jy * this.invMass;
    const rx = px - this.x;
    const ry = py - this.y;
    this.spin += (rx * jy - ry * jx) * this.invInertia;
    this.sleeping = false;
    this.sleepTimer = 0;
  }

  speed() {
    return Math.hypot(this.vx, this.vy) + Math.abs(this.spin) * 20;
  }

  topY() {
    if (this.shape === "circle") return this.y - this.r;
    return Math.min(...this.corners().map((p) => p.y));
  }
}

export function integrateBody(body, dt, gravity, motorTorque) {
  if (body.static || body.sleeping) return;
  const lift = body.buoyant ? -gravity * 1.65 : gravity;
  body.vy += lift * dt;
  if (body.motor && motorTorque !== 0) {
    body.spin += motorTorque * dt * 3.2;
  }
  // Gentle air drag keeps chaotic piles readable instead of jittery.
  const drag = Math.exp(-0.12 * dt);
  body.vx *= drag;
  body.vy *= Math.exp(-0.02 * dt);
  body.spin *= Math.exp(-0.35 * dt);
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.angle += body.spin * dt;
  if (body.flash > 0) body.flash = Math.max(0, body.flash - dt);
  if (body.speed() < 6) {
    body.sleepTimer += dt;
    if (body.sleepTimer > 0.7) {
      body.sleeping = true;
      body.vx = 0;
      body.vy = 0;
      body.spin = 0;
    }
  } else {
    body.sleepTimer = 0;
  }
}
