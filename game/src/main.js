// Tumbleworks entry point: wires the world, tools, input and renderer into a
// fixed-step game loop, loads the opening scene, and announces state changes
// to the screen-reader status line.

import { WORLD } from "./config.js";
import { World } from "./world.js";
import { ToolState } from "./tools.js";
import { Input } from "./input.js";
import { loadPreset } from "./presets.js";
import { shotFromUrl, buildShotScene } from "./shots.js";
import {
  drawBackdrop, drawBody, drawJoint, drawParticles,
  drawForceArrows, drawGoalZone, drawGhost,
} from "./render.js";
import { drawHud } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");

canvas.width = WORLD.width;
canvas.height = WORLD.height;

const world = new World();
const tools = new ToolState();
let activePreset = "tower";

const input = new Input(canvas, world, tools, (id) => {
  activePreset = id;
  status.textContent = `Scene loaded: ${id}. ${world.bodies.length} parts in play.`;
});

const { shot, seed } = shotFromUrl();
if (shot) {
  activePreset = buildShotScene(world, shot, seed) || activePreset;
  if (shot === "challenge") tools.showForces = true;
} else {
  loadPreset(world, "tower");
}

let last = performance.now();
let accumulator = 0;
let lastAnnounced = "";

function frame(now) {
  const elapsed = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.motorTorque = input.motorInput();
  const speed = world.slowMotion ? 0.32 : 1;
  accumulator += elapsed * speed;
  while (accumulator >= WORLD.fixedStep) {
    world.step(WORLD.fixedStep);
    accumulator -= WORLD.fixedStep;
  }
  draw();
  const note = world.orbDelivered
    ? "Golden orb delivered. Challenge complete."
    : `${world.bodies.length} parts, ${world.movingCount()} moving, tower ${world.towerHeight()} decimetres.`;
  if (note !== lastAnnounced) {
    status.textContent = note;
    lastAnnounced = note;
  }
  requestAnimationFrame(frame);
}

function draw() {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate(Math.sin(world.time * 91) * s * 0.5, Math.cos(world.time * 83) * s * 0.4);
  }
  drawBackdrop(ctx, WORLD.width, WORLD.height);
  if (world.goalZone) drawGoalZone(ctx, world.goalZone, world.orbDelivered);
  for (const joint of world.joints) drawJoint(ctx, joint);
  for (const body of world.bodies) drawBody(ctx, body);
  drawParticles(ctx, world.particles);
  if (tools.showForces) drawForceArrows(ctx, world.bodies);
  if (tools.jointFirst) {
    ctx.strokeStyle = "#ffb84d";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(tools.jointFirst.x, tools.jointFirst.y);
    ctx.lineTo(input.mouse.x, input.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (tools.tool === "place" && input.mouse.x >= 222 && input.mouse.y >= 56) {
    const at = tools.snapPoint(input.mouse.x, input.mouse.y);
    const part = tools.part();
    drawGhost(ctx, part, at.x, at.y, tools.angle + (part.presetAngle || 0));
  }
  ctx.restore();
  drawHud(ctx, world, tools, activePreset);
}

requestAnimationFrame(frame);
