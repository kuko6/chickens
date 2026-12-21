// all durations are in 60 FPS ticks
const FIRST_WAIT = 8 * 60; // without any action before the first peck
const REPEAT_WAIT_MIN = 4 * 60; // random wait between pecks while the player stays idle
const REPEAT_WAIT_MAX = 9 * 60;

// Frames of the peck animation and the tick each one ends at: peck at the ground twice, then come
// up with a seed in the beak. Frame 0 looks the same as idle, so it is left out.
const FRAMES = [[1, 6], [2, 14], [1, 22], [2, 34], [3, 79]];
const DURATION = FRAMES.at(-1)[1];

/** Pecks at the ground every now and then while the player does nothing. */
export class IdlePeck {
  constructor() {
    this.reset();
  }

  /** Start waiting from the beginning, because the player did something. */
  reset() {
    this.age = -FIRST_WAIT; // negative while waiting for the next peck
  }

  get active() {
    return this.age >= 0;
  }

  /** Sprite frame to show while active. */
  get frame() {
    return FRAMES.find(([, end]) => this.age < end)[0];
  }

  /** Advance by one idle tick. */
  update() {
    this.age++;
    if (this.age >= DURATION) this.age = -(REPEAT_WAIT_MIN + Math.random() * (REPEAT_WAIT_MAX - REPEAT_WAIT_MIN));
  }
}
