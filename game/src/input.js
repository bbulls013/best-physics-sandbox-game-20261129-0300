// Mouse and keyboard input: toolbar clicks, part placement with the ghost,
// grab-and-throw dragging, two-click joint creation, erasing, and hotkeys.

import { PARTS, TOOLS } from "./config.js";
import { partCells, toolCells, presetCells, controlCells, hitCell } from "./hud.js";
import { loadPreset } from "./presets.js";

export class Input {
  constructor(canvas, world, tools, onPreset) {
    this.canvas = canvas;
    this.world = world;
    this.tools = tools;
    this.onPreset = onPreset;
    this.mouse = { x: 640, y: 360, down: false };
    this.keys = new Set();
    canvas.addEventListener("pointermove", (e) => this.onMove(e));
    canvas.addEventListener("pointerdown", (e) => this.onDown(e));
    window.addEventListener("pointerup", () => this.onUp());
    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.tools.rotate(e.deltaY > 0 ? 0.12 : -0.12);
    }, { passive: false });
  }

  toWorld(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  onMove(e) {
    const p = this.toWorld(e);
    this.mouse.x = p.x;
    this.mouse.y = p.y;
    const drag = this.tools.dragBody;
    if (drag && this.mouse.down) {
      const tx = p.x - this.tools.dragOffset.x;
      const ty = p.y - this.tools.dragOffset.y;
      drag.vx = (tx - drag.x) * 14;
      drag.vy = (ty - drag.y) * 14;
      drag.spin *= 0.9;
      drag.sleeping = false;
    }
  }

  onDown(e) {
    const p = this.toWorld(e);
    this.mouse.down = true;
    this.mouse.x = p.x;
    this.mouse.y = p.y;
    const world = this.world;
    const tools = this.tools;
    const partHit = hitCell(partCells(), p.x, p.y);
    if (partHit) { tools.partId = partHit.part.id; tools.tool = "place"; tools.cancelJoint(); return; }
    const toolHit = hitCell(toolCells(), p.x, p.y);
    if (toolHit) { tools.tool = toolHit.tool.id; tools.cancelJoint(); return; }
    const presetHit = hitCell(presetCells(), p.x, p.y);
    if (presetHit) { loadPreset(world, presetHit.preset.id); this.onPreset(presetHit.preset.id); return; }
    const controlHit = hitCell(controlCells(), p.x, p.y);
    if (controlHit) { this.runControl(controlHit.id); return; }
    if (p.x < 222 || p.y < 56) return; // clicks on panels never spawn parts
    if (tools.tool === "place") {
      const at = tools.snapPoint(p.x, p.y);
      const part = tools.part();
      const angle = tools.angle + (part.presetAngle || 0);
      world.spawn(part.id, at.x, at.y, angle);
    } else if (tools.tool === "drag") {
      const body = world.bodyAt(p.x, p.y);
      if (body && !body.static) {
        tools.dragBody = body;
        tools.dragOffset = { x: p.x - body.x, y: p.y - body.y };
        body.sleeping = false;
      }
    } else if (tools.tool === "erase") {
      const body = world.bodyAt(p.x, p.y);
      if (body) world.removeBody(body);
    } else if (tools.isJointTool()) {
      const body = world.bodyAt(p.x, p.y);
      if (!body) { tools.cancelJoint(); return; }
      if (!tools.jointFirst) {
        tools.jointFirst = { body, x: p.x, y: p.y };
      } else if (tools.jointFirst.body !== body) {
        world.addJoint(tools.tool, tools.jointFirst.body, body, tools.jointFirst.x, tools.jointFirst.y, p.x, p.y);
        tools.cancelJoint();
      }
    }
  }

  onUp() {
    this.mouse.down = false;
    this.tools.dragBody = null;
  }

  runControl(id) {
    const world = this.world;
    if (id === "pause") world.paused = !world.paused;
    else if (id === "slow") world.slowMotion = !world.slowMotion;
    else if (id === "forces") this.tools.showForces = !this.tools.showForces;
    else if (id === "gravity") {
      const steps = [1, 0.5, 0.2, 1.6];
      const i = steps.indexOf(world.gravityScale);
      world.gravityScale = steps[(i + 1) % steps.length];
    } else if (id === "clear") world.clear();
  }

  onKey(e, down) {
    const key = e.key.toLowerCase();
    if (down) this.keys.add(key); else this.keys.delete(key);
    if (!down) return;
    const tools = this.tools;
    const world = this.world;
    for (const part of PARTS) {
      if (key === part.hotkey.toLowerCase()) { tools.partId = part.id; tools.tool = "place"; }
    }
    for (const tool of TOOLS) {
      if (key === tool.hotkey.toLowerCase()) { tools.tool = tool.id; tools.cancelJoint(); }
    }
    if (key === "q") tools.rotate(-0.15);
    if (key === "e") tools.rotate(0.15);
    if (key === " ") { world.paused = !world.paused; e.preventDefault(); }
    if (key === "z") world.slowMotion = !world.slowMotion;
    if (key === "f") tools.showForces = !tools.showForces;
    if (key === "c") world.clear();
    if (key === "escape") tools.cancelJoint();
  }

  motorInput() {
    let torque = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) torque -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) torque += 1;
    return torque;
  }
}
