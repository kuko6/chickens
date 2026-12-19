import { CHICKEN_MOVEMENT_SCALE } from "../entities/chicken-scale.js";
import { Chicken } from "../entities/chicken.js";
import { FeatherPuff } from "../entities/feather-puff.js";
import { Obstacle } from "../entities/obstacle.js";
import { InputFilter } from "../engine/input-filter.js";
import { playSound } from "../engine/play-sound.js";
import { LobbyScene } from "./lobby-scene.js";
import { BaseScene } from "./base-scene.js";
import { HORIZON_Y, PIXELS_PER_DISTANCE, TILE_SCALE, TILE_SIZE } from "./world.js";
import { createNamesButton } from "../ui/names-button.js";
import { drawTextPanel } from "../ui/panel.js";
import { FONT } from "../palette.js";

const BASE_SPEED = 3 * CHICKEN_MOVEMENT_SCALE;
const ACCEL = 0.002 * CHICKEN_MOVEMENT_SCALE;
const MAX_SPEED = 20 * CHICKEN_MOVEMENT_SCALE;
const MIN_GAP = 50;
const MAX_GAP = 500;
const SAFE_FRAMES = 55;
const HITBOX_SPAN = 48 + 60 * CHICKEN_MOVEMENT_SCALE;
const DESPAWN_BEHIND = 300;
const HOLD_TICKS = 60;

export class RunnerScene extends BaseScene {
  constructor(context) {
    super(context);
    this.roundSeed = 0;
  }

  /** Set up runner: filtered input, chicken positioning, obstacles, and scoring. */
  enter() {
    // create chicken with filtered input (only vertical + jump + cluck)
    const filteredInput = new InputFilter(this.input, ["up", "down", "jump", "cluck"]);
    this.chicken = new Chicken(filteredInput, this.assets, {
      width: this.canvasW,
      height: this.canvasH,
    });

    // apply appearance from shared state
    this.chicken.applyAppearance(this.context.appearance);

    // spread chickens evenly from the center of the y axis
    const totalPlayers = 1 + this.network.remotePlayers.size;
    const midY = (this.chicken.minY + this.chicken.maxY) / 2;
    if (totalPlayers === 1) {
      this.chicken.y = midY;
    } else {
      const ids = [this.network.id, ...this.network.remotePlayers.keys()];
      ids.sort((a, b) => Number(a) - Number(b));
      const slot = ids.indexOf(this.network.id);
      const maxRange = this.chicken.maxY - this.chicken.minY;
      const gap = Math.min(this.chicken.height, maxRange / (totalPlayers - 1));
      const totalSpan = (totalPlayers - 1) * gap;
      this.chicken.y = midY - totalSpan / 2 + slot * gap;
    }

    // enable auto-run animation
    this.chicken.autoRun = true;

    // attach local chicken to network sync
    this.networkSync.attach(this.chicken, this.context.appearance);

    this.initChat();
    this.namesButton = createNamesButton(this.context.showRaceNames, (visible) => {
      this.context.showRaceNames = visible;
    });
    this.canvas.parentElement.appendChild(this.namesButton);

    // start spawning well ahead of the chicken
    this.nextSpawnX = this.chicken.x + this.canvasW;
    this.nextSpawnIndex = 0;
    this.consecutiveSpawned = 0;

    this.elapsed = 0;
    this.scrollSpeed = BASE_SPEED;
    this.obstacles = [];
    /** @type {Map<import('../entities/base-chicken.js').BaseChicken, FeatherPuff>} by crashed chicken */
    this.feathers = new Map();
    /** @type {import('../entities/remote-chicken.js').RemoteChicken | undefined} */
    this.watched = undefined; // the player on camera after a game over
    this.holdTicks = HOLD_TICKS; // until the camera leaves a crash
    this.distance = 0;

    this.onKeyDown = (e) => {
      if (e.code === "Enter" && this.chicken.dead) {
        this.returnToLobby();
      }
    };
    window.addEventListener("keydown", this.onKeyDown);
  }

  exit() {
    this.namesButton.remove();
    super.exit();
  }

  returnToLobby() {
    this.switchScene(new LobbyScene(this.context));
  }

  /** Everyone in this race, dead or alive. */
  get racers() {
    return [this.chicken, ...this.networkSync.getRemoteChickens()];
  }

  /** @param {number} dt */
  update(dt) {
    this.world.update();
    if (this.chicken.dead) {
      this.networkSync.receive();
      this.updateSpectating();
    } else {
      this.updateRace(dt);
    }
    this.updateChat(this.racers, dt);
    this.updateFeathers();
  }

  /**
   * Run with the local chicken, sync it across network and check for collisions.
   * @param {number} dt
   */
  updateRace(dt) {
    this.elapsed++;
    this.scrollSpeed = Math.min(BASE_SPEED + this.elapsed * ACCEL, MAX_SPEED);

    // auto-scroll: move chicken right
    this.chicken.x += this.scrollSpeed;
    this.chicken.gameSpeed = this.scrollSpeed;

    // score
    this.distance = Math.floor(this.chicken.x / PIXELS_PER_DISTANCE);

    this.chicken.update(dt);
    this.networkSync.update(this.chicken, dt);

    // snap alive remote chickens to local x
    for (const remote of this.getAliveRemotes()) {
      remote.x = this.chicken.x;
    }

    this.moveCamera(this.chicken, 0.25);

    if (this.obstacles.some((obstacle) => obstacle.collides(this.chicken))) this.endRun();
  }

