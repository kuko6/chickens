import { INK } from "../palette.js";
import { CHICKEN_SPRITE_SCALE } from "./chicken-scale.js";

// all durations are in 60 FPS ticks, like the rest of the movement
const STRETCH_HEIGHT = 0.06; // how much taller the chicken gets
const STRETCH_WIDTH = -0.05;
const STRETCH_SPEED = 0.35; // part of the remaining way per tick

const PIXEL = CHICKEN_SPRITE_SCALE; // draw the marks with the same pixel size as the sprite
const BEAK_Y = 8.5 * PIXEL;

// The upper of the two marks, in sprite pixels from the front of the chicken and up from the beak.
// The lower mark is its mirror image.
const MARK = [[3, 1], [4, 2], [5, 3]];
const MARK_TICKS = 6; // the mark switches between two and three pixels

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

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./base-chicken.js').BaseChicken} chicken
   */
  renderMarks(ctx, chicken) {
    if (!this.call) return;
    const isLong = Math.floor((this.age - this.call[0]) / MARK_TICKS) % 2 === 1;
    const beakY = chicken.y + chicken.airY + BEAK_Y;

    ctx.save();
    ctx.globalAlpha = chicken.opacity;
    ctx.fillStyle = INK;
    // one path for all pixels, so no seams show between them
    ctx.beginPath();
    for (const [column, row] of MARK.slice(0, isLong ? 3 : 2)) {
      const x = chicken.facingRight
        ? chicken.x + chicken.width + column * PIXEL
        : chicken.x - (column + 1) * PIXEL;
      ctx.rect(x, beakY - (row + 0.5) * PIXEL, PIXEL, PIXEL);
      ctx.rect(x, beakY + (row - 0.5) * PIXEL, PIXEL, PIXEL);
    }
    ctx.fill();
    ctx.restore();
  }
}
