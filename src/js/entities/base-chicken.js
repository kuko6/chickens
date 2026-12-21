import { playSound } from "../engine/play-sound.js";
import { SHADOW } from "../palette.js";
import { ChatBox } from "./chat-box.js";
import { CHICKEN_SPRITE_SCALE } from "./chicken-scale.js";
import { Cluck } from "./cluck.js";
import { NAME_TAG_HEIGHT, drawNameTag, measureNameTag } from "./name-tag.js";
import { TINT_COLORS, drawTintedSprite } from "./tints.js";

export class BaseChicken {
  /** @param {Object} assets */
  constructor(assets) {
    this.assets = assets;

    this.x = 400;
    this.y = 320;
    this.airY = 0;

    this.spriteSetName = "default";
    this.spriteWidth = 20;
    this.spriteHeight = 20;
    this.width = this.spriteWidth * CHICKEN_SPRITE_SCALE;
    this.height = this.spriteHeight * CHICKEN_SPRITE_SCALE;

    this.facingRight = true;
    /** @type {"idle" | "peck" | "run" | "jump" | "glide"} animation to draw */
    this.pose = "idle";
    this.dead = false; // out of the current race

    this.currentFrame = 0;

    this.colorIndex = 0;
    this.tint = null;
    this.opacity = 1;
    this.name = "";
    this.chat = new ChatBox();
    /** @type {Cluck|null} */
    this.cluck = null;

    // depth bounds for parallax scaling
    this.minY = 210;
    this.maxY = 346;
  }

  /** @param {string} name */
  setSpriteSet(name) {
    const set = this.assets.spriteSets[name];
    if (!set) return;
    this.spriteSetName = name;
    this.spriteWidth = set.spriteWidth;
    this.spriteHeight = set.spriteHeight;
    this.width = this.spriteWidth * CHICKEN_SPRITE_SCALE;
    this.height = this.spriteHeight * CHICKEN_SPRITE_SCALE;
  }

  /** @param {number} colorIndex */
  setColorIndex(colorIndex) {
    this.colorIndex = colorIndex;
    this.tint = TINT_COLORS[colorIndex % TINT_COLORS.length];
  }

  /** @param {{spriteSetName: string, colorIndex: number, name: string}} appearance */
  applyAppearance(appearance) {
    this.setSpriteSet(appearance.spriteSetName);
    this.setColorIndex(appearance.colorIndex);
    this.name = appearance.name;
  }

  /** Play the cluck sound and its animation from the start. */
  startCluck() {
    const { sound, calls } = this.assets.spriteSets[this.spriteSetName].cluck;
    this.cluck = new Cluck(calls);
    playSound(sound);
  }

  /** Advance the cluck animation by one tick. */
  updateCluck() {
    this.cluck?.update();
    if (this.cluck?.done) this.cluck = null;
  }

  /**
   * Draw a soft shadow on the ground. It shrinks while the chicken is in the air.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderShadow(ctx) {
    const size = Math.max(0.5, 1 + this.airY / 220);
    ctx.fillStyle = SHADOW;
    ctx.beginPath();
    ctx.ellipse(this.x + this.width / 2, this.y + this.height - 4, 17 * size, 5 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draw the chicken sprite with optional color tint and cluck animation.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const set = this.assets.spriteSets[this.spriteSetName];

    const anim = set.animations[this.pose];
    const frameX = (this.currentFrame % anim.frames) * this.spriteWidth;
    const frameY = anim.row * this.spriteHeight;

    const drawWidth = this.width;
    const drawHeight = this.height;
    const drawY = this.y + this.airY;

    ctx.save();
    this.cluck?.transform(ctx, this);
    drawTintedSprite(ctx, set.spriteSheet, frameX, frameY, this.spriteWidth, this.spriteHeight, this.x, drawY, drawWidth, drawHeight, this.facingRight, this.tint, this.opacity);
    const markFrame = this.cluck?.markFrame;
    if (markFrame != null) {
      const cluckAnim = set.animations.cluck;
      const markX = this.facingRight ? this.x + this.width : this.x - this.width;
      drawTintedSprite(ctx, set.spriteSheet, markFrame * this.spriteWidth, cluckAnim.row * this.spriteHeight, this.spriteWidth, this.spriteHeight, markX, drawY, drawWidth, drawHeight, this.facingRight, null, this.opacity);
    }
    ctx.restore();
  }

  /**
   * Draw the name tag and chat box. Kept separate from render() so a chicken
   * standing in front never covers the labels of the ones behind it.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{left: number, right: number}} screen - visible x range
   * @param {Object} options
   * @param {boolean} options.racing - keep the way ahead clear: the name tag goes behind the chicken
   *   instead of above it, and the chat box grows left
   * @param {boolean} options.showNames - hidden names still show on chat boxes
   */
  renderLabels(ctx, screen, { racing, showNames }) {
    if (!showNames && !this.chat.isVisible) return;
    const drawY = this.y + this.airY;
    const name = this.name.trim();
    const width = name ? measureNameTag(name) : 0;

    let tag = racing
      ? { x: this.x - width / 2, y: drawY + this.height / 2, width }
      // the sprite has empty space above the head, so the tag can sit a bit lower
      : { x: this.x + this.width / 2, y: drawY + 4 - NAME_TAG_HEIGHT / 2, width };

    if (this.chat.isVisible) {
      tag = this.chat.render(ctx, {
        x: this.facingRight ? this.x + this.width : this.x,
        y: drawY + 6,
        facingRight: this.facingRight,
        growLeft: racing,
        screen,
        tag,
      });
    }

    if (name) drawNameTag(ctx, name, tag.x, tag.y, this.tint);
  }
}
