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

// every sprite sheet has the same layout
const ANIMATIONS = {
  idle: { row: 0, frames: 1 },
  glide: { row: 1, frames: 2 },
  jump: { row: 2, frames: 1 },
  run: { row: 3, frames: 2 },
  cluck: { row: 4, frames: 2 },
  peck: { row: 5, frames: 4 },
};

// calls are the start and end of the loud parts of the sound, in 60 FPS ticks
const HEN_CLUCK = { sound: "assets/sounds/chicken.m4a", calls: [[7, 12], [16, 28]] };
const ROOSTER_CLUCK = { sound: "assets/sounds/rooster.m4a", calls: [[4, 18], [27, 114], [118, 144]] };

/** Sprite set definitions */
export const SPRITE_SETS = [
  {
    name: "default",
    label: "Chicken",
    spriteWidth: 20,
    spriteHeight: 20,
    cluck: HEN_CLUCK,
    spriteSheet: "assets/sprites/chickens/chicken.png",
    featherColors: ["#ffffff", "#dae0ea"],
    animations: ANIMATIONS,
  },
  {
    name: "imro",
    label: "Imro",
    spriteWidth: 20,
    spriteHeight: 20,
    cluck: ROOSTER_CLUCK,
    spriteSheet: "assets/sprites/chickens/imro.png",
    featherColors: ["#1f3d2a", "#8a3f1e", "#c56a2c"],
    animations: ANIMATIONS,
  },
  {
    name: "chicken2",
    label: "Chicken2",
    spriteWidth: 20,
    spriteHeight: 20,
    cluck: HEN_CLUCK,
    spriteSheet: "assets/sprites/chickens/chicken2.png",
    featherColors: ["#c8762c", "#a8561f"],
    animations: ANIMATIONS,
  },
  {
    name: "chicken3",
    label: "Chicken3",
    spriteWidth: 20,
    spriteHeight: 20,
    cluck: HEN_CLUCK,
    spriteSheet: "assets/sprites/chickens/chicken3.png",
    featherColors: ["#c8762c", "#a8561f"],
    animations: ANIMATIONS,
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
 * @returns {Promise<{spriteSets: Object, crashSound: HTMLAudioElement, environment: Object}>}
 */
export async function loadAssets() {
  const [setEntries, cloudSheet, hay, dayStages] = await Promise.all([
    Promise.all(SPRITE_SETS.map(async (set) => [set.name, {
      ...set,
      spriteSheet: await loadImage(set.spriteSheet),
      cluck: { ...set.cluck, sound: new Audio(set.cluck.sound) },
    }])),
    loadImage("assets/sprites/clouds/clouds.png"),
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
    crashSound: new Audio("assets/sounds/feathers.m4a"),
    environment: { dayStages, clouds, obstacles: [hay] },
  };
}
