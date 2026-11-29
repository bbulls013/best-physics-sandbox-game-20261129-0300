// Toolbar state: which tool is active, which part is selected, the placement
// ghost (with grid snap and rotation), and the two-click joint tools.

import { PARTS, TOOLS } from "./config.js";

export class ToolState {
  constructor() {
    this.tool = "place";
    this.partId = "crate";
    this.angle = 0;
    this.snap = true;
    this.grid = 12;
    this.jointFirst = null; // {body, x, y} waiting for the second click
    this.dragBody = null;
    this.dragOffset = { x: 0, y: 0 };
    this.showForces = false;
  }

  part() {
    return PARTS.find((p) => p.id === this.partId) || PARTS[0];
  }

  toolDef() {
    return TOOLS.find((t) => t.id === this.tool) || TOOLS[0];
  }

  snapPoint(x, y) {
    if (!this.snap) return { x, y };
    return {
      x: Math.round(x / this.grid) * this.grid,
      y: Math.round(y / this.grid) * this.grid,
    };
  }

  rotate(step) {
    this.angle += step;
    const full = Math.PI * 2;
    this.angle = ((this.angle % full) + full) % full;
  }

  cancelJoint() {
    this.jointFirst = null;
  }

  isJointTool() {
    return this.tool === "rope" || this.tool === "spring" || this.tool === "weld";
  }
}

export function toolHint(state) {
  switch (state.tool) {
    case "place": return "Click to place · Q/E rotate · G glass · wheel = size of stack";
    case "drag": return "Hold a part and throw it · release to let go";
    case "rope": return "Click two parts to tie a rope between them";
    case "spring": return "Click two parts to link them with a spring";
    case "weld": return "Click two parts to weld them rigidly";
    case "erase": return "Click a part to remove it";
    default: return "";
  }
}
