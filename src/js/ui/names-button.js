import { FONT } from "../palette.js";
import { BOX_CSS } from "./box-style.js";

/**
 * Button that shows or hides the name tags during the race.
 * @param {boolean} visible
 * @param {(visible: boolean) => void} onChange
 * @returns {HTMLButtonElement}
 */
export function createNamesButton(visible, onChange) {
  const button = document.createElement("button");
  button.type = "button";
  button.style.cssText = `
    ${BOX_CSS}
    position: absolute;
    top: 10px;
    left: 10px;
    padding: 5px 8px;
    font: 11px ${FONT};
    cursor: pointer;
    z-index: 5;
  `;

  const updateLabel = () => {
    button.textContent = `names: ${visible ? "visible" : "hidden"}`;
  };
  updateLabel();

  // never take the focus, or the spacebar would press the button instead of jumping
  button.addEventListener("mousedown", (e) => e.preventDefault());
  button.addEventListener("click", () => {
    visible = !visible;
    updateLabel();
    onChange(visible);
  });
  return button;
}
