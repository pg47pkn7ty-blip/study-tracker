// Run: node tests/store.test.js   or open tests/index.html in a browser.
// Covers the parts of store.js that need no database.

import { test, equal, throws, report } from './harness.js';
import {
  applyStatus, buildBackup, nameError, parseBackup, parseTopicLines, SCHEMA_VERSION, searchTopics, sessionErrors,
} from '../js/store.js';
import { SYLLABI, syllabusFor } from '../js/syllabus.js';

const DAY = '2026-12-22';
const NOW = new Date(2026, 11, 22, 11, 0);
const T = (id, status, parentId = null, completedDate = null) =>
  ({ id, name: id, status, parentId, completedDate, subjectId: 's', bookId: null, chapterId: null, createdAt: 1 });
const summary = (list) => list.map((t) => [t.id, t.status, t.completedDate]);

/* Validation */
test('names: empty and duplicate are refused, own name is allowed', () => {
  const list = [{ id: '1', name: 'General Surgery' }];
  equal(Boolean(nameError('   ', list)), true);
  equal(Boolean(nameError(' general  surgery ', list)), true);
  equal(nameError('General Surgery', list, '1'), '');
  equal(nameError('Plastic Surgery', list), '');
});
test('session duration must be a positive whole number, 24 hours at most', () => {
  const base = { date: DAY, startTime: null, subjectId: 's' };
  const bad = [0, -5, 1.5, NaN, 1441].map((minutes) => 'minutes' in sessionErrors({ ...base, minutes }, NOW));
  equal(bad, [true, true, true, true, true]);
  equal(sessionErrors({ ...base, minutes: 1440 }, NOW), {});
});
test('sessions need a subject and cannot be in the future', () => {
  equal(Object.keys(sessionErrors({ date: '2026-12-23', minutes: 5 }, NOW)), ['date', 'subjectId']);
  equal(Object.keys(sessionErrors({ date: DAY, startTime: '10:30', minutes: 60, subjectId: 's' }, NOW)), ['minutes']);
  equal(sessionErrors({ date: DAY, startTime: '10:00', minutes: 60, subjectId: 's' }, NOW), {});
});
test('topic lines: a dash makes a subtopic', () => {
  equal(parseTopicLines('Hernia\n- Inguinal\n  - Femoral\n\nHydrocele\n-'),
    [{ name: 'Hernia', subtopics: ['Inguinal', 'Femoral'] }, { name: 'Hydrocele', subtopics: [] }]);
  equal(parseTopicLines('- Alone'), [{ name: 'Alone', subtopics: [] }]);
});

/* Status rules */
test('completing a topic completes its subtopics and keeps earlier dates', () => {
  const list = [T('a', 'in_progress'), T('a1', 'completed', 'a', '2026-12-01'), T('a2', 'not_started', 'a')];
  equal(summary(applyStatus(list, 'a', 'completed', DAY)), [['a', 'completed', DAY], ['a2', 'completed', DAY]]);
});
test('completing the last subtopic completes the topic', () => {
  const list = [T('a', 'in_progress'), T('a1', 'completed', 'a', '2026-12-01'), T('a2', 'in_progress', 'a')];
  equal(summary(applyStatus(list, 'a2', 'completed', DAY)), [['a2', 'completed', DAY], ['a', 'completed', DAY]]);
});
test('reopening a subtopic reopens the topic', () => {
  const list = [T('a', 'completed', null, DAY), T('a1', 'completed', 'a', DAY)];
  equal(summary(applyStatus(list, 'a1', 'not_started', DAY)), [['a1', 'not_started', null], ['a', 'in_progress', null]]);
});
test('starting a subtopic starts the topic', () => {
  const list = [T('a', 'not_started'), T('a1', 'not_started', 'a'), T('a2', 'not_started', 'a')];
  equal(summary(applyStatus(list, 'a1', 'in_progress', DAY)), [['a1', 'in_progress', null], ['a', 'in_progress', null]]);
});

