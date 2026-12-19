// in distance, as shown to the player
export const STAGE_LENGTH = 1000;
export const FADE_LENGTH = 100;

const FADE_STEPS = 16; // how often the images are repainted during one fade

/** @typedef {Record<string, HTMLImageElement | HTMLCanvasElement>} Scenery - images by file name */

/**
 * Find the stage of the day at a distance. Stages follow each other in a loop, and each one
 * fades in over the one before it, except at the start of the run.
 * @param {number} distance
 * @param {number} stageCount
 * @returns {{from: number, to: number, mix: number}} stage indexes, and how much of `to` covers `from` (0 to 1)
 */
export function stageAt(distance, stageCount) {
  const stretch = Math.floor(distance / STAGE_LENGTH);
  if (stretch < 1) return { from: 0, to: 0, mix: 1 };
  return {
    from: (stretch - 1) % stageCount,
    to: stretch % stageCount,
    mix: Math.min((distance - stretch * STAGE_LENGTH) / FADE_LENGTH, 1),
  };
}

/** Changes the light of the world along the run, as if a day was passing. */
export class DayCycle {
  /** @param {Scenery[]} stages - in the order they appear */
  constructor(stages) {
    this.stages = stages;
    /** @type {Record<string, CanvasRenderingContext2D>} */
    this.fades = {};
    /** @type {Scenery} */
    this.blended = {};
    for (const [name, { width, height }] of Object.entries(stages[0])) {
      const canvas = Object.assign(document.createElement("canvas"), { width, height });
      this.blended[name] = canvas;
      this.fades[name] = canvas.getContext("2d");
    }
    this.blendedKey = null; // what is painted on the canvases now
  }

  /**
   * @param {number} distance
   * @returns {Scenery} valid until the next call
   */
  sceneryAt(distance) {
    const { from, to, mix } = stageAt(distance, this.stages.length);
    const step = Math.floor(mix * FADE_STEPS);
    if (step === FADE_STEPS) return this.stages[to];

    const key = `${from} ${to} ${step}`;
    if (key !== this.blendedKey) {
      for (const [name, ctx] of Object.entries(this.fades)) {
        // exact only because all stages share the same outlines
        ctx.globalCompositeOperation = "copy";
        ctx.globalAlpha = 1;
        ctx.drawImage(this.stages[from][name], 0, 0);
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = step / FADE_STEPS;
        ctx.drawImage(this.stages[to][name], 0, 0);
      }
      this.blendedKey = key;
    }
    return this.blended;
  }
}
