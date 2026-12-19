import { SeededRandom } from "../engine/seeded-random.js";
import { createTileRenderer } from "../engine/tile-renderer.js";
import { CloudLayer } from "./cloud-layer.js";
import { DayCycle } from "./day-cycle.js";
import { Landscape } from "./landscape.js";
import { renderPetals } from "./petals.js";

export const TILE_SIZE = 16;
export const TILE_SCALE = 3;
export const HORIZON_Y = 208; // ground starts here (400 - 208 = 192 = 4 rows of 48px tiles)

export const PIXELS_PER_DISTANCE = 10; // world pixels for one point of distance
const GROUND_ROWS = ["ground_edge", "path_top", "path_bottom", "ground_front"]; // back to front
const DRAW_SIZE = TILE_SIZE * TILE_SCALE;

/** Everything behind the chickens. Players with the same seed see the same world. */
export class World {
  /**
   * @param {number} seed
   * @param {{width: number, height: number}} viewport
   * @param {Object} environment - the environment images from loadAssets
   */
  constructor(seed, viewport, environment) {
    this.viewport = viewport;
    this.rng = new SeededRandom(seed);
    this.cloudLayer = new CloudLayer(viewport.width, environment.clouds, this.rng);
    this.landscape = new Landscape(viewport.width, HORIZON_Y, this.rng);
    this.dayCycle = new DayCycle(environment.dayStages);
  }

  /** Let the clouds drift. */
  update() {
    this.cloudLayer.update();
  }

  /**
   * Draw the world back to front. It covers the full canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX
   */
  render(ctx, cameraX) {
    const scenery = this.dayCycle.sceneryAt(cameraX / PIXELS_PER_DISTANCE);
    ctx.imageSmoothingEnabled = false;
    // the land covers the last bit of sky, so it can stop just below the horizon
    ctx.drawImage(scenery.sky, 0, 0, this.viewport.width, HORIZON_Y + 8);
    this.cloudLayer.render(ctx, cameraX);
    this.landscape.render(ctx, cameraX, scenery);
    this.#renderGround(ctx, cameraX, GROUND_ROWS.map((name) => scenery[name]));
    renderPetals(ctx, this.viewport, cameraX);
  }

  /**
   * Draw tiled ground with infinite scroll. Each tile is chosen by rng.hash(col, row)
   * so the same world column always picks the same variant regardless of camera position.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX
   * @param {import('./day-cycle.js').Sprite[]} groundRows - one tileset per row
   */
  #renderGround(ctx, cameraX, groundRows) {
    const startCol = Math.floor(cameraX / DRAW_SIZE);
    const visibleCols = Math.ceil(this.viewport.width / DRAW_SIZE) + 1;

    ctx.save();
    const drawTile = createTileRenderer(ctx);
    groundRows.forEach((tileset, row) => {
      const tileCount = tileset.width / TILE_SIZE;
      for (let col = startCol; col < startCol + visibleCols; col++) {
        const tileIdx = this.rng.hash(col, row) % tileCount;
        const screenX = Math.round(col * DRAW_SIZE - cameraX);
        drawTile(tileset, tileIdx * TILE_SIZE, 0, TILE_SIZE, screenX, HORIZON_Y + row * DRAW_SIZE, DRAW_SIZE);
      }
    });
    ctx.restore();
  }
}
