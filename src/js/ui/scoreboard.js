import { TINT_COLORS, drawTintedSprite } from "../entities/tints.js";
import { FONT, INK } from "../palette.js";
import { measureText } from "./measure-text.js";
import { centeredBaseline, drawPanel } from "./panel.js";

const LEFT = 6;
const TOP = 42;
const PADDING = 9;
const ROW_HEIGHT = 20;
const ICON_SIZE = 20;
// the chicken does not fill its sprite, so line up what is visible of it
const CHICKEN = { left: 1, top: 3, width: 18, height: 17 };
const TEXT_LEFT = LEFT + PADDING + CHICKEN.width + 6;

// NOTE: this font doesnt support bold text, but I would keep it as a future reference
const fontFor = (entry) => `${entry.isLocal ? "bold " : ""}10px ${FONT}`;

const label = ({ name, total, lastRun }) => total > 0 ? `${name}: ${total} (${lastRun})` : `${name}: 0`;

/**
 * Draw the players and their scores, best first.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} spriteSets
 * @param {{name: string, isLocal: boolean, spriteSetName: string, colorIndex: number, total: number, lastRun: number}[]} entries
 */
export function drawScoreboard(ctx, spriteSets, entries) {
  const rows = entries.toSorted((a, b) => b.total - a.total);
  const textWidth = Math.max(...rows.map((entry) => measureText(label(entry), fontFor(entry))));
  const contentHeight = (rows.length - 1) * ROW_HEIGHT + CHICKEN.height;
  drawPanel(ctx, LEFT, TOP, TEXT_LEFT + textWidth + PADDING, TOP + contentHeight + PADDING * 2);

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  rows.forEach((entry, i) => {
    const y = TOP + PADDING + i * ROW_HEIGHT; // top of the visible chicken

    // mini chicken sprite (idle frame 0)
    const set = spriteSets[entry.spriteSetName];
    if (set) {
      const tint = TINT_COLORS[entry.colorIndex % TINT_COLORS.length];
      drawTintedSprite(ctx, set.spriteSheet, 0, set.animations.idle.row * set.spriteHeight, set.spriteWidth, set.spriteHeight, LEFT + PADDING - CHICKEN.left, y - CHICKEN.top, ICON_SIZE, ICON_SIZE, true, tint);
    }

    ctx.font = fontFor(entry);
    ctx.fillText(label(entry), TEXT_LEFT, centeredBaseline(ctx, y + CHICKEN.height / 2));
  });
  ctx.restore();
}
