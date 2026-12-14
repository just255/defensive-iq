"""SHEET-10 page patch (lead prototype, handed to builder B1 verbatim): exact-text edits to index.html.

Run: python -B .proof-10/lead10_patch.py <path to index.html>
Each OLD text must appear exactly once; the file is rewritten only if all do. tl-physics blocks are written here with
4-space indents and converted to the block's tabs (T); page-module blocks keep their 2-space indents.
"""
import re
import sys


def T(s):
    return re.sub(r"(?m)^((?:    )+)", lambda m: "\t" * (len(m.group(1)) // 4), s)


EDITS = []

# E1 - Swing: the disc radius and its contact scale go (the oval is the contact test).
EDITS.append((T("""\
        // disc radius on the contact plane (in), click to contact plane (s), bat speed at the sweet spot (mph),
        // attack angle (deg) (swing.gd:17-22).
        TYPES: {
            normal: { disc_in: 4.5, time_s: 0.200, bat_mph: 70.0, attack_deg: 9.0 },
            power: { disc_in: 3.2, time_s: 0.230, bat_mph: 74.0, attack_deg: 13.0 },
        },
        // `contact` scales the disc 0.85x (0) to 1.15x (99) (swing.gd:24-26).
        DISC_SCALE_MIN: 0.85,
        DISC_SCALE_SPAN: 0.30,
"""), T("""\
        // Click to contact plane (s), bat speed at the sweet spot (mph), attack angle (deg) (swing.gd:17-22). The
        // disc radius and its contact scale are gone: the hit oval (HitOval below, SHEET-10) is the contact test.
        TYPES: {
            normal: { time_s: 0.200, bat_mph: 70.0, attack_deg: 9.0 },
            power: { time_s: 0.230, bat_mph: 74.0, attack_deg: 13.0 },
        },
""")))

# E2 - Swing.disc_radius goes.
EDITS.append((T("""\
        disc_radius(type, batter) {
            const scale = Swing.DISC_SCALE_MIN + Swing.DISC_SCALE_SPAN * Teams.rating(batter, "contact");
            return Number(Swing.TYPES[type].disc_in) / Units.M_TO_IN * scale;
        },
"""), ""))

# E3 - HitOval, inserted right before Contact.
EDITS.append((T("""\
    // ---- sim/batting/contact.gd: where a swing meets a pitch, and what comes off the bat. Fair or foul is NOT
"""), T("""\
    // ---- Tin game (baseball-game-tin, scripts/game/ at HEAD): the hit oval, the Count's contact test (SHEET-10, owner
    // bb-1479). Ported: hit_oval.gd's constants, size_from, read and slide (not its drawing: the oval is not shown);
    // hitter.gd's contact_reach and sweet_half; swing_types.gd's NORMAL window and speed; aim_modes.gd's
    // clamp_to_reach. Not ported: the swing-plane tilt (SHEET-10 call 2 sets it to 0, so the oval is never rotated),
    // the other swing types, and oval_gate.gd's is_tip (call 6). The oval lies in the contact plane, Field.FRONT_Z: x
    // along the plate (+x first base, the outside for a right-hander), y the absolute height (hit_oval.gd:23-25,
    // 242-249). ----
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
        // The Count's one batter, an average hitter on Tin's 0..1 scale (SHEET-10 calls 1 and 8).
        AVERAGE: Object.freeze({ vision: 0.5, contact: 0.5 }),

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
        // The radii, m: {rx, ry, core_rx, core_ry} (hit_oval.gd:109-120).
        size_from(reach, sweet, contact) {
            const rx = Math.max(HitOval.RX_MIN, reach + HitOval.BARREL_HALF);
            const f = lerpf(HitOval.CORE_WORST, HitOval.CORE_BEST, clampf(contact, 0.0, 1.0));
            const cap = rx * HitOval.CORE_MAX;
            const core_rx = Math.min(Math.min(rx * f, cap) + sweet * HitOval.SWEET_WIDEN, cap);
            return { rx: rx, ry: rx * HitOval.ASPECT, core_rx: core_rx, core_ry: core_rx * HitOval.ASPECT };
        },
        // Where `ball` sits against `oval` centred at `centre` (hit_oval.gd:140-166): `off` in radii (+x toward the
        // bat's end, +y the ball above the bat), `hit` inside the taper, `onBarrel` inside the oval, `taper` 0 on the
        // barrel rising to 1 at the neck's end, `sweet` inside the core.
        read(oval, centre, ball) {
            const rel = ball.sub(centre);
            const off = new Vec2(rel.x / oval.rx, rel.y / oval.ry);
            const d = off.length();
            const td = new Vec2(rel.x / (oval.rx * HitOval.TAPER_X), off.y).length();
            const core = new Vec2(rel.x / oval.core_rx, rel.y / oval.core_ry).length();
            const neck = 1.0 / HitOval.TAPER_X;
            const taper = d > 1.0 ? clampf((td - neck) / (1.0 - neck), 0.0, 1.0) : 0.0;
            return { hit: td <= 1.0, off: off, taper: taper, onBarrel: d <= 1.0, sweet: core <= 1.0 };
        },
        // The centre's shift along x (m) for a swing `delta_s` late, negative early: late slides toward the outside.
        // Never clamped after (hit_oval.gd:209-231, oval_gate.gd:30-35).
        slide(delta_s) {
            return clampf(delta_s / HitOval.TIMING_FULL, -HitOval.SLIDE_CAP, HitOval.SLIDE_CAP) * HitOval.TIMING_RADIUS;
        },
        // The aim pinned to the plate's width and the zone's height, margin 0; `zone` {bottom, top} m
        // (aim_modes.gd:356-375).
        clamp_to_reach(at, zone) {
            return new Vec2(clampf(at.x, -Field.PLATE_HALF, Field.PLATE_HALF), clampf(at.y, zone.bottom, zone.top));
        },
    };

    // ---- sim/batting/contact.gd: where a swing meets a pitch, and what comes off the bat. Fair or foul is NOT
""")))

# E4 - Contact's timing window: TLsim's 60 ms becomes Tin's FOUL window; the exit floor.
EDITS.append((T("""\
        // A swing more than 60 ms early or late misses (contact.gd:24-26).
        TIMING_WINDOW: 0.060,
"""), T("""\
        // Tin game contact.gd (SHEET-10 call 5): the FOUL tier's window is the outer timing window, WINDOW_NARROW
        // narrower at the plate's edge (contact.gd:69-99); past it a swing misses. SOLID and WEAK are not ported: the
        // collision below decides the batted ball.
        WINDOW_FOUL: 0.090,
        WINDOW_NARROW: 0.30,
        // Tin game batted_ball.gd:100-103, 559-562: a ball off the neck loses exit speed toward 55 mph by its taper,
        // and never gains (SHEET-10 call 8).
        EV_FLOOR_MPH: 55.0,
""")))

# E5 - resolve: the oval is the hit test.
EDITS.append((T("""\
        // What `swing` {type, click_t, aim: Vec2} does to `pitch` (a PitchPath) for `batter` {bats, contact, power}
        // (contact.gd:45-82). kind: "swinging_strike", "foul" or "in_play"; dt_ms negative = early; off_y positive =
        // the ball above the bat's line, the bat under the ball.
        resolve(pitch, swing, batter) {
            const type = swing.type;
            const at = Contact.at_plate(pitch);
            const t_contact = Number(swing.click_t) + Swing.swing_time(type);
            const dt = t_contact - Number(at.t);
            const attack = Swing.attack_deg(type);
            const d = Contact.meet_offset(at.p, at.v, swing.aim, dt, attack);
            const reach = Swing.disc_radius(type, batter) + Bat.BALL_R;
            const u = d.div(reach);
            const out = {
                kind: "swinging_strike", contact: false, dt_ms: dt * Contact.MS_PER_S, u: u, off_y: u.y,
                exit_mph: 0.0, launch_deg: 0.0, spray_deg: 0.0, state: {}, t_contact: t_contact,
            };
            if (Math.abs(dt) > Contact.TIMING_WINDOW || d.length() > reach) {
                return out;
            }
            const bats = batter.bats;
            const phi = Math.asin(clampf(u.y, -1.0, 1.0));
            out.contact = true;
            // A glancing collision keeps only the normal component (contact.gd:69-70).
            out.exit_mph = Units.mph(Contact._head_on(type, batter, u.x, pitch.plate_speed()) * Math.cos(phi));
"""), T("""\
        // What `swing` {type, click_t, aim: Vec2, zone: {bottom, top}} does to `pitch` (a PitchPath) for `batter`
        // {bats, power} (contact.gd:45-82). The hit test is Tin game's oval (SHEET-10): the aim, clamped to reach, is
        // the average hitter's oval centre, the timing slides it, and a ball outside it or a swing outside the FOUL
        // window misses. kind: "swinging_strike", "foul" or "in_play"; dt_ms negative = early; u = the oval's `off`
        // with x clamped to the barrel; off_y positive = the ball above the bat's line, the bat under the ball. `oval`
        // is the read on every swing (off, taper, sweet, onBarrel, slide_m); `timing_miss` marks a miss the oval
        // would not have made at zero delta (SHEET-10 call 8).
        resolve(pitch, swing, batter) {
            if (!swing.zone) {
                throw new Error("Contact.resolve: the swing carries no zone");
            }
            const type = swing.type;
            const at = Contact.at_plate(pitch);
            const t_contact = Number(swing.click_t) + Swing.swing_time(type);
            const dt = t_contact - Number(at.t);
            const attack = Swing.attack_deg(type);
            const oval = HitOval.of_hitter(HitOval.AVERAGE);
            const ball = new Vec2(at.p.x, at.p.y);
            const aimed = HitOval.clamp_to_reach(swing.aim, swing.zone);
            const slide_m = HitOval.slide(dt);
            const read = HitOval.read(oval, aimed.add(new Vec2(slide_m, 0.0)), ball);
            read.slide_m = slide_m;
            // On the neck the ball is struck at the barrel's end (SHEET-10 call 6).
            const u = new Vec2(clampf(read.off.x, -1.0, 1.0), read.off.y);
            const out = {
                kind: "swinging_strike", contact: false, dt_ms: dt * Contact.MS_PER_S, u: u, off_y: u.y, oval: read,
                timing_miss: false, exit_mph: 0.0, launch_deg: 0.0, spray_deg: 0.0, state: {}, t_contact: t_contact,
            };
            if (Math.abs(dt) > Contact.foul_window(at.p.x) || !read.hit) {
                out.timing_miss = HitOval.read(oval, aimed, ball).hit;
                return out;
            }
            const bats = batter.bats;
            const phi = Math.asin(clampf(u.y, -1.0, 1.0));
            out.contact = true;
            // A glancing collision keeps only the normal component (contact.gd:69-70); the neck costs speed.
            out.exit_mph = Contact.taper_exit(
                Units.mph(Contact._head_on(type, batter, u.x, pitch.plate_speed()) * Math.cos(phi)), read.taper);
""")))

# E6 - meet_offset goes; foul_window and taper_exit take its place.
EDITS.append((T("""\
        // The ball's offset from the bat's path where they meet. "Match the plane": attack = -descent cancels the
        // timing's height cost. The ball runs in a straight line from the crossing, on purpose (contact.gd:92-106).
        meet_offset(p, v, aim, dt, attack_deg) {
            const a = deg_to_rad(attack_deg);
            const d_y = (p.y - aim.y) + dt * (v.y + Math.tan(a) * v.z);
            const d_x = (p.x - aim.x) + dt * v.x;
            return new Vec2(d_x, d_y);
        },
"""), T("""\
        // The timing window (s) for a ball crossing at plate position `x` (m): the NORMAL swing's FOUL window
        // (window_for, contact.gd:109-110) narrowed toward the plate's edge (window_scale, contact.gd:97-99).
        foul_window(x) {
            const k = 1.0 - Contact.WINDOW_NARROW * clampf(Math.abs(x) / Field.PLATE_HALF, 0.0, 1.0);
            return Contact.WINDOW_FOUL / HitOval.NORMAL_SPEED * k;
        },

        // `mph` lerped toward EV_FLOOR_MPH by the oval's `taper`, only from above (batted_ball.gd:562; SHEET-10
        // call 8: the neck is weaker contact, never harder).
        taper_exit(mph, taper) {
            return mph > Contact.EV_FLOOR_MPH ? lerpf(mph, Contact.EV_FLOOR_MPH, taper) : mph;
        },
""")))

# E7 - export HitOval.
EDITS.append((T("""\
        Vec2, Vec3, Units, Field, Air, Arsenal, PitchTrajectory, PitchPath, Spin, Bat, Teams, Swing,
        Contact, Launch, Flight, Park, BallType,
"""), T("""\
        Vec2, Vec3, Units, Field, Air, Arsenal, PitchTrajectory, PitchPath, Spin, Bat, Teams, Swing,
        HitOval, Contact, Launch, Flight, Park, BallType,
""")))

# E8 - the late gate and the batter (page module).
EDITS.append(("""\
// Taps count until Tin League's timing window after the ball reaches the plate: later, the swing misses anyway
// (contact.gd:26, 60 ms).
const LATE_TAP_MS = 1000 * TL.Contact.TIMING_WINDOW;
// The batter (SHEET-5): right-handed, contact and power 50, Tin League's NORMAL swing (swing.gd:19-22).
const BATTER = { bats: "R", contact: 50, power: 50 };
""", """\
// Taps count until the bare FOUL window after the ball reaches the plate, Tin game's own take cutoff (at_bat.gd:2137,
// SHEET-10): every later swing misses anyway.
const LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL;
// The batter (SHEET-5): right-handed, power 50, Tin League's NORMAL swing (swing.gd:19-22). His contact test is the
// hit oval's average hitter (TL.HitOval.AVERAGE, SHEET-10).
const BATTER = { bats: "R", power: 50 };
"""))

# E9 - swingAt passes the level's zone (the clamp's).
EDITS.append(("""\
// the tap - contact.gd:55 adds it back - and the tap's plate-plane point is the batter's aim.
function swingAt(pitch, point, elapsedMs, level = L) {
  const type = swingType(level), tap = elapsedMs / 1000;
  const contact = TL.Contact.resolve(pitch.path,
    { type, click_t: tap - TL.Swing.swing_time(type), aim: new TL.Vec2(point.x, point.y) }, batterFor(level));
""", """\
// the tap - contact.gd:55 adds it back - and the tap's plate-plane point is the batter's aim, clamped to the level's
// zone (SHEET-10).
function swingAt(pitch, point, elapsedMs, level = L) {
  const type = swingType(level), tap = elapsedMs / 1000;
  const contact = TL.Contact.resolve(pitch.path, { type, click_t: tap - TL.Swing.swing_time(type),
    aim: new TL.Vec2(point.x, point.y), zone: zoneOf(level) }, batterFor(level));
"""))

# E10 - the whiff's reason reads the resolve's own flag (SHEET-10 call 8 Q4).
EDITS.append(("""\
      const reason = Math.abs(c.dt_ms) > LATE_TAP_MS ? timingPhrase(swing.timingMs) : "off target";
""", """\
      const reason = c.timing_miss ? timingPhrase(swing.timingMs) : "off target";
"""))


def main():
    path = sys.argv[1]
    text = open(path, encoding="utf8", newline="").read()
    for i, (old, new) in enumerate(EDITS, 1):
        n = text.count(old)
        if n != 1:
            sys.exit(f"E{i}: old text found {n} times, nothing written")
    for old, new in EDITS:
        text = text.replace(old, new)
    open(path, "w", encoding="utf8", newline="").write(text)
    print(f"applied {len(EDITS)} edits to {path}")


if __name__ == "__main__":
    main()
