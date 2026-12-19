import { TINT_COLORS, drawTintedSprite } from "../entities/tints.js";
import { SPRITE_SETS } from "../engine/assets.js";
import { FONT, INK, MUTED } from "../palette.js";
import { BOX_CSS } from "./box-style.js";

const ICON_SIZE = 20;
const ICON_MARGIN = 10;
const PANEL_WIDTH = 230;

const DEFAULT_SPRITE_SETS = SPRITE_SETS;
const IMRO_SPRITE_SETS = SPRITE_SETS.filter((s) => s.name === "imro");

export class CustomizeOverlay {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} assets
   * @param {{spriteSetName: string, colorIndex: number, name: string}} appearance
   * @param {string} lobbyId
   * @param {function(): void} onNetworkSync - called after appearance changes so the caller can broadcast
   */
  constructor(canvas, assets, appearance, lobbyId, onNetworkSync) {
    this.canvas = canvas;
    this.assets = assets;
    this.appearance = appearance;
    this.isImroLobby = lobbyId === "imro";
    this.onNetworkSync = onNetworkSync;

    this.open = false;
    this.styleButtons = [];

    this.buildDom();
    this.syncStyleSelection();
  }

  /** Returns the internal style index that represents the current spriteSet + colorIndex combo. */
  get activeStyleIndex() {
    if (!this.isImroLobby) {
      const extraSets = DEFAULT_SPRITE_SETS.filter((s) => s.name !== "default");
      const extraIdx = extraSets.findIndex((s) => s.name === this.appearance.spriteSetName);
      if (extraIdx !== -1) return TINT_COLORS.length + extraIdx;
    }
    return this.appearance.colorIndex;
  }

  buildDom() {
    const host = this.canvas.parentElement;
    if (!host) throw new Error("Canvas must be mounted before creating overlay.");
    if (getComputedStyle(host).position === "static") host.style.position = "relative";

    this.root = document.createElement("div");
    this.root.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: ${FONT};
      z-index: 5;
    `;

    this.gearButton = document.createElement("div");
    this.gearButton.innerHTML = `<img src="assets/gear.svg" width="18" height="18" alt="Customize" style="display:block;">`;
    this.gearButton.style.cssText = `
      position: absolute;
      top: ${ICON_MARGIN}px;
      right: ${ICON_MARGIN}px;
      color: ${INK};
      cursor: pointer;
      pointer-events: auto;
      user-select: none;
    `;
    this.gearButton.addEventListener("click", (e) => {
      e.stopPropagation();
      this.setOpen(!this.open);
    });

    this.panel = document.createElement("div");
    this.panel.style.cssText = `
      position: absolute;
      top: ${2*ICON_MARGIN + ICON_SIZE}px;
      right: ${ICON_MARGIN}px;
      width: ${PANEL_WIDTH}px;
      ${BOX_CSS}
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
      padding: 10px 12px 12px;
      pointer-events: auto;
      display: none;
      box-sizing: border-box;
    `;

    // name input
    const nameLabel = this.label("Name:");
    this.nameInput = document.createElement("input");
    this.nameInput.type = "text";
    this.nameInput.maxLength = 20;
    this.nameInput.placeholder = "Name...";
    this.nameInput.style.cssText = `
      ${BOX_CSS}
      background: #ffffff;
      width: 100%;
      box-sizing: border-box;
      padding: 4px 6px;
      font: 13px ${FONT};
      outline: none;
      margin-bottom: 10px;
    `;
    if (this.appearance.name) {
      this.nameInput.value = this.appearance.name;
    }
    this.nameInput.addEventListener("input", () => {
      this.appearance.name = this.nameInput.value;
      this.emitChange();
    });
    this.nameInput.addEventListener("keydown", (e) => e.stopPropagation());
    this.nameInput.addEventListener("keyup", (e) => e.stopPropagation());

    // unified style row: tint swatches + imro sprite
    const styleLabel = this.label("Style:");
    const styleRow = document.createElement("div");
    styleRow.style.cssText = `
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
    `;

    // tint color swatches — use imro sprite in imro lobby, default sprite otherwise
    const availableSets = this.isImroLobby ? IMRO_SPRITE_SETS : DEFAULT_SPRITE_SETS;
    const tintBaseSet = availableSets.find((s) => s.name === (this.isImroLobby ? "imro" : "default"));
    const tintBaseSetName = tintBaseSet?.name ?? "default";
    TINT_COLORS.forEach((tint, i) => {
      styleRow.appendChild(this.makeSwatch(tintBaseSetName, i, tint, i));
    });

    // extra sprite set options — non-tinted variants (hidden in imro lobby)
    if (!this.isImroLobby) {
      availableSets.filter((s) => s.name !== "default").forEach((extraSet, idx) => {
        styleRow.appendChild(this.makeSwatch(extraSet.name, 0, null, TINT_COLORS.length + idx));
      });
    }

    this.panel.appendChild(nameLabel);
    this.panel.appendChild(this.nameInput);
    this.panel.appendChild(styleLabel);
    this.panel.appendChild(styleRow);

    this.root.appendChild(this.gearButton);
    this.root.appendChild(this.panel);
    host.appendChild(this.root);

    this.onDocumentClick = (e) => {
      if (!this.open) return;
      const target = /** @type {Node | null} */ (e.target);
      if (target && (this.panel.contains(target) || this.gearButton.contains(target))) return;
      this.setOpen(false);
    };
    document.addEventListener("click", this.onDocumentClick);
  }

  /**
   * @param {string} text
   * @returns {HTMLDivElement}
   */
  label(text) {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText = `
      font-size: 12px;
      font-weight: 700;
      color: ${INK};
      margin: 0 0 6px;
    `;
    return el;
  }

  /**
   * Button that picks one look for the chicken.
   * @param {string} spriteSetName
   * @param {number} colorIndex
   * @param {string | null} tint
   * @param {number} styleIndex
   * @returns {HTMLButtonElement}
   */
  makeSwatch(spriteSetName, colorIndex, tint, styleIndex) {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.style.cssText = `
      ${BOX_CSS}
      border-color: ${MUTED};
      background: #ffffff;
      padding: 2px;
      cursor: pointer;
      width: 26px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    `;
    swatch.addEventListener("click", () => {
      this.appearance.spriteSetName = spriteSetName;
      this.appearance.colorIndex = colorIndex;
      this.syncStyleSelection();
      this.emitChange();
    });

    const preview = document.createElement("canvas");
    preview.width = 20;
    preview.height = 20;
    preview.style.cssText = "image-rendering: pixelated; image-rendering: crisp-edges;";
    const { spriteSheet, spriteWidth, spriteHeight } = this.assets.spriteSets[spriteSetName];
    drawTintedSprite(preview.getContext("2d"), spriteSheet, 0, 0, spriteWidth, spriteHeight, 0, 0, 20, 20, true, tint);

    swatch.appendChild(preview);
    this.styleButtons.push({ el: swatch, styleIndex });
    return swatch;
  }

  /** Notify caller that appearance has changed. */
  emitChange() {
    this.onNetworkSync?.();
  }

  /** @param {boolean} open */
  setOpen(open) {
    this.open = open;
    this.panel.style.display = open ? "block" : "none";
    this.gearButton.style.opacity = open ? "0.5" : "1";
    if (open) this.nameInput.focus();
  }

  /** Update button borders to reflect the current appearance selection. */
  syncStyleSelection() {
    const active = this.activeStyleIndex;
    for (const { el, styleIndex } of this.styleButtons) {
      const selected = styleIndex === active;
      el.style.borderColor = selected ? INK : MUTED;
      el.style.transform = selected ? "scale(1.08)" : "scale(1)";
    }
  }

  /** Remove overlay from DOM and clean up event listeners. */
  destroy() {
    document.removeEventListener("click", this.onDocumentClick);
    this.root.remove();
  }
}
