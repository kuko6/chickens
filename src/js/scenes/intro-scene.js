import { BaseScene } from "./base-scene.js";
import { IntroOverlay } from "../ui/intro-overlay.js";
import { LobbyScene } from "./lobby-scene.js";
import { World } from "./world.js";

/**
 * Mutates the appearance object based on special name/lobby code combos.
 * @param {{ spriteSetName: string, colorIndex: number, colorOverride?: boolean }} appearance
 * @param {string} name - Player name
 * @param {string} lobbyCode - Lobby code
 */
export function applyEasterEggs(appearance, name, lobbyCode) {
  const lower = name.toLowerCase().normalize("NFD").replace(
    /[\u0300-\u036f]/g,
    "",
  );

  function flexMatch(variants) {
    return variants.some((v) => {
      const pattern = v.replace(/[aeiou]/gi, "$&+");
      return new RegExp(pattern, "i").test(lower);
    });
  }

  if (lobbyCode === "imro") appearance.spriteSetName = "imro";

  if (flexMatch(["kami", "imro", "matus"])) {
    appearance.spriteSetName = "imro";
    appearance.colorIndex = 0;
    appearance.colorOverride = true;
  } else if (flexMatch(["viki", "viktoria", "vito"])) {
    appearance.colorIndex = 5;
    appearance.colorOverride = true;
  }
}

/**
 * Intro screen scene — shows name/lobby inputs and transitions to LobbyScene on join.
 */
export class IntroScene extends BaseScene {
  constructor(context) {
    super(context);
    this.overlay = null;
  }

  enter() {
    this.overlay = new IntroOverlay(this.canvas, this.assets.spriteSets, (name, lobbyCode) => {
      return this.joinLobby(name, lobbyCode);
    }, this.context.lobbyId);
  }

  /**
   * Connects to a lobby and transitions to the LobbyScene.
   * @param {string} name - Player display name
   * @param {string} lobbyCode - Lobby identifier to join or create
   */
  async joinLobby(name, lobbyCode) {
    const ctx = this.context;
    ctx.appearance.name = name;
    applyEasterEggs(ctx.appearance, name, lobbyCode);

    // update URL so NetworkManager.connect() reads the correct lobby ID
    history.pushState(null, "", "/" + lobbyCode);

    ctx.network.connect();
    await ctx.network.ready;
    if (!ctx.network.connected) {
      throw new Error(ctx.network.connectionError);
    }

    // rebuild the world from the server's map seed
    const mapSeed = ctx.network.mapSeed ??
      Math.floor(Math.random() * 0x7fffffff);
    ctx.world = new World(mapSeed, this.viewport, ctx.assets.environment);

    this.switchScene(new LobbyScene(ctx));
  }

  update(_dt) {
    this.world.update();
    this.cameraX = 0;
  }

  render() {
    this.world.render(this.ctx, this.cameraX);
  }

  exit() {
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = null;
    }
    super.exit();
  }
}
