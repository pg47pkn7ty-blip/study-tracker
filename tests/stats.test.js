// Run: node tests/stats.test.js   or open tests/index.html in a browser.

import { test, equal, report } from './harness.js';
import {
  forecast, subjectProgress, targetPlan, weeklyCompleted,
  addDays, averagePerStudyDay, completionBreakdown, dailySeries, daysBetween, exportStatus,
  formatMinutes, hoursBreakdown, isDateKey, minutesByDay, resolveRange, splitSession, streaks,
  subtopicProgress, toDateKey, topicProgress, totalMinutes, weekStart, weeklySeries,
} from '../js/stats.js';

const TODAY = '2026-12-22'; // a Tuesday
const S = (date, minutes, extra = {}) =>
  ({ date, minutes, startTime: null, subjectId: 'ps', bookId: null, topicId: null, ...extra });
const subjects = [{ id: 'ps', name: 'Pediatric Surgery' }, { id: 'gs', name: 'General Surgery' }];
const books = [{ id: 'b1', subjectId: 'gs', name: 'Book 1' }, { id: 'b2', subjectId: 'gs', name: 'Book 2' }];
const T = (id, status, extra = {}) =>
  ({ id, status, subjectId: 'gs', bookId: null, parentId: null, ...extra });

/* Dates */
test('date keys use the local day, not UTC', () => {
  equal(toDateKey(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  equal(toDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
test('day arithmetic crosses months, years and leap days', () => {
  equal(addDays('2026-12-31', 1), '2027-01-01');
  equal(addDays('2028-02-28', 1), '2028-02-29');
  equal(addDays('2027-03-01', -1), '2027-02-28');
  equal(daysBetween('2026-12-30', '2027-01-02'), 3);
});
test('impossible dates are rejected', () => {
  equal([isDateKey('2026-02-30'), isDateKey('2026-13-01'), isDateKey(''), isDateKey(null)],
    [false, false, false, false]);
  equal(isDateKey('2028-02-29'), true);
});
test('weeks start on Monday', () => {
  equal(weekStart('2026-12-22'), '2026-12-21');
  equal(weekStart('2026-12-21'), '2026-12-21');
  equal(weekStart('2026-12-27'), '2026-12-21');
});

/* Zero sessions */
test('zero sessions: every figure is zero, nothing is NaN', () => {
  equal(totalMinutes([]), 0);
  equal(streaks([], TODAY), { current: 0, longest: 0 });
  equal(averagePerStudyDay([]), { studyDays: 0, minutes: 0 });
  equal(resolveRange('all', TODAY, []), { from: TODAY, to: TODAY });
  equal(dailySeries([], { from: TODAY, to: TODAY }), [{ date: TODAY, minutes: 0 }]);
  equal(hoursBreakdown([], subjects, []).map((r) => r.minutes), [0, 0]);
  equal(completionBreakdown([], subjects, []).map((r) => r.percent), [0, 0]);
});

/* Midnight */
test('a session crossing midnight is split between both days', () => {
  equal(splitSession(S('2026-12-21', 90, { startTime: '23:30' })),
    [{ date: '2026-12-21', minutes: 30 }, { date: '2026-12-22', minutes: 60 }]);
});
test('a session ending exactly at midnight stays on one day', () => {
  equal(splitSession(S('2026-12-21', 30, { startTime: '23:30' })), [{ date: '2026-12-21', minutes: 30 }]);
});
test('a session crossing the new year is split', () => {
  equal(splitSession(S('2026-12-31', 60, { startTime: '23:15' })),
    [{ date: '2026-12-31', minutes: 45 }, { date: '2027-01-01', minutes: 15 }]);
});
test('24 hours from midday covers two days', () => {
  equal(splitSession(S('2026-12-20', 1440, { startTime: '12:00' })).map((p) => p.minutes), [720, 720]);
});
test('without a start time, all minutes belong to the given date', () => {
  equal(splitSession(S('2026-12-21', 600)), [{ date: '2026-12-21', minutes: 600 }]);
});
test('a range edge counts only the minutes inside it', () => {
  const list = [S('2026-12-15', 90, { startTime: '23:30' })];
  equal(totalMinutes(list, resolveRange('7', TODAY)), 60);
});
test('both days of a midnight session count for the streak', () => {
  equal(streaks([S('2026-12-21', 90, { startTime: '23:30' })], TODAY), { current: 2, longest: 2 });
});
test('invalid sessions are ignored', () => {
  equal(totalMinutes([S(TODAY, 0), S(TODAY, -5), S(TODAY, NaN), S('bad', 60), S(TODAY, 10)]), 10);
});

/* Ranges */
test('7 and 30 day ranges include today', () => {
  equal(resolveRange('7', TODAY), { from: '2026-12-16', to: TODAY });
  equal(resolveRange('30', TODAY), { from: '2026-11-23', to: TODAY });
  equal(dailySeries([], resolveRange('30', TODAY)).length, 30);
});
test('range edges are inclusive', () => {
  const list = [S('2026-12-15', 1), S('2026-12-16', 2), S(TODAY, 4)];
  equal(totalMinutes(list, resolveRange('7', TODAY)), 6);
  equal(totalMinutes(list, resolveRange('custom', TODAY, list, { from: '2026-12-15', to: '2026-12-15' })), 1);
  equal(totalMinutes(list, resolveRange('all', TODAY, list)), 7);
});

/* Breakdown and deleted items */
test('hours are grouped by subject and by book', () => {
  const list = [
    S(TODAY, 30), S(TODAY, 60, { subjectId: 'gs', bookId: 'b1' }),
    S(TODAY, 15, { subjectId: 'gs', bookId: 'b1' }), S(TODAY, 5, { subjectId: 'gs' }),
  ];
  const rows = hoursBreakdown(list, subjects, books);
  equal(rows.map((r) => r.minutes), [30, 80]);
  equal(rows[1].books.map((b) => [b.book?.id ?? null, b.minutes]), [['b1', 75], ['b2', 0], [null, 5]]);
});
test('hours survive a deleted topic, book or subject', () => {
  const list = [
    S(TODAY, 10, { topicId: 'deleted-topic' }),
    S(TODAY, 20, { subjectId: 'gs', bookId: 'deleted-book' }),
    S(TODAY, 40, { subjectId: 'deleted-subject' }),
  ];
  const rows = hoursBreakdown(list, subjects, books);
  equal(rows.map((r) => [r.subject?.id ?? null, r.minutes]), [['ps', 10], ['gs', 20], [null, 40]]);
  equal(rows[1].books.find((b) => b.book === null).minutes, 20);
  equal(rows.reduce((sum, r) => sum + r.minutes, 0), totalMinutes(list), 'parts equal the total');
});
test('deleting a topic changes completion, not hours', () => {
  const before = [T('a', 'completed'), T('b', 'not_started')];
  equal(topicProgress(before).percent, 50);
  equal(topicProgress(before.filter((t) => t.id !== 'b')), { completed: 1, total: 1, percent: 100 });
  equal(topicProgress([]), { completed: 0, total: 0, percent: 0 });
});

/* Topics */
test('completion counts topics; subtopics have their own count', () => {
  const list = [
    T('a', 'in_progress', { bookId: 'b1' }), T('a1', 'completed', { bookId: 'b1', parentId: 'a' }),
    T('a2', 'not_started', { bookId: 'b1', parentId: 'a' }), T('c', 'completed', { bookId: 'b1' }),
    T('d', 'completed'),
  ];
  equal(subtopicProgress(list, 'a'), { completed: 1, total: 2, percent: 50 });
  const gs = completionBreakdown(list, subjects, books)[1];
  equal([gs.completed, gs.total, gs.percent], [2, 3, 67]);
  equal(gs.books.map((b) => [b.book?.id ?? null, b.completed, b.total]), [['b1', 1, 2], ['b2', 0, 0], [null, 1, 1]]);
});

/* Progress of one subject */
test('subjects are tracked separately, by topic', () => {
  const D = (id, date, extra) => T(id, 'completed', { completedDate: date, ...extra });
  const list = [D('a', TODAY), D('b', '2026-12-16'), D('c', '2026-12-15'), D('d', '2026-11-01'), T('e', 'in_progress'), T('f', 'not_started'),
    D('s', TODAY, { parentId: 'f' }), D('x', TODAY, { subjectId: 'ps' })];
  equal(subjectProgress(list, 'gs', TODAY), { completed: 4, total: 6, percent: 67, inProgress: 1, notStarted: 1, left: 2, last7: 2, last30: 3 });
  equal(subjectProgress(list, 'ps', TODAY).total, 1);
  equal(subjectProgress([], 'gs', TODAY).percent, 0);
  equal(weeklyCompleted(list, 'gs', TODAY, 3), [{ date: '2026-12-07', count: 0 }, { date: '2026-12-14', count: 2 }, { date: '2026-12-21', count: 1 }]);
});
test('target and forecast', () => {
  equal(targetPlan(20, '2027-01-05', TODAY), { days: 14, perWeek: 10 });
  equal(targetPlan(5, '2026-12-24', TODAY), { days: 2, perWeek: 5 }, 'never more than what is left');
  equal([targetPlan(5, null, TODAY).perWeek, targetPlan(5, TODAY, TODAY).perWeek, targetPlan(0, '2027-01-05', TODAY).perWeek], [null, null, null]);
  equal([forecast(10, 30, TODAY), forecast(10, 2, TODAY), forecast(0, 30, TODAY)], ['2027-01-01', null, null]);
});

/* Series */
test('daily series fills empty days with zero', () => {
  const series = dailySeries([S('2026-12-20', 60), S(TODAY, 30)], { from: '2026-12-20', to: TODAY });
  equal(series.map((d) => d.minutes), [60, 0, 30]);
});
test('weekly series groups by Monday and includes empty weeks', () => {
  const list = [S('2026-12-06', 10), S('2026-12-07', 20), S(TODAY, 30)];
  equal(weeklySeries(list, { from: '2026-12-06', to: TODAY }), [
    { date: '2026-11-30', minutes: 10 }, { date: '2026-12-07', minutes: 20 },
    { date: '2026-12-14', minutes: 0 }, { date: '2026-12-21', minutes: 30 },
  ]);
});
test('several sessions on one day add up', () => {
  equal([...minutesByDay([S(TODAY, 30), S(TODAY, 45)])], [[TODAY, 75]]);
});

/* Streaks */
test('one missing day breaks the streak', () => {
  const list = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21', TODAY].map((d) => S(d, 30));
  equal(streaks(list, TODAY), { current: 2, longest: 3 });
});
test('today without a session keeps the streak that ended yesterday', () => {
  equal(streaks([S('2026-12-20', 30), S('2026-12-21', 30)], TODAY), { current: 2, longest: 2 });
});
test('yesterday also missing: the streak is zero', () => {
  equal(streaks([S('2026-12-19', 30), S('2026-12-20', 30)], TODAY), { current: 0, longest: 2 });
});
test('two sessions on one day count once', () => {
  equal(streaks([S(TODAY, 30), S(TODAY, 30)], TODAY), { current: 1, longest: 1 });
});
test('streak order does not depend on entry order', () => {
  equal(streaks([S(TODAY, 1), S('2026-12-20', 1), S('2026-12-21', 1)], TODAY), { current: 3, longest: 3 });
});

/* Average */
test('average uses study days only', () => {
  equal(averagePerStudyDay([S('2026-12-01', 60), S('2026-12-01', 60), S(TODAY, 30)]),
    { studyDays: 2, minutes: 75 });
});

/* Backup reminder */
test('export reminder starts at 30 days', () => {
  const now = Date.parse('2026-12-31T00:00:00Z');
  equal(exportStatus('2026-12-02T00:00:00Z', null, now, true), { days: 29, overdue: false });
  equal(exportStatus('2026-12-01T00:00:00Z', null, now, true), { days: 30, overdue: true });
  equal(exportStatus(null, '2026-11-01T00:00:00Z', now, true).overdue, true, 'never exported');
  equal(exportStatus(null, '2026-11-01T00:00:00Z', now, false).overdue, false, 'no data');
});

test('durations are readable', () => {
  equal([0, 45, 60, 135, 59.6].map(formatMinutes), ['0 min', '45 min', '1 h', '2 h 15 min', '1 h']);
});

report('stats.js');
