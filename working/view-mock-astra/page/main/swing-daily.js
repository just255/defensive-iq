// The phone holds the next playable state. The field keeps the pitch and its batter through review.
const SwingDaily = (() => {
  const today = () => SwingPlan.date(new Date());
  const version = versionName(VERSION);
  const book = SwingSave.open(deviceStore, words => {
    const notice = $('swing-notice');
    notice.textContent = words;
    notice.hidden = !words;
  });
  let record = null, before = null, memory = null, ordinary = null;

  // Call between sittings. Reading the book also gives up the right to replace a released take.
  function read() {
    const date = today(), games = book.read(), closed = [];
    let changed = false;
    for (const [day, lengths] of Object.entries(games)) {
      if (day >= date) continue;
      for (const game of Object.values(lengths)) {
        if (game.status !== 'underway') continue;
        changed = true;
        const result = book.close(game, version);
        if (!result.conflict) closed.push(result.game);
      }
    }
    return { date, games: changed ? book.read() : games, closed };
  }

  function enter(saved) {
    ordinary = { seed, miss: TL.HitOval.ARC_MISS, tested: { ...tested }, reachAt50In, slow, level: ui.level.value,
      pitchNumber: game.pitchNumber, tally: game.tally };
    record = saved;
    game.counted = true;
    seed = saved.seed;
    TL.HitOval.ARC_MISS = DEFAULT_ARC_MISS;
    tested.tap = tested.slide = null;
    reachAt50In = REACH_RANGE.start;
    slow = false;
    ui.slow.setAttribute('aria-pressed', slow);
    showReachSlider();
  }
  function leave() {
    if (!game.counted) return;
    game.counted = false;
    seed = ordinary.seed;
    TL.HitOval.ARC_MISS = ordinary.miss;
    Object.assign(tested, ordinary.tested);
    reachAt50In = ordinary.reachAt50In;
    $('reach').value = reachAt50In;
    ui.level.value = ordinary.level;
    slow = ordinary.slow;
    ui.slow.setAttribute('aria-pressed', slow);
    game.pitchNumber = ordinary.pitchNumber;
    game.tally = ordinary.tally;
    order.done = false;
    record = before = memory = ordinary = null;
    showReachSlider();
  }

  // A take may end even the last inning. Only this pitch's swing can still replace it.
  function saveAhead(hit) {
    const { swing, play, pitch } = game;
    const projection = projectPitch(row => {
      const { balls, strikes, outs, bases, result, tally } = game;
      const settled = { row, balls, strikes, outs, bases: [...bases], result: { ...result }, tally: { ...tally } };
      if (swing) {
        settled.feet = derbyMode.feetOf(play, swing.contact);
        settled.swing = SwingSave.swing(pitch.number, { ...swing, ms: swing.tapMs, hitting: hittingChoice.value, aimChoice: aimChoice.value,
          hit: Object.keys(HIT_TYPES).find(key => HIT_TYPES[key] === hit) });
      }
      if (result.terminal && before.atBats) {
        settled.atBat = SwingAtBats.record(before, settled, { play, scored: game.scored, line: savedStats.line(Lineup.PLAYERS[before.up].id),
          mph: seenMph(pitch.speed, pitch.haste), timing: swing ? timingPhrase(swing.timingMs) : null, contact: swing?.contact, fieldOfBearing, withBattedFlight });
      }
      return settled;
    });
    const next = SwingDay.next(before, projection, version);
    const write = swing ? book.replace(record, next) : book.release(before, next);
    if (write.conflict) {
      leave();
      toMenu();
      return false;
    }
    record = write.game;
    return true;
  }

  return {
    today, read, leave,
    // true starts play, false leaves Start available to retry, null calls for a fresh picker.
    start(date, length) {
      if (game.counted || date !== today()) return null;
      const write = book.start(SwingDay.start(date, length, version, hittingChoice.value, aimChoice.value));
      if (write.conflict) return null;
      if (write.saved) enter(write.game);
      return write.saved;
    },
    // Only an existing, open attempt can put a player back on the field.
    resume(date, length) {
      const { games, closed } = read();
      const saved = games[date]?.[length];
      if (saved?.status === 'underway') enter(saved);
      return { saved, games, closed };
    },
    get record() { return record; },
    // Only after final review. Reading the other scores must not close another length mid-sitting.
    get games() { return book.read(); },
    get inning() { return (before ?? record)?.inning; },
    get memory() { return memory; },
    get finished() { return record?.status === 'finished' && game.phase === 'review'; },
    pitcher: () => Staff.PITCHERS.find(man => man.id === record.pitcherId),
    load() {
      const { up, outs, bases, balls, strikes, kinds, pitchNumber, tally } = record;
      Object.assign(order, { up, done: false });
      Object.assign(game, { outs, bases: [...bases], balls, strikes, kinds: [...kinds], pitchNumber, tally: { ...tally } });
      memory = GameSave.memoryOf(record.memory);
      before = null;
    },
    begin() { before = record; },
    saveAhead
  };
})();
