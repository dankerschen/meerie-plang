// Run with: node --test test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './rotation.js';

const R = globalThis.Rotation;
const day = (iso) => R.toDay(...iso.split('-').map(Number));
const letter = (iso) => R.LETTERS[R.weekIndex(day(iso))];

test('week letters from the handover', () => {
  const cases = {
    '2026-12-27': 'C', '2026-12-28': 'A', '2027-01-03': 'A', '2027-01-04': 'B',
    '2027-03-28': 'A', '2027-03-29': 'B', '2027-12-27': 'B',
  };
  for (const [date, expected] of Object.entries(cases)) assert.equal(letter(date), expected, date);
});

test('the local date of the phone is used, at both ends of the day', () => {
  assert.equal(R.today(new Date(2027, 2, 28, 23, 59)), day('2027-03-28'));
  assert.equal(R.today(new Date(2027, 2, 29, 0, 0)), day('2027-03-29'));
});

test('jobs match the rotation table', () => {
  const table = ['basket broom bin', 'bin basket broom', 'broom bin basket'];
  table.forEach((row, week) => {
    const got = R.CHILDREN.map((_, i) => R.jobFor(i, week)).map((j) => j.icon).join(' ');
    assert.equal(got, row, `week ${R.LETTERS[week]}`);
  });
});

test('each part of the cage goes to the child who has its job', () => {
  for (let week = 0; week < 3; week++) {
    R.JOBS.forEach((job, j) => assert.equal(R.jobFor(R.childFor(j, week), week), job));
  }
});

test('year plan', () => {
  const weeks = R.weeksOfYear(2027);
  assert.equal(weeks.length, 53);
  assert.equal(weeks[0], day('2026-12-28'));
  assert.equal(weeks.at(-1), day('2027-12-27'));
  assert.equal(R.calendarWeek(weeks[0]), 53);
  assert.equal(R.calendarWeek(weeks[1]), 1);
  assert.equal(R.planYear(day('2026-12-27')), 2027);
  assert.equal(R.planYear(day('2027-06-15')), 2027);
  assert.equal(R.range(day('2026-12-28')), '28.12. – 03.01.');
});
