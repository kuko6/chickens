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

/** Loads all game assets and returns them as a keyed object.
 * @returns {Promise<{spriteSets: Object, environment: Object}>}
 */
export async function loadAssets() {
  const loadScenery = (name) => loadImage(`assets/sprites/scenery/farm/${name}.png`);
  const [setEntries, cloudSheet, sky, trees, house, hay, hills, groundRows] = await Promise.all([
    Promise.all(SPRITE_SETS.map(async (set) => [set.name, {
      spriteSheet: await loadImage(set.spriteSheet),
      animations: set.animations,
      spriteWidth: set.spriteWidth,
      spriteHeight: set.spriteHeight,
      cluckSound: set.sound ? new Audio(set.sound) : null,
    }])),
    loadImage("assets/sprites/clouds/clouds_warm.png"),
    loadScenery("sky"),
    loadScenery("trees"),
    loadScenery("house"),
    loadScenery("hay"),
    Promise.all(["hills_far", "hills_near"].map(loadScenery)),
    // one tileset per row of ground, back to front
    Promise.all(["ground_edge", "path_top", "path_bottom", "ground_front"].map(loadScenery)),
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
    environment: { sky, hills, trees, house, groundRows, clouds, obstacles: [hay] },
  };
}
