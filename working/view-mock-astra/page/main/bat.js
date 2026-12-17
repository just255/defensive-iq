// The bat: a group whose origin is the knob and whose +Y runs to the end.
function batModel(parent) {
  const bat=group(parent);
  form(bat,kit.rawhide,[[0,.026],[.02,.026],[.025,.014],[.342,.014],[.625,.0335],
    [BAT_LEN-.019,.0335],[BAT_LEN-.002,.026],[BAT_LEN,.001]]);
  form(bat,kit.navy,[[.023,.017],[.316,.017]]);
  form(bat,kit.gold,[[.338,.016],[.367,.018]]);
  return bat;
}
