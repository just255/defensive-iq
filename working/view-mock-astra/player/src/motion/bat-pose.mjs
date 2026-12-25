// The bat the hidden skeleton holds now, in the frame clip-pose.mjs reads its bones in: { knob: [x,y,z], along: [x,y,z] }.
import { Quaternion, Vector3 } from 'three';

// `driver` has the `body` the skeleton stands in, and batLine(), which gives { knob, dir } in the world.
export function batIn(driver) {
  const { knob, dir } = driver.batLine(), { body } = driver, unturn = body.getWorldQuaternion(new Quaternion()).invert();
  return {
    knob: knob.clone().sub(body.getWorldPosition(new Vector3())).applyQuaternion(unturn).toArray(),
    along: dir.clone().applyQuaternion(unturn).toArray(),
  };
}
