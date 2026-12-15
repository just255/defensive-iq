// Plan-time prototype (lead, plan v4; review 3 backlog line 1): can a stats-check row make `localStorage` THROW
// inside the loadTL/loadPage-style context (vm.createContext({ console })) by defining a getter on the context object
// after the scripts ran, so a lazy `store.main` getter meets the throw on first use? Not a check.
import vm from "node:vm";

const context = vm.createContext({ console });
// Stands in for stats-store.js's lazy main store: reads globalThis.localStorage on first use, falls back on a throw.
vm.runInContext(`globalThis.CountStats ??= {};
CountStats.store = {};
Object.defineProperty(CountStats.store, "main", { configurable: true, get() {
  let problem = null, storage;
  try { storage = globalThis.localStorage; storage.getItem("k"); }
  catch (e) { problem = "storage blocked: " + e.message; console.warn("Count stats: " + problem); storage = null; }
  const made = { problem, storage };
  Object.defineProperty(CountStats.store, "main", { value: made });
  return made;
} });`, context, { filename: "proto-store.js" });
const warned = [];
context.console = { ...console, warn: (m) => warned.push(m) };
// A getter defined on the context OBJECT from outside is not seen (first run: localStorage read undefined);
// defined from inside the context, on its globalThis:
vm.runInContext('Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked by the check"); } });', context);
const first = vm.runInContext("CountStats.store.main", context);
const second = vm.runInContext("CountStats.store.main", context);
console.log("problem", JSON.stringify(first.problem), "same object", first === second, "warnings", JSON.stringify(warned));
