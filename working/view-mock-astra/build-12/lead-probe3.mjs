import * as P from "./lead12_port.mjs";
const s = [0.1, 0.9, 1, 1, 1, 1, 1, 1]; let i = 0;
const u = () => s[i++];
const d = P.MeterLaw.dials();
const shift = P.computerLanding(P.gridCard(80, 80), "four-seam", 1.0, 2, 0, d, u);
console.log("draws", i, "shift", shift);
const arm = P.MeterLaw.pressed(P.MeterLaw.arm(80, 0, 55), 1.0, 80, d);
const c = P.ComputerMeter.clicks(1.10, P.ReachBack.ceiling("reach", 0, d), arm, 80, d, (() => { const t=[1,1,1,1]; let k=0; return () => t[k++]; })());
console.log("effort", c.effort, "offset", c.offset);
