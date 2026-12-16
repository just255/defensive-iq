// The backstop's heights as SHEET-9 call 3 orders them, in feet: "a padded wall 4 ft high ... with netting above it to
// 24 ft". The ONE home of these two values for the checks that hold the page to the sheet: backstop-check.mjs (K9, the
// physics park's net) and shoot.mjs's `home` spec (H-B2, the drawn net and padding). They are the oracle, so they are
// typed here and never read back from the page's BACKSTOP or PARK_JSON.
export const BACKSTOP_SHEET_FT = Object.freeze({ padding: 4, net: 24 });
