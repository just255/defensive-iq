// What the phone keeps. Reading localStorage itself throws where a browser blocks it; then nothing outlives the page.
const deviceStore = (() => {
  try { return localStorage; } catch (error) {
    console.warn(`Nothing is saved on this device (${error.message})`);
    // A counted game needs a real write. Let it ask again if access comes back.
    return { accessError: error, retryStorage: () => localStorage, getItem: () => null, setItem() {}, removeItem() {} };
  }
})();
