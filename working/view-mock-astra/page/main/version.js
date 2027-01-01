// This page's build number, stamped with version.json by `node version.mjs stamp` at every publish; and how often an
// open page looks for a newer one.
const VERSION = 90;
const VERSION_CHECK_MS = 120_000;
// A build number as people read it: 66 is 0.66.0.
const versionName = build => `0.${build}.0`;
