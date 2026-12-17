// The batter swings Tin League's motion capture (SHEET-7): cmu_swing.fbx on the pitcher's Mixamo skeleton,
// converted by anim/convert_clip.py. Frame 81 is the load (TL's Swing marker, load_t) and frame 92 the
// contact (contact_t), as Tin League's data/swing_path_cmu.json solved them.
const SWING_HZ = 120;  // the clip's key rate, frames per second
const SWING_LOAD = 81 / SWING_HZ, SWING_CONTACT = 92 / SWING_HZ;
// The load ends this much pitch clock before the release, the earliest tap that counts (handlePointer).
const LOAD_LEAD_S = .1;
const LOAD_START = RELEASE - LOAD_LEAD_S - SWING_LOAD;
// The contact pose is on screen at most 50 ms after the tap; the clip reaches it one DISPLAY_HZ frame sooner.
const CONTACT_POSE_MS = 50, DISPLAY_HZ = 60;
const WHIP_S = CONTACT_POSE_MS / 1000 - 1 / DISPLAY_HZ;
// After the swing he holds his finish, then eases back to the stance.
const FINISH_HOLD_S = .25, STANCE_EASE_S = .6;
// The drawn bat, held in the bottom (left) hand: tilted down from the knuckle line so the sweet spot meets a
// middle-of-the-zone ball, knob behind the knuckles. The bat then measures about 42 deg down at contact (plan-7 R10,
// probe 2): a result of BAT_TILT_DEG, not a setting.
const BAT_LEN = .842, BAT_TILT_DEG = 25, BAT_KNOB_M = .09;
// at_bat_swing.gd:73: released, never stretched
const TOP_HAND_MAX_REACH = .97;

// The batter's clip time on the pitch clock `td`: the stance, then the load at 1x ending LOAD_LEAD_S before the
// release, held until the tap `tapTd`; from the tap the clip whips to the contact frame in WHIP_S, then plays at
// 1x (the rig clamps it at the clip's end). A tap during the load whips from where the clip is.
function swingClipTime(td, tapTd = null) {
  const loaded = t => clamp(t - LOAD_START, 0, SWING_LOAD);
  if (tapTd === null || td < tapTd) return loaded(td);
  const from = loaded(tapTd), after = td - tapTd;
  return after < WHIP_S ? mix(from, SWING_CONTACT, after / WHIP_S) : SWING_CONTACT + after - WHIP_S;
}
