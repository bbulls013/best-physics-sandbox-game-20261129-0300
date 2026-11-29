// Tumbleworks shared configuration: world scale, materials, the part catalog
// the toolbar offers, and the colour palette every renderer pass agrees on.

export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 648,
  gravity: 1500, // px / s^2, tuned so a crate feels heavy but snappy
  fixedStep: 1 / 120,
  maxBodies: 260,
};

export const MATERIALS = {
  wood:   { density: 1.0, friction: 0.62, restitution: 0.12, fill: "#b07a3f", edge: "#7c5326", label: "Wood" },
  crate:  { density: 0.9, friction: 0.58, restitution: 0.10, fill: "#c98d4b", edge: "#8a5c28", label: "Crate" },
  steel:  { density: 2.6, friction: 0.38, restitution: 0.22, fill: "#8fa3b8", edge: "#5b7186", label: "Steel" },
  stone:  { density: 3.1, friction: 0.74, restitution: 0.06, fill: "#9a958c", edge: "#6b665e", label: "Stone" },
  rubber: { density: 0.7, friction: 0.92, restitution: 0.62, fill: "#3c4653", edge: "#20262e", label: "Rubber" },
  glass:  { density: 0.8, friction: 0.24, restitution: 0.34, fill: "#bfe6f2", edge: "#6fb3c9", label: "Glass" },
  barrel: { density: 1.1, friction: 0.5,  restitution: 0.18, fill: "#d9534f", edge: "#93332f", label: "Boom barrel" },
  orb:    { density: 1.4, friction: 0.3,  restitution: 0.48, fill: "#ffd75e", edge: "#c79a1e", label: "Golden orb" },
  balloon:{ density: 0.16, friction: 0.2, restitution: 0.4,  fill: "#ef7fb1", edge: "#b84f82", label: "Balloon" },
};

// Every spawnable part: shape, size in px, material, toolbar label and hotkey.
export const PARTS = [
  { id: "crate",   name: "Crate",      hotkey: "1", shape: "box",    w: 46,  h: 46,  material: "crate" },
  { id: "plank",   name: "Plank",      hotkey: "2", shape: "box",    w: 150, h: 18,  material: "wood" },
  { id: "beam",    name: "Steel beam", hotkey: "3", shape: "box",    w: 190, h: 22,  material: "steel" },
  { id: "block",   name: "Stone block",hotkey: "4", shape: "box",    w: 64,  h: 40,  material: "stone" },
  { id: "ball",    name: "Ball",       hotkey: "5", shape: "circle", r: 24,        material: "rubber" },
  { id: "wheel",   name: "Wheel",      hotkey: "6", shape: "circle", r: 30,        material: "rubber", wheel: true },
  { id: "motor",   name: "Motor wheel",hotkey: "7", shape: "circle", r: 32,        material: "steel",  wheel: true, motor: true },
  { id: "barrel",  name: "Boom barrel",hotkey: "8", shape: "box",    w: 40,  h: 54,  material: "barrel", explosive: true },
  { id: "balloon", name: "Balloon",    hotkey: "9", shape: "circle", r: 26,        material: "balloon", buoyant: true },
  { id: "orb",     name: "Golden orb", hotkey: "0", shape: "circle", r: 20,        material: "orb", orb: true },
  { id: "glass",   name: "Glass pane", hotkey: "G", shape: "box",    w: 90,  h: 12,  material: "glass" },
  { id: "ramp",    name: "Ramp",       hotkey: "V", shape: "box",    w: 170, h: 16,  material: "wood", presetAngle: -0.42 },
];

export const TOOLS = [
  { id: "place",  name: "Place part", hotkey: "B" },
  { id: "drag",   name: "Grab / drag", hotkey: "H" },
  { id: "rope",   name: "Rope joint", hotkey: "R" },
  { id: "spring", name: "Spring joint", hotkey: "S" },
  { id: "weld",   name: "Weld joint", hotkey: "W" },
  { id: "erase",  name: "Erase", hotkey: "X" },
];

export const PALETTE = {
  skyTop: "#79b5e0",
  skyBottom: "#dceefb",
  farHill: "#a8c8a0",
  nearHill: "#7fae74",
  ground: "#6d8f57",
  groundEdge: "#55703f",
  panel: "rgba(16, 24, 32, 0.88)",
  panelEdge: "#3d5a74",
  text: "#f2f7fc",
  dim: "#a9bfd2",
  accent: "#ffb84d",
  good: "#7be495",
  bad: "#ff7b72",
};
