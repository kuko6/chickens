// all durations are in 60 FPS ticks, like the rest of the movement
const STRETCH_HEIGHT = 0.06; // how much taller the chicken gets
const STRETCH_WIDTH = -0.05;
const STRETCH_SPEED = 0.35; // part of the remaining way per tick

const MARK_TICKS = 6; // the marks switch between short and long

const END_TICKS = 16; // time to settle after the last call

/** One cluck: the chicken stretches on every call while two marks flare out from its beak. */
export class Cluck {
  /** @param {number[][]} calls - start and end tick of every loud part of the sound, in order */
  constructor(calls) {
    this.calls = calls;
    this.age = 0;
    this.stretch = 0; // 0 = normal, 1 = fully stretched
  }

  /** The call that can be heard right now, if any. */
  get call() {
    return this.calls.find(([start, end]) => this.age >= start && this.age < end);
  }

  /** 0 short, 1 long, or null between calls. */
  get markFrame() {
    if (!this.call) return null;
    return Math.floor((this.age - this.call[0]) / MARK_TICKS) % 2;
  }

  get done() {
    return this.age >= this.calls.at(-1)[1] + END_TICKS;
  }

  /** Advance by one tick. */
  update() {
    this.age++;
    this.stretch += ((this.call ? 1 : 0) - this.stretch) * STRETCH_SPEED;
  }

  /**
   * Stretch everything drawn afterwards, keeping the feet in place. The caller restores the context.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./base-chicken.js').BaseChicken} chicken
   */
  transform(ctx, chicken) {
    const centerX = chicken.x + chicken.width / 2;
    const feetY = chicken.y + chicken.airY + chicken.height;
    ctx.translate(centerX, feetY);
    ctx.scale(1 + STRETCH_WIDTH * this.stretch, 1 + STRETCH_HEIGHT * this.stretch);
    ctx.translate(-centerX, -feetY);
  }
}
