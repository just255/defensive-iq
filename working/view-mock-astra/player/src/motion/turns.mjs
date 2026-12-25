// Places are [x, y, z] in meters, turns are unit quaternions [x, y, z, w].
export const plus = (a, b, k = 1) => [a[0] + k*b[0], a[1] + k*b[1], a[2] + k*b[2]];
export const minus = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
export const times = (a, k) => [a[0]*k, a[1]*k, a[2]*k];
export const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
export const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const long = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => times(a, 1/long(a));
export const between = (a, b, f) => [a[0]+f*(b[0]-a[0]), a[1]+f*(b[1]-a[1]), a[2]+f*(b[2]-a[2])];
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const smooth = (value, low, high) => { const f = clamp((value-low)/(high-low), 0, 1); return f*f*(3-2*f); };
// Close to max(0, value), but round within about `width` of 0, so that nothing starts or stops with a jerk.
export const softly = (value, width) => .5*(value + Math.sqrt(value*value + width*width)) ;

export const turned = ([x,y,z,w], v) => {
  const t = times(cross([x,y,z], v), 2);
  return plus(plus(v, t, w), cross([x,y,z], t));
};
// First `b`, then `a`.
export const after = ([ax,ay,az,aw], [bx,by,bz,bw]) => [aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz];
export const back = ([x,y,z,w]) => [-x,-y,-z,w];
export const about = (axis, angle) => [...times(axis, Math.sin(angle/2)), Math.cos(angle/2)];
const even = q => { const n = Math.hypot(...q); return q.map(v => v/n); };
// The shortest turn that takes direction `a` to direction `b`.
export function turnTo(a, b) {
  const u = unit(a), v = unit(b), w = 1 + dot(u, v);
  return w < 1e-6 ? about(unit(cross(u, Math.abs(u[0]) < .9 ? [1,0,0] : [0,1,0])), Math.PI) : even([...cross(u, v), w]);
}
// The turn whose y runs along `a` and whose z leans toward `b`.
export function frame(a, b) {
  const y = unit(a), x = unit(cross(y, b)), z = cross(x, y), trace = x[0]+y[1]+z[2];
  if (trace > 0) { const s = 2*Math.sqrt(trace+1); return [(y[2]-z[1])/s, (z[0]-x[2])/s, (x[1]-y[0])/s, s/4]; }
  if (x[0] > y[1] && x[0] > z[2]) { const s = 2*Math.sqrt(1+x[0]-y[1]-z[2]); return [s/4, (y[0]+x[1])/s, (z[0]+x[2])/s, (y[2]-z[1])/s]; }
  if (y[1] > z[2]) { const s = 2*Math.sqrt(1+y[1]-x[0]-z[2]); return [(y[0]+x[1])/s, s/4, (z[1]+y[2])/s, (z[0]-x[2])/s]; }
  const s = 2*Math.sqrt(1+z[2]-x[0]-y[1]);
  return [(z[0]+x[2])/s, (z[1]+y[2])/s, s/4, (x[1]-y[0])/s];
}
// Part of the way from one turn to another, the short way around.
export function mixTurns(a, b, f) {
  const sign = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3] < 0 ? -1 : 1;
  return even(a.map((v, i) => v + f*(sign*b[i]-v)));
}
// How far a turn about the unit vector `axis` turns, radians, from -pi to pi.
export const angleAbout = (axis, [x,y,z,w]) => 2*Math.atan2(dot([x,y,z], axis)*Math.sign(w || 1), Math.abs(w));
// The same angle, radians, at most `most` and less than a whole turn under it. Where only a share of a turn is taken, the limb jumps where the way around
// changes sides, so each such turn says where that is: where no pose comes, or where the share is nearly none or all.
export const oneWay = (angle, most) => angle > most ? angle - 2*Math.PI : angle <= most - 2*Math.PI ? angle + 2*Math.PI : angle;
// Part of a turn of a limb that lies along `limb`: the share `aside` of how far it goes aside, and the share `itself` of how far it turns about
// itself. The two are taken apart, so a half stays half where the whole is past half a circle. Near a full half circle about itself the way
// around changes, so that part fades there.
export function partTurn(limb, whole, aside, itself) {
  const leaned = turnTo(limb, turned(whole, limb)), axis = unit(limb);
  const angle = angleAbout(axis, after(back(leaned), whole)), fade = 1 - smooth(Math.abs(angle), 2.9, Math.PI);
  return after(mixTurns([0,0,0,1], leaned, aside), about(axis, angle*fade*itself));
}
export const halfTurn = (limb, whole) => partTurn(limb, whole, .5, .5);
