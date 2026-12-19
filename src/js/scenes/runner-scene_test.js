// A race without rendering, so only the few DOM calls made while entering the scene are stubbed.
const element = () => ({ getContext: () => ({}), style: {}, appendChild() {}, remove() {}, addEventListener() {}, removeEventListener() {} });
globalThis.document = { createElement: element };
globalThis.window = { addEventListener() {}, removeEventListener() {} };
globalThis.getComputedStyle = () => ({ position: "relative" });
const { RunnerScene } = await import("./runner-scene.js");
const { NetworkSync } = await import("../engine/network-sync.js");
const { SeededRandom } = await import("../engine/seeded-random.js");

const HOLD_TICKS = 60;

/** Start a race against two players, A and B, who keep up with the camera until told otherwise. */
function startRace() {
  const plays = { cluck: 0, crash: 0 };
  const sound = (name) => ({ play: () => { plays[name]++; return Promise.resolve(); } });
  const assets = {
    spriteSets: {
      default: { spriteWidth: 20, spriteHeight: 20, featherColors: ["#fff"], cluck: { sound: sound("cluck"), calls: [[2, 100]] } },
    },
    crashSound: sound("crash"),
    environment: { obstacles: [{}] },
  };
  const sent = [];
  const info = { colorIndex: 1, spriteSet: "default", name: "" };
  const network = {
    id: "1",
    colorIndex: null,
    remotePlayers: new Map([["2", null], ["3", null]]),
    remotePlayerInfo: new Map([["2", info], ["3", info]]),
    sendState: (state) => sent.push(state),
    sendScore() {},
  };
  const networkSync = new NetworkSync(network, assets);
  const scene = new RunnerScene({
    canvas: { parentElement: element() },
    viewport: { width: 800, height: 400 },
    input: { isDown: () => false },
    world: { update() {}, rng: new SeededRandom(5) },
    appearance: { spriteSetName: "default", colorIndex: 0, name: "" },
    assets, network, networkSync,
  });
  scene.roundSeed = 7;
  scene.enter();

  const state = (x, rest) => ({ x, y: 250, a: 0, f: true, m: true, j: false, g: false, c: 0, fr: 0, ...rest });
  let x = scene.chicken.x;
  const overrides = { 2: {}, 3: {} };
  const tick = (count = 1) => {
    for (let i = 0; i < count; i++) {
      x += 4;
      for (const id of ["2", "3"]) network.remotePlayers.set(id, state(x, overrides[id]));
      scene.update(1 / 60);
    }
  };
  const [a, b] = networkSync.getRemoteChickens();
  return { scene, networkSync, sent, plays, overrides, tick, a, b };
}

function crashLocal({ scene, tick }) {
  for (let i = 0; !scene.chicken.dead; i++) {
    if (i > 2000) throw Error("Never hit a fence");
    tick();
  }
}

Deno.test("the camera stays at a crash for a moment before it moves on", () => {
  const race = startRace();
  const { scene, sent, plays, overrides, tick, a, b } = race;
  crashLocal(race);

  const last = sent.at(-1);
  if (!last.dead || last.x !== scene.chicken.x) throw Error("Other players were not told where the chicken crashed");
  if (sent.filter(({ dead }) => dead).length !== 1 || plays.crash !== 1) throw Error("Crashed more than once");

  const cameraX = scene.cameraX;
  tick(HOLD_TICKS);
  if (scene.cameraX !== cameraX) throw Error("Camera left its own crash too early");
  tick();
  if (scene.watched !== a || scene.cameraX === cameraX) throw Error("Camera did not move on to A");

  tick(30);
  overrides[2] = { dead: true, x: a.x };
  tick(HOLD_TICKS);
  if (scene.watched !== a || !scene.feathers.has(a)) throw Error("Camera left the crash of A too early");
  overrides[2] = { x: 100 }; // A returns to the lobby
  tick();
  if (scene.watched !== b) throw Error("Camera did not move on to B");
  if (plays.crash !== 2) throw Error(`Expected 2 crash sounds, got ${plays.crash}`);
});

Deno.test("a cluck cut short by a crash does not continue in the next scene", () => {
  const { networkSync, plays, overrides, tick, a } = startRace();
  tick();
  overrides[2] = { c: 1 };
  tick(5);
  if (!a.cluck || plays.cluck !== 1) throw Error("A did not cluck");
  overrides[2] = { c: 1, dead: true };
  tick(200);
  if (a.cluck) throw Error("Cluck is stuck");
  networkSync.attach({ minY: 0, maxY: 1 });
  if (networkSync.getRemoteChickens()[0].cluck) throw Error("Cluck continued in the next scene");
});
