// Deterministic screenshot scenes: ?shot=cover|build|challenge|chaos&seed=1
// builds a fixed arrangement and steps the physics a fixed number of frames,
// so the maker's screenshots show the game mid-action, the same every load.

import { WORLD } from "./config.js";
import { makeRng } from "./random.js";
import { loadPreset } from "./presets.js";

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get("shot") || "", seed: Number(params.get("seed") || 1) };
}

function stepWorld(world, frames) {
  for (let i = 0; i < frames; i++) world.step(WORLD.fixedStep);
}

export function buildShotScene(world, shot, seed) {
  const rng = makeRng(seed * 7919 + 13);
  if (shot === "cover") {
    loadPreset(world, "tower");
    // Swing the wrecking ball into the tower so the shot catches the collapse.
    const ball = world.bodies.find((b) => b.partId === "ball");
    if (ball) { ball.vx = 520; ball.vy = 60; }
    world.spawn("crate", 640, 300);
    world.spawn("crate", 660, 240);
    world.spawn("ball", 560, 180);
    stepWorld(world, 150);
    return "tower";
  }
  if (shot === "build") {
    loadPreset(world, "vehicle");
    world.motorTorque = 1;
    stepWorld(world, 130);
    world.motorTorque = 0;
    return "vehicle";
  }
  if (shot === "challenge") {
    loadPreset(world, "orb");
    const orb = world.bodies.find((b) => b.orb);
    if (orb) { orb.vx = 240; }
    stepWorld(world, 110);
    return "orb";
  }
  if (shot === "chaos") {
    world.clear();
    for (let i = 0; i < 9; i++) {
      world.spawn("crate", 420 + (i % 3) * 50, WORLD.groundY - 23 - Math.floor(i / 3) * 48);
    }
    world.spawn("barrel", 560, WORLD.groundY - 27);
    world.spawn("barrel", 610, WORLD.groundY - 27);
    for (let i = 0; i < 12; i++) {
      const b = world.spawn(i % 3 === 0 ? "balloon" : "ball", 300 + rng() * 700, 120 + rng() * 160);
      if (b) b.vx = (rng() - 0.5) * 160;
    }
    const springAnchor = world.spawn("block", 820, 200, 0, { static: true });
    const bob = world.spawn("block", 820, 330);
    world.addJoint("spring", springAnchor, bob, 820, 200, 820, 330);
    stepWorld(world, 90);
    const barrel = world.bodies.find((b) => b.explosive);
    if (barrel) world.explode(barrel);
    stepWorld(world, 26);
    return "empty";
  }
  return "";
}
