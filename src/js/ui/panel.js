import { INK, PAPER } from "../palette.js";
import { BORDER, RADIUS } from "./box-style.js";
import { measureText } from "./measure-text.js";

/**
 * Fill the current path with paper and outline it.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string | null} [tint] - translucent color laid over the paper
 */
function paintPaper(ctx, tint) {
  ctx.fillStyle = PAPER;
  ctx.fill();
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = BORDER;
  ctx.lineJoin = "round";
  ctx.stroke();
}

/**
 * Draw a rounded, outlined paper panel.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left
 * @param {number} top
 * @param {number} right
 * @param {number} bottom
 * @param {string | null} [tint]
 */
export function drawPanel(ctx, left, top, right, bottom, tint = null) {
  const inset = BORDER / 2; // keep the outline inside the given box
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left + inset, top + inset, right - left - BORDER, bottom - top - BORDER, RADIUS);
  paintPaper(ctx, tint);
  ctx.restore();
}

/**
 * Baseline that centers capital letters and digits on y, in the current font.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} y
 * @returns {number}
 */
export function centeredBaseline(ctx, y) {
  return y + ctx.measureText("0").actualBoundingBoxAscent / 2;
}

/**
 * Draw one line of text in a panel that fits around it.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {Object} options
 * @param {string} options.font
 * @param {"center" | "right"} options.align - which part of the panel is at x
 * @param {number} options.x
 * @param {number} options.y - middle of the panel
 * @param {number} options.height
 * @param {number} options.paddingX
 * @param {string | null} [options.tint]
 */
export function drawTextPanel(ctx, text, { font, align, x, y, height, paddingX, tint }) {
  const width = measureText(text, font) + paddingX * 2;
  const left = align === "center" ? x - width / 2 : x - width;
  drawPanel(ctx, left, y - height / 2, left + width, y + height / 2, tint);

  ctx.save();
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.fillText(text, left + paddingX, centeredBaseline(ctx, y));
  ctx.restore();
}

/**
 * Draw a panel with a speech tail under it.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{left: number, top: number, right: number, bottom: number}} box
 * @param {{x: number, y: number, baseLeft: number, baseRight: number}} tail - its tip, and where it meets the box
 */
export function drawSpeechPanel(ctx, { left, top, right, bottom }, tail) {
  const inset = BORDER / 2;
  const [l, t, r, b] = [left + inset, top + inset, right - inset, bottom - inset];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(l + RADIUS, t);
  ctx.arcTo(r, t, r, b, RADIUS);
  ctx.arcTo(r, b, l, b, RADIUS);
  ctx.lineTo(tail.baseRight, b);
  ctx.lineTo(tail.x, tail.y);
  ctx.lineTo(tail.baseLeft, b);
  ctx.arcTo(l, b, l, t, RADIUS);
  ctx.arcTo(l, t, r, t, RADIUS);
  ctx.closePath();
  paintPaper(ctx);
  ctx.restore();
}