/* Backup */
const sample = () => ({
  subjects: [{ id: 's', name: 'General Surgery', targetDate: '2027-02-10', createdAt: 1 }],
  books: [{ id: 'b', subjectId: 's', name: 'S Das', chapters: [{ id: 'c', name: 'Breast' }], createdAt: 2 }],
  topics: [
    { ...T('t', 'completed', null, DAY), bookId: 'b', chapterId: 'c' },
    { ...T('t1', 'completed', 't', DAY), bookId: 'b', chapterId: 'c' },
  ],
  sessions: [{ id: 'x', date: DAY, startTime: '09:00', minutes: 45, subjectId: 's', bookId: 'b', topicId: 't', notes: 'n', createdAt: 3 }],
});
const fileWith = (change) => {
  const backup = JSON.parse(JSON.stringify(buildBackup(sample(), NOW)));
  change(backup);
  return JSON.stringify(backup);
};
const sorted = (v) => JSON.parse(JSON.stringify(v), (k, x) =>
  (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
test('export then import returns the same data', () => {
  const result = parseBackup(fileWith(() => {}), NOW);
  equal(sorted(result.data), sorted(sample()));
  equal(result.exportedAt, NOW.toISOString());
});
test('unusable files are refused with a clear reason', () => {
  throws(() => parseBackup('{oops'), /not valid JSON/);
  throws(() => parseBackup('{}'), /not exported from this app/);
  throws(() => parseBackup(fileWith((f) => { f.schemaVersion = SCHEMA_VERSION + 1; }), NOW), /newer version/);
  throws(() => parseBackup(fileWith((f) => { delete f.data.topics; }), NOW), /no list of topics/);
  throws(() => parseBackup(fileWith((f) => { f.data.sessions[0].minutes = -1; }), NOW), /no valid duration/);
  throws(() => parseBackup(fileWith((f) => { f.data.subjects.push({ id: 'z', name: 'general surgery' }); }), NOW), /repeats/);
  throws(() => parseBackup(fileWith((f) => { f.data.topics[1].parentId = 'gone'; }), NOW), /missing topic/);
});
test('sessions that point to deleted items are kept', () => {
  const { data } = parseBackup(fileWith((f) => { f.data.sessions[0].topicId = 'gone'; f.data.sessions[0].bookId = 'gone'; }), NOW);
  equal([data.sessions[0].minutes, data.sessions[0].bookId, data.sessions[0].topicId], [45, null, null]);
});

/* Search */
test('search finds topics by chapter, topic or subtopic, in either spelling', () => {
  const books = [{ id: 'b', subjectId: 's', name: 'B', chapters: [{ id: 'c1', name: 'Oesophagus' }, { id: 'c2', name: 'Oncology' }, { id: 'c3', name: 'Empty one' }] }];
  const topics = [
    { ...T('Achalasia', 'not_started'), bookId: 'b', chapterId: 'c1' },
    { ...T('Wilms tumour', 'not_started'), bookId: 'b', chapterId: 'c2' },
    { ...T('Staging', 'not_started', 'Wilms tumour'), bookId: 'b', chapterId: 'c2' },
    T('Hernia', 'not_started'),
  ];
  const find = (q) => searchTopics(q, books, topics).map((g) => [g.number, g.topics.map((t) => t.id)]);
  equal(find('esophag'), [[1, ['Achalasia']]], 'American spelling');
  equal(find('WILMS tumor'), [[2, ['Wilms tumour', 'Staging']]], 'case and spelling');
  equal(find('stag'), [[2, ['Wilms tumour', 'Staging']]], 'subtopic brings its topic');
  equal(find('hern'), [[null, ['Hernia']]], 'topic without a book');
  equal(find('empty'), [[3, []]], 'empty chapter');
  equal([find('zzz'), find('  '), find('-')], [[], [], []]);
});

/* Syllabus */
test('syllabus lists have valid names and no repeats', () => {
  for (const { bookName, chapters } of SYLLABI) {
    const names = chapters.flatMap((c) => c.topics);
    equal(chapters.filter((c) => !c.topics.length || nameError(c.name)).length, 0, bookName);
    equal(names.filter((n) => nameError(n) || n !== n.trim()), [], bookName);
    equal(names.filter((n, i) => names.indexOf(n) !== i), [], `${bookName} repeats`);
    equal(new Set(chapters.map((c) => c.name)).size, chapters.length, bookName);
  }
  equal(syllabusFor({ id: 'x', name: 'Plastic Surgery' }), null);
});

report('store.js');
