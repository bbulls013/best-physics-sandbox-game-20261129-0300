// Ready-made scenes the player can load, break and improve: a castle tower to
// topple, a spring catapult, a rope bridge, a motor vehicle course, and the
// golden-orb delivery challenge. Each builder returns the bodies it made.

import { WORLD } from "./config.js";

export const PRESETS = [
  { id: "tower", name: "Castle Tower", blurb: "Topple it with a wrecking ball" },
  { id: "catapult", name: "Spring Catapult", blurb: "Launch crates at the tower" },
  { id: "bridge", name: "Rope Bridge", blurb: "Cross the gorge with the orb" },
  { id: "vehicle", name: "Vehicle Course", blurb: "Drive with A / D over the ramps" },
  { id: "orb", name: "Orb Delivery", blurb: "Get the golden orb into the zone" },
  { id: "empty", name: "Empty Yard", blurb: "A clean slate to build on" },
];

function stackTower(world, baseX, rows) {
  const made = [];
  for (let row = 0; row < rows; row++) {
    const y = WORLD.groundY - 23 - row * 47;
    const offset = row % 2 === 0 ? 0 : 24;
    for (let col = -1; col <= 1; col++) {
      made.push(world.spawn("crate", baseX + col * 48 + offset, y));
    }
  }
  made.push(world.spawn("plank", baseX, WORLD.groundY - 23 - rows * 47 - 4));
  made.push(world.spawn("block", baseX, WORLD.groundY - 23 - rows * 47 - 34));
  return made;
}

export function buildTowerScene(world) {
  world.clear();
  stackTower(world, 880, 6);
  const ball = world.spawn("ball", 470, 250);
  ball.r = 40;
  ball.mass *= 2.4;
  ball.invMass = 1 / ball.mass;
  const anchor = world.spawn("block", 470, 120, 0, { static: true });
  world.addJoint("rope", anchor, ball, 470, 120, 470, 250);
  world.spawn("barrel", 1080, WORLD.groundY - 27);
  world.spawn("barrel", 1130, WORLD.groundY - 27);
}

export function buildCatapultScene(world) {
  world.clear();
  stackTower(world, 1010, 5);
  const base = world.spawn("beam", 300, WORLD.groundY - 11);
  base.static = true; base.invMass = 0; base.invInertia = 0;
  const arm = world.spawn("plank", 300, WORLD.groundY - 70, -0.9);
  world.addJoint("axle", base, arm, 300, WORLD.groundY - 40, 300, WORLD.groundY - 70);
  const springAnchor = world.spawn("block", 210, WORLD.groundY - 20, 0, { static: true });
  world.addJoint("spring", springAnchor, arm, 210, WORLD.groundY - 20, 240, WORLD.groundY - 110);
  world.spawn("crate", 350, WORLD.groundY - 120);
  world.spawn("crate", 430, WORLD.groundY - 23);
  world.spawn("crate", 430, WORLD.groundY - 70);
  world.spawn("ball", 520, WORLD.groundY - 24);
}

export function buildBridgeScene(world) {
  world.clear();
  const left = world.spawn("block", 180, WORLD.groundY - 90, 0, { static: true });
  const right = world.spawn("block", 1100, WORLD.groundY - 90, 0, { static: true });
  let prev = left;
  let prevX = 212;
  for (let i = 0; i < 9; i++) {
    const x = 280 + i * 92;
    const seg = world.spawn("plank", x, WORLD.groundY - 120 + Math.sin(i / 8 * Math.PI) * 26);
    seg.w = 96;
    world.addJoint("rope", prev, seg, prevX, WORLD.groundY - 110, x - 44, seg.y);
    prev = seg;
    prevX = x + 44;
  }
  world.addJoint("rope", prev, right, prevX, WORLD.groundY - 110, 1068, WORLD.groundY - 110);
  world.spawn("orb", 180, WORLD.groundY - 140);
  world.goalZone = { x: 1030, y: WORLD.groundY - 220, w: 150, h: 220 };
}

export function buildVehicleScene(world) {
  world.clear();
  world.spawn("ramp", 620, WORLD.groundY - 60, -0.42);
  world.spawn("ramp", 900, WORLD.groundY - 130, 0.3);
  const deck = world.spawn("plank", 300, WORLD.groundY - 90);
  const rear = world.spawn("motor", 245, WORLD.groundY - 55);
  const front = world.spawn("wheel", 355, WORLD.groundY - 55);
  world.addJoint("axle", deck, rear, 245, WORLD.groundY - 80, 245, WORLD.groundY - 55);
  world.addJoint("axle", deck, front, 355, WORLD.groundY - 80, 355, WORLD.groundY - 55);
  world.spawn("crate", 300, WORLD.groundY - 125);
  world.spawn("barrel", 1080, WORLD.groundY - 27);
  stackTower(world, 1150, 3);
}

export function buildOrbScene(world) {
  world.clear();
  world.spawn("ramp", 420, WORLD.groundY - 70, -0.35);
  world.spawn("beam", 700, WORLD.groundY - 160, 0.12);
  const seesaw = world.spawn("plank", 700, WORLD.groundY - 40);
  const pivot = world.spawn("block", 700, WORLD.groundY - 20, 0, { static: true });
  world.addJoint("axle", pivot, seesaw, 700, WORLD.groundY - 40, 700, WORLD.groundY - 40);
  world.spawn("orb", 330, WORLD.groundY - 160);
  world.spawn("balloon", 980, WORLD.groundY - 240);
  world.goalZone = { x: 1000, y: WORLD.groundY - 180, w: 170, h: 180 };
}

export function loadPreset(world, id) {
  if (id === "tower") buildTowerScene(world);
  else if (id === "catapult") buildCatapultScene(world);
  else if (id === "bridge") buildBridgeScene(world);
  else if (id === "vehicle") buildVehicleScene(world);
  else if (id === "orb") buildOrbScene(world);
  else world.clear();
}
