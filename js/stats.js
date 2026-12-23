// stats.js: pure calculations. No DOM, no storage. Runs in the browser and in Node.
//
// Dates are local calendar days written as 'YYYY-MM-DD' ("date keys").
// A session is { date, startTime: 'HH:MM' | null, minutes, subjectId, bookId, topicId }.
// A session with a start time that runs past midnight is split between the days it covers.

const DAY_MS = 86400000;
const DAY_MINUTES = 1440;

/* ---------- Dates ---------- */

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar day of a Date object. */
export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local clock time of a Date object, 'HH:MM'. */
export function toTimeKey(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** True for a real calendar date. '2026-02-30' is false. */
export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function isTimeKey(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// Day arithmetic uses UTC so daylight-saving changes never add or drop a day.
const dayNumber = (key) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY_MS);
const fromDayNumber = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);

export function addDays(key, count) {
  return fromDayNumber(dayNumber(key) + count);
}

/** Whole days from a to b. */
export function daysBetween(a, b) {
  return dayNumber(b) - dayNumber(a);
}

/** Monday of the week that contains the date. */
export function weekStart(key) {
  const weekday = new Date(`${key}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(key, -((weekday + 6) % 7));
}

/* ---------- Sessions to daily segments ---------- */

/** Split one session into [{ date, minutes }], one entry per calendar day. */
export function splitSession(session) {
  const total = Number(session.minutes);
  if (!isDateKey(session.date) || !Number.isFinite(total) || total <= 0) return [];
  if (!isTimeKey(session.startTime)) return [{ date: session.date, minutes: total }];

  const [hours, mins] = session.startTime.split(':').map(Number);
  const parts = [];
  let date = session.date;
  let room = DAY_MINUTES - (hours * 60 + mins);
  let left = total;
  while (left > 0) {
    const used = Math.min(left, room);
    parts.push({ date, minutes: used });
    left -= used;
    date = addDays(date, 1);
    room = DAY_MINUTES;
  }
  return parts;
}

const inRange = (date, range) =>
  !range || ((!range.from || date >= range.from) && (!range.to || date <= range.to));

/** Map of date key to minutes studied. Days with no study are absent. */
export function minutesByDay(sessions, range = null) {
  const days = new Map();
  for (const session of sessions) {
    for (const part of splitSession(session)) {
      if (inRange(part.date, range)) days.set(part.date, (days.get(part.date) || 0) + part.minutes);
    }
  }
  return days;
}

/** Minutes of one session that fall inside the range. */
export function sessionMinutes(session, range = null) {
  return splitSession(session).reduce((sum, p) => sum + (inRange(p.date, range) ? p.minutes : 0), 0);
}

/* ---------- Ranges ---------- */

/**
 * preset: '7' | '30' | 'all' | 'custom'. Ranges include both end days.
 * 'all' starts on the first study day and ends today.
 */
export function resolveRange(preset, today, sessions = [], custom = {}) {
  if (preset === '7') return { from: addDays(today, -6), to: today };
  if (preset === '30') return { from: addDays(today, -29), to: today };
  if (preset === 'custom') return { from: custom.from, to: custom.to };
  const days = [...minutesByDay(sessions).keys()].sort();
  if (!days.length) return { from: today, to: today };
  const last = days[days.length - 1];
  return { from: days[0], to: last > today ? last : today };
}

/* ---------- Totals ---------- */

export function totalMinutes(sessions, range = null) {
  return sessions.reduce((sum, s) => sum + sessionMinutes(s, range), 0);
}

function groupMinutes(sessions, range, keyOf) {
  const totals = new Map();
  for (const session of sessions) {
    const minutes = sessionMinutes(session, range);
    if (minutes > 0) {
      const key = keyOf(session);
      totals.set(key, (totals.get(key) || 0) + minutes);
    }
  }
  return totals;
}

/**
 * Hours tree: [{ subject, minutes, books: [{ book, minutes }] }].
 * Every subject and book is listed, even at zero. Sessions whose subject was
 * deleted are collected in a last entry with subject = null. Sessions with no
 * book, or a deleted book, are collected in an entry with book = null.
 */
export function hoursBreakdown(sessions, subjects, books, range = null) {
  const bookById = new Map(books.map((b) => [b.id, b]));
  const subjectIds = new Set(subjects.map((s) => s.id));
  const subjectKey = (s) => (subjectIds.has(s.subjectId) ? s.subjectId : null);
  const bookKey = (s) => {
    const book = bookById.get(s.bookId);
    return book && book.subjectId === s.subjectId ? book.id : null;
  };
  const bySubject = groupMinutes(sessions, range, subjectKey);

  const rows = subjects.map((subject) => {
    const byBook = groupMinutes(sessions.filter((s) => s.subjectId === subject.id), range, bookKey);
    const bookRows = books
      .filter((b) => b.subjectId === subject.id)
      .map((book) => ({ book, minutes: byBook.get(book.id) || 0 }));
    if (bookRows.length && byBook.has(null)) bookRows.push({ book: null, minutes: byBook.get(null) });
    return { subject, minutes: bySubject.get(subject.id) || 0, books: bookRows };
  });
  if (bySubject.has(null)) rows.push({ subject: null, minutes: bySubject.get(null), books: [] });
  return rows;
}

/* ---------- Chart series ---------- */

/** One entry per day in the range, zeros included. */
export function dailySeries(sessions, range) {
  const days = minutesByDay(sessions, range);
  const series = [];
  for (let date = range.from; date <= range.to; date = addDays(date, 1)) {
    series.push({ date, minutes: days.get(date) || 0 });
  }
  return series;
}

/** One entry per week (Monday start). Only days inside the range are counted. */
export function weeklySeries(sessions, range) {
  const weeks = new Map();
  for (let date = weekStart(range.from); date <= range.to; date = addDays(date, 7)) weeks.set(date, 0);
  for (const [date, minutes] of minutesByDay(sessions, range)) {
    const week = weekStart(date);
    weeks.set(week, (weeks.get(week) || 0) + minutes);
  }
  return [...weeks].map(([date, minutes]) => ({ date, minutes }));
}

/* ---------- Streaks and averages ---------- */

/**
 * current: consecutive study days ending today. If today has no session yet,
 * the run ending yesterday still counts, because today is not over.
 * longest: longest run ever.
 */
export function streaks(sessions, today) {
  const days = [...minutesByDay(sessions).keys()].sort();
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of days) {
    run = previous !== null && daysBetween(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const studied = new Set(days);
  let cursor = studied.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (studied.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, longest };
}

/** Average over days that have study time. Days without study are not counted. */
export function averagePerStudyDay(sessions, range = null) {
  const days = [...minutesByDay(sessions, range).values()];
  const minutes = days.reduce((a, b) => a + b, 0);
  return { studyDays: days.length, minutes: days.length ? minutes / days.length : 0 };
}

/* ---------- Topic completion ---------- */

const summarise = (list) => {
  const completed = list.filter((t) => t.status === 'completed').length;
  return {
    completed,
    total: list.length,
    percent: list.length ? Math.round((completed / list.length) * 100) : 0,
  };
};

/* ---------- Progress of one subject ---------- */

/** Counts for one subject. Topics only. last7 and last30 include today. */
export function subjectProgress(topics, subjectId, today) {
  const own = topics.filter((t) => t.subjectId === subjectId && !t.parentId);
  const since = (days) => own.filter((t) => t.status === 'completed' && t.completedDate
    && t.completedDate > addDays(today, -days) && t.completedDate <= today).length;
  const { completed, total, percent } = summarise(own);
  const inProgress = own.filter((t) => t.status === 'in_progress').length;
  return { completed, total, percent, inProgress, notStarted: total - completed - inProgress,
    left: total - completed, last7: since(7), last30: since(30) };
}

/** Topics completed in each of the last weeks, oldest first. Weeks start on Monday. */
export function weeklyCompleted(topics, subjectId, today, weeks = 6) {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const list = Array.from({ length: weeks }, (_, i) => ({ date: addDays(first, 7 * i), count: 0 }));
  for (const t of topics) {
    if (t.subjectId !== subjectId || t.parentId || t.status !== 'completed' || !t.completedDate) continue;
    const i = Math.floor(daysBetween(first, t.completedDate) / 7);
    if (i >= 0 && i < weeks && t.completedDate <= today) list[i].count += 1;
  }
  return list;
}

/** Topics needed per week to finish by the target. perWeek is null when there is nothing to plan. */
export function targetPlan(left, target, today) {
  if (!isDateKey(target)) return { days: null, perWeek: null };
  const days = daysBetween(today, target);
  return { days, perWeek: left > 0 && days > 0 ? Math.min(left, Math.ceil(left / (days / 7))) : null };
}

/** Finish date at the pace of the last 30 days. Null with fewer than 3 topics to judge by. */
export function forecast(left, last30, today) {
  return left > 0 && last30 >= 3 ? addDays(today, Math.ceil(left / (last30 / 30))) : null;
}

/** Topics only. Subtopics are not counted here; see subtopicProgress. */
export function topicProgress(topics, filter = () => true) {
  return summarise(topics.filter((t) => !t.parentId && filter(t)));
}

export function subtopicProgress(topics, topicId) {
  return summarise(topics.filter((t) => t.parentId === topicId));
}

/** [{ subject, completed, total, percent, books: [{ book, ... }] }] */
export function completionBreakdown(topics, subjects, books) {
  return subjects.map((subject) => {
    const own = topics.filter((t) => t.subjectId === subject.id);
    const bookRows = books
      .filter((b) => b.subjectId === subject.id)
      .map((book) => ({ book, ...topicProgress(own, (t) => t.bookId === book.id) }));
    const loose = topicProgress(own, (t) => !t.bookId);
    if (bookRows.length && loose.total) bookRows.push({ book: null, ...loose });
    return { subject, ...topicProgress(own), books: bookRows };
  });
}

/* ---------- Backup reminder ---------- */

/**
 * Days since the last export, or since first use if never exported.
 * overdue is true from day 30, and only when there is data to lose.
 */
export function exportStatus(lastExportAt, firstUseAt, now, hasData) {
  const base = Date.parse(lastExportAt || firstUseAt || '');
  const days = Number.isNaN(base) ? 0 : Math.max(0, Math.floor((now - base) / DAY_MS));
  return { days, overdue: Boolean(hasData) && days >= 30 };
}

/* ---------- Formatting ---------- */

export function formatMinutes(value) {
  const minutes = Math.round(value);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
