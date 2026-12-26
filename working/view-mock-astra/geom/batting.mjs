import { geometricContact, makeGeometricBat, pitchSpeedBound } from "./geom-contact.mjs";
import { withGeometricFlight } from "./geom-flight.mjs";
import { carryFor } from "./swing-carry.mjs";
import { SWEET_SPOT_FROM_KNOB_M, createSwing, plannedDepthM, withCarry, withTurn } from "./swing-geom.mjs";

export function makeGeometricBatting(TL) {
  const bat = makeGeometricBat(TL);
  const speedBounds = new WeakMap();
  const elevation = ({ x, y, z }) => Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI;

  return {
    contact({ pitch, aim, zone, tapMs, contactPoseMs, batter, type, allowContact, turnDeg = 0 }) {
      if (!speedBounds.has(pitch.path)) speedBounds.set(pitch.path, pitchSpeedBound(TL, pitch.path));
      const trace = {};
      // The swing and the ball's path as the solver (geom-contact.mjs) makes them itself: it takes no swing, and the carry has to be known first.
      const { haste, path } = pitch;
      const ballAt = time => { const { x, y, z } = path.position_at(time * haste); return { x, y, z: TL.Field.FRONT_Z - z }; };
      const planned = createSwing({ x: aim.x, height: aim.y, zoneBottom: zone.bottom, zoneTop: zone.top, turnDeg,
        contactTime: (tapMs + contactPoseMs) / TL.Contact.MS_PER_S, sweetSpotSpeedMps: TL.Units.ms(TL.Swing.bat_speed_mph(type, batter, 0)) });
      const carry = carryFor(planned, { ballAt, crossing: pitch.crossing, aim,
        touchM: TL.Bat.BALL_R + bat.radius_at(SWEET_SPOT_FROM_KNOB_M) });
      const contact = withCarry(carry, () => withTurn(turnDeg, () => geometricContact(TL, {
        bat, pitch, aim, zone, tapMs, contactPoseMs, batter, type, allowContact, trace,
        ballSpeedBound: speedBounds.get(pitch.path),
      })));
      const { hit, swing } = trace;
      const pose = hit ? swing.geometryAtOffset(hit.time - swing.contact.time) : swing.contact;
      // The solver's depth points toward the mound from the plate front. So does negative scene z.
      contact.geometry = {
        ...pose, bat, aim, plannedTime: swing.contact.time, targetMph: trace.targetMph,
        leanDeg: hit ? elevation(hit.axis) : pose.verticalBatAngleDeg,
        attackDeg: hit ? elevation(hit.batVelocity) : pose.attackAngleDeg,
        surface: hit?.ball.sub(hit.normal.mul(TL.Bat.BALL_R)),
      };
      return contact;
    },
    // How steeply the bat aimed at `aim` runs, seen from the mound, rad: moved sideways along this, its line still passes a ball as near as before.
    // It is the planned swing's, which contact() makes too: only the place, the height and the turn set it, so no collision has to be solved.
    seenLeanAt({ aim, zone, turnDeg = 0 }) {
      const { knob, tip } = createSwing({ x: aim.x, height: aim.y, zoneBottom: zone.bottom, zoneTop: zone.top, turnDeg }).contact;
      const x = tip.x - knob.x, y = tip.y - knob.y, z = tip.z - knob.z;
      return Math.atan(x * y / (x * x + z * z));
    },
    plannedDepthM,
    flight: run => withGeometricFlight(TL, run),
  };
}
