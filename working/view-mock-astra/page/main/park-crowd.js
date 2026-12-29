// ---- The crowd of the picked park ----
// It lives only while a ball is in play, and cheers a hit. From the windup to contact nothing of it is written, so nothing moves behind the
// pitcher. While no park stands there is no crowd: then all of this does nothing.
const parkCrowd = (() => {
  // How long a cheer takes to rise, and to die down before its end.
  const CHEER_EASE_S = .4;
  let time = 0, cheer = 0, current = null, goOn = null;
  const write = () => parkScene.on?.crowd({ time, cheer });
  const hold = () => parkScene.on?.crowd({ still: menuMotion.matches ? 1 : 0 });

  // `seconds` of a crowd that moves, with a cheer or without: gives what takes it to `t`, in seconds from its start.
  function spell(seconds, isCheer) {
    let last = 0;
    return t => {
      time += t - last;
      last = t;
      cheer = isCheer && !menuMotion.matches ? clamp(Math.min(t, seconds - t) / CHEER_EASE_S) : 0;
      write();
    };
  }
  menuMotion.addEventListener('change', hold);
  // A park that was just made knows none of it yet.
  parkScene.onChange(() => { write(); hold(); });
  return {
    // One frame of the play, at `t` on the pitch's clock.
    tick(play, t) {
      if (play !== current) {
        current = play;
        goOn = spell(play.t_end - play.t_contact, play.hit);
      }
      goOn(t - play.t_contact);
    },
    // Before a pitch and at a new at-bat: a cheer that was cut short is over.
    quiet() {
      cheer = 0;
      write();
    },
    // A cheer with no play, whatever the game is doing: call what it gives with the seconds since its start. Reduced motion: it stays 0.
    cheerFor: seconds => spell(seconds, true)
  };
})();
