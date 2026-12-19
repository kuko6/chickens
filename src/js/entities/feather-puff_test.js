import { FeatherPuff } from "./feather-puff.js";

Deno.test("feathers fly up, settle on the ground and disappear", () => {
  const puff = new FeatherPuff({ x: 100, y: 250, airY: 0, width: 50, height: 50, tint: null }, ["#fff"]);
  const start = puff.feathers[0].y;
  let highest = 0;
  for (let tick = 0; tick < 90; tick++) {
    puff.update();
    for (const { y } of puff.feathers) {
      highest = Math.min(highest, y);
      if (y > 0) throw Error("Feather fell through the ground");
    }
  }
  if (highest >= start) throw Error("No feather flew up");
  if (!puff.feathers.some(({ y }) => y === 0)) throw Error("No feather reached the ground");

  const draws = () => {
    let count = 0;
    puff.render({ save() {}, restore() {}, fillRect: () => count++ }, 0);
    return count;
  };
  if (draws() === 0) throw Error("Feathers disappeared too early");
  for (let tick = 0; tick < 10; tick++) puff.update();
  if (draws() !== 0) throw Error("Feathers never disappear");
});
