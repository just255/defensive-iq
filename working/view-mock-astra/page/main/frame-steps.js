// ---- The steps of a frame ----
// How long each step of a frame takes, for the speed test: whoever does a step marks its end. Nobody listens in a game, and then a mark does nothing.
const frameSteps = (() => {
  let steps = null, last = 0;
  return {
    // From here on the steps of one frame are taken.
    begin() {
      steps = {};
      last = performance.now();
    },
    mark(name) {
      if (!steps) return;
      const now = performance.now();
      steps[name] = (steps[name] ?? 0) + now - last;
      last = now;
    },
    // The frame's steps, { name: ms }. No marks are heard after it.
    end() {
      const done = steps;
      steps = null;
      return done;
    }
  };
})();
