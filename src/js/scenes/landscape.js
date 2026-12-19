const SCALE = 3;

// how far things reach below the horizon, so the grass overlaps them
const HILLS_OVERLAP = 6;
const PROPS_OVERLAP = 9;

const HILLS = [
  { sprite: "hills_far", parallax: 0.08 },
  { sprite: "hills_near", parallax: 0.18 },
];
const PROPS_PARALLAX = 0.35;

const CELL = 32; // trees and houses are 32x32 sprites standing on the bottom row
const TREE_VARIANTS = 5;
const SLOT = 66; // room for one tree
const SLOTS_PER_HOUSE = 16;
const HOUSES = 3;
const SLOTS = SLOTS_PER_HOUSE * HOUSES;
const TREE_JITTER = 30;
const SEED_SALT = 101; // keeps the hashes unrelated to the clouds and ground tiles

export const STRIP_WIDTH = SLOTS * SLOT;

/**
 * Place trees and houses on a strip that repeats forever. Every position comes from
 * rng.hash, as with the clouds, so players with the same mapSeed see the same landscape.
 * Each stretch of the strip gets one house.
 * @param {import('../engine/seeded-random.js').SeededRandom} rng
 * @returns {{trees: {x: number, y: number, variant: number}[], houses: {x: number, y: number, variant: number}[]}}
 */
export function placeProps(rng) {
  const trees = [];
  const houses = [];

  const houseSlots = new Set();
  for (let i = 0; i < HOUSES; i++) {
    // stay away from the ends of the stretch, so two houses are never neighbors
    const slot = i * SLOTS_PER_HOUSE + 2 + rng.hash(i, SEED_SALT + 1) % (SLOTS_PER_HOUSE - 4);
    houseSlots.add(slot).add(slot + 1); // a house is wider than one slot
    houses.push({ x: slot * SLOT + SLOT / 2, y: 0, variant: 0 });
  }

  for (let i = 0; i < SLOTS; i++) {
    const h = rng.hash(i, SEED_SALT);
    if (houseSlots.has(i) || h % 6 === 0) continue; // leave some gaps
    trees.push({
      x: i * SLOT + ((h >> 8) % TREE_JITTER),
      y: -((h >> 16) % 2) * SCALE,
      variant: (h >> 20) % TREE_VARIANTS,
    });
  }

  return { trees, houses };
}

/** Wrap x into [0, size), also for negative x. */
function wrap(x, size) {
  return ((x % size) + size) % size;
}

/** Hills, trees and houses behind the field, each scrolling at its own speed. */
export class Landscape {
  /**
   * @param {number} canvasW
   * @param {number} horizonY
   * @param {import('../engine/seeded-random.js').SeededRandom} rng
   */
  constructor(canvasW, horizonY, rng) {
    this.canvasW = canvasW;
    this.horizonY = horizonY;
    this.props = placeProps(rng);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX
   * @param {import('./day-cycle.js').Scenery} images
   */
  render(ctx, cameraX, images) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const { sprite, parallax } of HILLS) this.#renderHills(ctx, images[sprite], cameraX * parallax);
    // houses last, so the trees next to them stand behind
    this.#renderSprites(ctx, images.trees, this.props.trees, cameraX);
    this.#renderSprites(ctx, images.house, this.props.houses, cameraX);
    ctx.restore();
  }

  #renderHills(ctx, image, offset) {
    const width = image.width * SCALE;
    const height = image.height * SCALE;
    const y = this.horizonY + HILLS_OVERLAP - height;
    for (let x = Math.round(-wrap(offset, width)); x < this.canvasW; x += width) {
      // one pixel wider, so no gap shows between two copies on fractional screen scales
      ctx.drawImage(image, x, y, width + 1, height);
    }
  }

  #renderSprites(ctx, image, items, cameraX) {
    const size = CELL * SCALE;
    const top = this.horizonY + PROPS_OVERLAP - size;
    for (const { x, y, variant } of items) {
      const screenX = Math.round(wrap(x - cameraX * PROPS_PARALLAX, STRIP_WIDTH) - size);
      if (screenX > this.canvasW) continue;
      ctx.drawImage(image, variant * CELL, 0, CELL, CELL, screenX, top + y, size, size);
    }
  }
}
