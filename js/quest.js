// quest.js: rules of the levelling game. Pure functions, no DOM, no storage.
// Everything is worked out from sessions and topics, so an undo or an edit always corrects the score.

import { addDays, minutesByDay, streaks } from './stats.js';

export const XP = { minute: 1, topic: 50, subtopic: 10, floorPerTopic: 20 };

/** Three daily quests. The first is small on purpose: it fits a duty day. */
export const QUESTS = [
  { id: 'hold', name: 'Prove you have a pulse', task: 'Study 15 minutes', goal: 15, unit: 'minutes', xp: 15 },
  { id: 'strike', name: 'End one topic. Permanently', task: 'Complete 1 topic', goal: 1, unit: 'topics', xp: 25 },
  { id: 'push', name: 'Become mildly dangerous', task: 'Study 60 minutes', goal: 60, unit: 'minutes', xp: 40 },
];

/** Completed main topics per day. */
export function topicsByDay(topics) {
  const days = new Map();
  for (const t of topics) {
    if (!t.parentId && t.status === 'completed' && t.completedDate) days.set(t.completedDate, (days.get(t.completedDate) || 0) + 1);
  }
  return days;
}

/** Quest state for one day: [{ ...quest, now, done }] */
export function dailyQuests(minutes, topicCount) {
  return QUESTS.map((q) => {
    const value = q.unit === 'minutes' ? minutes : topicCount;
    return { ...q, now: Math.min(q.goal, Math.floor(value)), done: value >= q.goal };
  });
}

const questXp = (minutes, topicCount) => dailyQuests(minutes, topicCount).reduce((sum, q) => sum + (q.done ? q.xp : 0), 0);

/** Every chapter that has topics is a floor. A floor is cleared when all its topics are completed. */
export function floorsOf(subjectId, books, topics) {
  const floors = [];
  for (const book of books.filter((b) => b.subjectId === subjectId)) {
    for (const chapter of book.chapters) {
      const own = topics.filter((t) => t.bookId === book.id && t.chapterId === chapter.id && !t.parentId);
      if (!own.length) continue;
      const left = own.filter((t) => t.status !== 'completed').length;
      floors.push({ id: chapter.id, name: chapter.name, bookId: book.id, number: floors.length + 1, total: own.length, left,
        hurt: own.length - left + own.filter((t) => t.status === 'in_progress').length > 0, cleared: left === 0 });
    }
  }
  return floors;
}

/** The floor to face now: a started one closest to clearing, else the first uncleared. */
export function facing(floors) {
  const open = floors.filter((f) => !f.cleared);
  const started = open.filter((f) => f.hurt).sort((a, b) => a.left / a.total - b.left / b.total || a.number - b.number);
  return started[0] || open[0] || null;
}

/** All XP, with its sources. */
export function xpTotal({ sessions, topics, books, subjects }) {
  const minutes = minutesByDay(sessions);
  const done = topicsByDay(topics);
  const study = Math.floor([...minutes.values()].reduce((a, b) => a + b, 0) * XP.minute);
  const completed = topics.filter((t) => t.status === 'completed');
  const topicXp = completed.reduce((sum, t) => sum + (t.parentId ? XP.subtopic : XP.topic), 0);
  const quests = [...new Set([...minutes.keys(), ...done.keys()])].reduce((sum, day) => sum + questXp(minutes.get(day) || 0, done.get(day) || 0), 0);
  const cleared = subjects.flatMap((s) => floorsOf(s.id, books, topics)).filter((f) => f.cleared);
  const floors = cleared.reduce((sum, f) => sum + f.total * XP.floorPerTopic, 0);
  return { study, topics: topicXp, quests, floors, cleared, total: study + topicXp + quests + floors };
}

/** XP needed to reach a level. Level 1 starts at 0; each level needs 25 XP more than the last one did. */
export const xpFor = (level) => 100 * (level - 1) + 12.5 * (level - 1) * (level - 2);

export function levelFor(xp) {
  let level = 1;
  while (xp >= xpFor(level + 1)) level += 1;
  const from = xpFor(level);
  const next = xpFor(level + 1);
  return { level, percent: Math.floor(((xp - from) / (next - from)) * 100), left: Math.ceil(next - xp) };
}

/** One title for every five levels. */
export const TITLES = ['Holder of Retractors', 'Fetcher of Reports', 'Survivor of Rounds', 'Slayer of One Chapter', 'Night Duty Revenant', 'Registrar of Doom',
  'Consultant, Allegedly', 'Terror of the Viva', 'Chief of Theatrics', 'Nightmare of the Syllabus', 'Keeper of the Tower', 'Legend, Still on Call'];
export const titleFor = (level) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 5))];
/** Levels to the next title, or null at the last one. */
export const toNextTitle = (level) => (level > (TITLES.length - 1) * 5 ? null : 5 - ((level - 1) % 5));

/** Four attributes, each grown by one habit. */
export function attributes({ sessions, topics, books, subjects }, today) {
  const { study, cleared } = xpTotal({ sessions, topics, books, subjects });
  return [
    { name: 'Stamina', value: 1 + Math.floor(study / 60), how: 'Hours studied' },
    { name: 'Precision', value: 1 + topics.filter((t) => !t.parentId && t.status === 'completed').length, how: 'Topics completed' },
    { name: 'Resolve', value: 1 + streaks(sessions, today).longest, how: 'Longest streak in days' },
    { name: 'Mastery', value: 1 + cleared.length, how: 'Floors cleared' },
  ];
}

/** Study days in the last seven, oldest first: [{ date, studied }] */
export function lastSeven(sessions, today) {
  const days = minutesByDay(sessions);
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((date) => ({ date, studied: days.has(date) }));
}
