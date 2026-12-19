import { BaseChicken } from "./base-chicken.js";

/** Interpolation speed — higher = snappier, 1.0 = instant. */
const LERP_SPEED = 0.30;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * A chicken driven by network state instead of local input.
 * Rendered with reduced opacity and a server-assigned color tint.
 */
export class RemoteChicken extends BaseChicken {
  constructor(assets, colorIndex = 0, spriteSet = "default", name = "") {
    super(assets);
    this.opacity = 0.9;
    this.setColorIndex(colorIndex);
    if (spriteSet) this.setSpriteSet(spriteSet);
    this.name = name;

    // interpolation targets
    this.targetX = this.x;
    this.targetY = this.y;
    this.targetAirY = 0;
    this.hasReceivedState = false;
    this.cluckCount = 0;
  }

  /**
   * Apply state received from the network (using short keys).
   * Sets interpolation targets for position; discrete states are applied immediately.
   * Snaps to position on the first received state to avoid flying across the screen.
   * @param {import('../engine/network-sync.js').ChickenState} state
   */
  applyState(state) {
    if (state.dead) {
      this.dead = true;
      // the player crashed exactly here, not where the chicken was last drawn
      this.#snapTo(state);
      return;
    }

    // snap on first state so the chicken doesn't lerp from (0,0)
    if (!this.hasReceivedState) {
      this.hasReceivedState = true;
      this.cluckCount = state.c;
      this.#snapTo(state);
    }

    // set interpolation targets
    this.targetX = state.x;
    this.targetY = state.y;
    this.targetAirY = state.a;

    // discrete states — apply immediately
    this.facingRight = state.f;
    this.isMoving = state.m;
    this.isJumping = state.j;
    this.isGliding = state.g;

    // the count starts over when the player changes scenes, so only react when it goes up
    if (state.c > this.cluckCount) this.startCluck();
    this.cluckCount = state.c;
    this.currentFrame = state.fr;
  }

  /** @param {{x: number, y: number, a: number}} state */
  #snapTo({ x, y, a }) {
    this.x = this.targetX = x;
    this.y = this.targetY = y;
    this.airY = this.targetAirY = a;
  }

  /** Interpolate position towards the latest network target and advance the cluck. */
  interpolate() {
    this.updateCluck();
    this.x = lerp(this.x, this.targetX, LERP_SPEED);
    this.y = lerp(this.y, this.targetY, LERP_SPEED);
    this.airY = lerp(this.airY, this.targetAirY, LERP_SPEED);
  }
}