  /** Take the local chicken out of the race, and share that and the score with the other players. */
  endRun() {
    this.chicken.dead = true;
    this.networkSync.send(this.chicken);

    const prev = this.networkSync.getScore(this.network.id);
    const score = { total: prev.total + this.distance, lastRun: this.distance };
    this.networkSync.scores.set(this.network.id, score);
    this.network.sendScore(score.total, score.lastRun);
  }

  /** Burst every chicken that just died into feathers, and move the feathers. */
  updateFeathers() {
    for (const chicken of this.racers) {
      if (!chicken.dead || this.feathers.has(chicken)) continue;
      const { featherColors } = this.assets.spriteSets[chicken.spriteSetName];
      this.feathers.set(chicken, new FeatherPuff(chicken, featherColors));
      playSound(this.assets.crashSound);
    }
    for (const puff of this.feathers.values()) puff.update();
  }

  /** Watch another player after a game over, but stay at a crash for a moment first. */
  updateSpectating() {
    const alive = this.getAliveRemotes();
    if (alive.includes(this.watched)) {
      this.holdTicks = HOLD_TICKS;
    } else if (this.holdTicks > 0) {
      this.holdTicks--;
      return;
    } else {
      this.watched = alive[0];
    }
    if (this.watched) this.moveCamera(this.watched, 0.5);
  }

  /**
   * Move the camera to a chicken, then add the obstacles ahead and remove the ones far behind.
   * @param {import('../entities/base-chicken.js').BaseChicken} chicken
   * @param {number} position - where on the screen the chicken is, 0 = left and 1 = right
   */
  moveCamera(chicken, position) {
    this.cameraX = chicken.x + chicken.width / 2 - this.canvasW * position;
    this.spawnObstacles();
    this.obstacles = this.obstacles.filter(
      (o) => o.x + o.width > this.cameraX - DESPAWN_BEHIND,
    );
  }

  /** @returns {import('../entities/remote-chicken.js').RemoteChicken[]} */
  getAliveRemotes() {
    return this.networkSync.getRemoteChickens().filter((r) => !r.dead);
  }

  /**
   * Procedurally generate obstacles ahead of camera using seeded RNG.
   * Gap size, variant, and spawn chance are all deterministic from roundSeed
   * so all clients produce the same obstacle layout.
   */
  spawnObstacles() {
    const spawnEdge = this.cameraX + this.canvasW + 200;
    const obstacleSprites = this.assets.environment.obstacles;
    const { rng } = this.world;

    while (this.nextSpawnX < spawnEdge) {
      const idx = this.nextSpawnIndex;
      const hash = rng.hash(idx, 42, this.roundSeed);

      const gapHash = rng.hash(idx, 77, this.roundSeed);
      const gap = MIN_GAP + (gapHash % (MAX_GAP - MIN_GAP));

      const approxSpeed = Math.min(
        Math.sqrt(BASE_SPEED * BASE_SPEED + 2 * ACCEL * this.nextSpawnX),
        MAX_SPEED,
      );
      const maxConsecutive = Math.max(2, Math.min(6,
        Math.floor((SAFE_FRAMES * approxSpeed - HITBOX_SPAN) / MIN_GAP),
      ));

      const shouldSpawn = hash % 10 < 7;

      if (shouldSpawn && this.consecutiveSpawned < maxConsecutive) {
        const spriteIdx = hash % obstacleSprites.length;
        const tileset = obstacleSprites[spriteIdx];
        const worldX = this.nextSpawnX;

        const midTile = (r) => 1 + (rng.hash(idx, r, this.roundSeed) % 2);

        const variantHash = rng.hash(idx, 55, this.roundSeed);
        const variant = variantHash % 3;
        let segments;

        switch (variant) {
          case 1:
            segments = [{ startRow: 0, tiles: [0, midTile(0), 3] }];
            break;
          case 2:
            segments = [{ startRow: 1, tiles: [0, midTile(0), 3] }];
            break;
          default:
            segments = [{ startRow: 0, tiles: [0, midTile(0), midTile(1), 3] }];
            break;
        }

        this.obstacles.push(
          new Obstacle(worldX, HORIZON_Y, tileset, TILE_SCALE, TILE_SIZE, segments),
        );
        this.consecutiveSpawned++;
      } else {
        this.consecutiveSpawned = 0;
      }

      this.nextSpawnX += gap;
      this.nextSpawnIndex++;
    }
  }

  render() {
    this.world.render(this.ctx, this.cameraX);

    // render obstacles
    for (const obstacle of this.obstacles) {
      obstacle.render(this.ctx, this.cameraX);
    }

    // draw alive chickens sorted by y, offset by camera
    const alive = this.racers.filter((chicken) => !chicken.dead);
    this.renderChickens(alive, { racing: true, showNames: this.context.showRaceNames });

    for (const puff of this.feathers.values()) puff.render(this.ctx, this.cameraX);

    // HUD: distance
    const ctx = this.ctx;
    drawTextPanel(ctx, `${this.distance}`, {
      font: `bold 16px ${FONT}`,
      align: "right",
      x: this.canvasW - 6,
      y: 24,
      height: 28,
      paddingX: 10,
    });

    // game over banner
    if (this.chicken.dead) {
      const label = alive.length > 0
        ? `Game Over — ${this.distance} — Spectating...`
        : `Game Over — ${this.distance}`;
      drawTextPanel(ctx, label, {
        font: `bold 14px ${FONT}`,
        align: "center",
        x: this.canvasW / 2,
        y: 24,
        height: 32,
        paddingX: 12,
      });

      drawTextPanel(ctx, "press Enter to return to the lobby", {
        font: `10px ${FONT}`,
        align: "center",
        x: this.canvasW / 2,
        y: 56,
        height: 22,
        paddingX: 8,
      });
    }
  }
}
