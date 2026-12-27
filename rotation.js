// Pure date and rotation logic. No DOM, so that test.mjs can load it too.
// A "day" is the number of days since 1970-01-01, built with Date.UTC so that
// daylight saving time can never shift a week.
(function (root) {
  'use strict';

  const MS_PER_DAY = 86400000;
  const CHILDREN = ['P', 'C', 'M'];
  const LETTERS = ['A', 'B', 'C'];
  // In week A: P has JOBS[0], C has JOBS[1], M has JOBS[2].
  const JOBS = [
    { icon: 'basket', name: 'Wäsch maachen' },
    { icon: 'broom', name: 'Botzen' },
    { icon: 'bin', name: 'Meerschwéngchen-Offall erausdroen' },
  ];

  const toDay = (year, month, date) => Date.UTC(year, month - 1, date) / MS_PER_DAY;
  const ANCHOR = toDay(2026, 12, 28); // Monday, week A

  function parts(day) {
    const d = new Date(day * MS_PER_DAY);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, date: d.getUTCDate(), weekday: d.getUTCDay() };
  }

  // The phone's local calendar date.
  const today = (now = new Date()) => toDay(now.getFullYear(), now.getMonth() + 1, now.getDate());

  const mondayOf = (day) => day - ((parts(day).weekday + 6) % 7);

  function weekIndex(day) {
    const weeks = (mondayOf(day) - ANCHOR) / 7;
    return ((weeks % 3) + 3) % 3;
  }

  const jobFor = (childIndex, week) => JOBS[(childIndex - week + 3) % 3];

  // The other way round: who has job number jobIndex in this week.
  const childFor = (jobIndex, week) => (jobIndex + week) % 3;

  // ISO 8601 calendar week (the "KW" on German calendars).
  function calendarWeek(day) {
    const thursday = mondayOf(day) + 3;
    return Math.floor((thursday - toDay(parts(thursday).year, 1, 1)) / 7) + 1;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const shortDate = (day) => `${pad(parts(day).date)}.${pad(parts(day).month)}.`;
  const range = (monday) => `${shortDate(monday)} – ${shortDate(monday + 6)}`;

  // Every week that has at least one day in the calendar year.
  function weeksOfYear(year) {
    const weeks = [];
    const last = mondayOf(toDay(year, 12, 31));
    for (let m = mondayOf(toDay(year, 1, 1)); m <= last; m += 7) weeks.push(m);
    return weeks;
  }

  // In the last days of December this is already the coming year.
  const planYear = (day) => parts(mondayOf(day) + 13).year;

  root.Rotation = {
    CHILDREN, LETTERS, JOBS, toDay, parts, today, mondayOf, weekIndex,
    jobFor, childFor, calendarWeek, shortDate, range, weeksOfYear, planYear,
  };
})(globalThis);
