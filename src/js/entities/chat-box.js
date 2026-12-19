import { FONT, INK } from "../palette.js";
import { measureText } from "../ui/measure-text.js";
import { drawSpeechPanel } from "../ui/panel.js";

const SHOW_MS = 4500;
const OPEN_MS = 180; // time to open, to close, or to grow by one line

const TEXT_FONT = `11px ${FONT}`;
const LINE_HEIGHT = 14;
const MAX_TEXT_WIDTH = 210;
const PADDING_X = 10;
const PADDING_Y = 5;
const TAIL_H = 9;
const TAIL_W = 10;
const SCREEN_MARGIN = 10;

// The width follows the text, but one side stays at a fixed distance from the tail,
// so the name tag on that corner stays put.
const MIN_WIDTH = 54;
const TAIL_OFFSET = 36; // distance from the tail to the fixed side
const TAIL_INSET = 18; // closest the tail can get to a corner

// The name tag sits on the top edge, sticking out a little past the fixed side.
const TAG_OVERHANG = 6;
const TAG_ROOM = 6; // extra space above the text, so the tag does not touch it

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Break text into lines that fit maxWidth. Words wider than that are split.
 * @param {string} text
 * @param {number} maxWidth
 * @param {(text: string) => number} measure
 * @returns {string[]}
 */
export function wrapText(text, maxWidth, measure) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && measure(line + char) > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** What one chicken is saying. A new message replaces the old one and the box stays open. */
export class ChatBox {
  constructor() {
    this.#clear();
  }

  #clear() {
    /** @type {string[]} */
    this.lines = [];
    this.age = 0;
    this.open = 0; // 0 = closed, 1 = fully open
    this.height = 0; // in lines, moves towards lines.length
  }

  get isVisible() {
    return this.lines.length > 0;
  }

  /** @param {string} text */
  say(text) {
    const measure = (t) => measureText(t, TEXT_FONT);
    const wasVisible = this.isVisible;
    this.lines = wrapText(text, MAX_TEXT_WIDTH, measure);
    this.textWidth = Math.max(...this.lines.map(measure));
    this.age = 0;
    if (!wasVisible) this.height = this.lines.length;
  }

  /** @param {number} dt - elapsed time in seconds */
  update(dt) {
    if (!this.isVisible) return;
    const ms = dt * 1000;
    const step = ms / OPEN_MS;
    this.age += ms;
    this.height += clamp(this.lines.length - this.height, -step, step);

    const isClosing = this.age >= SHOW_MS;
    this.open = clamp(this.open + (isClosing ? -step : step), 0, 1);
    if (isClosing && this.open === 0) this.#clear();
  }

  /**
   * Draw the box with its tail pointing at the speaker.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} options
   * @param {number} options.x - where the tail points
   * @param {number} options.y
   * @param {boolean} options.facingRight - whether the speaker is on the left of the tail
   * @param {boolean} options.growLeft - keep the right side fixed and grow left, instead of the opposite
   * @param {{left: number, right: number}} options.screen - visible x range the box has to stay in
   * @param {{x: number, y: number, width: number}} options.tag - center and width of the name tag while
   *   there is no box. The width is 0 without a name.
   * @returns {{x: number, y: number}} center of the name tag, which moves onto the box as it opens
   */
  render(ctx, { x, y, facingRight, growLeft, screen, tag }) {
    const width = Math.max(MIN_WIDTH, tag.width + 8, this.textWidth + PADDING_X * 2);
    const paddingTop = PADDING_Y + (tag.width > 0 ? TAG_ROOM : 0);
    const bottom = y - TAIL_H;
    const top = bottom - PADDING_Y - this.height * LINE_HEIGHT - paddingTop;
    const left = clamp(
      growLeft ? x + TAIL_OFFSET - width : x - TAIL_OFFSET,
      screen.left + SCREEN_MARGIN,
      screen.right - SCREEN_MARGIN - width,
    );
    const right = left + width;
    const tailX = clamp(x, left + TAIL_INSET, right - TAIL_INSET);
    const open = 1 - (1 - this.open) ** 2; // ease out

    ctx.save();
    // scale from the tip of the tail while opening and closing
    ctx.translate(tailX, y);
    ctx.scale(open, open);
    ctx.translate(-tailX, -y);

    // the tail is straight on the speaker's side and slanted on the other
    drawSpeechPanel(ctx, { left, top, right, bottom }, {
      x: tailX,
      y,
      baseLeft: facingRight ? tailX : tailX - TAIL_W,
      baseRight: facingRight ? tailX + TAIL_W : tailX,
    });

    // while the box grows, hide the lines it has no room for yet
    ctx.beginPath();
    ctx.rect(left, top, width, bottom - top - PADDING_Y / 2);
    ctx.clip();

    ctx.font = TEXT_FONT;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INK;
    this.lines.forEach((line, i) => {
      ctx.fillText(line, left + PADDING_X, top + paddingTop + (i + 0.5) * LINE_HEIGHT);
    });
    ctx.restore();

    const cornerX = growLeft
      ? right + TAG_OVERHANG - tag.width / 2
      : left - TAG_OVERHANG + tag.width / 2;
    return { x: tag.x + (cornerX - tag.x) * open, y: tag.y + (top - tag.y) * open };
  }
}
