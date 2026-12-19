import { placeScenery, STRIP_WIDTH } from "./landscape.js";
import { SeededRandom } from "../engine/seeded-random.js";

const place = (seed) => placeScenery(new SeededRandom(seed));

Deno.test("players with the same map seed see the same landscape", () => {
  if (JSON.stringify(place(1234)) !== JSON.stringify(place(1234))) throw Error("Same seed, different landscape");
  if (JSON.stringify(place(1234)) === JSON.stringify(place(4321))) throw Error("Different seeds, same landscape");
});

Deno.test("every landscape has trees, and houses at least 300px apart", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const { trees, houses } = place(seed * 7919);
    if (trees.length < 15) throw Error(`Seed ${seed} has only ${trees.length} trees`);
    const xs = houses.map((house) => house.x).sort((a, b) => a - b);
    xs.forEach((x, i) => {
      const next = xs[i + 1] ?? xs[0] + STRIP_WIDTH;
      if (next - x < 300) throw Error(`Seed ${seed} has houses ${next - x}px apart`);
    });
  }
});
