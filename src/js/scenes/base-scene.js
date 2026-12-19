import { ChatOverlay } from "../ui/chat-overlay.js";

export class BaseScene {
  /**
   * @param {{ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, viewport: {width: number, height: number}, assets: Object, input: import('../engine/input.js').InputManager, network: import('../engine/network.js').NetworkManager, networkSync: import('../engine/network-sync.js').NetworkSync, switchScene: Function, world: import('./world.js').World, appearance: Object}} context
   */
  constructor(context) {
    this.ctx = context.ctx;
    this.canvas = context.canvas;
    this.viewport = context.viewport;
    this.canvasW = this.viewport.width;
    this.canvasH = this.viewport.height;
    this.assets = context.assets;
    this.input = context.input;
    this.network = context.network;
    this.switchScene = context.switchScene;
    this.world = context.world;
    this.networkSync = context.networkSync;
    this.context = context;

    this.chicken = null;
    this.cameraX = 0;
    this.onKeyDown = null;
    this.chatOverlay = null;
    this.onChatKey = null;
  }

  /** Set up chat input overlay and T-key listener. */
  initChat() {
    this.chatOverlay = new ChatOverlay(this.canvas, (text) => {
      this.network.sendChat(text);
    });

    this.onChatKey = (e) => {
      if (e.code === "KeyT" && !this.chatOverlay.isOpen) {
        e.preventDefault();
        this.chatOverlay.open();
      }
    };
    window.addEventListener("keydown", this.onChatKey);
  }

  /**
   * Advance chat timers for all chickens.
   * @param {import('../entities/base-chicken.js').BaseChicken[]} chickens
   * @param {number} dt - elapsed time in seconds
   */
  updateChat(chickens, dt) {
    for (const c of chickens) c.chat.update(dt);
  }

  /** Tear down chat overlay and listener. */
  exitChat() {
    if (this.onChatKey) {
      window.removeEventListener("keydown", this.onChatKey);
      this.onChatKey = null;
    }
    this.chatOverlay?.destroy();
    this.chatOverlay = null;
  }

  /**
   * Render chickens sorted by y-depth, offset by camera position,
   * then their name tags and chat boxes on top.
   * @param {import('../entities/base-chicken.js').BaseChicken[]} chickens
   * @param {{racing: boolean, showNames: boolean}} [labels] - see BaseChicken.renderLabels
   */
  renderChickens(chickens, labels = { racing: false, showNames: true }) {
    const ctx = this.ctx;
    chickens.sort((a, b) => a.y - b.y);
    ctx.save();
    ctx.translate(-this.cameraX, 0);
    const screen = { left: this.cameraX, right: this.cameraX + this.canvasW };
    for (const chicken of chickens) chicken.renderShadow(ctx);
    for (const chicken of chickens) chicken.render(ctx);
    for (const chicken of chickens) chicken.renderLabels(ctx, screen, labels);
    ctx.restore();
  }

  /** Clean up event listeners and null out the local chicken. */
  exit() {
    if (this.onKeyDown) {
      window.removeEventListener("keydown", this.onKeyDown);
      this.onKeyDown = null;
    }
    this.exitChat();
    this.chicken = null;
  }
}
