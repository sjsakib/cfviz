const test = require('node:test');
const assert = require('node:assert/strict');
const stats = require('../js/stats');

function timestamp(year, month, day) {
  return new Date(year, month - 1, day, 12, 0, 0).getTime() / 1000;
}

function event(year, month, day, problemId) {
  return {
    timestamp: timestamp(year, month, day),
    problemId: problemId === undefined ? null : problemId
  };
}

test('calendar year length handles regular, leap, and century years', () => {
  assert.equal(stats.isLeapYear(2023), false);
  assert.equal(stats.daysInYear(2023), 365);
  assert.equal(stats.isLeapYear(2024), true);
  assert.equal(stats.daysInYear(2024), 366);
  assert.equal(stats.isLeapYear(1900), false);
  assert.equal(stats.daysInYear(1900), 365);
  assert.equal(stats.isLeapYear(2000), true);
  assert.equal(stats.daysInYear(2000), 366);
});

test('regular year uses 365 calendar days and unique active days', () => {
  const summary = stats.summarizeEvents([
    event(2023, 1, 10, 'p1'),
    event(2023, 1, 10, null),
    event(2023, 1, 10, 'p2'),
    event(2023, 3, 5, 'p3')
  ]);

  assert.equal(summary.years.length, 1);
  assert.deepEqual(summary.years[0], {
    year: 2023,
    solved: 3,
    activeDays: 2,
    calendarDays: 365,
    avgPerCalendarDay: 3 / 365,
    avgPerActiveDay: 3 / 2
  });
  assert.equal(summary.totals.calendarDays, 365);
  assert.equal(summary.totals.activeDays, 2);
  assert.equal(summary.totals.solved, 3);
  assert.equal(stats.formatAverage(summary.totals.avgPerCalendarDay), '0.01');
  assert.equal(stats.formatAverage(summary.totals.avgPerActiveDay), '1.50');
});

test('leap year uses 366 calendar days', () => {
  const summary = stats.summarizeEvents([
    event(2024, 2, 29, 'p1'),
    event(2024, 2, 29, 'p2'),
    event(2024, 6, 1, 'p3')
  ]);

  assert.equal(summary.years[0].calendarDays, 366);
  assert.equal(summary.years[0].solved, 3);
  assert.equal(summary.years[0].activeDays, 2);
  assert.equal(summary.years[0].avgPerCalendarDay, 3 / 366);
  assert.equal(summary.years[0].avgPerActiveDay, 3 / 2);
  assert.equal(stats.formatAverage(summary.years[0].avgPerCalendarDay), '0.01');
});

test('empty submission history returns safe empty averages', () => {
  const summary = stats.summarizeEvents([]);

  assert.deepEqual(summary.years, []);
  assert.deepEqual(summary.totals, {
    solved: 0,
    activeDays: 0,
    calendarDays: 0,
    avgPerCalendarDay: null,
    avgPerActiveDay: null
  });
  assert.equal(stats.formatAverage(summary.totals.avgPerCalendarDay), '—');
  assert.equal(stats.formatAverage(summary.totals.avgPerActiveDay), '—');
  assert.equal(stats.average(0, 0), null);
  assert.equal(stats.average(NaN, 365), null);
  assert.equal(stats.average(Infinity, 365), null);
  assert.equal(stats.average(1, 0), null);
  assert.equal(stats.formatAverage(Infinity), '—');
  assert.equal(stats.formatAverage(NaN), '—');
});

test('single active day with multiple submissions counts the day once', () => {
  const summary = stats.summarizeEvents([
    event(2023, 7, 15, null),
    event(2023, 7, 15, null),
    event(2023, 7, 15, 'p1'),
    event(2023, 7, 15, 'p2'),
    event(2023, 7, 15, 'p2')
  ]);

  assert.equal(summary.years[0].activeDays, 1);
  assert.equal(summary.years[0].solved, 2);
  assert.equal(summary.years[0].avgPerActiveDay, 2);
  assert.equal(summary.totals.activeDays, 1);
  assert.equal(summary.totals.solved, 2);
});

test('multi-year history spans all calendar days including leap years', () => {
  const summary = stats.summarizeEvents([
    event(2023, 12, 31, 'p1'),
    event(2024, 1, 1, 'p2'),
    event(2025, 6, 1, 'p3'),
    event(2025, 6, 1, null)
  ]);

  assert.deepEqual(
    summary.years.map((year) => year.year),
    [2023, 2024, 2025]
  );
  assert.equal(summary.totals.calendarDays, 365 + 366 + 365);
  assert.equal(summary.totals.activeDays, 3);
  assert.equal(summary.totals.solved, 3);
  assert.equal(summary.totals.avgPerCalendarDay, 3 / (365 + 366 + 365));
  assert.equal(summary.totals.avgPerActiveDay, 3 / 3);
  assert.equal(stats.formatAverage(summary.totals.avgPerActiveDay), '1.00');
});

test('invalid events are ignored', () => {
  const summary = stats.summarizeEvents([
    null,
    {},
    { timestamp: 'not-a-timestamp', problemId: 'p1' },
    event(2024, 1, 1, 'p1')
  ]);

  assert.equal(summary.totals.solved, 1);
  assert.equal(summary.totals.activeDays, 1);
  assert.equal(summary.totals.calendarDays, 366);
});
