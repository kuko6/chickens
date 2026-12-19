// all durations are in 60 FPS ticks, like the rest of the movement
const FEATHER_COUNT = 12;
const FEATHER_TICKS = 95;
const FEATHER_FADE_TICKS = 25;
const FEATHER_DRAG = 0.92;
const FEATHER_FALL_SPEED = 0.9;

/** The puff of feathers left behind when a chicken hits a fence. */
export class FeatherPuff {
  /**
   * @param {import('./base-chicken.js').BaseChicken} chicken
   * @param {string[]} colors
   */
  constructor(chicken, colors) {
    this.age = 0;
    this.tint = chicken.tint;

    // feathers are placed relative to the ground below the chicken
    this.x = chicken.x + chicken.width / 2;
    this.groundY = chicken.y + chicken.height - 4;
    this.feathers = Array.from({ length: FEATHER_COUNT }, (_, i) => {
      const angle = (i / FEATHER_COUNT) * Math.PI * 2;
      const force = 2 + Math.random() * 3;
      return {
        x: 0,
        y: chicken.airY - chicken.height / 2,
        velocityX: Math.cos(angle) * force - 1,
        velocityY: Math.sin(angle) * force - 1.5,
        phase: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
      };
    });
  }

  /** Advance by one tick. */
  update() {
    this.age++;
    if (this.age >= FEATHER_TICKS) return;
    for (const feather of this.feathers) {
      if (feather.y >= 0) continue; // lies on the ground
      feather.velocityX *= FEATHER_DRAG;
      feather.velocityY = feather.velocityY * FEATHER_DRAG + FEATHER_FALL_SPEED * (1 - FEATHER_DRAG);
      feather.x += feather.velocityX + Math.sin(this.age / 8 + feather.phase) * 0.6;
      feather.y = Math.min(0, feather.y + feather.velocityY);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX
   */
  render(ctx, cameraX) {
    if (this.age >= FEATHER_TICKS) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (FEATHER_TICKS - this.age) / FEATHER_FADE_TICKS);
    for (const { x, y, phase, color } of this.feathers) {
      // switch between wide and narrow while falling, so the feather seems to turn
      const width = y >= 0 || Math.sin(this.age / 6 + phase) > 0 ? 6 : 3;
      const left = Math.round(this.x + x - cameraX);
      const top = Math.round(this.groundY + y);
      // the tint is see-through, so it goes on top of the feather like it does on the chicken
      for (const fill of this.tint ? [color, this.tint] : [color]) {
        ctx.fillStyle = fill;
        ctx.fillRect(left, top, width, 3);
      }
    }
    ctx.restore();
  }
}
