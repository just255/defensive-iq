// The newest build number the site serves; the Update button shows while it is not this page's.
let newest = VERSION;
function showUpdate() {
  if (newest === VERSION) return;
  $("update").hidden = false;
  $("update").setAttribute("aria-label", `Update to version ${newest}`);
}
async function checkVersion() {
  if (document.hidden) return;
  try {
    const reply = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!reply.ok) throw new Error(`HTTP ${reply.status}`);
    const { version } = await reply.json();
    if (!Number.isInteger(version)) throw new Error(`version is ${version}`);
    newest = version;
    showUpdate();
  } catch (error) {
    console.warn(`The newest version is unknown: ${error.message}`);
  }
}
function watchVersion() {
  $("version").textContent = `v${VERSION}`;
  // A new address, so a cached copy of this page is not served again.
  const open = () => {
    const address = new URL(location.href);
    address.searchParams.set("v", newest);
    location.replace(address);
  };
  // From a game, it replaces the menu behind it, so Back never finds the old version there.
  $("update").onclick = () => {
    if (!history.state?.mode) return open();
    addEventListener("popstate", open, { once: true });
    history.back();
  };
  // A page opened from a file has no site to ask.
  if (!location.protocol.startsWith("http")) return;
  // Work the Count had its own page until v39. Back shows a tab's saved copy of it, so save the page that leads here.
  for (const { url } of window.navigation?.entries() ?? []) {
    if (url?.includes("/slow.html")) fetch(url, { cache: "reload" }).catch((error) => console.warn(`The old page stays saved: ${error.message}`));
  }
  checkVersion();
  setInterval(checkVersion, VERSION_CHECK_MS);
  document.addEventListener("visibilitychange", checkVersion);
}
