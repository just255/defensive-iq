// What the phone keeps. Reading localStorage itself throws where a browser blocks it; then nothing outlives the page.
const deviceStore = (() => {
  try { return localStorage; } catch (error) {
    console.warn(`Nothing is saved on this device (${error.message})`);
    return { getItem: () => null, setItem() {}, removeItem() {} };
  }
})();
