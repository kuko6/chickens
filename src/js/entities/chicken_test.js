// Physics tests do not render; provide only the offscreen canvas used at import.
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const { Chicken } = await import("./chicken.js");
const { RemoteChicken } = await import("./remote-chicken.js");
delete globalThis.document;
import { Cluck } from "./cluck.js";
import { Obstacle } from "./obstacle.js";
import { CHICKEN_MOVEMENT_SCALE } from "./chicken-scale.js";

const assets = { spriteSets: { default: { spriteWidth: 20, spriteHeight: 20 }, alternate: { spriteWidth: 20, spriteHeight: 20 } } };
const bounds = { width: 800, height: 400 };
function near(actual, expected) {
  if (Math.abs(actual - expected) > 1e-8) throw Error(`Expected ${expected}, got ${actual}`);
}

Deno.test("small chickens retain size across appearances and proportional diagonal movement", () => {
  const chicken = new Chicken({ isDown: (key) => key === "right" || key === "down" }, assets, bounds);
  const remote = new RemoteChicken(assets);
  for (const player of [chicken, remote]) {
    player.setSpriteSet("alternate");
    near(player.width, 50);
    near(player.height, 50);
  }
  const x = chicken.x;
  const y = chicken.y;
  chicken.update(1 / 60);
  near(Math.hypot(chicken.x - x, chicken.y - y), 4 * CHICKEN_MOVEMENT_SCALE);
  near(chicken.minY + chicken.height, 236);
  near(chicken.maxY + chicken.height, bounds.height);
});

Deno.test("scaled jumps and glides preserve timing and proportional height at runner speeds", () => {
  for (const speed of [3, 10, 20]) {
    for (const holdFrames of [1, 8, 120]) {
      let frame = 0;
      const input = { isDown: (key) => key === "jump" && frame < holdFrames };
      const small = new Chicken(input, assets, bounds);
      const original = new Chicken(input, assets, bounds);
      for (const key of ["jumpForce", "gravity", "jumpHoldBoost", "glideGravity", "glideMaxFallSpeed"]) {
        original[key] /= CHICKEN_MOVEMENT_SCALE;
      }
      small.gameSpeed = original.gameSpeed = speed * CHICKEN_MOVEMENT_SCALE;
      let landed = false;
      for (; frame < 200; frame++) {
        small.update(1 / 60);
        original.update(1 / 60);
        near(small.airY, original.airY * CHICKEN_MOVEMENT_SCALE);
        if (small.isGliding !== original.isGliding) throw Error("Glide timing changed");
        if (!small.isJumping) { landed = true; break; }
      }
      if (!landed) throw Error("Chicken did not land");
    }
  }
});

Deno.test("small chicken collides on the ground and clears fences while jumping", () => {
  const chicken = new Chicken({ isDown: () => false }, assets, bounds);
  const fence = new Obstacle(chicken.x, 208, {}, 3, 16, [{ startRow: 0, tiles: [0, 1, 2, 3] }]);
  if (!fence.collides(chicken)) throw Error("Grounded chicken missed fence");
  chicken.airY = -11 * CHICKEN_MOVEMENT_SCALE;
  if (fence.collides(chicken)) throw Error("Airborne chicken did not clear fence");
  chicken.airY = 0;
  chicken.x = fence.x - chicken.width;
  if (fence.collides(chicken)) throw Error("Collision outside the smaller chicken");
});

Deno.test("a remote chicken dies exactly where the player crashed", () => {
  const remote = new RemoteChicken(assets);
  const state = { x: 900, y: 250, a: 0, f: true, p: "run", c: 0, fr: 0 };
  remote.applyState(state);
  remote.applyState({ ...state, x: 960, y: 260, a: -4, dead: true });
  remote.interpolate();
  near(remote.x, 960);
  near(remote.y, 260);
  near(remote.airY, -4);

  remote.applyState({ ...state, x: 100 }); // back in the lobby
  if (!remote.dead) throw Error("Dead chicken came back to life during the race");
});

