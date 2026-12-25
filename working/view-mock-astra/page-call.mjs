// Runs a page function from node. `pageCaller(evaluate)` gives `(fn, ...args) => ...`: the function's text, called in the page with
// `args`. An argument that is a function goes as its text too, so a page function can use another; any other goes as JSON.
export const pageCaller = evaluate => (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => typeof a === 'function' ? String(a) : JSON.stringify(a)).join() + ')');
