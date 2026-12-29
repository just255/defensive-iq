// ---- A packed block of numbers, fetched and unpacked beside the page ----
// Fetching and unpacking happen in a helper of its own (park/unpack.mjs), so the page stands still for neither. Gives the block, or fails with the
// reason: no answer, a file cut short, nothing more for 20 s, a browser that cannot unpack.
function unpackedBlock(address) {
  return new Promise((done, fail) => {
    const helper = new Worker(`./park/unpack.mjs?v=${VERSION}`);
    helper.onmessage = ({ data: { buffer, error } }) => {
      helper.terminate();
      if (buffer) done(buffer);
      else fail(new Error(`its shapes did not come: ${error}`));
    };
    helper.onerror = ({ message }) => {
      helper.terminate();
      fail(new Error(`its shapes did not come: ${message || 'the helper did not start'}`));
    };
    helper.postMessage(new URL(address, document.baseURI).href);
  });
}
