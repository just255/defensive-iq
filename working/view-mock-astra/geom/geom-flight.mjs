const SEA_LEVEL_PRESSURE_KPA = 101.325;
const DRY_AIR_GAS_CONSTANT = 287.05;
const WATER_VAPOR_GAS_CONSTANT = 461.51;

/** Uniform park air. Pressure is local station pressure. Wind is [x, up, z] in the TL frame. */
export function makeAtmosphere({ elevationFt = 0, temperatureF = 70, humidityPct = 50,
  pressureKPa, windMps = [0, 0, 0] } = {}) {
  const kelvin = (temperatureF - 32) * 5 / 9 + 273.15;
  const elevationM = elevationFt * 0.3048;
  if (![elevationM, kelvin, humidityPct].every(Number.isFinite) || kelvin <= 0 ||
      humidityPct < 0 || humidityPct > 100 || windMps.length !== 3 || !windMps.every(Number.isFinite)) {
    throw new RangeError("Expected finite weather inputs, temperature above absolute zero, and humidity from 0 to 100%");
  }
  if (pressureKPa === undefined) {
    if (elevationM > 11000) throw new RangeError("Specify station pressure above the standard troposphere");
    pressureKPa = SEA_LEVEL_PRESSURE_KPA * (1 - 2.25577e-5 * elevationM) ** 5.25588;
  }
  const celsius = kelvin - 273.15;
  // Buck saturation pressure over water, or over ice below freezing (Pa).
  const saturationPa = celsius >= 0
    ? 611.21 * Math.exp((18.678 - celsius / 234.5) * celsius / (257.14 + celsius))
    : 611.15 * Math.exp((23.036 - celsius / 333.7) * celsius / (279.82 + celsius));
  const vaporPa = humidityPct / 100 * saturationPa;
  const stationPa = pressureKPa * 1000;
  if (!Number.isFinite(stationPa) || stationPa <= vaporPa) {
    throw new RangeError("Station pressure must exceed the water vapor partial pressure");
  }
  const density = ((stationPa - vaporPa) / DRY_AIR_GAS_CONSTANT + vaporPa / WATER_VAPOR_GAS_CONSTANT) / kelvin;
  // Sutherland's dynamic viscosity for air. Treat humidity as a density correction.
  const viscosity = 1.458e-6 * kelvin ** 1.5 / (kelvin + 110.4);
  return Object.freeze({ elevationFt, temperatureF, humidityPct, pressureKPa,
    windMps: Object.freeze([...windMps]), density, viscosity });
}

const DEFAULT_AIR = makeAtmosphere();
const clamp01 = value => Math.min(1, Math.max(0, value));

// Lyu et al. (2022), Fig. 5: the low-spin drag crisis spans Re 75k–175k.
// Smith & Sciacchitano (2022), Sec. 3: 36 m/s, 0 and 2,500 rpm.
function dragCoefficient(reynolds, s) {
  const crisis = clamp01((reynolds - 75000) / 100000);
  const lowSpin = clamp01((0.15 - s) / 0.10);
  const transition = 0.13 * (1 - (crisis * crisis * (3 - 2 * crisis)) ** 1.3);
  const recovery = 0.017 * clamp01((reynolds - 175000) / 75000);
  // The transition weakens as the high-speed side of the ball goes turbulent.
  // Fig. 3 shows a drag minimum near S = 0.15, then rising drag.
  const spinDrag = -0.42 * Math.min(s, 0.05)
    - 0.11 * Math.min(Math.max(0, s - 0.05), 0.10) + 0.35 * Math.max(0, s - 0.15);
  return 0.348 + (transition + recovery) * lowSpin + Math.min(0.095, spinDrag);
}

// Lyu et al. (2022), Table 1: midpoint of the two seam axes at low S.
// Above the overlap use a saturating continuation consistent with Nathan's
// larger speed range (2008, Figs. 2 and 5; 2017, Eq. 10).
const LIFT = [[0, 0], [0.05, 0.10], [0.10, 0.115], [0.15, 0.17], [0.20, 0.195],
  [0.25, 0.230], [0.30, 0.255], [0.40, 0.298], [0.50, 0.33], [0.60, 0.35]];
function liftCoefficient(s) {
  for (let i = 1; i < LIFT.length; i++) {
    const [upper, lift] = LIFT[i];
    if (s <= upper) {
      const [lower, previousLift] = LIFT[i - 1];
      return previousLift + (lift - previousLift) * (s - lower) / (upper - lower);
    }
  }
  return 0.35;
}

function battedStep({ Bat, Flight, Vec3 }, { density, viscosity, windMps }) {
  const diameter = 2 * Bat.BALL_R;
  const reynoldsPerSpeed = density * diameter / viscosity;
  const forceScale = density * Math.PI * Bat.BALL_R ** 2 / (2 * Bat.M_BALL);
  const gravity = new Vec3(0, -Flight.G, 0);
  const wind = new Vec3(...windMps);
  return (position, velocity, dt, spin = Vec3.ZERO) => {
    const acceleration = v => {
      const relative = v.sub(wind);
      const speed = relative.length();
      if (speed <= 0.01) return gravity;
      const direction = relative.div(speed);
      const magnus = spin.cross(direction);
      const s = Bat.BALL_R * magnus.length() / speed;
      const drag = dragCoefficient(reynoldsPerSpeed * speed, s);
      return gravity.add(magnus.normalized().mul(liftCoefficient(s)).sub(direction.mul(drag))
        .mul(forceScale * speed ** 2));
    };
    const steps = Math.ceil(dt / Flight.STEP);
    const step = dt / steps;
    for (let i = 0; i < steps; i++) {
      const midpoint = velocity.add(acceleration(velocity).mul(step / 2));
      position = position.add(midpoint.mul(step));
      velocity = velocity.add(acceleration(midpoint).mul(step));
    }
    return [position, velocity];
  };
}

function battedPrediction({ Flight, Vec3 }, step) {
  return (position, velocity, maxSeconds = 12, spin = Vec3.ZERO) => {
    let hang = 0;
    let apex = position.y;
    while (hang < maxSeconds) {
      const dt = Math.min(Flight.STEP, maxSeconds - hang);
      const [next, nextVelocity] = step(position, velocity, dt, spin);
      apex = Math.max(apex, next.y);
      if (next.y <= Flight.GROUND_Y && nextVelocity.y < 0) {
        const fraction = position.y > Flight.GROUND_Y ? (position.y - Flight.GROUND_Y) / (position.y - next.y) : 0;
        position = position.lerp(next, fraction);
        hang += fraction * dt;
        break;
      }
      position = next;
      velocity = nextVelocity;
      hang += dt;
    }
    return { landing: position, hang, apex, distance: Math.hypot(position.x, position.z) };
  };
}

// Field flight and carry use the same ambient air and step. Restore both page
// methods after the synchronous batted-ball call so pitches keep their fixtures.
export function withGeometricFlight(TL, run, air = DEFAULT_AIR) {
  const { Flight } = TL;
  const { step, predict } = Flight;
  Flight.step = battedStep(TL, air);
  Flight.predict = battedPrediction(TL, Flight.step);
  try {
    return run();
  } finally {
    Object.assign(Flight, { step, predict });
  }
}
