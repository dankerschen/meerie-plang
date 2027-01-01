(function () {
  'use strict';
  const R = globalThis.Rotation;
  const $ = (id) => document.getElementById(id);
  const VIEWS = [...R.CHILDREN, 'all'];
  const STORE = 'meerie-view';

  function load() {
    try { const v = localStorage.getItem(STORE); return VIEWS.includes(v) ? v : null; } catch { return null; }
  }
  function save(v) {
    try { localStorage.setItem(STORE, v); } catch { /* private mode: keep for this visit only */ }
  }

  // p/, c/ and m/ are one child's own app: the view is fixed there.
  const fixed = R.CHILDREN.includes(document.body.dataset.child) ? document.body.dataset.child : null;
  const script = document.currentScript.src; // sw.js sits next to it, also for p/, c/, m/
  let view = fixed || load(); // 'P' | 'C' | 'M' | 'all' | null (not chosen yet)
  let choosing = !view;
  let shown = null;    // Monday being browsed; null = always follow the current week
  const BASE = document.currentScript.src; // the p/, c/ and m/ apps sit one folder down
  let planYear = null; // set while the year plan is open
  let poster = false;  // the cage poster is open

  const currentMonday = () => R.mondayOf(R.today());

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // A child's own app has nothing to switch, so the initial is not a button there.
  if (fixed) {
    const label = el('span', 'pill fixed');
    label.id = 'who';
    $('who').replaceWith(label);
  }

  function jobNodes(job) {
    const wrap = el('span', 'job');
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', job.name);
    const icon = el('span', 'emoji');
    icon.innerHTML = meeriePic(job.icon);
    wrap.append(icon);
    return wrap;
  }

  function mini(childIndex, week) {
    const node = el('div', 'mini');
    node.dataset.child = R.CHILDREN[childIndex];
    node.append(el('span', 'initial', R.CHILDREN[childIndex]), jobNodes(R.jobFor(childIndex, week)));
    return node;
  }

  // A week across New Year names both years.
  function dates(monday) {
    const [a, b] = [monday, monday + 6].map((day) => R.parts(day).year);
    if (a === b) return R.range(monday);
    return `${R.shortDate(monday)}${a % 100} – ${R.shortDate(monday + 6)}${b % 100}`;
  }

  // A first tap on a part asks, a second one on the same part decides whose phone this is.
  let asked = null;
  function ask(child) {
    if (child === asked) { choose(child); return; }
    asked = child;
    $('chooser-ask').textContent = `Bass du ${child}? Tipp nach eng Kéier.`;
    for (const zone of $('choose-cage').querySelectorAll('.zone')) zone.classList.toggle('asked', zone.dataset.child === child);
  }

  // Start screen: the cage itself. Each one taps the part that is theirs this week.
  function renderChooser() {
    const monday = currentMonday();
    const week = R.weekIndex(monday);
    $('choose-week').dataset.week = R.LETTERS[week];
    $('choose-week').textContent = `Woch ${R.LETTERS[week]}, ${dates(monday)}`;
    $('chooser-back').hidden = !view;
    if (!asked) $('chooser-ask').textContent = 'Wien bass du? Tipp op däin Deel.';
    // as on the week screen: only rebuild when something changed
    if ($('choose-cage').dataset.key === `${week}`) return;
    $('choose-cage').dataset.key = `${week}`;
    const scene = cage(week, null, false, ask);
    asked = null;
    $('chooser-ask').textContent = 'Wien bass du? Tipp op däin Deel.';
    $('choose-cage').replaceChildren(scene);
  }

  // One child's page leads with the job in words, then shows where in the cage.
  function headline(childIndex, week) {
    const job = R.jobFor(childIndex, week);
    const node = el('div', 'headline');
    const emoji = el('span', 'headline-emoji');
    emoji.innerHTML = meeriePic(job.icon);
    emoji.setAttribute('aria-hidden', 'true');
    const words = el('div');
    words.append(el('h1', job.name.length > 20 ? 'long' : '', job.name), el('p', '', `${cagePartTitle(cagePartOf(childIndex, week))} am Kafeg`));
    node.append(emoji, words);
    return node;
  }

  // The box the cage fits itself into, whatever height is left on this phone.
  function stage(scene) {
    const node = el('div', 'stage');
    node.append(scene);
    return node;
  }

  function renderWeek() {
    const monday = shown ?? currentMonday();
    const week = R.weekIndex(monday);
    const nextWeek = R.weekIndex(monday + 7);
    const single = view !== 'all';
    const children = single ? [R.CHILDREN.indexOf(view)] : [0, 1, 2];

    $('letter').dataset.week = R.LETTERS[week];
    $('week').classList.toggle('single', single);
    const who = single ? view : 'Elteren';
    $('who').textContent = fixed ? fixed : `${who} ▾`;
    if (!fixed) $('who').setAttribute('aria-label', `${who}, Usiicht wiesselen`);
    $('range').textContent = dates(monday);
    $('range').classList.toggle('long', dates(monday) !== R.range(monday));
    const away = (monday - currentMonday()) / 7;
    const which = { '-1': 'Woch virdrun', 0: 'dës Woch', 1: 'nächst Woch' }[away] ?? 'net dës Woch';
    $('letter').textContent = `Woch ${R.LETTERS[week]}, ${which}`;
    $('today').disabled = monday === currentMonday();

    // Only rebuild when something changed, so the guinea pigs are not put back
    // every time the clock is checked.
    const key = `${week}:${view}`;
    if ($('cards').dataset.key !== key) {
      $('cards').dataset.key = key;
      $('cards').replaceChildren(...(single ? [headline(children[0], week)] : []), stage(cage(week, single ? view : null)));
    }
    // "next week" only holds while this week is on screen
    $('next-letter').previousSibling.textContent = away === 0 ? 'Nächst Woch' : 'D’Woch duerno';
    $('next-letter').textContent = `, Woch ${R.LETTERS[nextWeek]}`;
    $('next-cards').replaceChildren(...children.map((i) => mini(i, nextWeek)));
    if (!single) {
      children.forEach((i, n) => {
        const card = $('next-cards').children[n];
        card.querySelector('.job').setAttribute('aria-hidden', 'true'); // the name below says it
        card.append(el('span', 'job-name', R.jobFor(i, nextWeek).name));
      });
    } else {
      const job = R.jobFor(children[0], nextWeek);
      $('next-cards').firstChild.append(el('span', 'next-text', `${job.name}, ${cagePartTitle(cagePartOf(children[0], nextWeek)).toLowerCase()}`));
    }
    $('open-plan').parentElement.hidden = single;
    $('help').hidden = single;
  }

  function planTable(mondays) {
    const table = el('table');
    const head = table.createTHead().insertRow();
    for (const title of ['KW', 'Woch', '', ...R.CHILDREN]) head.append(el('th', '', title));
    const body = table.createTBody();
    const now = currentMonday();
    for (const monday of mondays) {
      const week = R.weekIndex(monday);
      const row = body.insertRow();
      row.dataset.week = R.LETTERS[week];
      if (monday === now) row.className = 'now';
      row.append(el('td', 'kw', R.calendarWeek(monday)), el('td', 'dates', R.range(monday)), el('td', 'abc', R.LETTERS[week]));
      R.CHILDREN.forEach((_, i) => {
        const cell = el('td');
        cell.append(jobNodes(R.jobFor(i, week)));
        row.append(cell);
      });
    }
    return table;
  }

  function renderPlan() {
    const mondays = R.weeksOfYear(planYear);
    const rows = Math.ceil(mondays.length / 3); // three columns on A4 landscape
    $('year-label').textContent = planYear;
    $('plan-title').textContent = `Meerie Plang ${planYear}`;
    $('plan-tables').replaceChildren(...[0, 1, 2].map((i) => planTable(mondays.slice(i * rows, (i + 1) * rows))));
  }

  // The three weeks of the rotation side by side, to hang next to the cage.
  function renderPoster() {
    $('poster-weeks').replaceChildren(...R.LETTERS.map((letter, week) => {
      const row = el('section', 'poster-week');
      const badge = el('h2', '', `Woch ${letter}`);
      badge.dataset.week = letter;
      row.append(badge, cage(week, null, true));
      return row;
    }));
  }

  // In the iPhone Home Screen app print() does nothing. There the button hands a
  // ready-made PDF to the share sheet, which has "Print". The PDF is loaded when the
  // screen opens, because iOS only allows sharing directly on the tap.
  const standalone = navigator.standalone === true;
  const pdfs = new Map();
  const pdfName = () => `Meerie-Plang-${poster ? 'Kafeg' : planYear}.pdf`;

  const FIRST_PDF = 2026, LAST_PDF = 2036; // also listed in sw.js
  let shareFailed = null; // name of the PDF the share sheet refused

  // Draws the button and the line under it. pdfs holds per name: 'loading', 'failed' or the File.
  function readyPrint(button, note) {
    const name = pdfName();
    let text = '';
    button.disabled = false;
    if (standalone) {
      const missing = !poster && (planYear < FIRST_PDF || planYear > LAST_PDF);
      if (!missing && !pdfs.has(name)) loadPdf(name);
      const state = pdfs.get(name);
      button.disabled = missing || state === 'loading';
      if (missing) text = 'Fir dëst Joer gëtt et kee PDF. Drécken um Computer.';
      else if (state === 'loading') text = 'PDF gëtt gelueden…';
      else if (state === 'failed') text = 'PDF net gelueden. Tipp nach eng Kéier op Drécken.';
      else if (shareFailed === name) text = 'Deelen huet net geklappt. Maach d\u2019Adress am Safari op an dréck do.';
    }
    note.textContent = text;
    note.hidden = !text;
  }

  function loadPdf(name) {
    pdfs.set(name, 'loading');
    fetch(new URL(name, BASE))
      .then((response) => (response.ok ? response.blob() : Promise.reject()))
      .then((blob) => pdfs.set(name, new File([blob], name, { type: 'application/pdf' })))
      .catch(() => pdfs.set(name, 'failed'))
      .then(render);
  }

  function printPage() {
    if (!standalone) { print(); return; }
    const name = pdfName();
    const file = pdfs.get(name);
    if (shareFailed) { shareFailed = null; render(); } // clear the old message
    if (file === 'failed') { loadPdf(name); render(); return; }
    const failed = () => { shareFailed = name; render(); };
    if (!navigator.canShare?.({ files: [file] })) { failed(); return; }
    navigator.share({ files: [file] }).then(render, (error) => { if (error.name !== 'AbortError') failed(); });
  }

  let lastScreen = null;

  function render() {
    const screen = poster ? 'poster' : planYear !== null ? 'plan' : choosing ? 'chooser' : 'week';
    for (const id of ['chooser', 'week', 'plan', 'poster']) $(id).hidden = id !== screen;
    document.body.dataset.screen = screen;
    // On a child's page the whole screen, status bar included, takes their colour.
    if (screen === 'week' && view !== 'all') document.body.dataset.kid = view;
    else delete document.body.dataset.kid;
    if (screen === 'chooser') renderChooser();
    else { $('choose-cage').replaceChildren(); delete $('choose-cage').dataset.key; asked = null; }
    if (screen === 'week') renderWeek();
    // no guinea pigs running behind another screen
    else { $('cards').replaceChildren(); delete $('cards').dataset.key; }
    if (screen === 'plan') { renderPlan(); readyPrint($('print'), $('print-note')); }
    if (screen === 'poster') { renderPoster(); readyPrint($('poster-print'), $('poster-note')); }
    if (lastScreen && screen !== lastScreen) {
      const title = $(screen).querySelector('h1') ?? $('range');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    lastScreen = screen;
    const background = getComputedStyle(document.body).backgroundColor;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = background;
  }

  const step = (weeks) => () => {
    const target = (shown ?? currentMonday()) + weeks * 7;
    shown = target === currentMonday() ? null : target;
    render();
  };

  function choose(chosen) {
    view = chosen;
    choosing = false;
    shown = null;
    save(view);
    render();
  }
  for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click', () => choose(button.dataset.view));
  $('who').addEventListener('click', () => { if (!fixed) { choosing = true; render(); } });
  $('prev').addEventListener('click', step(-1));
  $('next').addEventListener('click', step(1));
  $('today').addEventListener('click', () => { shown = null; render(); });
  $('chooser-back').addEventListener('click', () => { choosing = false; render(); });

  // Swiping the week sideways does the same as the arrows.
  let touch = null;
  $('cards').addEventListener('touchstart', (e) => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  $('cards').addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)();
  }, { passive: true });

  // "Reduce Motion" switched while the app is open: draw the cage anew.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    delete $('cards').dataset.key;
    delete $('choose-cage').dataset.key;
    render();
  });
  $('open-plan').addEventListener('click', () => { planYear = R.planYear(R.today()); render(); scrollTo(0, 0); });
  $('back').addEventListener('click', () => { planYear = null; render(); });
  $('year-prev').addEventListener('click', () => { planYear -= 1; render(); });
  $('year-next').addEventListener('click', () => { planYear += 1; render(); });
  $('print').addEventListener('click', printPage);
  $('open-poster').addEventListener('click', () => { poster = true; render(); scrollTo(0, 0); });
  $('poster-back').addEventListener('click', () => { poster = false; render(); });
  $('poster-print').addEventListener('click', printPage);

  render();

  // iOS keeps the app in memory: when it comes back to the front, recalculate and
  // show the current week again, not whichever week was last browsed.
  let registration;
  function resume() {
    if (document.visibilityState !== 'visible') return;
    shown = null;
    render();
    registration?.update().catch(() => {});
  }
  document.addEventListener('visibilitychange', resume);
  addEventListener('pageshow', resume);
  // Roll over at midnight while it stays open, without ending any browsing.
  setInterval(() => { if (planYear === null && !poster) render(); }, 60000);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('sw.js', script), { updateViaCache: 'none' })
      .then((r) => { registration = r; })
      .catch(() => {});
  }
})();
