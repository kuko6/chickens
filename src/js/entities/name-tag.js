import { FONT } from "../palette.js";
import { measureText } from "../ui/measure-text.js";
import { drawTextPanel } from "../ui/panel.js";

export const NAME_TAG_HEIGHT = 20;

const TAG_FONT = `11px ${FONT}`;
const PADDING_X = 7;

/**
 * @param {string} name
 * @returns {number} full width of the tag
 */
export function measureNameTag(name) {
  return measureText(name, TAG_FONT) + PADDING_X * 2;
}

/**
 * Draw an outlined name tag in the color of its chicken.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} name
 * @param {number} x - center of the tag
 * @param {number} y
 * @param {string | null} tint
 */
export function drawNameTag(ctx, name, x, y, tint) {
  drawTextPanel(ctx, name, {
    font: TAG_FONT,
    align: "center",
    x,
    y,
    height: NAME_TAG_HEIGHT,
    paddingX: PADDING_X,
    tint,
  });
}
