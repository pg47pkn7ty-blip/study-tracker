// Run: node tests/quest.test.js   or open tests/index.html in a browser.

import { test, equal, report } from './harness.js';
import { guardianName } from '../js/guardians.js';
import { LINES, narrator, TAUNTS } from '../js/voice.js';
import { drawTaunt, fill, LIVE, TAUNTS_BY_KIND } from '../js/taunts.js';
import { attributes, dailyQuests, facing, floorsOf, lastSeven, levelFor, TITLES, titleFor, toNextTitle, xpFor, xpTotal } from '../js/quest.js';

const DAY = '2026-12-23';
const S = (date, minutes, startTime = null) => ({ date, minutes, startTime, subjectId: 's' });
const T = (id, status, extra = {}) => ({ id, status, subjectId: 's', bookId: 'b', chapterId: 'c1', parentId: null, completedDate: status === 'completed' ? DAY : null, ...extra });
const subjects = [{ id: 's' }];
const books = [{ id: 'b', subjectId: 's', chapters: [{ id: 'c1', name: 'One' }, { id: 'c2', name: 'Two' }, { id: 'c3', name: 'Empty' }] }];
const world = (o) => ({ sessions: [], topics: [], books, subjects, ...o });

test('nothing done: level 1, no XP', () => {
  equal(xpTotal(world({})).total, 0);
  equal(levelFor(0), { level: 1, percent: 0, left: 100 });
});
test('levels grow by 25 XP each', () => {
  equal([1, 2, 3, 4].map(xpFor), [0, 100, 225, 375]);
  equal([99, 100, 224, 225].map((x) => levelFor(x).level), [1, 2, 2, 3]);
});
test('daily quests', () => {
  equal(dailyQuests(0, 0).map((q) => q.done), [false, false, false]);
  equal(dailyQuests(20, 0).map((q) => [q.now, q.done]), [[15, true], [0, false], [20, false]]);
  equal(dailyQuests(60, 3).every((q) => q.done), true);
});
test('XP sources add up', () => {
  const x = xpTotal(world({ sessions: [S(DAY, 60)], topics: [T('a', 'completed'), T('b', 'completed'), T('b1', 'completed', { parentId: 'b' }), T('c', 'not_started', { chapterId: 'c2' })] }));
  equal([x.study, x.topics, x.quests, x.floors, x.total], [60, 110, 80, 40, 290]);
});
test('a midnight session feeds the quests of both days', () => {
  equal(xpTotal(world({ sessions: [S('2026-12-22', 40, '23:40')] })).quests, 30);
});
test('taking a topic back takes its XP back', () => {
  const before = xpTotal(world({ topics: [T('a', 'not_started')] })).total;
  equal(before, 0);
  equal(xpTotal(world({ topics: [T('a', 'completed')] })).total, 50 + 25 + 20);
});
test('floors: chapters with topics only, subtopics ignored', () => {
  const list = [T('a', 'completed'), T('b', 'in_progress', { chapterId: 'c2' }), T('b1', 'completed', { chapterId: 'c2', parentId: 'b' })];
  equal(floorsOf('s', books, list).map((f) => [f.number, f.left, f.total, f.cleared]), [[1, 0, 1, true], [2, 1, 1, false]]);
  equal(floorsOf('other', books, list), []);
});
test('the floor to face is the started one closest to clearing', () => {
  const f = (number, left, total, hurt) => ({ number, left, total, hurt, cleared: left === 0 });
  equal(facing([f(1, 5, 5, false), f(2, 4, 8, true), f(3, 1, 4, true), f(4, 0, 2, true)]).number, 3);
  equal(facing([f(1, 0, 5, true), f(2, 4, 4, false)]).number, 2);
  equal(facing([f(1, 0, 5, true)]), null);
});
test('titles change every five levels and stop at the last', () => {
  equal([1, 5, 6, 56, 200].map(titleFor), [TITLES[0], TITLES[0], TITLES[1], TITLES[11], TITLES[11]]);
  equal([1, 5, 6, 55, 56].map(toNextTitle), [5, 1, 5, 1, null]);
  equal(new Set(TITLES).size, 12);
});
test('attributes and the last seven days', () => {
  equal(attributes(world({ sessions: [S(DAY, 90), S('2026-12-22', 30)], topics: [T('a', 'completed')] }), DAY).map((a) => a.value), [3, 2, 3, 2]);
  equal(lastSeven([S(DAY, 5)], DAY).map((d) => d.studied), [false, false, false, false, false, false, true]);
});

