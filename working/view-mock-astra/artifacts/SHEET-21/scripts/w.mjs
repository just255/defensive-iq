import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], "build-19/wall.html");
for (const [l, w] of [["Youth", 225], ["13U", 300], ["HS", 380], ["MLB", 400]]) {
  const k = w / (TL.Park.solve(0) * 3.280839895);
  console.log(l, [-45, -30, -22.5, -15, 0, 15, 22.5, 30, 45].map((b) => (TL.Park.solve(b) * 3.280839895 * k).toFixed(1)).join(" "));
}
