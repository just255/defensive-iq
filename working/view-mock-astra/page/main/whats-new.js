// ---- What's New: every version, newest first ----
// The newest version is open and the next few are one row each. Everything older folds away in tens. The words come from RELEASES alone.
const NEWS_ROWS = 8;   // versions with a row of their own under the newest one
const NEWS_TEN = 10, NEWS_FEW = 3;   // a ten with fewer versions than NEWS_FEW joins the ten after it
// `releases` as the page shows them: { newest, rows, tens }, each ten a list of its releases, newest first as they came.
function foldReleases([newest, ...rest]) {
  const tens = [], tenOf = ({ build }) => Math.floor(build / NEWS_TEN);
  for (const release of rest.slice(NEWS_ROWS)) {
    if (tens.length && tenOf(tens.at(-1)[0]) === tenOf(release)) tens.at(-1).push(release);
    else tens.push([release]);
  }
  if (tens.length > 1 && tens.at(-1).length < NEWS_FEW) tens.push([...tens.splice(-2)].flat());
  return { newest, rows: rest.slice(0, NEWS_ROWS), tens };
}
// The day a list of releases came out, or its first and last day: "Dec 24, 2026", "Dec 16 – 17, 2026".
function releaseDays(releases) {
  const day = ({ date }) => new Date(`${date}T12:00`);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).formatRange(day(releases.at(-1)), day(releases[0]));
}

const whatsNew = (() => {
  const page = $('whats-new'), list = page.querySelector('.releases'), done = page.querySelector('.action');
  const CHEVRON = '<svg class="turn" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.500 1.500L6 6L10.500 1.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const lines = release => `<ul>${release.lines.map(([kind, words]) => `<li><i class="${kind.toLowerCase()}">${kind}</i><span>${words}</span></li>`).join('')}</ul>`;
  const row = (release, open) => `<details class="release" data-build="${release.build}" ${open ? 'open' : ''}>
    <summary><b>${versionName(release.build)}</b><span class="name">${release.title}</span><time>${releaseDays([release])}</time>${CHEVRON}</summary>${lines(release)}</details>`;
  // One fold alone holds all the older versions. Several go by their first and last one.
  const foldName = (releases, alone) => alone ? 'Older updates' : `${versionName(releases.at(-1).build)} to ${versionName(releases[0].build)}`;
  const ten = (releases, alone) => `<details class="ten"><summary><b>${foldName(releases, alone)}</b><time>${releaseDays(releases)}</time>${CHEVRON}</summary>${
    releases.map(release => row(release)).join('')}</details>`;
  // While there is more under the list's bottom edge, that edge fades.
  function fade() {
    list.toggleAttribute('data-more', list.scrollHeight - list.clientHeight - list.scrollTop > 1);
  }
  function show(releases) {
    const { newest, rows, tens } = foldReleases(releases);
    list.innerHTML = row(newest, true) + rows.map(release => row(release)).join('') + tens.map(releases => ten(releases, tens.length === 1)).join('') +
      '<p class="earlier">Updates before these have no notes.</p>';
    page.showModal();
    list.scrollTop = 0;
    done.focus({ preventScroll: true });
    fade();
  }
  // It is a step of its own in the tab's history, as Settings is, so the phone's Back goes to where it was opened.
  // `leaving`: the step back is asked for and has not come yet.
  let leaving = false;
  function leave() {
    if (leaving) return;
    leaving = true;
    history.back();
  }
  // The tab went to the step `state`: true when that opened this page or was its way out.
  function onHistory(state) {
    // Over with this step in every case: the browser may have closed the page by itself before it came.
    const left = leaving;
    leaving = false;
    if (!!state?.news === page.open) return page.open || left;
    if (state?.news) show(RELEASES);
    else page.close();
    return true;
  }
  for (const way of document.querySelectorAll('[data-news]')) way.onclick = () => {
    if (page.open || leaving) return;
    // Closed by the browser a moment ago, its step is still there.
    if (!history.state?.news) history.pushState({ ...history.state, news: true }, '');
    show(RELEASES);
  };
  done.onclick = leave;
  page.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  // A browser may close a dialog without asking first: that is the same way out.
  // The event comes a moment after: a page that is open again by then stays.
  page.addEventListener('close', () => { if (!page.open && history.state?.news) leave(); });
  list.addEventListener('scroll', fade);
  list.addEventListener('toggle', fade, true);   // it does not bubble
  new ResizeObserver(fade).observe(list);
  return { show, onHistory };
})();
