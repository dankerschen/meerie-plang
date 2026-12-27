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
  let planYear = null; // set while the year plan is open

  const currentMonday = () => R.mondayOf(R.today());

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function jobNodes(job) {
    const wrap = el('span', 'job');
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', `${job.name}, ${job.side} im Käfig`);
    wrap.append(el('span', 'emoji', job.emoji), el('span', 'arrow', job.arrow));
    return wrap;
  }

  function card(childIndex, week, className) {
    const node = el('div', className);
    const job = R.jobFor(childIndex, week);
    const what = el('span', 'what');
    what.append(jobNodes(job));
    if (className === 'card') what.append(el('span', 'name', job.name));
    node.append(el('span', 'initial', R.CHILDREN[childIndex]), what);
    return node;
  }

  function renderWeek() {
    const monday = shown ?? currentMonday();
    const week = R.weekIndex(monday);
    const nextWeek = R.weekIndex(monday + 7);
    const single = view !== 'all';
    const children = single ? [R.CHILDREN.indexOf(view)] : [0, 1, 2];

    $('week').dataset.week = R.LETTERS[week];
    $('week').classList.toggle('single', single);
    $('who').textContent = fixed ? `🐹 ${fixed}` : (single ? view : 'Eltern') + ' ▾';
    $('who').classList.toggle('fixed', !!fixed);
    $('range').textContent = R.range(monday);
    $('letter').textContent = `Woche ${R.LETTERS[week]}` + (monday === currentMonday() ? ' · diese Woche' : '');
    $('today').disabled = monday === currentMonday();

    $('cards').replaceChildren(...children.map((i) => card(i, week, 'card')));
    $('next-letter').textContent = `· ${R.LETTERS[nextWeek]}`;
    $('next-cards').dataset.week = R.LETTERS[nextWeek];
    $('next-cards').replaceChildren(...children.map((i) => card(i, nextWeek, 'mini')));
    $('open-plan').hidden = single;
  }

  function planTable(mondays) {
    const table = el('table');
    const head = table.createTHead().insertRow();
    for (const title of ['KW', 'Woche', '', ...R.CHILDREN]) head.append(el('th', '', title));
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
    $('plan-title').textContent = `🐹 Meerie Plang ${planYear}`;
    $('plan-tables').replaceChildren(...[0, 1, 2].map((i) => planTable(mondays.slice(i * rows, (i + 1) * rows))));
  }

  function render() {
    const screen = planYear !== null ? 'plan' : choosing ? 'chooser' : 'week';
    for (const id of ['chooser', 'week', 'plan']) $(id).hidden = id !== screen;
    document.body.dataset.screen = screen;
    if (screen === 'week') renderWeek();
    if (screen === 'plan') renderPlan();
  }

  const step = (weeks) => () => {
    const target = (shown ?? currentMonday()) + weeks * 7;
    shown = target === currentMonday() ? null : target;
    render();
  };

  for (const button of document.querySelectorAll('[data-view]')) {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      choosing = false;
      shown = null;
      save(view);
      render();
    });
  }
  $('who').addEventListener('click', () => { if (!fixed) { choosing = true; render(); } });
  $('prev').addEventListener('click', step(-1));
  $('next').addEventListener('click', step(1));
  $('today').addEventListener('click', () => { shown = null; render(); });
  $('open-plan').addEventListener('click', () => { planYear = R.planYear(R.today()); render(); scrollTo(0, 0); });
  $('back').addEventListener('click', () => { planYear = null; render(); });
  $('year-prev').addEventListener('click', () => { planYear -= 1; render(); });
  $('year-next').addEventListener('click', () => { planYear += 1; render(); });
  $('print').addEventListener('click', () => print());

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
  setInterval(() => { if (planYear === null) render(); }, 60000);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('sw.js', script), { updateViaCache: 'none' })
      .then((r) => { registration = r; })
      .catch(() => {});
  }
})();
