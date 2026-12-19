/**
 * Loads a single image and returns a promise.
 * @param {string} src
 * @returns {Promise<HTMLImageElement>}
 */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

/** Sprite set definitions */
export const SPRITE_SETS = [
  {
    name: "default",
    label: "Chicken",
    spriteWidth: 20,
    spriteHeight: 20,
    sound: "assets/sounds/chicken.m4a",
    spriteSheet: "assets/sprites/chickens/chicken_warm.png",
    animations: {
      idle: { row: 0, frames: 1 },
      glide: { row: 1, frames: 2 },
      jump: { row: 2, frames: 1 },
      run: { row: 3, frames: 2 },
      cluck: { row: 4, frames: 4 },
    },
  },
  {
    name: "imro",
    label: "Imro",
    spriteWidth: 20,
    spriteHeight: 20,
    sound: "assets/sounds/rooster.m4a",
    spriteSheet: "assets/sprites/chickens/imro_warm.png",
    animations: {
      idle: { row: 0, frames: 1 },
      glide: { row: 1, frames: 2 },
      jump: { row: 2, frames: 1 },
      run: { row: 3, frames: 2 },
      cluck: { row: 4, frames: 4 },
    },
  },
  {
    name: "chicken2",
    label: "Chicken2",
    spriteWidth: 20,
    spriteHeight: 20,
    sound: "assets/sounds/chicken.m4a",
    spriteSheet: "assets/sprites/chickens/chicken2_warm.png",
    animations: {
      idle: { row: 0, frames: 1 },
      glide: { row: 1, frames: 2 },
      jump: { row: 2, frames: 1 },
      run: { row: 3, frames: 2 },
      cluck: { row: 4, frames: 4 },
    },
  },
  {
    name: "chicken3",
    label: "Chicken3",
    spriteWidth: 20,
    spriteHeight: 20,
    sound: "assets/sounds/chicken.m4a",
    spriteSheet: "assets/sprites/chickens/chicken3_warm.png",
    animations: {
      idle: { row: 0, frames: 1 },
      glide: { row: 1, frames: 2 },
      jump: { row: 2, frames: 1 },
      run: { row: 3, frames: 2 },
      cluck: { row: 4, frames: 4 },
    },
  },
];

/**
 * The farm from day to sunset to dusk to sunrise. Sky and land come from scenery folders, and an
 * optional light color is laid over the land.
 */
const DAY_STAGES = [
  { sky: "day", land: "day" },
  { sky: "sunset", land: "day", light: "#ffe2cc" },
  { sky: "dusk", land: "dusk" },
  { sky: "sunrise", land: "day", light: "#f2e2f0" },
];

/**
 * Multiply an image by a color, keeping its transparent parts.
 * @param {HTMLImageElement} image
 * @param {string} color
 * @returns {HTMLCanvasElement}
 */
function lightImage(image, color) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(image, 0, 0);
  return canvas;
}

const LAND_SPRITES = ["hills_far", "hills_near", "trees", "house", "ground_edge", "path_top", "path_bottom", "ground_front"];

/**
 * @param {{sky: string, land: string, light?: string}} stage
 * @returns {Promise<import('../scenes/day-cycle.js').Scenery>}
 */
async function loadStage({ sky, land, light }) {
  const loadSprite = async (name) => {
    const image = await loadImage(`assets/sprites/scenery/${land}/${name}.png`);
    return [name, light ? lightImage(image, light) : image];
  };
  return Object.fromEntries(await Promise.all([
    loadImage(`assets/sprites/scenery/${sky}/sky.png`).then((image) => ["sky", image]),
    ...LAND_SPRITES.map(loadSprite),
  ]));
}

/** Loads all game assets and returns them as a keyed object.
 * @returns {Promise<{spriteSets: Object, environment: Object}>}
 */
export async function loadAssets() {
  const [setEntries, cloudSheet, hay, dayStages] = await Promise.all([
    Promise.all(SPRITE_SETS.map(async (set) => [set.name, {
      spriteSheet: await loadImage(set.spriteSheet),
      animations: set.animations,
      spriteWidth: set.spriteWidth,
      spriteHeight: set.spriteHeight,
      cluckSound: set.sound ? new Audio(set.sound) : null,
    }])),
    loadImage("assets/sprites/clouds/clouds_warm.png"),
    loadImage("assets/sprites/scenery/day/hay.png"),
    Promise.all(DAY_STAGES.map(loadStage)),
  ]);

  const cloudH = 16, cloudW = 48;
  const cloudCount = cloudSheet.height / cloudH;
  const clouds = [];
  for (let i = 0; i < cloudCount; i++) {
    const c = document.createElement("canvas");
    c.width = cloudW;
    c.height = cloudH;
    c.getContext("2d").drawImage(
      cloudSheet,
      0,
      i * cloudH,
      cloudW,
      cloudH,
      0,
      0,
      cloudW,
      cloudH,
    );
    clouds.push(c);
  }

  return {
    spriteSets: Object.fromEntries(setEntries),
    environment: { dayStages, clouds, obstacles: [hay] },
  };
}
