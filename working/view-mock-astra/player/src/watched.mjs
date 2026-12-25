// Work that is done again only when something it looked at has changed: `watched` notes in `reads` each value of `source` that the
// work asks for, and `unchanged` says whether those are still the same in another source.
export const watched = (source, reads) => new Proxy(source, {
  get(target, name) { reads.set(name, target[name]); return target[name]; },
});
export const unchanged = (reads, source) => [...reads].every(([name, value]) => String(source[name]) === String(value));

// What `make` gives for a piece of `work` on `what`, a body or a text, made only the first time. Nothing kept is ever changed.
const MOST_TEXTS = 12;   // bodies go by themselves when nobody has them any more; of texts the oldest goes
const bodies = new WeakMap(), texts = new Map();
export function onceFor(work, what, make) {
  const isText = typeof what === 'string', all = isText ? texts : bodies;
  if (!all.has(work)) all.set(work, isText ? new Map() : new WeakMap());
  const kept = all.get(work);
  if (!kept.has(what)) {
    kept.set(what, make());
    if (kept.size > MOST_TEXTS) kept.delete(kept.keys().next().value);
  }
  return kept.get(what);
}
