// Canvas renderer: sky, hills and ground, textured materials (wood grain,
// steel rivets, stone speckle, glass shine), joints, particles, force arrows
// and the placement ghost. Draws the world exactly as the physics sees it.

import { WORLD, MATERIALS, PALETTE } from "./config.js";
import { localToWorld } from "./physics-joints.js";

export function drawBackdrop(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(1130, 84, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farHill;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(260, 470, 540, WORLD.groundY);
  ctx.quadraticCurveTo(820, 500, 1100, WORLD.groundY);
  ctx.quadraticCurveTo(1220, 540, 1280, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.nearHill;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(180, 560, 420, WORLD.groundY);
  ctx.quadraticCurveTo(760, 545, 1020, WORLD.groundY);
  ctx.quadraticCurveTo(1170, 575, 1280, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, WORLD.groundY, w, h - WORLD.groundY);
  ctx.fillStyle = PALETTE.groundEdge;
  ctx.fillRect(0, WORLD.groundY, w, 6);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let x = 20; x < w; x += 90) ctx.fillRect(x, WORLD.groundY + 16, 34, 4);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawBody(ctx, body) {
  const mat = MATERIALS[body.material] || MATERIALS.wood;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  const flash = body.flash > 0 ? 46 : 0;
  if (body.shape === "circle") {
    const grad = ctx.createRadialGradient(-body.r * 0.35, -body.r * 0.35, body.r * 0.2, 0, 0, body.r);
    grad.addColorStop(0, shade(mat.fill, 34 + flash));
    grad.addColorStop(1, shade(mat.fill, -12 + flash));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, body.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = mat.edge;
    ctx.stroke();
    if (body.wheel) {
      ctx.strokeStyle = mat.edge;
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (body.r - 5), Math.sin(a) * (body.r - 5));
        ctx.stroke();
      }
      ctx.fillStyle = body.motor ? "#ffb84d" : "#dfe9f2";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (body.orb) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(-body.r * 0.35, -body.r * 0.4, body.r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    if (body.buoyant) {
      ctx.strokeStyle = mat.edge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, body.r);
      ctx.lineTo(0, body.r + 16);
      ctx.stroke();
    }
  } else {
    const hw = body.w / 2;
    const hh = body.h / 2;
    const grad = ctx.createLinearGradient(0, -hh, 0, hh);
    grad.addColorStop(0, shade(mat.fill, 26 + flash));
    grad.addColorStop(1, shade(mat.fill, -14 + flash));
    ctx.fillStyle = grad;
    ctx.fillRect(-hw, -hh, body.w, body.h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = mat.edge;
    ctx.strokeRect(-hw, -hh, body.w, body.h);
    if (body.material === "wood" || body.material === "crate") {
      ctx.strokeStyle = "rgba(90,58,24,0.5)";
      ctx.lineWidth = 1.6;
      for (let i = 1; i < 4; i++) {
        const y = -hh + (body.h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(-hw + 4, y);
        ctx.bezierCurveTo(-hw / 2, y + 3, hw / 2, y - 3, hw - 4, y);
        ctx.stroke();
      }
      if (body.material === "crate") {
        ctx.beginPath();
        ctx.moveTo(-hw + 3, -hh + 3);
        ctx.lineTo(hw - 3, hh - 3);
        ctx.moveTo(hw - 3, -hh + 3);
        ctx.lineTo(-hw + 3, hh - 3);
        ctx.stroke();
      }
    } else if (body.material === "steel") {
      ctx.fillStyle = "rgba(40,55,70,0.65)";
      for (const sx of [-hw + 10, hw - 10]) {
        for (const sy of [-hh + 7, hh - 7]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (body.material === "stone") {
      ctx.fillStyle = "rgba(70,66,60,0.35)";
      for (let i = 0; i < 7; i++) {
        const sx = -hw + ((i * 37) % Math.max(8, body.w - 10)) + 5;
        const sy = -hh + ((i * 23) % Math.max(8, body.h - 10)) + 5;
        ctx.fillRect(sx, sy, 4, 3);
      }
    } else if (body.material === "glass") {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.moveTo(-hw + 8, hh - 3);
      ctx.lineTo(-hw + 30, -hh + 3);
      ctx.lineTo(-hw + 44, -hh + 3);
      ctx.lineTo(-hw + 22, hh - 3);
      ctx.closePath();
      ctx.fill();
    } else if (body.material === "barrel") {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BOOM", 0, 5);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(-hw, -hh + 6, body.w, 4);
      ctx.fillRect(-hw, hh - 10, body.w, 4);
    }
  }
  ctx.restore();
}

export function drawJoint(ctx, joint) {
  const pa = localToWorld(joint.a, joint.localA);
  const pb = localToWorld(joint.b, joint.localB);
  ctx.save();
  if (joint.kind === "rope") {
    ctx.strokeStyle = "#6b4f2a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    const sag = Math.min(26, Math.hypot(pb.x - pa.x, pb.y - pa.y) * 0.08);
    ctx.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + sag, pb.x, pb.y);
    ctx.stroke();
  } else if (joint.kind === "spring") {
    ctx.strokeStyle = "#54677c";
    ctx.lineWidth = 3;
    const steps = 10;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = pa.x + (pb.x - pa.x) * t;
      const y = pa.y + (pb.y - pa.y) * t;
      const off = (i % 2 === 0 ? -1 : 1) * 7;
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const len = Math.hypot(dx, dy) || 1;
      ctx.lineTo(x + (-dy / len) * off, y + (dx / len) * off);
    }
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#2b3540";
    for (const p of [pa, pb]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawForceArrows(ctx, bodies) {
  ctx.save();
  ctx.strokeStyle = "#ff5c8a";
  ctx.fillStyle = "#ff5c8a";
  ctx.lineWidth = 2.4;
  for (const b of bodies) {
    if (b.static || b.sleeping) continue;
    const len = Math.min(70, Math.hypot(b.vx, b.vy) * 0.12);
    if (len < 6) continue;
    const ang = Math.atan2(b.vy, b.vx);
    const ex = b.x + Math.cos(ang) * len;
    const ey = b.y + Math.sin(ang) * len;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang - 0.45) * 9, ey - Math.sin(ang - 0.45) * 9);
    ctx.lineTo(ex - Math.cos(ang + 0.45) * 9, ey - Math.sin(ang + 0.45) * 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGoalZone(ctx, zone, delivered) {
  ctx.save();
  ctx.fillStyle = delivered ? "rgba(123,228,149,0.35)" : "rgba(255,215,94,0.28)";
  ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
  ctx.strokeStyle = delivered ? "#7be495" : "#ffd75e";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
  ctx.setLineDash([]);
  ctx.fillStyle = "#5c4a12";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(delivered ? "ORB DELIVERED!" : "ORB GOAL", zone.x + zone.w / 2, zone.y + 24);
  ctx.restore();
}

export function drawGhost(ctx, part, x, y, angle) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(x, y);
  ctx.rotate(angle);
  const mat = MATERIALS[part.material] || MATERIALS.wood;
  ctx.fillStyle = mat.fill;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  if (part.shape === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, part.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(-part.w / 2, -part.h / 2, part.w, part.h);
    ctx.strokeRect(-part.w / 2, -part.h / 2, part.w, part.h);
  }
  ctx.restore();
}
