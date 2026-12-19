const ctx = document.createElement("canvas").getContext("2d");

/**
 * @param {string} text
 * @param {string} font
 * @returns {number} width of the text in pixels
 */
export function measureText(text, font) {
  ctx.font = font;
  return ctx.measureText(text).width;
}
