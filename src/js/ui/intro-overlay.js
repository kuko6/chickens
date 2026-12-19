import { ACCENT, FONT, INK, MUTED, PAPER, TEXT } from "../palette.js";
import { BOX_CSS } from "./box-style.js";

export class IntroOverlay {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} spriteSets
   * @param {(name: string, lobbyCode: string) => Promise<void>} onJoin
   */
  constructor(canvas, spriteSets, onJoin, initialLobbyCode = "") {
    const host = canvas.parentElement;
    if (!host) throw new Error("Canvas must be mounted before creating overlay.");
    if (getComputedStyle(host).position === "static") host.style.position = "relative";

    this.root = document.createElement("div");
    this.root.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: ${FONT};
      z-index: 5;
    `;

    const titleRow = document.createElement("div");
    titleRow.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 36px;
    `;

    const spriteSize = 20;
    const scale = 3;
    const icon = document.createElement("canvas");
    icon.width = spriteSize * scale;
    icon.height = spriteSize * scale;
    icon.style.cssText = `
      width: ${spriteSize * scale}px;
      height: ${spriteSize * scale}px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    `;
    let set = spriteSets.default;

    const imroEdition = document.createElement("div");
    imroEdition.textContent = "imro edition";
    imroEdition.style.cssText = `
      font-size: 13px;
      color: ${TEXT};
      opacity: 0;
      margin-top: -36px;
      margin-bottom: 24px;
      transition: opacity 0.3s;
    `;

    const updateSprite = () => {
      const code = lobbyInput.value.trim().toLowerCase();
      const isImro = code === "imro";
      set = isImro ? spriteSets.imro : spriteSets.default;
      imroEdition.style.opacity = isImro ? "1" : "0";
    };

    let frame = 0;
    const drawFrame = () => {
      const iconCtx = icon.getContext("2d");
      const { row, frames } = set.animations.run;
      iconCtx.clearRect(0, 0, icon.width, icon.height);
      iconCtx.imageSmoothingEnabled = false;
      iconCtx.drawImage(
        set.spriteSheet,
        frame * spriteSize, row * spriteSize, spriteSize, spriteSize,
        0, 0, spriteSize * scale, spriteSize * scale,
      );
      frame = (frame + 1) % frames;
    };
    drawFrame();
    this._runInterval = setInterval(drawFrame, 150);

    const title = document.createElement("div");
    title.textContent = "ChickenRun";
    title.style.cssText = `
      font: 42px ${FONT};
      color: ${TEXT};
    `;

    titleRow.appendChild(title);
    titleRow.appendChild(icon);

    const nameInput = this.makeInput("name", 20);
    nameInput.style.textTransform = "none";
    nameInput.style.width = "234px";
    nameInput.style.marginBottom = "12px";

    const row = this.makeRow();
    const lobbyInput = this.makeInput("lobby code", 16);
    const joinBtn = this.makeButton("Join");
    const errorMessage = document.createElement("div");
    errorMessage.setAttribute("role", "alert");
    errorMessage.style.cssText = `
      max-width: 300px;
      margin-top: 12px;
      font-size: 12px;
      line-height: 1.5;
      text-align: center;
      color: #a52a2a;
    `;
    joinBtn.addEventListener("click", async () => {
      if (joinBtn.disabled) return;
      const name = nameInput.value.trim();
      const code = lobbyInput.value.trim().toLowerCase() || Math.random().toString(36).substring(2, 7);
      lobbyInput.value = code;
      errorMessage.textContent = "";
      joinBtn.disabled = true;
      joinBtn.textContent = "Joining…";
      try {
        await onJoin(name, code);
      } catch (error) {
        errorMessage.textContent = error.message || "Could not connect to the lobby. Please try again.";
      } finally {
        joinBtn.disabled = false;
        joinBtn.textContent = "Join";
      }
    });
    lobbyInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") joinBtn.click();
    });
    lobbyInput.addEventListener("input", updateSprite);
    if (initialLobbyCode) { lobbyInput.value = initialLobbyCode; updateSprite(); }
    row.appendChild(lobbyInput);
    row.appendChild(joinBtn);

    const card = document.createElement("div");
    card.style.cssText = `
      padding: 32px 40px;
      display: flex;
      flex-direction: column;
      align-items: center;
    `;
    card.appendChild(titleRow);
    card.appendChild(imroEdition);
    card.appendChild(nameInput);
    card.appendChild(row);
    card.appendChild(errorMessage);

    this.root.appendChild(card);
    host.appendChild(this.root);
  }

  makeRow() {
    const row = document.createElement("div");
    row.style.cssText = `
      display: flex;
      gap: 8px;
      align-items: center;
    `;
    return row;
  }

  makeInput(placeholder, maxLength) {
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = placeholder;
    input.maxLength = maxLength;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.style.cssText = `
      ${BOX_CSS}
      font: 16px ${FONT};
      padding: 8px 12px;
      width: 140px;
      text-align: center;
      text-transform: lowercase;
      outline: none;
    `;
    const style = document.createElement("style");
    style.textContent = `input::placeholder { color: ${MUTED}; }`;
    if (!document.querySelector("style[data-intro-placeholder]")) {
      style.setAttribute("data-intro-placeholder", "");
      document.head.appendChild(style);
    }
    input.addEventListener("focus", () => { input.placeholder = ""; });
    input.addEventListener("blur", () => { input.placeholder = placeholder; });
    input.addEventListener("keydown", (e) => e.stopPropagation());
    input.addEventListener("keyup", (e) => e.stopPropagation());
    return input;
  }

  /**
   * @param {string} text
   */
  makeButton(text) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = text;
    btn.style.cssText = `
      ${BOX_CSS}
      font: 16px ${FONT};
      padding: 8px 20px;
      background: ${ACCENT};
      box-shadow: 0 3px 0 ${INK};
      cursor: pointer;
      white-space: nowrap;
    `;
    btn.addEventListener("mouseenter", () => {
      btn.style.background = PAPER;
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.background = ACCENT;
    });
    return btn;
  }

  destroy() {
    clearInterval(this._runInterval);
    this.root.remove();
  }
}
