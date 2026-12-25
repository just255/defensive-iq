// ---- A choice from a fixed list, kept on the phone ----
// `values` are what it can be, the first until he picks another; anything else that is saved counts as the first. `key` is where
// the phone keeps it. `name` and `was` start its warnings: "Hitting was not saved", "Controls were not saved".
// `address`, for a choice the address can make, is `{ name, values }`: `values` maps what ?name= may say to a value of the choice. The
// address decides this load only and is never kept.
function keptChoice({ key, name, was = 'was', values, address }) {
  let inForce = values[0];
  try {
    const saved = deviceStore.getItem(key);
    if (values.includes(saved)) inForce = saved;
  } catch (error) {
    console.warn(`${name} could not be read (${error.message})`);
  }
  const asked = address ? query.get(address.name) : null;
  if (asked !== null) {
    if (Object.hasOwn(address.values, asked)) inForce = address.values[asked];
    else console.warn(`?${address.name}=${asked} is not ${Object.keys(address.values).join(' or ')}; using ${inForce}`);
  }
  return {
    get value() { return inForce; },
    // A choice that cannot be kept still counts until the page closes, and says so.
    choose(value) {
      inForce = value;
      try {
        deviceStore.setItem(key, value);
      } catch (error) {
        console.warn(`${name} ${was} not saved (${error.message})`);
      }
    }
  };
}
