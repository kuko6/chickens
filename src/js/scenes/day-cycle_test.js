import { FADE_LENGTH, STAGE_LENGTH, stageAt } from "./day-cycle.js";

/** How much of each stage is visible at a distance, as [day, sunset, dusk, sunrise]. */
function visibleAt(distance) {
  const { from, to, mix } = stageAt(distance, 4);
  const visible = [0, 0, 0, 0];
  visible[from] += 1 - mix;
  visible[to] += mix;
  return visible;
}

Deno.test("day turns to sunset, dusk, sunrise and day again", () => {
  const expected = [
    // stages passed, fades passed since then, what is visible
    [0, -1, [1, 0, 0, 0]],
    [0, 0, [1, 0, 0, 0]], // the run starts without a fade
    [1, 0, [1, 0, 0, 0]], // the fade to sunset begins
    [1, 0.5, [0.5, 0.5, 0, 0]],
    [1, 1, [0, 1, 0, 0]],
    [2, 0, [0, 1, 0, 0]],
    [2, 0.5, [0, 0.5, 0.5, 0]],
    [2, 1, [0, 0, 1, 0]],
    [3, 0, [0, 0, 1, 0]],
    [3, 0.5, [0, 0, 0.5, 0.5]],
    [3, 1, [0, 0, 0, 1]],
    [4, 0, [0, 0, 0, 1]],
    [4, 0.5, [0.5, 0, 0, 0.5]],
    [4, 1, [1, 0, 0, 0]],
    [5, 1, [0, 1, 0, 0]],
  ];
  for (const [stages, fades, visible] of expected) {
    const distance = stages * STAGE_LENGTH + fades * FADE_LENGTH;
    const actual = visibleAt(distance);
    if (actual.join() !== visible.join()) throw Error(`Expected ${visible} at ${distance}, got ${actual}`);
  }
});

Deno.test("fades stay between 0 and 1 and never jump", () => {
  let previous = visibleAt(-50);
  for (let distance = -49; distance <= STAGE_LENGTH * 6; distance++) {
    const { mix } = stageAt(distance, 4);
    if (!(mix >= 0 && mix <= 1)) throw Error(`Mix is ${mix} at ${distance}`);
    const visible = visibleAt(distance);
    visible.forEach((share, i) => {
      if (Math.abs(share - previous[i]) > 1.5 / FADE_LENGTH) throw Error(`Stage ${i} jumps at ${distance}`);
    });
    previous = visible;
  }
});
