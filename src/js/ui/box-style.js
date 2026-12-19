import { INK, PAPER } from "../palette.js";

export const BORDER = 2;
export const RADIUS = 6;

/** CSS for boxes in the menus. panel.js draws the same box on the canvas. */
export const BOX_CSS = `
  border: ${BORDER}px solid ${INK};
  border-radius: ${RADIUS}px;
  background: ${PAPER};
  color: ${INK};
`;
