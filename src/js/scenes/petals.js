import { wrap } from "../engine/wrap.js";

const COUNT = 9;
const COLORS = ["#f7b6b6", "#fffaf0", "#fffaf0"];
const WRAP_PAD = 20;

/**
 * Draw falling petals. Their positions come from the clock and the camera, so there is
 * no state to update or sync.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{width: number, height: number}} viewport
 * @param {number} cameraX
 */
export function renderPetals(ctx, viewport, cameraX) {
  const t = performance.now() / 1000;
  const span = viewport.width + WRAP_PAD;
  for (let i = 0; i < COUNT; i++) {
    const x = i * 412 - t * 22 - cameraX * 0.9 + Math.sin(t + i) * 20;
    const y = i * 275 + t * (14 + (i % 5) * 3);
    const width = Math.sin(t * 3 + i) > 0 ? 6 : 3; // switch between wide and narrow, so the petal seems to turn
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fillRect(Math.round(wrap(x, span)), Math.round(y % viewport.height), width, 3);
  }
}
