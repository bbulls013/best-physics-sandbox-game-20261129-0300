// Heads-up display drawn on the canvas: the part toolbar, tool buttons,
// preset scene menu, simulation controls and the challenge meters. Buttons
// are laid out once here so input.js can hit-test the same rectangles.

import { PARTS, TOOLS, PALETTE, MATERIALS } from "./config.js";
import { PRESETS } from "./presets.js";
import { toolHint } from "./tools.js";

export const LAYOUT = {
  toolbarX: 10,
  toolbarY: 64,
  cellW: 96,
  cellH: 52,
  cols: 2,
  topBarH: 54,
  presetY: 470,
};

export function partCells() {
  const cells = [];
  PARTS.forEach((part, i) => {
    const col = i % LAYOUT.cols;
    const row = Math.floor(i / LAYOUT.cols);
    cells.push({
      part,
      x: LAYOUT.toolbarX + col * (LAYOUT.cellW + 6),
      y: LAYOUT.toolbarY + row * (LAYOUT.cellH + 6),
      w: LAYOUT.cellW,
      h: LAYOUT.cellH,
    });
  });
  return cells;
}

export function toolCells() {
  const cells = [];
  TOOLS.forEach((tool, i) => {
    cells.push({
      tool,
      x: 10 + i * 118,
      y: 8,
      w: 112,
      h: 38,
    });
  });
  return cells;
}

export function presetCells() {
  return PRESETS.map((preset, i) => ({
    preset,
    x: LAYOUT.toolbarX,
    y: LAYOUT.presetY + i * 36,
    w: 198,
    h: 31,
  }));
}

export function controlCells() {
  return [
    { id: "pause", label: "Pause", x: 724, y: 8, w: 92, h: 38 },
    { id: "slow", label: "Slow-mo", x: 822, y: 8, w: 92, h: 38 },
    { id: "forces", label: "Forces", x: 920, y: 8, w: 92, h: 38 },
    { id: "gravity", label: "Gravity", x: 1018, y: 8, w: 92, h: 38 },
    { id: "clear", label: "Clear", x: 1116, y: 8, w: 92, h: 38 },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelButton(ctx, x, y, w, h, active) {
  ctx.fillStyle = active ? "#2e5f86" : PALETTE.panel;
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = active ? PALETTE.accent : PALETTE.panelEdge;
  ctx.lineWidth = active ? 2.4 : 1.4;
  ctx.stroke();
}

function miniPartIcon(ctx, part, cx, cy) {
  const mat = MATERIALS[part.material] || MATERIALS.wood;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = mat.fill;
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  if (part.shape === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(14, part.r * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (part.wheel) {
      ctx.fillStyle = part.motor ? "#ffb84d" : "#dfe9f2";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const w = Math.min(40, part.w * 0.32);
    const h = Math.min(20, Math.max(7, part.h * 0.32));
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

export function drawHud(ctx, world, tools, activePreset) {
  ctx.save();
  // Tool buttons across the top.
  for (const cell of toolCells()) {
    panelButton(ctx, cell.x, cell.y, cell.w, cell.h, tools.tool === cell.tool.id);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${cell.tool.name} [${cell.tool.hotkey}]`, cell.x + cell.w / 2, cell.y + 24);
  }
  // Simulation controls.
  const activeMap = {
    pause: world.paused,
    slow: world.slowMotion,
    forces: tools.showForces,
    gravity: world.gravityScale !== 1,
    clear: false,
  };
  for (const cell of controlCells()) {
    panelButton(ctx, cell.x, cell.y, cell.w, cell.h, activeMap[cell.id]);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    const label = cell.id === "gravity" ? `Gravity ${world.gravityScale.toFixed(1)}x` : cell.label;
    ctx.fillText(label, cell.x + cell.w / 2, cell.y + 24);
  }
  // Part toolbar on the left.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 4, LAYOUT.toolbarY - 6, 212, 404, 9);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("BUILD PARTS", 14, LAYOUT.toolbarY + 2);
  for (const cell of partCells()) {
    const active = tools.partId === cell.part.id && tools.tool === "place";
    panelButton(ctx, cell.x, cell.y + 8, cell.w, cell.h, active);
    miniPartIcon(ctx, cell.part, cell.x + 22, cell.y + 8 + cell.h / 2);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 11.5px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(cell.part.name, cell.x + 42, cell.y + 8 + 24);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = "10.5px sans-serif";
    ctx.fillText(`key ${cell.part.hotkey}`, cell.x + 42, cell.y + 8 + 40);
  }
  // Preset scenes.
  ctx.fillStyle = PALETTE.accent;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("SCENES", 14, LAYOUT.presetY - 8);
  for (const cell of presetCells()) {
    panelButton(ctx, cell.x, cell.y, cell.w, cell.h, activePreset === cell.preset.id);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(cell.preset.name, cell.x + 9, cell.y + 20);
  }
  // Meters on the right.
  const mx = 1052;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, mx, 58, 218, 128, 9);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("TUMBLEWORKS", mx + 12, 82);
  ctx.fillStyle = PALETTE.text;
  ctx.font = "13px sans-serif";
  ctx.fillText(`Parts in play: ${world.bodies.length}`, mx + 12, 106);
  ctx.fillText(`Moving now: ${world.movingCount()}`, mx + 12, 126);
  ctx.fillText(`Tower height: ${world.towerHeight()} dm`, mx + 12, 146);
  ctx.fillText(`Topple score: ${world.toppleScore}`, mx + 12, 166);
  if (world.orbDelivered) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("Challenge complete!", mx + 12, 184);
  }
  // Hint line at the bottom.
  ctx.fillStyle = "rgba(16,24,32,0.82)";
  roundRect(ctx, 224, 686, 1046, 26, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "12.5px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${toolHint(tools)}  ·  A/D drive motors  ·  Space pause  ·  Z slow-mo  ·  F forces`, 236, 704);
  ctx.restore();
}

export function hitCell(cells, x, y) {
  for (const cell of cells) {
    const cy = cell.part ? cell.y + 8 : cell.y;
    if (x >= cell.x && x <= cell.x + cell.w && y >= cy && y <= cy + cell.h) return cell;
  }
  return null;
}
