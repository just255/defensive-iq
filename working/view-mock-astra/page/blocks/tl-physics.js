// Tin League's batting physics chain, ported line for line from GDScript to a classic browser script.
//
// Source: E:/dev/tin-league (read-only). Every constant below is TL's, with TL's reason shortened and its
// `file.gd:line` cited; every function keeps TL's name (snake_case), so this file reads against the source.
// Sets `globalThis.TL`. No import/export, no three.js, no DOM, no Node-only APIs.
//
// Differences from TL, all deliberate:
// - Doubles throughout. Godot's Vector2/Vector3 hold float32; this does not emulate that, so values differ from TL's
//   at about 1e-7 relative (physics-check.mjs states the tolerance it compares with).
// - `assert` in TL becomes a thrown Error here (field.gd:87,124, pitch_path.gd:52,78). `push_error` becomes
//   `console.error` and the function goes on, as TL's does (pitch_path.gd:88).
// - Godot's Basis asserts a normalized axis in debug builds only; `Vec3.rotated` drops that check (its one caller,
//   spin.gd:318, passes `vel.normalized()`).
// - `Launch.clears_fence` and `Launch.wall_at` take an optional `park` (default: TL's `Park` below), the Count's
//   per-level park. The only behavior change.
// - `Field.in_zone` lives on as `TL.Pitch.in_zone` (tl-pitching).
// Not ported: units.gd `s_*` string helpers and bat.gd `describe` (display only); park.gd's polygon tables and their
// functions (FOUL_WALL, DUGOUT_LIPS, FIELD, inside, segment_t, ... - the ground game's, not this chain's); air.gd
// beyond `still()` (density, wind, conditions: nothing in the chain calls them); teams.gd `load_teams` (file IO).
(function () {
	"use strict";

	// ---- GDScript built-ins the ported code calls ----
	const TAU = 2.0 * Math.PI;

	function clampf(v, lo, hi) {
		return Math.min(Math.max(v, lo), hi);
	}

	function lerpf(a, b, w) {
		return a + (b - a) * w;
	}

	function deg_to_rad(d) {
		return d * (Math.PI / 180.0);
	}

	function rad_to_deg(r) {
		return r * (180.0 / Math.PI);
	}

	// Godot's `Dictionary.get(key, default)`.
	function dget(d, key, dflt) {
		return Object.prototype.hasOwnProperty.call(d, key) ? d[key] : dflt;
	}

	// ---- Vectors, with Godot's semantics. Immutable: every op returns a new vector. ----
	class Vec2 {
		constructor(x, y) {
			this.x = x;
			this.y = y;
		}
		add(b) { return new Vec2(this.x + b.x, this.y + b.y); }
		sub(b) { return new Vec2(this.x - b.x, this.y - b.y); }
		mul(s) { return new Vec2(this.x * s, this.y * s); }
		div(s) { return new Vec2(this.x / s, this.y / s); }
		dot(b) { return this.x * b.x + this.y * b.y; }
		// Godot's Vector2.cross: the z of the 3D cross product.
		cross(b) { return this.x * b.y - this.y * b.x; }
		length_squared() { return this.x * this.x + this.y * this.y; }
		length() { return Math.sqrt(this.length_squared()); }
		// A zero vector normalizes to zero, as in Godot (not NaN).
		normalized() {
			const l2 = this.length_squared();
			return l2 === 0.0 ? Vec2.ZERO : this.div(Math.sqrt(l2));
		}
		lerp(b, w) { return new Vec2(lerpf(this.x, b.x, w), lerpf(this.y, b.y, w)); }
		distance_to(b) { return this.sub(b).length(); }
		// Godot's Vector2.rotated: `angle` rad, counterclockwise with +y up.
		rotated(angle) {
			const c = Math.cos(angle), s = Math.sin(angle);
			return new Vec2(this.x * c - this.y * s, this.x * s + this.y * c);
		}
	}
	Vec2.ZERO = Object.freeze(new Vec2(0.0, 0.0));

	class Vec3 {
		constructor(x, y, z) {
			this.x = x;
			this.y = y;
			this.z = z;
		}
		add(b) { return new Vec3(this.x + b.x, this.y + b.y, this.z + b.z); }
		sub(b) { return new Vec3(this.x - b.x, this.y - b.y, this.z - b.z); }
		mul(s) { return new Vec3(this.x * s, this.y * s, this.z * s); }
		div(s) { return new Vec3(this.x / s, this.y / s, this.z / s); }
		dot(b) { return this.x * b.x + this.y * b.y + this.z * b.z; }
		cross(b) {
			return new Vec3(this.y * b.z - this.z * b.y, this.z * b.x - this.x * b.z, this.x * b.y - this.y * b.x);
		}
		length_squared() { return this.x * this.x + this.y * this.y + this.z * this.z; }
		length() { return Math.sqrt(this.length_squared()); }
		// A zero vector normalizes to zero, as in Godot (not NaN).
		normalized() {
			const l2 = this.length_squared();
			return l2 === 0.0 ? Vec3.ZERO : this.div(Math.sqrt(l2));
		}
		// Rodrigues' rotation about a NORMALIZED `axis` by `angle` rad, right-handed (Godot's Vector3.rotated).
		rotated(axis, angle) {
			const c = Math.cos(angle);
			const s = Math.sin(angle);
			return this.mul(c).add(axis.cross(this).mul(s)).add(axis.mul(axis.dot(this) * (1.0 - c)));
		}
		lerp(b, w) { return new Vec3(lerpf(this.x, b.x, w), lerpf(this.y, b.y, w), lerpf(this.z, b.z, w)); }
		distance_to(b) { return this.sub(b).length(); }
	}
	Vec3.ZERO = Object.freeze(new Vec3(0.0, 0.0, 0.0));
	Vec3.UP = Object.freeze(new Vec3(0.0, 1.0, 0.0));

	// ---- sim/physics/units.gd: meters in, feet or inches out; the sim stays SI (units.gd:10-18) ----
	const Units = {
		M_TO_FT: 3.280839895,
		M_TO_IN: 39.37007874,
		MS_TO_MPH: 2.2369362921,
		// The inverse has to exist or everyone hand-rolls it (units.gd:24-27).
		MPH_TO_MS: 0.44704,
		KG_TO_OZ: 35.27396195,
		KG_TO_LB: 2.2046226218,
		ft(m) { return m * Units.M_TO_FT; },
		inches(m) { return m * Units.M_TO_IN; },
		mph(ms) { return ms * Units.MS_TO_MPH; },
		// mph to m/s - the direction the physics needs (units.gd:44-46).
		ms(mph_in) { return mph_in * Units.MPH_TO_MS; },
		oz(kg) { return kg * Units.KG_TO_OZ; },
	};

	// ---- sim/physics/bat.gd: a bat as a physical object; the sweet spot is an output (bat.gd:23-27) ----
	class Bat {
		constructor() {
			this.length = Bat.REF_LENGTH;
			this.mass = Bat.REF_MASS;
			this.bbcor = Bat.BBCOR_WOOD;
			this._z_cm = 0.0;
			this._i_cm = 0.0;
			this._i_knob = 0.0;
			this._recompute();
		}

		static make(length_m, mass_kg) {
			const b = new Bat();
			b.length = length_m;
			b.mass = mass_kg;
			b._recompute();
			return b;
		}

		// A linearly tapered rod, solved so the center of mass lands at CM_FRAC (bat.gd:83-89).
		_recompute() {
			const a = (Bat.CM_FRAC - 0.5) / (1.0 / 3.0 - Bat.CM_FRAC / 2.0);
			this._z_cm = Bat.CM_FRAC * this.length;
			this._i_knob = this.mass * this.length * this.length * (1.0 / 3.0 + a / 4.0) / (1.0 + a / 2.0);
			this._i_cm = this._i_knob - this.mass * this._z_cm * this._z_cm;
		}

		// The bat's radius `z` m from the knob, from the same mass taper (bat.gd:92-112).
		radius_at(z) {
			const a = (Bat.CM_FRAC - 0.5) / (1.0 / 3.0 - Bat.CM_FRAC / 2.0);
			const f = clampf(z / Math.max(0.0001, this.length), 0.0, 1.0);
			return Bat.BAT_R * Math.sqrt((1.0 + a * f) / (1.0 + a));
		}

		effective_mass(z) {
			const d = z - this._z_cm;
			return 1.0 / (1.0 / this.mass + d * d / Math.max(0.0001, this._i_cm));
		}

		efficiency(z) {
			const q = Bat.M_BALL / this.effective_mass(z);
			return (this.bbcor - q) / (1.0 + q);
		}

		// A heavier or longer bat returns more of the collision and is swung slower (bat.gd:127-138).
		omega(strength = 1.0) {
			const ref = Bat.make(Bat.REF_LENGTH, Bat.REF_MASS);
			const ratio = this._i_knob / Math.max(0.0001, ref._i_knob);
			return Bat.REF_OMEGA * strength * Math.pow(ratio, Bat.MOI_EXPONENT);
		}

		exit_speed(z, w, v_pitch) {
			return this.exit_from(z, w * z, v_pitch);
		}

		// Nathan's `q*v_pitch + (1+q)*v_bat` (bat.gd:155-159).
		exit_from(z, v_bat, v_pitch) {
			const e_a = this.efficiency(z);
			return e_a * v_pitch + (1.0 + e_a) * v_bat;
		}

		// Where this bat hits hardest, as a fraction of its length: searched (bat.gd:162-174).
		sweet_spot(strength = 1.0, v_pitch = 42.5) {
			const w = this.omega(strength);
			let best = 0.0;
			let at = 0.75;
			for (let i = 0; i < 61; i++) {
				const f = 0.45 + 0.55 * i / 60.0;
				const v = this.exit_speed(f * this.length, w, v_pitch);
				if (v > best) {
					best = v;
					at = f;
				}
			}
			return at;
		}
	}
	// Rulebook dimensions (bat.gd:38-43).
	Bat.M_BALL = 0.145;
	Bat.BALL_R = 0.037;
	Bat.BAT_R = 0.033;
	// NCAA / NFHS cap, where wood sits naturally (bat.gd:44-46).
	Bat.BBCOR_WOOD = 0.50;
	Bat.CM_FRAC = 0.62;
	// FITTED, not sourced: a 34 in / 32 oz bat reaches ~33 m/s at the sweet spot (bat.gd:52-57).
	Bat.MOI_EXPONENT = -0.30;
	Bat.REF_LENGTH = 0.864;
	Bat.REF_MASS = 0.907;
	Bat.REF_OMEGA = 50.0;

	// ---- sim/physics/arsenal.gd: the pitches as physics; break follows from rpm/tilt/efficiency (arsenal.gd:18-35) ----
	const Arsenal = {
		// The real 60.5 ft, so the timing learned here transfers (arsenal.gd:14-16).
		MOUND_FT: 60.5,
		// tilt: a clock, right-handed pitcher - 0 rides, 90 arm side, 180 dives, 270 glove side (arsenal.gd:25-28).
		KINDS: [
			{ name: "four-seam", mph: 95.0, rpm: 2300.0, tilt: 25.0, efficiency: 0.97 },
			{ name: "sinker", mph: 93.0, rpm: 2150.0, tilt: 62.0, efficiency: 0.92 },
			// Mostly gyro: spins hard, moves little (arsenal.gd:48-49).
			{ name: "slider", mph: 85.0, rpm: 2450.0, tilt: 262.0, efficiency: 0.30 },
			{ name: "cutter", mph: 89.0, rpm: 2400.0, tilt: 340.0, efficiency: 0.40 },
			{ name: "splitter", mph: 86.0, rpm: 1400.0, tilt: 95.0, efficiency: 0.40 },
			{ name: "changeup", mph: 84.0, rpm: 1800.0, tilt: 68.0, efficiency: 0.90 },
			{ name: "curveball", mph: 79.0, rpm: 2550.0, tilt: 204.0, efficiency: 0.78 },
			// COUNT EXTENSION (v51): Tin League's newer sweeper, its real rate (pitch.gd:104) and solved tilt (movement_cases.gd:47).
			{ name: "sweeper", mph: 83.2, rpm: 2650.0, tilt: 273.0, efficiency: 0.65 },
		],
		// Seconds from release to the plate at `mph` (arsenal.gd:67-69).
		travel_seconds(mph) {
			return Arsenal.MOUND_FT / (mph * Units.MPH_TO_MS * Units.M_TO_FT);
		},
	};

	// ---- sim/field.gd: axes, plate, zone, hands, release, bearings. Origin = plate's back point, +x first-base side,
	// y up, -z to center field, a pitch travels +z (field.gd:8-11). ----
	const Field = {
		// OBR 2.02 (field.gd:17-21).
		PLATE_HALF: 8.5 / Units.M_TO_IN,
		FRONT_Z: -17.0 / Units.M_TO_IN,
		// Statcast sz_bot / sz_top averages (field.gd:22-28).
		ZONE_BOTTOM_FT: 1.60,
		ZONE_TOP_FT: 3.45,
		// The M1 average pitcher's release; MLB average extension 6.3 ft (field.gd:30-36).
		RELEASE_HEIGHT: 6.0 / Units.M_TO_FT,
		RELEASE_SIDE: 1.5 / Units.M_TO_FT,
		EXTENSION_FT: 6.3,
		RIGHT: "R",
		LEFT: "L",
		// OBR 2.01 (field.gd:42-53).
		BASE_FT: 90.0,
		FOUL_LINE_DEG: 45.0,

		// -1 for a right-handed batter (at -x), +1 for a left-handed one (field.gd:67-70).
		batter_side(bats) {
			return Field._hand_sign(bats);
		},
		// -1 for a right-hander's arm side (-x), +1 for a left-hander (field.gd:73-76).
		arm_side(throws) {
			return Field._hand_sign(throws);
		},
		release_point(throws) {
			return new Vec3(Field.arm_side(throws) * Field.RELEASE_SIDE, Field.RELEASE_HEIGHT, Field.RELEASE_Z);
		},
		// Asserted, not defaulted: a misspelled hand read as left would put a batter on the wrong side (field.gd:84-88).
		_hand_sign(hand) {
			if (hand !== Field.RIGHT && hand !== Field.LEFT) {
				throw new Error("a hand is \"R\" or \"L\", got \"" + hand + "\"");
			}
			return hand === Field.RIGHT ? -1.0 : 1.0;
		},
		ground_distance(p) {
			return new Vec2(p.x, p.z).length();
		},
		// 0 straight out to center, positive toward right field - Statcast's spray sign (field.gd:96-99).
		bearing_of(p) {
			return rad_to_deg(Math.atan2(p.x, -p.z));
		},
		line_side(p) {
			return Field.bearing_of(p) >= 0.0 ? 1.0 : -1.0;
		},
		ground_point(bearing_deg, dist_m) {
			const b = deg_to_rad(bearing_deg);
			return new Vec3(Math.sin(b), 0.0, -Math.cos(b)).mul(dist_m);
		},
		// 0 or 4 home, 1 first, 2 second, 3 third (field.gd:115-125).
		base_pos(b) {
			switch (b) {
				case 1:
					return Field.ground_point(Field.FOUL_LINE_DEG, Field.BASE);
				case 2:
					return Field.ground_point(0.0, Field.BASE * Math.sqrt(2.0));
				case 3:
					return Field.ground_point(-Field.FOUL_LINE_DEG, Field.BASE);
			}
			if (b !== 0 && b !== 4) {
				throw new Error("a base is 0..4, got " + b);
			}
			return Vec3.ZERO;
		},
		// OBR FAIR TERRITORY; a ball whose edge touches a line is on it (field.gd:128-136).
		fair_territory(p) {
			return Field._past_line(p, 1.0) <= Bat.BALL_R && Field._past_line(p, -1.0) <= Bat.BALL_R;
		},
		// OBR "on or beyond first or third base", projected onto the nearer foul line (field.gd:139-143).
		beyond_bases(p) {
			return Field.along_line(p, Field.line_side(p)) >= Field.BASE;
		},
		_past_line(p, side) {
			const b = deg_to_rad(side * Field.FOUL_LINE_DEG);
			return side * (p.x * Math.cos(b) + p.z * Math.sin(b));
		},
		along_line(p, side) {
			const b = deg_to_rad(side * Field.FOUL_LINE_DEG);
			return p.x * Math.sin(b) - p.z * Math.cos(b);
		},
	};
	// SETTABLE PER LEVEL (the Count's page, sheet 5a addendum): BASE_FT, EXTENSION_FT, RELEASE_HEIGHT, RELEASE_SIDE,
	// ZONE_BOTTOM_FT, ZONE_TOP_FT here, and Arsenal.MOUND_FT. Every function reads them at call time. The meter values
	// TL derives from a foot value are getters over it, so they cannot go stale; assigning one throws and names the
	// input to set instead.
	function derived(obj, name, from, get) {
		Object.defineProperty(obj, name, {
			enumerable: true,
			get: get,
			set() {
				throw new Error("Field." + name + " is derived; set " + from + " instead");
			},
		});
	}
	derived(Field, "ZONE_BOTTOM", "Field.ZONE_BOTTOM_FT", () => Field.ZONE_BOTTOM_FT / Units.M_TO_FT);
	derived(Field, "ZONE_TOP", "Field.ZONE_TOP_FT", () => Field.ZONE_TOP_FT / Units.M_TO_FT);
	derived(Field, "RELEASE_Z", "Field.EXTENSION_FT or Arsenal.MOUND_FT",
		() => -(Arsenal.MOUND_FT - Field.EXTENSION_FT) / Units.M_TO_FT);
	derived(Field, "BASE", "Field.BASE_FT", () => Field.BASE_FT / Units.M_TO_FT);

	// ---- sim/physics/flight.gd: gravity, drag and Magnus, integrated forward (flight.gd:7-17) ----
	const Flight = {
		// One gravity for pitch and batted ball (flight.gd:19-23).
		G: 9.80665,
		BALL_R: Bat.BALL_R,
		// FITTED to real carries to an rms of 4.9 m (flight.gd:27-31).
		DRAG_K: 0.0064,
		// Lift is what makes ~30 deg the best launch angle (flight.gd:37-41).
		LIFT_K: 0.0029,
		// The backspin LIFT_K was fitted at, rad/s (~2000 rpm) (flight.gd:42-49).
		SPIN_REF: 209.0,
		// Spin factor where C_L reaches half its maximum (flight.gd:50-53).
		SPIN_HALF: 0.17,
		// COUNT EXTENSION (bb-1607): drag grows with the spin factor S = R*w/v above S_FREE, so a slowing, spinning fly
		// ball loses carry (Lyu, Smith and Kensrud 2022 measured the rise). Both FITTED to MLB 2025 carries by exit speed
		// and launch angle (build-41/fit2.mjs: rms 17 ft without it, 7 ft with). S_FREE sits above nearly every pitch.
		DRAG_PER_S: 1.6,
		S_FREE: 0.30,
		STEP: 1.0 / 120.0,
		GROUND_Y: 0.02,

		// Advance one ball by `dt`. Density scales drag and Magnus both; wind is subtracted from the velocity, not
		// added as a force; gravity takes neither (flight.gd:59-77).
		step(pos, vel, dt, spin = Vec3.ZERO, density = 1.0, wind = Vec3.ZERO) {
			let t = 0.0;
			let p = pos;
			let v = vel;
			// Fixed sub-steps, or one frame overshoots the apex (flight.gd:83-84).
			while (t < dt) {
				const h = Math.min(Flight.STEP, dt - t);
				let a = new Vec3(0.0, -Flight.G, 0.0);
				const rel = v.sub(wind);
				const speed = rel.length();
				if (speed > 0.01) {
					a = a.sub(rel.normalized().mul(Flight.DRAG_K * Flight._spin_drag(speed, spin) * density * speed * speed));
					a = a.add(Flight._magnus(rel, speed, spin).mul(density));
				}
				v = v.add(a.mul(h));
				p = p.add(v.mul(h));
				t += h;
			}
			return [p, v];
		},

		// Fly the whole thing out: landing, hang, apex, horizontal distance (flight.gd:99-126).
		predict(pos, vel, max_seconds = 12.0, spin = Vec3.ZERO, density = 1.0, wind = Vec3.ZERO) {
			let p = pos;
			let v = vel;
			let t = 0.0;
			let apex = p.y;
			while (t < max_seconds) {
				const r = Flight.step(p, v, Flight.STEP, spin, density, wind);
				const np = r[0];
				v = r[1];
				t += Flight.STEP;
				apex = Math.max(apex, np.y);
				if (np.y <= Flight.GROUND_Y && v.y < 0.0) {
					// Land on the ground plane rather than below it.
					let f = 0.0;
					if (Math.abs(np.y - p.y) > 0.0001) {
						f = (p.y - Flight.GROUND_Y) / (p.y - np.y);
					}
					p = p.lerp(np, clampf(f, 0.0, 1.0));
					break;
				}
				p = np;
			}
			return { landing: p, hang: t, apex: apex, distance: new Vec2(p.x, p.z).length() };
		},

		// What the ball's spin multiplies its drag by; 1 up to S_FREE.
		_spin_drag(speed, spin) {
			return 1.0 + Flight.DRAG_PER_S * Math.max(0.0, Flight.BALL_R * spin.length() / speed - Flight.S_FREE);
		},

		// Magnus from the ACTIVE spin (the part across the flight); zero spin means zero lift; a saturating C_L used
		// only as a ratio against SPIN_REF, so LIFT_K keeps its fitted scale (flight.gd:129-173).
		_magnus(v, speed, spin) {
			if (spin.length_squared() < 0.0001) {
				return Vec3.ZERO;
			}
			const cross = spin.cross(v.normalized());
			const w = cross.length();
			if (w < 0.001) {
				return Vec3.ZERO;
			}
			const dir = cross.div(w);
			const s_now = Flight.BALL_R * w / Math.max(speed, 0.01);
			const s_ref = Flight.BALL_R * Flight.SPIN_REF / Math.max(speed, 0.01);
			const cl_now = s_now / (Flight.SPIN_HALF + s_now);
			const cl_ref = s_ref / (Flight.SPIN_HALF + s_ref);
			if (cl_ref < 0.0001) {
				return Vec3.ZERO;
			}
			return dir.mul(Flight.LIFT_K * speed * speed * (cl_now / cl_ref));
		},
	};

	// ---- sim/physics/spin.gd: the spin a pitch carries and the spin a bat-ball collision puts on the ball ----
	const Spin = {
		R: Bat.BALL_R,
		// A baseball is close enough to a uniform sphere (spin.gd:37-40).
		I_OVER_MR2: 0.4,
		// How much of the rolling impulse the collision actually delivers: 27 deg of launch at 2,513 rpm, the middle
		// of Nathan's band (spin.gd:43-63).
		GRIP: 0.40,
		// COUNT EXTENSION (bb-1607): the share of the pitch's own spin that reaches the batted ball. Nathan: the outgoing
		// spin is nearly independent of the incoming (baseball.physics.illinois.edu/oblique.html), and MLB 2025 balls off
		// fastballs and breaking balls carry alike at one speed and angle (build-41/real-carry.mjs). Tin League keeps it
		// all (1), which GRIP then leaves at ~71%: a fastball cancelled a drive's backspin.
		PITCH_SHARE: 0.0,
		MU: 0.55,
		// Restitution, only to size the normal impulse the friction cap works from (spin.gd:66-67).
		REST: 0.5,
		// Collision efficiency in v_exit = q*v_pitch + (1+q)*v_bat, used in reverse (spin.gd:68-70).
		Q: 0.2,
		RPM_TO_RAD: TAU / 60.0,
		RAD_TO_RPM: 60.0 / TAU,
		// Sidespin at the foul line, ~1,500 rpm in Nathan's sample sets the scale (spin.gd:242-245).
		SIDE_AT_RIGHT_ANGLES: 2100.0,
		// A -25 deg bat tilt moves the sidespin zero ~7 deg to the pull side (spin.gd:301-307).
		VBA_AXIS_SHARE: 0.25,

		// The backspin the pitch brings in, rad/s: rate * efficiency * cos(tilt) (spin.gd:84-96).
		of_pitch(pitch) {
			const rpm = Number(dget(pitch, "rpm", 2300.0));
			const eff = clampf(Number(dget(pitch, "efficiency", 0.95)), 0.0, 1.0);
			const tilt = Number(dget(pitch, "tilt", 0.0));
			return rpm * Spin.RPM_TO_RAD * eff * Math.cos(deg_to_rad(tilt));
		},

		// The spin leaving the bat, rad/s, fixed axis convention: NEGATIVE is backspin on the way out, because the ball
		// reverses (spin.gd:99-115). `undercut` m, speeds m/s, angles positive nose-up.
		of_contact(undercut, v_pitch, v_exit, attack_deg, descent_deg, pitch_spin) {
			const spin_in = pitch_spin * Spin.PITCH_SHARE;
			const reach = Bat.BAT_R + Spin.R;
			if (reach <= 0.0001) {
				return spin_in;
			}
			// The line of centers; its tilt off vertical is the undercut (spin.gd:121-128).
			const s = clampf(undercut / reach, -1.0, 1.0);
			const c = Math.sqrt(Math.max(0.0, 1.0 - s * s));
			const n = new Vec2(c, s);

			const v_bat = Math.max(0.0, (v_exit - Spin.Q * v_pitch) / (1.0 + Spin.Q));
			const a = deg_to_rad(attack_deg);
			const d = deg_to_rad(descent_deg);
			const u_ball = new Vec2(v_pitch * Math.cos(d), v_pitch * Math.sin(d));
			const u_bat = new Vec2(-v_bat * Math.cos(a), v_bat * Math.sin(a));

			// Surface velocity at the contact point r = -R*n is w*R*(n.y, -n.x); the sign was once wrong by 12/7
			// (spin.gd:138-156).
			const surf = new Vec2(n.y, -n.x).mul(spin_in * Spin.R);
			const rel = u_ball.add(surf).sub(u_bat);
			const normal = rel.dot(n);
			const tang = rel.sub(n.mul(normal));
			const t_mag = tang.length();
			if (t_mag < 0.0001) {
				return spin_in;
			}
			// Grip first, then the friction cap (spin.gd:164-170).
			const j_grip = (2.0 / 7.0) * t_mag;
			const j_max = Spin.MU * Math.abs(normal) * (1.0 + Spin.REST);
			const j = Math.min(j_grip * Spin.GRIP, j_max);
			const t_hat = tang.div(t_mag);
			const cross = (-Spin.R * n.x) * (-j * t_hat.y) - (-Spin.R * n.y) * (-j * t_hat.x);
			return spin_in + cross / (Spin.I_OVER_MR2 * Spin.R * Spin.R);
		},

		rpm_of(rad) {
			return rad * Spin.RAD_TO_RPM;
		},

		// Backspin in rpm, POSITIVE when it lifts the ball it is on (spin.gd:182-192).
		backspin_rpm(rad, outgoing = true) {
			return Spin.rpm_of(outgoing ? -rad : rad);
		},

		// Sidespin about the vertical, from the spray angle; it hooks toward the line (spin.gd:205-249).
		side_of_contact(spray_deg) {
			return -Math.sin(deg_to_rad(spray_deg)) * Spin.SIDE_AT_RIGHT_ANGLES * Spin.RPM_TO_RAD;
		},

		// A pitch's spin as a 3D axis; the part along the flight is gyro and moves nothing (spin.gd:252-289).
		pitch_axis(vel, rpm, tilt_deg, efficiency) {
			const f = vel.normalized();
			let side = f.cross(Vec3.UP);
			if (side.length() < 0.001) {
				return Vec3.ZERO;
			}
			side = side.normalized();
			const down = f.cross(side).normalized();
			const w = rpm * Spin.RPM_TO_RAD;
			const eff = clampf(efficiency, 0.0, 1.0);
			const t = deg_to_rad(tilt_deg);
			return side.mul(Math.cos(t)).add(down.mul(Math.sin(t))).mul(w * eff)
				.add(f.mul(w * Math.sqrt(Math.max(0.0, 1.0 - eff * eff))));
		},

		// The spin axis rotated about the velocity by the bat's own tilt; NEGATED so the sidespin zero moves to the
		// pull side (spin.gd:310-319).
		tilt_by_bat(spin, vel, bat_tilt_deg) {
			if (spin.length_squared() < 0.0001 || vel.length() < 0.001) {
				return spin;
			}
			return spin.rotated(vel.normalized(), -deg_to_rad(bat_tilt_deg * Spin.VBA_AXIS_SHARE));
		},

		vector_full(vel, back_rad, side_rad) {
			return Spin.vector_for(vel, back_rad).add(Vec3.UP.mul(side_rad));
		},

		// RAW `rad`, fixed convention: negative is backspin on the way out (spin.gd:195-204, 329-335).
		vector_for(vel, rad) {
			if (Math.abs(rad) < 0.0001 || vel.length() < 0.001) {
				return Vec3.ZERO;
			}
			const axis = vel.normalized().cross(Vec3.UP);
			if (axis.length() < 0.001) {
				return Vec3.ZERO;
			}
			return axis.normalized().mul(-rad);
		},

		// From BACKSPIN IN RPM, positive lifts (spin.gd:338-341).
		vector_for_backspin(vel, rpm) {
			return Spin.vector_for(vel, -rpm * Spin.RPM_TO_RAD);
		},
	};

	// ---- sim/physics/pitch_trajectory.gd: the aiming solve and sampling ----
	const PitchTrajectory = {
		crossing(from, velocity, spin, plane, density = 1.0, wind = Vec3.ZERO) {
			let p = from;
			let v = velocity;
			for (let i = 0; i < 4000; i++) {
				const state = Flight.step(p, v, Flight.STEP, spin, density, wind);
				const next = state[0];
				if (next.z >= plane) {
					const fraction = (plane - p.z) / (next.z - p.z);
					return { position: p.lerp(next, fraction), time: (i + fraction) * Flight.STEP };
				}
				p = next;
				v = state[1];
			}
			return { position: p, time: 4000 * Flight.STEP };
		},

		pitch_spin(velocity, pitch) {
			if (Object.keys(pitch).length === 0) {
				return Vec3.ZERO;
			}
			return Spin.pitch_axis(velocity, Number(dget(pitch, "rpm", 2300.0)),
				Number(dget(pitch, "tilt", 0.0)), Number(dget(pitch, "efficiency", 0.95)));
		},

		solve(from, want, speed, pitch, plane, density = 1.0, wind = Vec3.ZERO) {
			const span = Math.max(0.5, plane - from.z);
			let v = new Vec3(want.x - from.x, want.y - from.y, span).normalized().mul(speed);
			for (let i = 0; i < 10; i++) {
				const hit = PitchTrajectory.crossing(from, v, PitchTrajectory.pitch_spin(v, pitch), plane, density,
					wind).position;
				const error = want.sub(new Vec2(hit.x, hit.y));
				if (Math.abs(error.x) < 0.0005 && Math.abs(error.y) < 0.0005) {
					break;
				}
				const estimate = span / Math.max(1.0, v.z);
				v = new Vec3(v.x + error.x / estimate, v.y + error.y / estimate, v.z);
				v = v.normalized().mul(speed);
			}
			return v;
		},

		sample(from, velocity, spin, end_z, density = 1.0, wind = Vec3.ZERO) {
			const path = [];
			let p = from;
			let v = velocity;
			for (let i = 0; i < 4000; i++) {
				path.push([p, v]);
				if (p.z >= end_z) {
					return path;
				}
				const state = Flight.step(p, v, Flight.STEP, spin, density, wind);
				p = state[0];
				v = state[1];
			}
			path.push([p, v]);
			return path;
		},
	};

	// ---- sim/pitching/pitch_path.gd: a pitch as an object; every query interpolates the one set of samples, so the
	// crossing, the plate speed and a swing's contact point cannot disagree (pitch_path.gd:11-12). Still air
	// (pitch_path.gd:14). ----
	class PitchPath {
		constructor() {
			// The Arsenal.KINDS row's name.
			this.kind = "";
			// "R" or "L".
			this.throws = "";
			// The speed out of the hand, mph.
			this.release_mph = 0.0;
			// [[position, velocity], ...] one every Flight.STEP from the release (t = 0), m and m/s.
			this.samples = [];
			// The spin as a right-hander throws it - scaled rpm, tilt, efficiency - for spin_in.
			this._pitch = {};
		}

		// `throws` throws the kind in `row` at `release_mph`, rpm scaled by `rpm_scale`, solved to cross the front
		// plane at `target` (Vec2, m) (pitch_path.gd:45-79).
		// COUNT EXTENSION: `release` (Vec3, TL frame) optionally replaces Field.release_point - the Count throws from
		// the recorded animation's hand at its release frame (SHEET-5 section 1). Omitted, TL's behavior is unchanged.
		static make(throws, row, release_mph, rpm_scale, target, release_at = null) {
			// Asserted: pitch_spin silently falls back to a plausible fastball on a missing key (pitch_path.gd:49-52).
			for (const key of ["rpm", "tilt", "efficiency"]) {
				if (!Object.prototype.hasOwnProperty.call(row, key)) {
					throw new Error("an Arsenal.KINDS row needs \"" + key + "\"");
				}
			}
			const p = new PitchPath();
			p.kind = String(row.name);
			p.throws = throws;
			p.release_mph = release_mph;
			p._pitch = { rpm: Number(row.rpm) * rpm_scale, tilt: Number(row.tilt), efficiency: Number(row.efficiency) };
			let aim = new Vec2(target.x, Math.max(target.y, PitchPath.MIN_TARGET_Y));
			let release = release_at || Field.release_point(throws);
			// A left-hander is solved as a right-hander and then mirrored in x, the spin as an AXIAL vector - exact,
			// where a mirrored tilt is not (pitch_path.gd:61-64).
			const lefty = Field.arm_side(throws) > 0.0;
			if (lefty) {
				release = PitchPath._mirror_x(release);
				aim = new Vec2(-aim.x, aim.y);
			}
			let v0 = PitchTrajectory.solve(release, aim, Units.ms(release_mph), p._pitch, Field.FRONT_Z);
			let spin = PitchTrajectory.pitch_spin(v0, p._pitch);
			if (lefty) {
				release = PitchPath._mirror_x(release);
				v0 = PitchPath._mirror_x(v0);
				spin = new Vec3(spin.x, -spin.y, -spin.z);
			}
			p.samples = PitchTrajectory.sample(release, v0, spin, Field.FRONT_Z + PitchPath.RUN_PAST);
			// Every query interpolates between two samples (pitch_path.gd:76-78).
			if (p.samples.length < 2) {
				throw new Error("a pitch path needs at least two samples");
			}
			return p;
		}

		// The Arsenal.KINDS row named `name`; an unknown name logs an error and returns {}, which make refuses
		// (pitch_path.gd:82-89).
		static kind_row(name) {
			for (const row of Arsenal.KINDS) {
				if (row.name === name) {
					return row;
				}
			}
			console.error("no Arsenal.KINDS row named \"" + name + "\"");
			return {};
		}

		// The kind at its own release speed, rpm scale 1.0 (pitch_path.gd:92-97).
		static standard(throws, name, target) {
			const row = PitchPath.kind_row(name);
			return PitchPath.make(throws, row, Number(dget(row, "mph", 0.0)), 1.0, target);
		}

		static _mirror_x(v) {
			return new Vec3(-v.x, v.y, v.z);
		}

		// The ball's center at `t` s after the release, m.
		position_at(t) {
			return this._at(t, 0);
		}

		// The ball's velocity at `t` s after the release, m/s.
		velocity_at(t) {
			return this._at(t, 1);
		}

		// Linear interpolation between the two samples around `t`, clamped outside the flight; error against the
		// integrator at most ~0.3 mm (pitch_path.gd:114-129).
		_at(t, which) {
			const last = this.samples.length - 1;
			const f = clampf(t / Flight.STEP, 0.0, last);
			const i = Math.min(Math.floor(f), last - 1);
			const a = this.samples[i][which];
			const b = this.samples[i + 1][which];
			return a.lerp(b, f - i);
		}

		// The time the ball's center reaches `z`, s after the release; clamped like the other queries
		// (pitch_path.gd:132-143).
		time_at_z(z) {
			const last = this.samples.length - 1;
			if (z <= this.samples[0][0].z) {
				return 0.0;
			}
			for (let i = 0; i < last; i++) {
				const z0 = this.samples[i][0].z;
				const z1 = this.samples[i + 1][0].z;
				if (z <= z1) {
					return (i + (z - z0) / (z1 - z0)) * Flight.STEP;
				}
			}
			return last * Flight.STEP;
		}

		_t_cross() {
			return this.time_at_z(Field.FRONT_Z);
		}

		// Where the ball's center crosses the plate's front plane, m.
		crossing() {
			return this.position_at(this._t_cross());
		}

		// The ball's speed at the front plane, m/s.
		plate_speed() {
			return this.velocity_at(this._t_cross()).length();
		}

		// The angle at the front plane, deg, NEGATIVE when falling (pitch_path.gd:161-165).
		descent_deg() {
			const v = this.velocity_at(this._t_cross());
			return rad_to_deg(Math.atan2(v.y, v.z));
		}

		// The backspin the pitch brings to the bat, rad/s; cos(360 - t) = cos t, so a lefty needs nothing extra
		// (pitch_path.gd:168-171).
		spin_in() {
			return Spin.of_pitch(this._pitch);
		}
	}
	// 5 m past the plate covers J3's widest timing window for any pitch up to ~110 mph (pitch_path.gd:24-27).
	PitchPath.RUN_PAST = 5.0;
	// 3 in, a ball in the dirt; never solved through the earth (pitch_path.gd:28-30).
	PitchPath.MIN_TARGET_Y = 3.0 / Units.M_TO_IN;

	// ---- sim/teams.gd: the 0-99 rating scale only ----
	const Teams = {
		RATING_MAX: 99.0,
		RATING_AVERAGE: 50.0,
		// A player's rating `key` as a fraction of the scale, 0..1 (teams.gd:24-26).
		rating(player, key) {
			return Number(player[key]) / Teams.RATING_MAX;
		},
	};

	// ---- sim/batting/swing.gd: the two swings and how ratings change them. Every TYPES value is a starting value J7
	// tunes (swing.gd:7-9). ----
	const Swing = {
		NORMAL: "normal",
		POWER: "power",
		// COUNT EXTENSION: a slower swing that Work the Count makes surer.
		CONTACT: "contact",
		// Click to contact plane (s) and attack angle (deg) from swing.gd:17-22. The peak offsets in mph are
		// PLACEHOLDERS selected in bb-1704 (option A).
		// COUNT EXTENSION (bb-1607): normal and power swing 3 deg steeper than Tin League's 9 and 13, the slugger's swing
		// that gives MLB 2025's grounder, liner and fly shares at his bat speed (build-41/swings.mjs).
		TYPES: {
			normal: { time_s: 0.200, peak_offset_mph: 1.0, attack_deg: 12.0 },
			power: { time_s: 0.230, peak_offset_mph: 4.0, attack_deg: 16.0 },
			contact: { time_s: 0.200, peak_offset_mph: -1.0, attack_deg: 9.0 },
		},
		// bb-1703: rounded 2024 hitter averages (Arraez 63.1 mph and Stanton 81.2 mph).
		AVERAGE_MPH_MIN: 63.0,
		AVERAGE_MPH_MAX: 81.0,
		// bb-1703: quadratic loss, scaled to the contact window. Welch et al. (1995) measured 69.3 to 64.9 mph.
		WINDOW_LOSS_MPH: 4.5,

		swing_time(type) {
			return Number(Swing.TYPES[type].time_s);
		},
		average_mph(batter) {
			return lerpf(Swing.AVERAGE_MPH_MIN, Swing.AVERAGE_MPH_MAX, Teams.rating(batter, "power"));
		},
		bat_speed_mph(type, batter, dt) {
			return Swing.average_mph(batter) + Swing.TYPES[type].peak_offset_mph
				- Swing.WINDOW_LOSS_MPH * (Math.abs(dt) / Contact.WINDOW_CONTACT) ** 2;
		},
		attack_deg(type) {
			return Number(Swing.TYPES[type].attack_deg);
		},
	};

	// ---- sim/physics/air.gd: only still air; the game plays in it (air.gd:106-108) ----
	const Air = {
		still() {
			return { density: 1.0, wind: Vec3.ZERO };
		},
	};

	// ---- sim/physics/park.gd: the fence part only. Generated in TL from data/park.json; do not edit the numbers
	// (park.gd:7-9). The arc is open, 13 points, foul pole to foul pole (park.gd:26-28). ----
	const Park = {
		FENCE_H: 2.438400,
		// The yellow cap overhangs inward: the home-run line is 1.15 ft closer than the posted distance
		// (park.gd:46-55).
		CAP_DEPTH: 0.35,
		FENCE: [
			new Vec2(-70.045998, -70.045998),
			new Vec2(-62.777914, -81.813770),
			new Vec2(-53.594000, -92.827531),
			new Vec2(-42.574297, -102.783446),
			new Vec2(-29.583017, -110.405322),
			new Vec2(-15.316988, -116.344072),
			new Vec2(0.000000, -120.396000),
			new Vec2(15.356772, -116.646264),
			new Vec2(29.740793, -110.994150),
			new Vec2(42.924223, -103.628241),
			new Vec2(54.152800, -93.795401),
			new Vec2(63.581966, -82.861631),
			new Vec2(71.123628, -71.123628),
		],

		// How far out the fence is along `bearing_deg`, or -1 where there is none (park.gd:144-173).
		solve(bearing_deg) {
			const a = deg_to_rad(bearing_deg);
			const ray = new Vec2(Math.sin(a), -Math.cos(a));
			let best = -1.0;
			for (let i = 0; i < Park.FENCE.length - 1; i++) {
				const p1 = Park.FENCE[i];
				const p2 = Park.FENCE[i + 1];
				const seg = p2.sub(p1);
				const den = ray.x * seg.y - ray.y * seg.x;
				if (Math.abs(den) < 0.000001) {
					continue;
				}
				// u = (p1 x ray)/(ray x seg); the sign was once wrong (park.gd:160-163).
				const u = (p1.x * ray.y - p1.y * ray.x) / den;
				// The ends are inclusive, or the park goes asymmetric about its center line (park.gd:164-168).
				if (u < -0.000001 || u > 1.000001) {
					continue;
				}
				const hit = p1.add(seg.mul(clampf(u, 0.0, 1.0)));
				const t = hit.dot(ray);
				if (t > 0.0 && (best < 0.0 || t < best)) {
					best = t;
				}
			}
			return best;
		},

		// The ball's LOWEST point must be over the top (park.gd:176-180).
		over_top(centre_y, ball_r, top) {
			return centre_y - ball_r >= top;
		},

		// The one definition of "over the wall"; the yellow line is in play (park.gd:183-204).
		clears(centre_y, ball_r) {
			return Park.over_top(centre_y, ball_r, Park.FENCE_H);
		},

		// Always a distance: the bearing is folded onto the arc first (park.gd:207-217).
		radius_at(bearing_deg) {
			const b = clampf(bearing_deg, -45.0, 45.0);
			const r = Park.solve(b);
			return r > 0.0 ? r : 100.0;
		},

		// The Count's rounded wall as a share of center depth, with its slope per radian.
		rounded_fence(bearing_deg) {
			const limit = Field.FOUL_LINE_DEG;
			const b = deg_to_rad(clampf(bearing_deg, -limit, limit));
			const line = Park.FENCE.at(b < 0.0 ? 0 : -1).length() / Park.FENCE[6].length();
			const rise = 1.0 - line;
			return { share: line + rise * Math.cos(2.0 * b),
				slope: Math.abs(bearing_deg) <= limit ? -2.0 * rise * Math.sin(2.0 * b) : 0.0 };
		},
	};

	// ---- sim/physics/launch.gd: the velocity and spin a batted ball leaves with, its carry, and the fence ----
	const Launch = {
		// The league-average bat tilt, MLB 2019-2022 (launch.gd:228-231).
		VBA_LEAGUE: -32.2,

		// The velocity a hit leaves the bat with, m/s (launch.gd:16-30).
		launch_velocity(mph, launch_deg, spray_deg) {
			const v = mph * Units.MPH_TO_MS;
			const la = deg_to_rad(launch_deg);
			const sa = deg_to_rad(spray_deg);
			return new Vec3(Math.sin(sa) * v * Math.cos(la), v * Math.sin(la), -Math.cos(sa) * v * Math.cos(la));
		},

		// The launch angle of a velocity, deg up from level (launch.gd:33-37).
		launch_deg_of(velocity) {
			return rad_to_deg(Math.atan2(velocity.y, Field.ground_distance(velocity)));
		},

		// Velocity AND spin, built together so the carry and the flown ball cannot disagree. `outcome` carries
		// pitch_ms, attack_deg, descent_deg, spin_in, bat_tilt (each defaulted); `off.y` is the undercut as a fraction
		// of the two radii (launch.gd:40-88).
		launch_state(mph, launch_deg, spray_deg, outcome, off) {
			const vel = Launch.launch_velocity(mph, launch_deg, spray_deg);
			const w = Spin.of_contact(
				off.y * (Bat.BAT_R + Bat.BALL_R),
				Number(dget(outcome, "pitch_ms", 42.0)),
				vel.length(),
				Number(dget(outcome, "attack_deg", 10.0)),
				Number(dget(outcome, "descent_deg", -6.0)),
				Number(dget(outcome, "spin_in", 0.0)));
			const side = Spin.side_of_contact(spray_deg);
			const axis = Spin.tilt_by_bat(Spin.vector_full(vel, w, side), vel,
				Number(dget(outcome, "bat_tilt", Launch.VBA_LEAGUE)));
			return {
				velocity: vel,
				spin: axis,
				spin_rpm: Spin.backspin_rpm(w),
				side_rpm: Spin.rpm_of(side),
			};
		},

		// Carry in meters, flown in the air the caller passes (launch.gd:91-110).
		carry_of_state(state, air = {}) {
			const start = Launch.outcome_origin(state);
			const pred = Flight.predict(start, state.velocity, 12.0, state.spin, Number(dget(air, "density", 1.0)),
				dget(air, "wind", Vec3.ZERO));
			return Number(pred.distance);
		},

		// Where the struck ball starts; the fallback is the plate (launch.gd:113-124).
		outcome_origin(state) {
			const at = dget(state, "contact_at", null);
			return at instanceof Vec3 ? at : new Vec3(0.0, 1.0, 0.0);
		},

		// Did this ball go OVER the fence: when it first reaches the cap's inner edge, is its lowest point above the
		// fence (launch.gd:127-188)? `park` (the one extension): any object with radius_at, CAP_DEPTH and clears;
		// default TL's Park.
		clears_fence(state, air = {}, park = Park) {
			let p = Launch.outcome_origin(state);
			let v = state.velocity;
			const spin = state.spin;
			const density = Number(dget(air, "density", 1.0));
			const wind = dget(air, "wind", Vec3.ZERO);
			let guard = 0;
			while (guard < 4000) {
				guard += 1;
				const r = Flight.step(p, v, Flight.STEP, spin, density, wind);
				const np = r[0];
				const flat = new Vec2(np.x, np.z);
				const bearing = rad_to_deg(Math.atan2(np.x, -np.z));
				// The cap's inner edge, not the wall face (launch.gd:163-167).
				const line_r = Launch.wall_at(bearing, park) - park.CAP_DEPTH;
				if (flat.length() >= line_r) {
					// Interpolated onto the fence plane (launch.gd:169-178).
					const d0 = new Vec2(p.x, p.z).length();
					const d1 = flat.length();
					let f = 0.0;
					if (Math.abs(d1 - d0) > 0.000001) {
						f = (line_r - d0) / (d1 - d0);
					}
					const y = lerpf(p.y, np.y, clampf(f, 0.0, 1.0));
					return park.clears(y, Bat.BALL_R);
				}
				if (np.y <= Flight.GROUND_Y && v.y < 0.0) {
					return false;
				}
				p = np;
				v = r[1];
			}
			return false;
		},

		// Wall distance at a spray angle: the drawn fence, always a distance (launch.gd:191-218). `park` as in
		// clears_fence.
		wall_at(angle_deg, park = Park) {
			return park.radius_at(angle_deg);
		},

		// Chart space: x to the right, y away from home (launch.gd:221-225).
		to_xy(placed) {
			const a = deg_to_rad(placed.angle);
			const d = placed.distance;
			return new Vec2(Math.sin(a) * d, Math.cos(a) * d);
		},
	};

	// ---- Tin game (baseball-game-tin, scripts/game/ at HEAD): the hit oval, the Count's contact test (SHEET-10, owner
	// bb-1479). Ported: hit_oval.gd's constants, size_from, read and slide (drawn only in the debug view, drawHitOval);
	// hitter.gd's contact_reach and sweet_half; swing_types.gd's NORMAL window and speed; aim_modes.gd's
	// clamp_to_reach; the bat's lean (SHEET-19). Not ported: the other swing types, and oval_gate.gd's
	// is_tip (call 6). The oval lies in the contact plane, Field.FRONT_Z: x along the plate (+x first base, the outside
	// for a right-hander), y the absolute height (hit_oval.gd:23-25, 242-249). Right-handed batters only: the tilt,
	// the slide and `off.x` all take +x as the bat's end. ----
	const HitOval = {
		// Vertical radius as a fraction of the horizontal: the bat is a line (hit_oval.gd:31-33).
		ASPECT: 0.58,
		// Half the barrel (m), added to the hitter's reach (hit_oval.gd:35-47).
		BARREL_HALF: 0.076,
		// The neck past the barrel, a multiplier on rx only (hit_oval.gd:49-55).
		TAPER_X: 1.75,
		// The sweet core as a fraction of the outer oval across contact 0..1; it never passes CORE_MAX of the ring,
		// and `sweet` widens it by SWEET_WIDEN of itself (hit_oval.gd:56-58, 112-120).
		CORE_WORST: 0.26,
		CORE_BEST: 0.52,
		CORE_MAX: 0.8,
		SWEET_WIDEN: 0.15,
		// The smallest rx, m (hit_oval.gd:110).
		RX_MIN: 0.02,
		// The timing slide: TIMING_RADIUS (m) per TIMING_FULL (s), at most SLIDE_CAP radii either way. A fixed
		// distance, an average hitter's radius, not a fraction of this oval (hit_oval.gd:178-206, 229).
		TIMING_RADIUS: 0.1685,
		TIMING_FULL: 0.030,
		SLIDE_CAP: 3.0,
		// How far the barrel can be corrected toward the ball (m) across vision 0..1 (hitter.gd:94-95), and the
		// sweet zone's half-width across contact 0..1 (hitter.gd:101-102).
		VISION_REACH_WORST: 0.070,
		VISION_REACH_BEST: 0.115,
		CONTACT_SWEET_WORST: 0.06,
		CONTACT_SWEET_BEST: 0.16,
		// The NORMAL swing: the share of the reach its oval covers, and its bat speed's share, which divides every
		// timing window (swing_types.gd:18, 64; contact.gd:109-110). The Count swings NORMAL only (SHEET-10 call 2).
		NORMAL_WINDOW: 1.00,
		NORMAL_SPEED: 1.00,
		// An average hitter on Tin's 0..1 scale (SHEET-10 calls 1 and 8).
		AVERAGE: Object.freeze({ vision: 0.5, contact: 0.5 }),
		// COUNT EXTENSION (the owner, 2026-12-16): the contact rating is the aim assist, as Tin's decides "whether the barrel
		// arrives where he meant it to" (aim_modes.gd:152). This share of an aim's miss counts for the average hitter; a
		// 0 gets no help, and each step up the scale takes the same part off.
		AIM_SHARE_AVERAGE: 1 / 3,

		// `batter`'s hitter: his contact rating (0 to 99) on Tin's scale, with an average 50 at its middle; average without one.
		hitter_of(batter) {
			const c = batter.contact, mid = Teams.RATING_AVERAGE;
			if (c === undefined) {
				return HitOval.AVERAGE;
			}
			return { vision: HitOval.AVERAGE.vision, contact: c <= mid ? 0.5 * c / mid : 0.5 + 0.5 * (c - mid) / (Teams.RATING_MAX - mid) };
		},
		aim_share(batter) {
			return HitOval.AIM_SHARE_AVERAGE ** (2 * HitOval.hitter_of(batter).contact);
		},

		// hitter.gd:138-139.
		contact_reach(hitter) {
			return lerpf(HitOval.VISION_REACH_WORST, HitOval.VISION_REACH_BEST, hitter.vision);
		},
		// hitter.gd:143-144.
		sweet_half(hitter) {
			return lerpf(HitOval.CONTACT_SWEET_WORST, HitOval.CONTACT_SWEET_BEST, hitter.contact);
		},
		// The oval of `hitter` swinging NORMAL: his reach times the type's window (swing_types.gd:88-91).
		of_hitter(hitter) {
			return HitOval.size_from(HitOval.contact_reach(hitter) * HitOval.NORMAL_WINDOW, HitOval.sweet_half(hitter),
				hitter.contact);
		},
		// Signed bat lean, with a negative angle dropping the barrel.
		tilted(oval, lean_deg) {
			return { ...oval, tilt: deg_to_rad(lean_deg) };
		},
		// The level oval's radii, m: {rx, ry, core_rx, core_ry, tilt} (hit_oval.gd:109-120).
		size_from(reach, sweet, contact) {
			const rx = Math.max(HitOval.RX_MIN, reach + HitOval.BARREL_HALF);
			const f = lerpf(HitOval.CORE_WORST, HitOval.CORE_BEST, clampf(contact, 0.0, 1.0));
			const cap = rx * HitOval.CORE_MAX;
			const core_rx = Math.min(Math.min(rx * f, cap) + sweet * HitOval.SWEET_WIDEN, cap);
			return { rx: rx, ry: rx * HitOval.ASPECT, core_rx: core_rx, core_ry: core_rx * HitOval.ASPECT, tilt: 0.0 };
		},
		// Where `ball` sits against `oval` centred at `centre`, in the bat's own frame (hit_oval.gd:140-166): `off` in
		// radii (+x toward the bat's end, +y the ball above the bat), `hit` inside the taper, `onBarrel` inside the oval, `taper` 0 on the
		// barrel rising to 1 at the neck's end, `sweet` inside the core.
		read(oval, centre, ball) {
			const rel = ball.sub(centre).rotated(-oval.tilt);
			const off = new Vec2(rel.x / oval.rx, rel.y / oval.ry);
			const d = off.length();
			const td = new Vec2(rel.x / (oval.rx * HitOval.TAPER_X), off.y).length();
			const core = new Vec2(rel.x / oval.core_rx, rel.y / oval.core_ry).length();
			const neck = 1.0 / HitOval.TAPER_X;
			const taper = d > 1.0 ? clampf((td - neck) / (1.0 - neck), 0.0, 1.0) : 0.0;
			return { hit: td <= 1.0, off: off, taper: taper, onBarrel: d <= 1.0, sweet: core <= 1.0 };
		},
		// COUNT EXTENSION (the owner's arc, bb-1611): the barrel starts close to the batter, swings out to the aim when he
		// is on time and comes back in as he follows through. So late and early both leave it short of the aim, toward the
		// batter, and the ball meets it nearer the tip. It hardly moves near on time, where the barrel passes through the
		// zone. A swing aimed at the ball misses it ARC_MISS s off, where the straight line missed it too (TAPER_X times
		// TIMING_FULL), so the arc takes no spray angle away. False is Tin League's straight line.
		ARC: true,
		ARC_MISS: 0.0525,
		// The centre's shift along the bat (m) for a swing `delta_s` late, negative early; + is toward the bat's end.
		// Tin League's: late slides toward the end, early toward the batter. Never clamped after (hit_oval.gd:209-231,
		// oval_gate.gd:30-35).
		slide(delta_s) {
			if (HitOval.ARC) {
				return -Math.min((delta_s / HitOval.ARC_MISS) ** 2 * HitOval.TAPER_X, HitOval.SLIDE_CAP) * HitOval.TIMING_RADIUS;
			}
			return clampf(delta_s / HitOval.TIMING_FULL, -HitOval.SLIDE_CAP, HitOval.SLIDE_CAP) * HitOval.TIMING_RADIUS;
		},
		// `centre` moved `shift` m along the tilted bat, so timing has a vertical part too (hit_oval.gd:215-231).
		slid(oval, centre, shift) {
			return centre.add(new Vec2(shift, 0.0).rotated(oval.tilt));
		},
		// Where the ball crosses vertically, -1 at the bottom of `zone`, +1 at the top (hit_oval.gd:234-239).
		zone_y(y, zone) {
			return (y - (zone.bottom + zone.top) * 0.5) / Math.max(0.01, (zone.top - zone.bottom) * 0.5);
		},
		// The aim pinned to the plate's width and the zone's height, margin 0; `zone` {bottom, top} m
		// (aim_modes.gd:356-375).
		clamp_to_reach(at, zone) {
			return new Vec2(clampf(at.x, -Field.PLATE_HALF, Field.PLATE_HALF), clampf(at.y, zone.bottom, zone.top));
		},
	};

	// ---- sim/batting/contact.gd: where a swing meets a pitch, and what comes off the bat. Fair or foul is NOT
	// decided here (contact.gd:11-12). ----
	const Contact = {
		MS_PER_S: 1000.0,
		// STARTING VALUES, every one tuned in J7 (contact.gd:23).
		// Tin game contact.gd (SHEET-10 call 5): the FOUL tier's window is the outer timing window, WINDOW_NARROW
		// narrower at the plate's edge (contact.gd:69-99); past it a swing misses. SOLID and WEAK are not ported: the
		// collision below decides the batted ball.
		WINDOW_FOUL: 0.090,
		WINDOW_NARROW: 0.30,
		// Tin game contact.gd:74 (tin-look, SHEET-15 R2): the CONTACT window sets the spray width and the timing error
		// at which Swing.WINDOW_LOSS_MPH applies. The FOUL window above still gates contact.
		WINDOW_CONTACT: 0.050,
		// Tin game batted_ball.gd:100-103, 559-562: a ball off the neck loses exit speed toward 55 mph by its taper,
		// and never gains (SHEET-10 call 8).
		EV_FLOOR_MPH: 55.0,
		// u.x = +-1 moves the contact point 0.10 m along the barrel (contact.gd:27-29).
		BARREL_REACH: 0.10,
		// A rigid-body model gives 1.4-1.6; Tin League starts softer, at 1.1 (contact.gd:30-32). COUNT EXTENSION (bb-1607):
		// 1.5 turned by a bat leaning 32 deg is 1.3 up and down, the rest sideways (tilt_spray).
		LAUNCH_PER_PHI: 1.3,
		// |off_y| above which a struck ball is a foul tip (a strike), and above which it goes foul back
		// (contact.gd:37-40).
		FOUL_TIP: 0.95,
		FOUL_BACK: 0.75,
		// The spray beyond which a REPORT calls a ball foul (contact.gd:41-42).
		REPORT_FOUL_SPRAY: 45.0,

		// What `swing` {type, click_t, aim: Vec2, zone: {bottom, top}, tap_scale, slide_scale} does to `pitch` (a
		// PitchPath) for `batter` {bats, power, contact} (contact.gd:45-82). The hit test is Tin game's oval (SHEET-10): the aim,
		// its miss scaled, then clamped to reach, is his oval's centre, the timing slides it, and a ball
		// outside it or a swing outside the FOUL window misses. COUNT EXTENSION (SHEET-17, bb-1544): `tap_scale` is the
		// share of the aim's miss that counts and `slide_scale` the share of the timing's miss, for the slide and for the
		// spray alike (bb-q1289); 1 and 1 are Tin's own. COUNT EXTENSION (Work the Count, bb-1578): `meant_s` is the part
		// of the timing the batter chose (negative early): it turns the ball but does not slide the bat; `bat_over` is how
		// far over the ball he chose to put the bat (negative under), in oval heights. Both are 0 when not given.
		// Auto-aim supplies launch_deg to choose bat height from the actual attack angle at this crossing.
		// `turn_deg` is how much farther to the pull side he turns the bat (the page's bat-turn.js finds it); 0 when not given.
		// COUNT EXTENSION (how far off the plate he reaches, bb-2137): `least_taper`, 0 to 1, is how weak the hit is at least, on the neck's own
		// scale; the weaker of the two counts. `out_of_reach` is a ball no swing touches, and that miss is not the timing's. 0 and false when not given.
		// kind: "swinging_strike", "foul" or "in_play"; dt_ms negative = early; u = the oval's `off` with x clamped to
		// the barrel; off_y positive = the ball above the bat's line, the bat under the ball. `oval` is the read on
		// every swing (off, taper, sweet, onBarrel, slide_m); `timing_miss` marks a miss the oval would not have made
		// at zero delta (SHEET-10 call 8). `attack_deg` sets launch and spin rate. `lean_deg` turns the oval and spin axis.
		resolve(pitch, swing, batter) {
			for (const key of ["zone", "tap_scale", "slide_scale"]) {
				if (swing[key] === undefined) {
					throw new Error(`Contact.resolve: the swing carries no ${key}`);
				}
			}
			const type = swing.type;
			const at = Contact.at_plate(pitch);
			const t_contact = Number(swing.click_t) + Swing.swing_time(type);
			const dt = t_contact - Number(at.t);
			const hitter = HitOval.hitter_of(batter);
			const ball = new Vec2(at.p.x, at.p.y);
			const zone_y = HitOval.zone_y(ball.y, swing.zone);
			const adapt = BattedBall.adapt_for(hitter.contact);
			const attack = BattedBall.attack_for(Swing.attack_deg(type), zone_y, ball.x, hitter.contact, adapt);
			const lean = BattedBall.vba_for(Launch.VBA_LEAGUE, zone_y, ball.x, hitter.contact, adapt);
			const oval = HitOval.tilted(HitOval.of_hitter(hitter), lean);
			const { meant_s = 0.0, launch_deg, turn_deg = 0.0, least_taper = 0.0, out_of_reach = false } = swing;
			const scaled_aim = ball.add(swing.aim.sub(ball).mul(swing.tap_scale));
			const reached = HitOval.clamp_to_reach(scaled_aim, swing.zone);
			// Cancel the horizontal clamp's contribution to undercut by shifting along the oval's up axis.
			// The along-barrel offset still includes the horizontal reach limit.
			const reach_y = (reached.x - scaled_aim.x) * Math.sin(oval.tilt);
			const bat_over = launch_deg === undefined ? (swing.bat_over ?? 0.0) : -Contact.off_y_for_launch(launch_deg, attack);
			const aimed = reached.add(new Vec2(0.0, reach_y + bat_over * oval.ry).rotated(oval.tilt));
			const slide_m = HitOval.slide((dt - meant_s) * swing.slide_scale);
			const centre = HitOval.slid(oval, aimed, slide_m);
			const read = HitOval.read(oval, centre, ball);
			read.slide_m = slide_m;
			// The oval judged, where the scaled tap aimed it and where the scaled timing left it, for the debug view
			// (drawHitOval).
			read.shape = oval;
			read.aimed = aimed;
			read.centre = centre;
			// On the neck the ball is struck at the barrel's end (SHEET-10 call 6).
			const u = new Vec2(clampf(read.off.x, -1.0, 1.0), read.off.y);
			const out = {
				kind: "swinging_strike", contact: false, dt_ms: dt * Contact.MS_PER_S, u: u, off_y: u.y, oval: read,
				timing_miss: false, bat_mph: null, exit_mph: 0.0, launch_deg: 0.0, spray_deg: 0.0, state: {}, t_contact: t_contact,
				attack_deg: attack, lean_deg: lean,
			};
			if (out_of_reach || Math.abs(dt) > Contact.foul_window(at.p.x) || !read.hit) {
				out.timing_miss = !out_of_reach && HitOval.read(oval, aimed, ball).hit;
				return out;
			}
			const bats = batter.bats;
			const phi = Math.asin(clampf(u.y, -1.0, 1.0));
			out.contact = true;
			out.bat_mph = Swing.bat_speed_mph(type, batter, dt);
			// A glancing collision keeps only the normal component (contact.gd:69-70); the neck costs speed.
			out.exit_mph = Contact.taper_exit(
				Units.mph(Contact._head_on(out.bat_mph, bats, u.x, pitch.plate_speed()) * Math.cos(phi)), Math.max(read.taper, least_taper));
			out.launch_deg = attack + Contact.LAUNCH_PER_PHI * rad_to_deg(phi);
			out.spray_deg = Contact._spray(dt * swing.slide_scale, at.p.x, bats, Contact.tilt_spray(phi, lean) - turn_deg);
			if (Math.abs(u.y) > Contact.FOUL_TIP) {
				return out;
			}
			if (Math.abs(u.y) > Contact.FOUL_BACK) {
				out.kind = "foul";
				return out;
			}
			out.kind = "in_play";
			out.state = Contact.in_play_state(out.exit_mph, out.launch_deg, out.spray_deg, u.y, pitch, attack, lean, dt, bats);
			return out;
		},

		// The ball where its center crosses the contact plane: t, p, v (contact.gd:85-89).
		at_plate(pitch) {
			const t = pitch.time_at_z(Field.FRONT_Z);
			return { t: t, p: pitch.position_at(t), v: pitch.velocity_at(t) };
		},

		// The timing window (s) for a ball crossing at plate position `x` (m): the NORMAL swing's FOUL window
		// (window_for, contact.gd:109-110) narrowed toward the plate's edge (window_scale, contact.gd:97-99).
		foul_window(x) {
			const k = 1.0 - Contact.WINDOW_NARROW * clampf(Math.abs(x) / Field.PLATE_HALF, 0.0, 1.0);
			return Contact.window_for(Contact.WINDOW_FOUL) * k;
		},

		// Timing window `base` (a WINDOW_*) for the NORMAL swing: divided by its bat speed, the one place the swing's
		// speed reaches a timing window (window_for, contact.gd:109-110).
		window_for(base) {
			return base / HitOval.NORMAL_SPEED;
		},

		// `mph` lerped toward EV_FLOOR_MPH by the oval's `taper`, only from above (batted_ball.gd:562; SHEET-10
		// call 8: the neck is weaker contact, never harder).
		taper_exit(mph, taper) {
			return mph > Contact.EV_FLOOR_MPH ? lerpf(mph, Contact.EV_FLOOR_MPH, taper) : mph;
		},

		// Head-on exit speed, m/s, struck `u_x` along the barrel from the reference bat's sweet spot; +x is toward
		// a right-hander's bat end (contact.gd:109-124).
		_head_on(bat_mph, bats, u_x, v_pitch) {
			const bat = new Bat();
			const z_ss = bat.sweet_spot() * bat.length;
			const w = Units.ms(bat_mph) / z_ss;
			const side = -Field.batter_side(bats);
			return bat.exit_speed(z_ss + side * u_x * Contact.BARREL_REACH, w, v_pitch);
		},

		// The spray at launch, deg (negative = left field), of a swing `dt` s off (negative early) at a ball crossing at
		// `x` m, by batter `bats`: Tin game's BattedBall.bat_angle (SHEET-15). COUNT EXTENSION: tin-look's batter is
		// right-handed only, so a left-handed one is its mirror image (x and the spray negated); early still pulls.
		// `tilted` deg more toward the opposite field comes from the bat's tilt (tilt_spray).
		_spray(dt, x, bats, tilted = 0.0) {
			const mirror = -Field.batter_side(bats);
			return mirror * clampf(BattedBall.bat_angle(dt, mirror * x) + tilted,
				-BattedBall.MAX_SPRAY_DEG, BattedBall.MAX_SPRAY_DEG);
		},

		// COUNT EXTENSION (bb-1607): the bat leans `lean_deg` (negative: the barrel below the hands), so a ball struck
		// `phi` rad off its line leaves at right angles to the LEANING bat, not straight up or down: under it goes up and
		// to the opposite field, over it goes down and to the pull side. Deg, + = opposite field. The vertical part is
		// LAUNCH_PER_PHI * phi, so the sideways part is that times the lean's tangent. Off, it is 0 (Tin League).
		TILT_SPRAY: true,
		tilt_spray(phi, lean_deg) {
			return Contact.TILT_SPRAY ? Contact.LAUNCH_PER_PHI * rad_to_deg(phi) * -Math.tan(deg_to_rad(lean_deg)) : 0.0;
		},

		// The launch state of a ball in play plus `contact_at` (p + v*dt from the crossing). The bat's tilt is
		// mirrored for a left-handed batter (contact.gd:136-152).
		in_play_state(exit_mph, launch_deg, spray_deg, off_y, pitch, attack_deg, lean_deg, dt, bats) {
			const at = Contact.at_plate(pitch);
			const outcome = {
				pitch_ms: pitch.plate_speed(), attack_deg: attack_deg, descent_deg: pitch.descent_deg(),
				spin_in: pitch.spin_in(), bat_tilt: lean_deg * -Field.batter_side(bats),
			};
			const state = Launch.launch_state(exit_mph, launch_deg, spray_deg, outcome, new Vec2(0.0, off_y));
			state.contact_at = at.p.add(at.v.mul(dt));
			return state;
		},

		// The inverse of resolve's launch formula, clamped to -1..1 (contact.gd:155-158).
		off_y_for_launch(launch_deg, attack_deg) {
			return clampf(Math.sin(deg_to_rad((launch_deg - attack_deg) / Contact.LAUNCH_PER_PHI)), -1.0, 1.0);
		},

		// FOR REPORTS ONLY, never the game (contact.gd:161-165).
		spray_foul_for_reports(spray_deg) {
			return Math.abs(spray_deg) > Contact.REPORT_FOUL_SPRAY;
		},
	};

	// ---- Tin game scripts/game/batted_ball.gd (tin-look, E:/dev/baseball-game-tin HEAD 148e8f15; SHEET-15): the
	// spray from the swing's timing and the pitch's location, for the NORMAL swing (the Count's only one). Its foul line
	// is Field.FOUL_LINE_DEG (batted_ball.gd:37, the same value) and its plate half-width Field.PLATE_HALF (:254, the
	// same value). Also shapes the upswing and bat lean for the pitch location.
	// Not ported: `spray_per_frame` (a report on Tin's frame grid, :236-243; a Count tap carries its own
	// time stamp) and `timing_shift` (removed in tin-look, :290-313). ----
	const BattedBall = {
		// The largest spray either way, deg (batted_ball.gd:38).
		MAX_SPRAY_DEG: 75.0,
		// The timing curve's shape; 1.0 is linear, the foul line's angle spread evenly over the CONTACT window
		// (batted_ball.gd:220-225).
		SPRAY_TIMING_SHAPE: 1.0,
		// Spray per plate half-width of location, deg (batted_ball.gd:245-253).
		// COUNT EXTENSION (bb-1607): Tin League has 22; MLB 2025 gives 13.4 (18.9 deg a foot of plate), from a least-squares
		// fit of spray on bat direction, launch above the swing plane and location (build-41/wind-pull.mjs).
		SPRAY_PER_PLATE_HALF: 13.4,
		// Statcast 2024 attack-angle band means: 16 degrees low vs. 9 degrees middle.
		ATTACK_PER_ZONE_LOW: 7.0,
		// Statcast 2024 attack-angle band means: 9 degrees middle vs. 7 degrees high.
		ATTACK_PER_ZONE_HIGH: 2.0,
		// Degrees the upswing steepens at the inside edge versus the middle (batted_ball.gd:1003-1021).
		ATTACK_PER_PLATE_HALF: 3.0,
		// Fortenbaugh's low-pitch bat elevation averages -36.0 degrees, 3.8 below the league baseline.
		VBA_PER_ZONE_LOW: 3.8,
		// Fortenbaugh's high-pitch bat elevation averages -22.5 degrees, 9.7 above the league baseline.
		VBA_PER_ZONE_HIGH: 9.7,
		VBA_PER_PLATE_HALF: 1.5,
		// The share of both a hitter manages, across contact 0..1 (batted_ball.gd:1098-1103).
		ADAPT_WORST: 0.40,
		ADAPT_BEST: 1.20,

		adapt_for(contact) {
			return lerpf(BattedBall.ADAPT_WORST, BattedBall.ADAPT_BEST, clampf(contact, 0.0, 1.0));
		},
		// Upswing in degrees, steeper low and inside (batted_ball.gd:1106-1124).
		attack_for(swing_attack, zone_y, contact_x, contact, adapt = BattedBall.adapt_for(contact)) {
			const attack_per_zone = zone_y < 0.0 ? BattedBall.ATTACK_PER_ZONE_LOW : BattedBall.ATTACK_PER_ZONE_HIGH;
			return swing_attack - (zone_y * attack_per_zone
				+ contact_x / Field.PLATE_HALF * BattedBall.ATTACK_PER_PLATE_HALF) * adapt;
		},
		// Signed barrel lean in degrees, steeper low and inside (batted_ball.gd:1083-1095).
		vba_for(bat_lean, zone_y, contact_x, contact, adapt = BattedBall.adapt_for(contact)) {
			const vba_per_zone = zone_y < 0.0 ? BattedBall.VBA_PER_ZONE_LOW : BattedBall.VBA_PER_ZONE_HIGH;
			return bat_lean + (zone_y * vba_per_zone
				+ contact_x / Field.PLATE_HALF * BattedBall.VBA_PER_PLATE_HALF) * adapt;
		},
		// Spray from timing alone, deg, of a swing `delta` s off (negative early): odd in delta, early pulls, the foul
		// line exactly at the CONTACT window. Not narrowed toward the plate's edge: tin-look reads window_for, not
		// window_scale (batted_ball.gd:227-233). The 0.001 s floor is tin-look's own guard against a zero window (the
		// Count's window is the constant WINDOW_CONTACT, so it never acts).
		timing_spray(delta) {
			const u = delta / Math.max(0.001, Contact.window_for(Contact.WINDOW_CONTACT));
			return Math.sign(u) * Field.FOUL_LINE_DEG * Math.pow(Math.abs(u), BattedBall.SPRAY_TIMING_SHAPE);
		},
		// Spray from where the ball is met, deg, for a right-handed batter: `contact_x` m across the plate (+x first
		// base), inside (-x) pulled to third, outside to first (batted_ball.gd:283-288).
		location_spray(contact_x) {
			return contact_x / Field.PLATE_HALF * BattedBall.SPRAY_PER_PLATE_HALF;
		},
		// The spray, deg, of a right-handed batter's swing `delta` s off at a ball met at `contact_x` m: timing and
		// location ADD (a fade was tried and reverted), clamped to MAX_SPRAY_DEG (batted_ball.gd:255-280).
		bat_angle(delta, contact_x) {
			const sum = BattedBall.timing_spray(delta) + BattedBall.location_spray(contact_x);
			return clampf(sum, -BattedBall.MAX_SPRAY_DEG, BattedBall.MAX_SPRAY_DEG);
		},
	};

	// ---- sim/play/ball_type.gd: Statcast's bb_type by launch angle (ball_type.gd:3-6) ----
	const BallType = {
		GROUND_BALL: "ground_ball",
		LINE_DRIVE: "line_drive",
		FLY_BALL: "fly_ball",
		POPUP: "popup",
		LINE_DRIVE_FROM: 10.0,
		FLY_BALL_FROM: 25.0,
		FLY_BALL_TO: 50.0,
		of(launch_deg) {
			if (launch_deg < BallType.LINE_DRIVE_FROM) {
				return BallType.GROUND_BALL;
			}
			if (launch_deg < BallType.FLY_BALL_FROM) {
				return BallType.LINE_DRIVE;
			}
			if (launch_deg <= BallType.FLY_BALL_TO) {
				return BallType.FLY_BALL;
			}
			return BallType.POPUP;
		},
	};

	globalThis.TL = Object.freeze({
		Vec2, Vec3, Units, Field, Air, Arsenal, PitchTrajectory, PitchPath, Spin, Bat, Teams, Swing,
		HitOval, Contact, BattedBall, Launch, Flight, Park, BallType,
		// The GDScript built-ins above, shared with tl-play so each has one home.
		Builtins: Object.freeze({ clampf, deg_to_rad, rad_to_deg, TAU }),
	});
})();
