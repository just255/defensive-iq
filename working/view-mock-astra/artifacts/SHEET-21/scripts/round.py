"""SHEET-21 rev 2 prototype: the wall keeps Tin's distances at the lines and in center, one smooth curve between. Run from J."""
s = open('build-21/cut.html', encoding='utf-8', newline='').read()
def r(a, b, n=1):
    global s
    assert s.count(a) == n, (a, s.count(a)); s = s.replace(a, b)
r("		const R = field.wallFt / U.M_TO_FT;\n", """		const K = field.wallFt / U.M_TO_FT / Park.solve(0.0);
		const Rb = (b) => K * Park.round_at(b);
		const Rp = (p) => Rb(Field.bearing_of(p));
""")
r("		FENCE: [\n", """		// line + (center - line) cos 2b: Tin's distance at the line on that side and in center, level across center
		round_at(b) {
			const line = Park.radius_at(b < 0 ? -45 : 45), c = Park.radius_at(0);
			return line + (c - line) * Math.cos(2 * Math.max(-45, Math.min(45, b)) * Math.PI / 180);
		},
		FENCE: [
""")
r("Field.FOUL_LINE_DEG ? R : -1.0", "Field.FOUL_LINE_DEG ? Rb(bearing_deg) : -1.0")
r("			radius_at() {\n				return R;", "			radius_at(b) {\n				return Rb(b);")
r("d < R - TRACK_WIDTH_M", "d < Rp(p) - TRACK_WIDTH_M")
r("return in_fan(p) && d < R;", "return in_fan(p) && d < Rp(p);")
r("				const n = p.normalized();\n				return new Vec3(-n.x, 0.0, -n.y);", """				const b = Field.bearing_of(new Vec3(p.x, 0.0, p.y)), E = 0.01;
				const P = (d) => [Rb(d) * Math.sin(d * Math.PI / 180), -Rb(d) * Math.cos(d * Math.PI / 180)];
				const [ax, az] = P(b - E), [bx, bz] = P(b + E), l = Math.hypot(bx - ax, bz - az);
				return new Vec3(-(bx - ax ? -(bz - az) : -(bz - az)) / l, 0.0, (bx - ax) / l);""")
r("Field.ground_distance(g) > R)", "Field.ground_distance(g) > Rp(g))")
r("p.normalized().mul(R)", "p.normalized().mul(Rp(g))")
r("Math.max(R, Field", "Math.max(Rp(g), Field")
r("? level.wallFt / (Park.solve(Field.bearing_of(spot)) * U.M_TO_FT)", "? level.wallFt / (Park.solve(0.0) * U.M_TO_FT)")
s = s.replace("-(bx - ax ? -(bz - az) : -(bz - az)) / l", "-(bz - az) / l")
open('build-21/round-play.html', 'w', encoding='utf-8', newline='').write(s)
p = open('build-20/wallproto2.py', encoding='utf-8').read().split("t=open('shoot.mjs'")[0]
p = p.replace("build-19/wall.html", "build-21/round-play.html").replace("build-20/wall-drawn.html", "build-21/round.html").replace("TL.Park.radius_at", "TL.Park.round_at")
exec(p)
