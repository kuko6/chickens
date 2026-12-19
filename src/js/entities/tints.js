// Index 0 = no tint (base chicken), 1+ = colored
export const TINT_COLORS = [
  null,                         // base (no tint)
  "rgba(0, 100, 255, 0.4)",     // blue
  "rgba(40, 200, 40, 0.4)",     // green
  "rgba(255, 40, 40, 0.4)",     // red
  "rgba(255, 220, 0, 0.4)",     // yellow
  "rgba(255, 100, 200, 0.4)",   // pink
];

/** @type {Map<HTMLImageElement, Map<string, HTMLCanvasElement>>} painted frames by sprite sheet */
const frameCache = new Map();

/**
 * Get one sprite frame with its tint. Every frame is painted only once, because repainting
 * a shared canvas between draws is slow, most of all in Safari.
 * @param {HTMLImageElement} sprite
 * @param {number} frameX
 * @param {number} frameY
 * @param {number} width
 * @param {number} height
 * @param {string | null} tint
 * @returns {HTMLCanvasElement}
 */
function tintedFrame(sprite, frameX, frameY, width, height, tint) {
  let frames = frameCache.get(sprite);
  if (!frames) frameCache.set(sprite, frames = new Map());

  const key = `${frameX} ${frameY} ${tint}`;
  let canvas = frames.get(key);
  if (!canvas) {
    // Tint at source resolution so fractional sprite sizing is not rasterized
    // before the viewport applies its own scale.
    canvas = Object.assign(document.createElement("canvas"), { width, height });
    const ctx = canvas.getContext("2d");
    ctx.drawImage(sprite, frameX, frameY, width, height, 0, 0, width, height);
    if (tint) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, width, height);
    }
    frames.set(key, canvas);
  }
  return canvas;
}

/**
 * Draw a sprite frame onto ctx with an optional color tint.
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLImageElement} sprite
 * @param {number} frameX
 * @param {number} frameY
 * @param {number} spriteWidth
 * @param {number} spriteHeight
 * @param {number} x
 * @param {number} y
 * @param {number} drawWidth
 * @param {number} drawHeight
 * @param {boolean} facingRight
 * @param {string | null} tint
 * @param {number} [alpha=1.0]
 */
export function drawTintedSprite(ctx, sprite, frameX, frameY, spriteWidth, spriteHeight, x, y, drawWidth, drawHeight, facingRight, tint, alpha = 1.0) {
  const frame = tintedFrame(sprite, frameX, frameY, spriteWidth, spriteHeight, tint);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (alpha < 1.0) ctx.globalAlpha = alpha;

  if (!facingRight) {
    ctx.translate(x + drawWidth, y);
    ctx.scale(-1, 1);
    ctx.drawImage(frame, 0, 0, drawWidth, drawHeight);
  } else {
    ctx.drawImage(frame, x, y, drawWidth, drawHeight);
  }

  ctx.restore();
}
