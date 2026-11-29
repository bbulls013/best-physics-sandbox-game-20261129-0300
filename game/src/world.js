// The simulated world: bodies, joints, particles, explosions, the fixed-step
// solver loop, and the challenge meters (tower height, topple score, orb goal).

import { WORLD, PARTS } from "./config.js";
import { Body, integrateBody } from "./physics-bodies.js";
import { findContact, solveContact, collideWithGround } from "./physics-collision.js";
import { Joint, solveJoint } from "./physics-joints.js";

export class World {
  constructor() {
    this.bodies = [];
    this.joints = [];
    this.particles = [];
    this.time = 0;
    this.gravityScale = 1;
    this.motorTorque = 0; // -1..1 from A/D keys, drives motor wheels
    this.toppleScore = 0;
    this.orbDelivered = false;
    this.goalZone = null; // {x, y, w, h} for the orb-delivery challenge
    this.shake = 0;
    this.paused = false;
    this.slowMotion = false;
  }

  partById(id) {
    return PARTS.find((p) => p.id === id) || PARTS[0];
  }

  spawn(partId, x, y, angle = 0, overrides = {}) {
    if (this.bodies.length >= WORLD.maxBodies) return null;
    const part = { ...this.partById(partId), ...overrides };
    const body = new Body(part, x, y, angle);
    this.bodies.push(body);
    return body;
  }

  addJoint(kind, a, b, ax, ay, bx, by) {
    const joint = new Joint(kind, a, b, ax, ay, bx, by);
    this.joints.push(joint);
    return joint;
  }

  removeBody(body) {
    this.bodies = this.bodies.filter((b) => b !== body);
    this.joints = this.joints.filter((j) => j.a !== body && j.b !== body);
  }

  clear() {
    this.bodies = [];
    this.joints = [];
    this.particles = [];
    this.toppleScore = 0;
    this.orbDelivered = false;
    this.goalZone = null;
  }

  bodyAt(x, y) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.shape === "circle") {
        if (Math.hypot(x - b.x, y - b.y) <= b.r) return b;
      } else {
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        const lx = (x - b.x) * c - (y - b.y) * s;
        const ly = (x - b.x) * s + (y - b.y) * c;
        if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return b;
      }
    }
    return null;
  }

  explode(barrel) {
    const radius = 210;
    const power = 950;
    this.shake = Math.min(14, this.shake + 10);
    for (const b of this.bodies) {
      if (b === barrel || b.static) continue;
      const dx = b.x - barrel.x;
      const dy = b.y - barrel.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radius && dist > 1) {
        const fall = 1 - dist / radius;
        b.applyImpulse((dx / dist) * power * fall * b.mass * 0.06, (dy / dist) * power * fall * b.mass * 0.06 - 60 * fall, b.x, b.y);
        b.sleeping = false;
      }
    }
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2;
      const sp = 90 + (i % 7) * 46;
      this.particles.push({
        x: barrel.x, y: barrel.y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 70,
        life: 0.55 + (i % 5) * 0.09, maxLife: 0.9,
        size: 3 + (i % 4), color: i % 3 === 0 ? "#ffd75e" : "#ff8a5c",
      });
    }
    this.removeBody(barrel);
    this.toppleScore += 25;
  }

  onImpact(contact, strength) {
    const { px, py } = contact;
    const count = Math.min(10, Math.floor(strength / 60));
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: px, y: py,
        vx: (i - count / 2) * 22, vy: -30 - (i % 3) * 18,
        life: 0.3, maxLife: 0.3, size: 2 + (i % 3), color: "#d9c8a9",
      });
    }
    if (strength > 420) this.shake = Math.min(8, this.shake + 2.5);
    const a = contact.a;
    const b = contact.b;
    if (a && a.explosive && strength > 380) this.explode(a);
    else if (b && b.explosive && strength > 380) this.explode(b);
  }

  step(dt) {
    if (this.paused) return;
    const gravity = WORLD.gravity * this.gravityScale;
    for (const b of this.bodies) integrateBody(b, dt, gravity, this.motorTorque);
    for (const j of this.joints) solveJoint(j, dt);
    const n = this.bodies.length;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < n; i++) {
        for (let k = i + 1; k < n; k++) {
          const a = this.bodies[i];
          const b = this.bodies[k];
          if (a.static && b.static) continue;
          if (a.sleeping && b.sleeping) continue;
          const reach = (a.shape === "circle" ? a.r : Math.hypot(a.w, a.h) / 2)
            + (b.shape === "circle" ? b.r : Math.hypot(b.w, b.h) / 2);
          if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) continue;
          const contact = findContact(a, b);
          if (contact) solveContact(contact, iter === 0 ? (c, s) => this.onImpact(c, s) : null);
        }
      }
    }
    for (const b of this.bodies) collideWithGround(b, WORLD.groundY, (c, s) => this.onImpact(c, s));
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      return p.life > 0;
    });
    this.shake = Math.max(0, this.shake - dt * 22);
    this.time += dt;
    this.updateChallenge();
  }

  updateChallenge() {
    if (this.goalZone && !this.orbDelivered) {
      const g = this.goalZone;
      for (const b of this.bodies) {
        if (b.orb && b.x > g.x && b.x < g.x + g.w && b.y > g.y && b.y < g.y + g.h) {
          this.orbDelivered = true;
          this.toppleScore += 100;
        }
      }
    }
  }

  towerHeight() {
    let top = WORLD.groundY;
    for (const b of this.bodies) {
      if (!b.static) top = Math.min(top, b.topY());
    }
    return Math.max(0, Math.round((WORLD.groundY - top) / 10));
  }

  movingCount() {
    return this.bodies.filter((b) => !b.static && b.speed() > 24).length;
  }
}
