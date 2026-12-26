// ---- The day board ----
// The full game's days in the menu: a tab a day, and under them the picked one with its pitcher, its score and the one button that plays it.
// Another day than the unfinished one asks first. `fullGame` has the games, GameWords the words about them. Its looks: styles/day-board.css.
const dayBoard = (() => {
  const board = $('day-board'), heading = $('days-heading'), problem = $('day-problem'), tabs = $('day-tabs'), detail = $('day-detail');
  const { AWAY, HOME } = GameRules, { sign, capital, clutch } = fullGameScreen;
  // Where the man stands on each pitcher's photo, and how far the photo is enlarged to show him: background-position and background-size.
  const PHOTO_AT = { 'pit-lift': ['56% 16%', '190%'], 'pit-finish': ['78% 26%', '210%'], 'pit-set': ['92% 14%', '150%'], 'pit-release': ['52% 24%', '190%'], 'pit-drive': ['50% 22%', '180%'] };
  // The day he pressed, until he leaves the board or plays: with none the board picks one itself.
  let picked = null;

  // The day on the board. It opens on the unfinished one, else the first not played, else the first.
  const dayNow = unfinished => picked ?? (unfinished ?? GameDays.DAYS.find(({ day }) => !fullGame.finished[day]) ?? GameDays.DAYS[0]).day;
  // The day he wants to play while another is unfinished. The question is a step of its own in the tab's history, so the phone's Back leaves it.
  const asked = () => history.state?.asking;
  // What there is to show of a day: { going: its unfinished state } or { result: as it was saved }, or neither. A day played again shows as under way.
  const shown = (day, unfinished) => unfinished?.day === day ? { going: unfinished } : { result: fullGame.finished[day] };

  // ---- Pieces ----
  function tab(day, now, unfinished) {
    const { going, result } = shown(day, unfinished), words = result ? capital(result.latest) : '';
    const [look, word, said] = going ? ['going', `Inn. ${going.game.inning}`, `, inning ${going.game.inning}`] : result ? [result.latest, words, `, ${words}`] : ['new', '', ''];
    return `<button data-day="${day}" data-look="${look}" aria-pressed="${day === now}" aria-label="Day ${day}${said}"><span><b><small>Day </small>${day}</b><i>${word}</i></span></button>`;
  }
  // The two teams with their runs, and where the game stands.
  function scoreOf({ going, result }) {
    const runs = (going?.game ?? result)?.runs ?? ['–', '–'];
    const when = going ? `Inning<b>${going.game.inning}</b>` : result ? `Final<b data-look="${result.latest}">${capital(result.latest)}</b>` : 'Not<br>played';
    return `<div class="runs">${GameDays.TEAMS.map(({ name }, side) => `<p>${name}<strong>${runs[side]}</strong></p>`).join('')}<div class="stands">${when}</div></div>`;
  }
  // His own part of it.
  function hisOf({ going, result }) {
    if (going) return `<p>${GameWords.nextUp(going)}</p>`;
    if (!result) return `<p>${GameWords.PLACE}</p>`;
    return `<p>${GameWords.hits(result.line)}</p><p class="points"><span>Day score <strong>${result.score}</strong> / 100</span>${clutch(result.clutch ?? 0)}</p>`;
  }
  function dayOf(day, unfinished) {
    const now = shown(day, unfinished), { name, type, photo } = fullGame.pitcher({ day }), [at, size] = PHOTO_AT[photo];
    return `<div class="photo" style="background:url(cards/${photo}.jpg) ${at} / ${size} auto no-repeat"></div>
      <div class="about"><h3>Day ${day}</h3><p>${name}</p><small>${GameDays.TEAMS[AWAY].name} pitcher · ${type}</small></div>
      ${scoreOf(now)}
      <div class="his">${hisOf(now)}</div>
      <div class="play">${now.result ? '<small>A new result replaces this one.</small>' : ''}${sign('play', now.going ? 'Go on' : now.result ? 'Play again' : 'Play')}</div>`;
  }
  // "Go on" stands last, where the button that led here was: a second tap there loses no game.
  const question = (day, unfinished) => `<p>${GameWords.erases(day, unfinished)}</p>
    <div class="answers">${sign('start', 'Erase and start', 'erase')}${sign('resume', `Go on with day ${unfinished}`)}</div>`;

  // The one painter of the board.
  function paint() {
    const { unfinished } = fullGame, asking = !!asked() && !!unfinished && unfinished.day !== asked();
    // Back from the question keeps the day it was about, after a refresh too.
    if (asking) picked = asked();
    const now = dayNow(unfinished);
    board.classList.toggle('asking', asking);
    heading.textContent = asking ? `Day ${unfinished.day} is not finished` : 'Pick a day';
    problem.textContent = asking ? '' : fullGame.problem ?? '';
    problem.hidden = !problem.textContent;
    tabs.innerHTML = asking ? '' : GameDays.DAYS.map(({ day }) => tab(day, now, unfinished)).join('');
    detail.innerHTML = asking ? question(now, unfinished.day) : dayOf(now, unfinished);
    // A screen too low for the board scrolls it.
    heading.parentElement.scrollTop = 0;
  }

  // ---- The presses ----
  function play(day) {
    // When another tab has moved the game on, the board opens on that one.
    picked = null;
    if (!fullGame.goesOn(day) && !fullGame.drop()) return toDays();
    enterGame('slow', day);
  }
  const ACTIONS = {
    play() {
      const { unfinished } = fullGame, day = dayNow(unfinished);
      if (!unfinished || unfinished.day === day) return play(day);
      // The step back out of a game is still being taken, for a moment: the question's own step would be lost in it.
      if (returning) return;
      history.pushState({ ...history.state, asking: day }, '');
      paint();
      // The button he pressed is gone: a keyboard goes on from here.
      detail.querySelector('[data-do=resume]').focus();
    },
    resume: () => play(fullGame.unfinished.day),
    start: () => play(asked())
  };
  detail.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) ACTIONS[button.dataset.do]();
  });
  tabs.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    picked = Number(button.dataset.day);
    paint();
    // The tabs are new: the picked one keeps the focus, and is read out as pressed.
    tabs.querySelector(`[data-day="${picked}"]`).focus();
  });

  return {
    // The menu shows the board, or something else is on: then the day he pressed is forgotten.
    follow(onBoard) {
      if (!onBoard) picked = null;
      paint();
    }
  };
})();