test('narrator: steady, reacts to the day, votes for sleep at night', () => {
  const say = (o) => narrator({ hour: 10, minutes: 0, running: false, gap: 1, seed: 7, ...o });
  equal(say({}), say({}));
  equal([LINES.morning.includes(say({})), LINES.evening.includes(say({ hour: 19 })), LINES.strong.includes(say({ minutes: 60 })), LINES.back.includes(say({ gap: 5 })),
    LINES.first.includes(say({ gap: null })), LINES.night.includes(say({ hour: 23 })), LINES.night.includes(say({ hour: 2, running: true })), LINES.running.includes(say({ running: true, elapsedMinutes: 44 }))],
  Array(8).fill(true));
});
test('every guardian has two lines', () => {
  equal(new Set(Array.from({ length: 40 }, (_, i) => guardianName(i))).size, TAUNTS.length);
  equal(TAUNTS.every((t) => t.length === 2 && t.every(Boolean)), true);
});

test('taunts: plenty, no repeats, no gaps', () => {
  const all = Object.values(TAUNTS_BY_KIND).flat();
  equal(new Set(all).size, all.length, 'every line is different');
  equal(all.length >= 220, true, `count ${all.length}`);
  equal(all.filter((x) => x.length > 125 || x.length < 10), [], 'length');
});
test('a taunt does not come back until the pile is empty', () => {
  for (const kind of Object.keys(TAUNTS_BY_KIND)) {
    const size = TAUNTS_BY_KIND[kind].length;
    let seen = {};
    const shown = [];
    for (let i = 0; i < size + 3; i += 1) {
      const d = drawTaunt(kind, {}, seen);
      seen = d.seen;
      shown.push(d.text);
    }
    equal(new Set(shown.slice(0, size)).size, size, kind);
    equal(shown.slice(size - 5, size + 3).length, new Set(shown.slice(size - 5, size + 3)).size, 'no early return after the reshuffle');
  }
});
test('live taunts need their numbers', () => {
  equal(fill('{left} topics', { left: 12 }), '12 topics');
  equal([fill('{left} topics', { left: 0 }), fill('{gap} days', {}), fill('{streak} days', { streak: 1 })], [null, null, null]);
  const facts = { left: 9, subject: 'General Surgery', percent: 4, guardian: 'Ashmaw', floorLeft: 3, streak: 2, gap: 4, level: 5, week: 6, minutes: 30, xp: 80 };
  equal(Object.values(LIVE).flat().filter((l) => !fill(l, facts) || /[{}]|undefined/.test(fill(l, facts))), []);
});

test('lines with numbers do not repeat either', () => {
  const facts = { left: 9, subject: 'General Surgery', percent: 4, guardian: 'Ashmaw', floorLeft: 3, streak: 2, gap: 4, level: 5, week: 6, minutes: 30, xp: 80 };
  for (const kind of ['open', 'idle', 'saved', 'topic']) {
    const size = TAUNTS_BY_KIND[kind].length;
    let seen = {};
    const shown = [];
    for (let i = 0; i < size; i += 1) {
      const d = drawTaunt(kind, facts, seen);
      seen = d.seen;
      shown.push(d.text);
    }
    equal(new Set(shown).size, size, kind);
  }
});

report('quest.js');