Deno.test("holding cluck repeats it, and other players hear every one", () => {
  let localPlays = 0;
  let remotePlays = 0;
  const cluckAssets = (onPlay) => ({
    spriteSets: {
      default: {
        spriteWidth: 20, spriteHeight: 20,
        cluck: { calls: [[2, 5], [8, 12]], sound: { play: () => { onPlay(); return Promise.resolve(); } } },
      },
    },
  });
  const chicken = new Chicken({ isDown: (key) => key === "cluck" }, cluckAssets(() => localPlays++), bounds);
  const remote = new RemoteChicken(cluckAssets(() => remotePlays++));
  const state = () => ({ x: 0, y: 250, a: 0, f: true, p: "idle", c: chicken.cluckCount, fr: 0 });

  remote.applyState(state());
  let stretched = 0;
  let sent = state();
  for (let tick = 0; tick < 100; tick++) {
    chicken.update(1 / 60);
    if (tick % 3 === 0) sent = state(); // states arrive less often than the game ticks
    remote.applyState(sent);
    remote.interpolate();
    stretched = Math.max(stretched, remote.cluck?.stretch ?? 0);
  }
  if (localPlays < 2) throw Error("Cluck did not repeat");
  if (remotePlays !== localPlays) throw Error(`Other players heard ${remotePlays} of ${localPlays} clucks`);
  if (stretched < 0.5) throw Error("Chicken did not stretch");

  // back in the lobby the count starts over
  remote.applyState({ ...state(), c: 0 });
  if (remotePlays !== localPlays) throw Error("Scene change caused a cluck");
});

Deno.test("cluck marks show only during a call and alternate short and long", () => {
  const cluck = new Cluck([[2, 20]]);
  const frames = [];
  for (let tick = 0; tick < 21; tick++) {
    frames.push(cluck.markFrame);
    cluck.update();
  }
  const expected = [null, null, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, null];
  if (JSON.stringify(frames) !== JSON.stringify(expected)) {
    throw Error(`Expected frames ${JSON.stringify(expected)}, got ${JSON.stringify(frames)}`);
  }
});

Deno.test("idle chicken pecks, repeats, and stops as soon as the player acts", () => {
  let held = null;
  const sprite = { spriteWidth: 20, spriteHeight: 20, cluck: { calls: [[2, 5]], sound: { play: () => Promise.resolve() } } };
  const chicken = new Chicken({ isDown: (key) => key === held }, { spriteSets: { default: sprite } }, bounds);
  const tickUntil = (pecking, limit) => {
    for (let i = 1; i <= limit; i++) {
      chicken.update(1 / 60);
      if ((chicken.pose === "peck") === pecking) return i;
    }
    throw Error(`Pecking did not become ${pecking} within ${limit} ticks`);
  };

  const { x, y } = chicken;
  near(tickUntil(true, 1000), 480);
  tickUntil(false, 200);
  near(chicken.currentFrame, 0);
  tickUntil(true, 540);
  near(chicken.x, x);
  near(chicken.y, y);

  for (const key of ["right", "up", "jump", "cluck"]) {
    held = key;
    chicken.update(1 / 60);
    if (chicken.pose === "peck") throw Error(`${key} did not cancel pecking`);
    held = null;
    tickUntil(true, 1000);
  }
});

Deno.test("running chicken never pecks and remote chickens mirror pecking", () => {
  const runner = new Chicken({ isDown: () => false }, assets, bounds);
  runner.autoRun = true;
  for (let i = 0; i < 2000; i++) {
    runner.update(1 / 60);
    if (runner.pose === "peck") throw Error("Pecked during a run");
  }

  const remote = new RemoteChicken(assets);
  const state = { x: 0, y: 0, a: 0, f: true, p: "idle", c: 0, fr: 2 };
  remote.applyState({ ...state, p: "peck" });
  if (remote.pose !== "peck" || remote.currentFrame !== 2) throw Error("Peck not mirrored");
  remote.applyState({ ...state, p: "idle", fr: 0 });
  if (remote.pose === "peck") throw Error("Peck did not end");
});
