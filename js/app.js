// app.js: screens, dialogs and events. All text is inserted as text, never as HTML.

import * as store from './store.js';
import * as stats from './stats.js';
import { syllabusFor } from './syllabus.js';
import * as quest from './quest.js';
import { crest, guardian, guardianName } from './guardians.js';
import { LINES, RETREAT, TAUNTS, narrator, pickLine } from './voice.js';
import { drawTaunt } from './taunts.js';

const { state } = store;
const fmt = stats.formatMinutes;
const LONG_TIMER_MINUTES = 12 * 60;
const today = () => stats.toDateKey(new Date());

/* ================= DOM helpers ================= */

const SVG_NS = 'http://www.w3.org/2000/svg';

function build(element, props, children) {
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'value') element.value = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) element.append(child);
  }
  return element;
}
const h = (tag, props, ...children) => build(document.createElement(tag), props, children);
const s = (tag, props, ...children) => build(document.createElementNS(SVG_NS, tag), props, children);

const ICONS = {
  today: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2',
  subjects: 'M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5V5.5ZM12 6v13.5',
  tower: 'M7 21V8L5 6V3h3v2h2.5V3h3v2H16V3h3v3l-2 2v13ZM4 21h16M10.5 21v-4a1.5 1.5 0 0 1 3 0v4M12 9v3',
  progress: 'M4 20V4m0 1h13l-3 4 3 4H4',
  stats: 'M5 20v-7M12 20V4M19 20v-10',
  data: 'M12 4v10m0 0-4-4m4 4 4-4M4 16v4h16v-4',
  back: 'M15 5l-7 7 7 7',
  down: 'M6 9.5l6 6 6-6',
  up: 'M6 14.5l6-6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
};
const icon = (name) => s('svg', {
  viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
  'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
}, s('path', { d: ICONS[name] }));

function dateLabel(key, { year = false, weekday = true } = {}) {
  const [y, m, d] = key.split('-').map(Number);
  const options = { day: 'numeric', month: 'short' };
  if (weekday) options.weekday = 'short';
  if (year || y !== new Date().getFullYear()) options.year = 'numeric';
  return new Intl.DateTimeFormat('en-GB', options).format(new Date(y, m - 1, d));
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function progressBar(percent, label, thin = false) {
  const fill = h('i');
  fill.style.width = `${percent}%`;
  return h('div', {
    class: thin ? 'bar thin' : 'bar', role: 'progressbar', 'aria-label': label,
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(percent),
  }, fill);
}

const empty = (text, action) => h('div', { class: 'empty' }, h('p', null, text), action);

/* ================= Toast ================= */

let toastTimer = 0;

function hideToast() {
  clearTimeout(toastTimer);
  document.getElementById('toast').hidden = true;
}

function toast(text, actions = [], { sticky = false } = {}) {
  const box = document.getElementById('toast');
  box.replaceChildren(
    h('span', null, text),
    h('span', { class: 'acts' }, actions.map(([label, run]) =>
      h('button', { type: 'button', onClick: () => { hideToast(); run(); } }, label))),
  );
  box.hidden = false;
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(hideToast, actions.length ? 8000 : 5000);
}

/* ================= Running changes ================= */

const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('study-tracker') : null;
if (channel) {
  channel.onmessage = async () => { // another tab changed the data
    await store.load();
    hideToast();
    render();
  };
}

function saveProblem(error) {
  console.warn(error);
  toast(error?.name === 'QuotaExceededError'
    ? 'Not saved. The phone storage is full. Free some space, then try again.'
    : `Not saved. ${error?.message || 'Try again.'}`);
}

/** Run a change, redraw, and offer Undo when a message is given. */
async function change(run, message, extraActions = () => [], { celebrate = true } = {}) {
  try {
    const before = gameOn() ? quest.xpTotal(state) : null;
    const questsBefore = before && celebrate ? questsToday().filter((q) => q.done).length : 0;
    const result = await run();
    const undo = Array.isArray(result) ? result : result?.undo;
    if (message) {
      const said = typeof message === 'function' ? message(result) : message;
      const wonQuests = before && celebrate ? questsToday().filter((q) => q.done).slice(questsBefore) : [];
      const text = wonQuests.length ? `${said} Quest cleared: ${wonQuests.at(-1).name}.` : said;
      const undoAction = ['Undo', () => change(() => store.commit(undo), 'Undone', () => null, { celebrate: false })];
      const extra = extraActions(result);
      toast(text, extra ? [...extra, undoAction] : []);
    } else hideToast();
    channel?.postMessage('changed');
    render();
    if (before && celebrate) {
      const after = quest.xpTotal(state);
      announce(before, after);
      if (after.topics > before.topics) popTaunt('topic');
      else if (after.study > before.study) popTaunt('saved');
    }
    return true;
  } catch (error) {
    saveProblem(error);
    return false;
  }
}

/** Preferences such as the last subject. No toast. */
async function remember(id, value) {
  try {
    await store.setMeta(id, value);
  } catch (error) {
    saveProblem(error);
  }
}

/* ================= Dialog ================= */

/**
 * Open a form. fields: DOM nodes. submit(): does the work, throws an Error to
 * show a message, returns false to stay open. extras: [label, handler, class].
 */
function openDialog({ title, body, submitLabel, submit, danger = false, extras = [], onOpen }) {
  const titleId = `dialog-${store.newId()}`;
  const error = h('div', { class: 'field' }, h('div', { class: 'error', role: 'alert' }));
  error.hidden = true;
  const dialog = h('dialog', { 'aria-labelledby': titleId });
  const close = () => dialog.close();
  let busy = false;

  const form = h('form', {
    novalidate: true,
    onSubmit: async (event) => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      error.hidden = true;
      try {
        if ((await submit()) !== false) close();
      } catch (problem) {
        error.firstChild.textContent = problem.message;
        error.hidden = false;
        error.scrollIntoView({ block: 'nearest' });
      } finally {
        busy = false;
      }
    },
  },
  h('h2', { id: titleId }, title),
  h('div', { class: 'body' }, body, error,
    extras.length ? h('div', { class: 'extra' }, extras.map(([label, run, cls]) =>
      h('button', { type: 'button', class: `btn ${cls || ''}`, onClick: () => { close(); run(); } }, label))) : null),
  h('div', { class: 'actions' },
    h('button', { type: 'button', class: 'btn', onClick: close }, 'Cancel'),
    h('button', { type: 'submit', class: `btn ${danger ? 'danger' : 'primary'}` }, submitLabel)));

  dialog.append(form);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('locked');
  });
  document.body.append(dialog);
  document.body.classList.add('locked');
  dialog.showModal();
  onOpen?.(dialog);
  return dialog;
}

let fieldCount = 0;
/** Label, control and hint, tied together for screen readers. */
function field(label, control, hint) {
  fieldCount += 1;
  const id = `f${fieldCount}`;
  control.id = id;
  const error = h('p', { class: 'error', id: `${id}-error`, hidden: true });
  const hintNode = hint ? h('p', { class: 'hint', id: `${id}-hint` }, hint) : null;
  control.setAttribute('aria-describedby', `${id}-error${hint ? ` ${id}-hint` : ''}`);
  const node = h('div', { class: 'field' }, h('label', { for: id }, label), control, hintNode, error);
  node.showError = (text) => {
    error.textContent = text || '';
    error.hidden = !text;
    control.setAttribute('aria-invalid', text ? 'true' : 'false');
  };
  return node;
}

function select(options, value, props = {}) {
  const option = ([v, label]) => h('option', { value: v, selected: v === value }, label);
  // An entry is [value, label], or { group, options } for a titled group.
  return h('select', { ...props, value }, options.map((x) =>
    (x.group ? h('optgroup', { label: x.group }, x.options.map(option)) : option(x))));
}

function namePrompt({ title, label, value = '', submitLabel = 'Save', save, extras, message }) {
  const input = h('input', { type: 'text', value, maxlength: 200, autocomplete: 'off', enterkeyhint: 'done' });
  const wrap = field(label, input);
  openDialog({
    title,
    body: [wrap],
    submitLabel,
    extras,
    submit: async () => {
      let undo;
      try {
        undo = await save(input.value);
      } catch (error) {
        wrap.showError(error.message);
        input.focus();
        return false;
      }
      return change(async () => undo, message);
    },
    onOpen: () => { if (!value) input.focus(); },
  });
}

function linesPrompt({ title, label, hint, submitLabel, save, message }) {
  const input = h('textarea', { rows: 6, autocapitalize: 'sentences' });
  const wrap = field(label, input, hint);
  openDialog({
    title,
    body: [wrap],
    submitLabel,
    submit: async () => {
      let undo;
      try {
        undo = await save(input.value);
      } catch (error) {
        wrap.showError(error.message);
        input.focus();
        return false;
      }
      return change(async () => undo, message);
    },
    onOpen: () => input.focus(),
  });
}

/* ================= Subject, book and topic choice ================= */

/** Drop ids that no longer exist or no longer belong together. */
function cleanPick(pick) {
  const subject = store.findSubject(pick?.subjectId);
  const book = store.findBook(pick?.bookId);
  const bookId = subject && book?.subjectId === subject.id ? book.id : null;
  const topic = store.findTopic(pick?.topicId);
  const fits = topic && subject && topic.subjectId === subject.id && topic.bookId === bookId;
  return { subjectId: subject?.id || null, bookId, topicId: fits ? topic.id : null };
}

function topicOptions(subjectId, bookId) {
  const list = state.topics.filter((t) => t.subjectId === subjectId && t.bookId === (bookId || null));
  const options = (chapterId) => list.filter((t) => !t.parentId && t.chapterId === chapterId).flatMap((t) => [
    [t.id, t.name],
    ...list.filter((c) => c.parentId === t.id).map((c) => [c.id, `\u2003${c.name}`]),
  ]);
  const chapters = (store.findBook(bookId)?.chapters || [])
    .map((c, i) => ({ group: `${i + 1}. ${c.name}`, options: options(c.id) }));
  return [...options(null), ...chapters.filter((c) => c.options.length)];
}

/** Three linked menus. Book and topic menus appear only when there is something to choose. */
function pickFields(initial, onChange = () => {}) {
  const pick = cleanPick(initial);
  const node = h('div');
  let subjectField;

  const update = (next) => {
    Object.assign(pick, next);
    draw();
    onChange({ ...pick });
  };

  function draw() {
    const focusedKey = node.contains(document.activeElement) ? document.activeElement.dataset.pick : null;
    const books = state.books.filter((b) => b.subjectId === pick.subjectId);
    const topics = topicOptions(pick.subjectId, pick.bookId);
    subjectField = field('Subject', select(
      [...(pick.subjectId ? [] : [['', 'Choose a subject']]), ...state.subjects.map((x) => [x.id, x.name])],
      pick.subjectId || '',
      { 'data-pick': 'subject', onChange: (e) => update({ subjectId: e.target.value || null, bookId: null, topicId: null }) },
    ));
    node.replaceChildren(subjectField);
    if (books.length) {
      node.append(field('Book', select([['', 'No book'], ...books.map((b) => [b.id, b.name])], pick.bookId || '',
        { 'data-pick': 'book', onChange: (e) => update({ bookId: e.target.value || null, topicId: null }) })));
    }
    if (topics.length) {
      node.append(field('Topic', select([['', 'No topic'], ...topics], pick.topicId || '',
        { 'data-pick': 'topic', onChange: (e) => update({ topicId: e.target.value || null }) })));
    }
    if (focusedKey) node.querySelector(`[data-pick="${focusedKey}"]`)?.focus({ preventScroll: true });
  }

  draw();
  return { node, pick, showError: (text) => subjectField.showError(text) };
}

/* ================= Session form ================= */

/** session: existing record. draft: starting values for a new one. */
function openSessionForm(session, draft = {}, options = {}) {
  const start = session || { date: today(), startTime: null, minutes: 0, notes: '', ...draft };
  const date = h('input', { type: 'date', value: start.date, max: today() });
  const time = h('input', { type: 'time', value: start.startTime || '' });
  const hours = h('input', { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 2, placeholder: '0',
    value: start.minutes ? Math.floor(start.minutes / 60) : '' });
  const minutes = h('input', { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 4, placeholder: '0',
    value: start.minutes ? start.minutes % 60 : '' });
  const notes = h('textarea', { rows: 3, value: start.notes || '', maxlength: 5000 });
  const picker = pickFields(session
    || (start.subjectId ? start : currentPick()));

  const dateField = field('Date', date);
  const timeField = field('Start time, optional', time);
  const hoursField = field('Hours', hours);
  const minutesField = field('Minutes', minutes);
  const duration = h('p', { class: 'duration-error', role: 'alert', hidden: true });

  /** Empty counts as 0. Anything but digits is invalid. */
  const whole = (input) => {
    const text = input.value.trim();
    if (!text) return 0;
    return /^\d+$/.test(text) ? Number(text) : NaN;
  };

  openDialog({
    title: session ? 'Edit session' : 'Log a session',
    body: [
      options.note ? h('p', null, options.note) : null,
      h('div', { class: 'pair' }, hoursField, minutesField),
      duration,
      h('div', { class: 'pair' }, dateField, timeField),
      picker.node,
      field('Notes, optional', notes),
    ],
    submitLabel: 'Save session',
    extras: session ? [['Delete session', () => change(() => store.deleteSession(session.id), 'Session deleted'), 'danger']] : [],
    submit: async () => {
      const input = {
        ...picker.pick,
        date: date.value,
        startTime: time.value.slice(0, 5) || null,
        minutes: whole(hours) * 60 + whole(minutes),
        notes: notes.value,
      };
      const errors = store.sessionErrors(input);
      dateField.showError(errors.date);
      timeField.showError(errors.startTime);
      picker.showError(errors.subjectId);
      duration.textContent = errors.minutes || '';
      duration.hidden = !errors.minutes;
      for (const box of [hours, minutes]) box.setAttribute('aria-invalid', errors.minutes ? 'true' : 'false');
      if (Object.keys(errors).length) {
        (errors.minutes ? minutes : errors.date ? date : errors.startTime ? time
          : picker.node.querySelector('select')).focus();
        return false;
      }
      return change(
        () => store.saveSession(session?.id || null, input, { stopTimer: options.stopTimer }),
        `Saved ${fmt(input.minutes)}`,
      );
    },
  });
}

/* ================= Today ================= */

/** Last used choice. Falls back to the first subject when nothing was ever chosen. */
function currentPick() {
  const saved = state.meta.pick;
  return cleanPick(saved || { subjectId: state.subjects[0]?.id });
}

const elapsedMs = () => Math.max(0, Date.now() - (state.meta.timer?.startedAt ?? Date.now()));

function clockText(ms) {
  const total = Math.floor(ms / 1000);
  const two = (n) => String(n).padStart(2, '0');
  return `${Math.floor(total / 3600)}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
}

/** Wall-clock ring: 60 ticks. One tick lights up per minute of the current hour. */
function clockFace(running) {
  const lit = Math.floor(elapsedMs() / 60000) % 60;
  const ticks = [];
  for (let i = 0; i < 60; i += 1) {
    const angle = (i * 6 * Math.PI) / 180;
    const inner = i % 5 === 0 ? 104 : 110;
    const point = (r) => [(124 + r * Math.sin(angle)).toFixed(1), (124 - r * Math.cos(angle)).toFixed(1)];
    const [x1, y1] = point(inner);
    const [x2, y2] = point(120);
    ticks.push(s('line', { x1, y1, x2, y2, class: running && i < lit ? 'tick on' : 'tick',
      'stroke-width': i % 5 === 0 ? 4 : 2.5, 'stroke-linecap': 'round' }));
  }
  return h('div', { class: 'face' },
    s('svg', { viewBox: '0 0 248 248', 'aria-hidden': 'true' }, ticks),
    h('div', { class: 'time', role: 'timer' },
      h('div', { id: 'elapsed' }, clockText(running ? elapsedMs() : 0)),
      h('span', null, running
        ? `Started ${stats.toTimeKey(new Date(state.meta.timer.startedAt))}` : 'Timer')));
}

function stopTimer() {
  const pick = currentPick();
  if (!pick.subjectId) {
    toast('Choose a subject first. The timer is still running.');
    return;
  }
  const startedAt = new Date(state.meta.timer.startedAt);
  const minutes = Math.max(1, Math.round(elapsedMs() / 60000));
  const draft = { ...pick, date: stats.toDateKey(startedAt), startTime: stats.toTimeKey(startedAt), minutes, notes: '' };
  if (minutes > LONG_TIMER_MINUTES) {
    openSessionForm(null, { ...draft, minutes: Math.min(minutes, store.MAX_MINUTES) }, {
      stopTimer: true,
      note: `The timer ran for ${fmt(minutes)}. Correct the duration if you forgot to stop it. The timer stops when you save.`,
    });
    return;
  }
  change(
    () => store.saveSession(null, draft, { stopTimer: true, skipFutureCheck: true }),
    `Saved ${fmt(minutes)}.`,
    ({ record }) => [['Edit', () => openSessionForm(store.findSession(record.id))]],
  );
}

function quickLog(minutes) {
  const pick = currentPick();
  if (!pick.subjectId) {
    toast('Choose a subject first.');
    return;
  }
  change(
    () => store.saveSession(null, { ...pick, date: today(), startTime: null, minutes, notes: '' }),
    `Saved ${fmt(minutes)}.`,
    ({ record }) => [['Edit', () => openSessionForm(store.findSession(record.id))]],
  );
}

function sessionRow(session) {
  const subject = store.findSubject(session.subjectId);
  const detail = [store.findBook(session.bookId)?.name, store.findTopic(session.topicId)?.name].filter(Boolean).join(': ');
  return h('li', null, h('button', {
    type: 'button', class: 'row', 'data-key': `session-${session.id}`, onClick: () => openSessionForm(session),
  },
  h('div', { class: 'top' }, h('span', null, subject?.name || 'Deleted subject'), h('span', null, fmt(session.minutes))),
  detail ? h('p', { class: 'small' }, detail) : null,
  session.startTime ? h('p', { class: 'small muted' }, `Started ${session.startTime}`) : null,
  session.notes ? h('p', { class: 'small muted notes' }, session.notes) : null));
}

const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const hasData = () => state.sessions.length + state.topics.length + state.books.length > 0;
const backupStatus = () =>
  stats.exportStatus(state.meta.lastExportAt, state.meta.firstUseAt, Date.now(), hasData());

function backupNotice(withLink) {
  const { days, overdue } = backupStatus();
  if (!overdue) return null;
  return h('div', { class: 'notice', role: 'note' },
    h('p', null, state.meta.lastExportAt
      ? `Last export was ${plural(days, 'day')} ago. Export a backup now.`
      : `No backup in ${plural(days, 'day')} of use. Export one now.`),
    withLink ? h('a', { class: 'link', href: '#/data' }, 'Open Data') : null);
}

const installNotice = () => (isIos && !isInstalled()
  ? h('div', { class: 'notice', role: 'note' },
    h('p', null, 'Add this app to your Home Screen before you log anything. Records made in Safari do not move to the installed app. Tap Share, then Add to Home Screen.'))
  : null);

function todayView() {
  const day = today();
  const range = { from: day, to: day };
  const head = h('header', { class: 'today-head' },
    h('h1', null, dateLabel(day)),
    h('p', null, h('strong', { id: 'today-total' }, fmt(stats.totalMinutes(state.sessions, range))), ' today'));

  const running = Boolean(state.meta.timer);
  if (!state.subjects.length && !running) {
    return [head, installNotice(), backupNotice(true), empty('No subjects yet. Add one to start logging.',
      h('button', { type: 'button', class: 'btn primary', onClick: addSubject }, 'Add subject'))];
  }

  const picker = pickFields(currentPick(), (pick) => remember('pick', pick));
  const todays = state.sessions.filter((x) => stats.sessionMinutes(x, range) > 0);

  return [
    h('section', { class: 'clock first', 'aria-label': 'Timer' },
      head,
      clockFace(running),
      h('div', { class: 'btn-row' }, running
        ? [
          h('button', { type: 'button', class: 'btn quiet', onClick: confirmDiscard }, 'Discard'),
          h('button', { type: 'button', class: 'btn', 'data-key': 'timer', onClick: stopTimer }, 'Stop and save'),
        ]
        : h('button', { type: 'button', class: 'btn', 'data-key': 'timer', onClick: () => change(store.startTimer) }, 'Start timer')),
      gameOn() ? h('p', { class: 'narrator', id: 'narrator' }, narration()) : null,
      picker.node),
    installNotice(),
    backupNotice(true),
    gameOn() ? heroPanel(day) : null,
    h('section', { class: 'section' },
      h('h2', null, 'Log without the timer'),
      h('p', { class: 'small muted' }, 'One tap saves to your choice above.'),
      h('div', { class: 'chips' },
        [15, 30, 45, 60, 90, 120, 180].map((m) => h('button', {
          type: 'button', class: 'btn', 'data-key': `quick-${m}`, onClick: () => quickLog(m),
          'aria-label': `Log ${fmt(m)}`,
        }, m < 60 ? `${m} min` : `${m / 60} h`)),
        h('button', { type: 'button', class: 'btn', onClick: () => openSessionForm(null) }, 'Other'))),
    h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, "Today's sessions"),
        h('a', { class: 'link', href: '#/sessions' }, 'All sessions')),
      todays.length
        ? h('ul', { class: 'list' }, todays.map(sessionRow))
        : empty('Nothing logged today. Start the timer or tap a duration above.')),
  ];
}

/* ================= The levelling game ================= */

const gameOn = () => state.meta.gameOff !== true;
const questsToday = () => quest.dailyQuests(stats.minutesByDay(state.sessions).get(today()) || 0, quest.topicsByDay(state.topics).get(today()) || 0);

function narration() {
  const day = today();
  const days = [...stats.minutesByDay(state.sessions).keys()].filter((d) => d < day).sort();
  return narrator({ hour: new Date().getHours(), minutes: stats.minutesByDay(state.sessions).get(day) || 0, running: Boolean(state.meta.timer),
    elapsedMinutes: elapsedMs() / 60000, gap: days.length ? stats.daysBetween(days.at(-1), day) : null, seed: stats.daysBetween('1970-01-01', day) });
}

/** The floor a topic belongs to, and which guardian holds it. */
function floorOfTopic(topic) {
  const floor = topic?.chapterId && quest.floorsOf(topic.subjectId, state.books, state.topics).find((f) => f.id === topic.chapterId);
  return floor ? { ...floor, face: faceOf(floor, topic.subjectId) } : null;
}
const faceOf = (floor, subjectId) => floor.number - 1 + Math.max(0, state.subjects.findIndex((x) => x.id === subjectId)) * 5;
const taunt = (face) => TAUNTS[face % TAUNTS.length];
const hurtBy = (f) => (f.total - f.left) / f.total;

/** Strength bar with one notch per topic. */
function strength(floor, label) {
  return h('div', { class: 'strength', role: 'img', 'aria-label': `${label}: ${floor.left} of ${floor.total} topics left` },
    Array.from({ length: floor.total }, (_, i) => h('i', { class: i < floor.left ? 'up' : null })));
}

/** The entrance: name, taunt, and a choice. */
function challenge(floor, subjectId) {
  const face = faceOf(floor, subjectId);
  const dialog = h('dialog', { class: 'moment entrance', 'aria-labelledby': 'entrance-title' },
    drawing(guardian(face, floor.cleared, hurtBy(floor)), '-6 -4 112 104', { class: 'mask' }),
    h('p', { class: 'small muted' }, `Floor ${floor.number}: ${floor.name}`),
    h('h2', { id: 'entrance-title' }, guardianName(face)),
    h('p', { class: 'quote' }, `“${taunt(face)[floor.cleared ? 1 : 0]}”`),
    floor.cleared ? null : strength(floor, guardianName(face)),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn', onClick: () => { dialog.close(); if (!floor.cleared) toast(pickLine(RETREAT, Math.random() * 1000)); } }, floor.cleared ? 'Close' : 'Retreat'),
      h('button', { type: 'button', class: 'btn primary', 'data-key': 'fight', onClick: () => { dialog.close(); enterFloor(floor); } }, floor.cleared ? 'Visit the ruins' : 'Fight')));
  openMoment(dialog);
}

/* ---------- Popups ---------- */

// Milliseconds between popups while the app is open: [idle, timer running].
const TAUNT_PACE = { relentless: [75000, 600000], calm: [300000, 1500000] };
const tauntMode = () => state.meta.tauntMode || 'relentless';
let lastTaunt = 0;
let tauntTimer = 0;

function hideTaunt() {
  clearTimeout(tauntTimer);
  document.getElementById('taunt')?.remove();
}

function tauntFacts() {
  const day = today();
  const subject = store.findSubject(currentPick().subjectId) || state.subjects[0];
  if (!subject) return {};
  const p = stats.subjectProgress(state.topics, subject.id, day);
  const floor = quest.facing(quest.floorsOf(subject.id, state.books, state.topics));
  const days = [...stats.minutesByDay(state.sessions).keys()].filter((d) => d < day).sort();
  const gap = days.length ? stats.daysBetween(days.at(-1), day) : 0;
  const now = quest.levelFor(quest.xpTotal(state).total);
  return { subject: subject.name, left: p.left, percent: p.percent, week: p.last7, guardian: floor && guardianName(faceOf(floor, subject.id)), floorLeft: floor?.left,
    streak: stats.streaks(state.sessions, day).current, gap: gap > 1 && !stats.minutesByDay(state.sessions).get(day) ? gap : 0,
    minutes: Math.round(stats.minutesByDay(state.sessions).get(day) || 0), level: now.level > 2 ? now.level : 0, xp: now.left };
}

/** One masked guardian leans in at the top of the screen. Never over a dialog, never in a hidden app. */
function popTaunt(kind) {
  if (!gameOn() || !TAUNT_PACE[tauntMode()] || document.hidden) return;
  lastTaunt = Date.now();
  setTimeout(() => {
    if (document.querySelector('dialog[open]') || document.hidden) return;
    const hour = new Date().getHours();
    const actual = hour >= 23 || hour < 5 ? 'night' : kind;
    const { text, seen } = drawTaunt(actual, tauntFacts(), state.meta.tauntsSeen);
    remember('tauntsSeen', seen);
    const face = Math.floor(Math.random() * TAUNTS.length);
    const canStart = !state.meta.timer && actual !== 'night' && ['open', 'idle'].includes(actual) && currentPick().subjectId;
    hideTaunt();
    document.body.append(h('aside', { id: 'taunt', class: ['saved', 'topic'].includes(kind) || !document.getElementById('toast').hidden ? 'taunt' : 'taunt low', role: 'status' },
      h('button', { type: 'button', class: 'taunt-body', 'aria-label': `${guardianName(face)} says: ${text} Dismiss`, onClick: hideTaunt },
        drawing(guardian(face), '-6 -4 112 104'), h('span', null, h('b', null, guardianName(face)), text)),
      canStart ? h('button', { type: 'button', class: 'btn primary', 'data-key': 'prove', onClick: () => { hideTaunt(); location.hash = '#/today'; change(store.startTimer); } }, 'Prove it') : null));
    tauntTimer = setTimeout(hideTaunt, 9000);
  }, 700);
}

/** Called every second. */
function tauntTick() {
  const pace = TAUNT_PACE[tauntMode()];
  if (!pace || !gameOn() || document.hidden || document.querySelector('dialog[open]')) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  const running = Boolean(state.meta.timer);
  if (Date.now() - lastTaunt > pace[running ? 1 : 0]) popTaunt(running ? 'running' : 'idle');
}

function openMoment(dialog) {
  hideTaunt();
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('locked');
  });
  document.body.append(dialog);
  document.body.classList.add('locked');
  dialog.showModal();
}
const drawing = (parts, viewBox, props = {}) => s('svg', { viewBox, 'aria-hidden': 'true', ...props }, parts.map(([tag, a]) => s(tag, a)));

/** Level, today's quests and the guardian in front of you. */
function heroPanel(day) {
  const xp = quest.xpTotal(state);
  const now = quest.levelFor(xp.total);
  const minutes = stats.minutesByDay(state.sessions).get(day) || 0;
  const quests = questsToday();
  const cleared = quests.filter((q) => q.done).length;
  const { current } = stats.streaks(state.sessions, day);
  return h('section', { class: 'hero', 'aria-label': 'Level and daily quests' },
    h('a', { class: 'hero-top', href: '#/hero', 'aria-label': `Level ${now.level}, ${quest.titleFor(now.level)}. Open character sheet` },
      h('span', { class: 'crest' }, drawing(crest(), '0 0 100 104'), h('b', null, String(now.level))),
      h('span', { class: 'hero-info' }, h('b', { class: 'title' }, quest.titleFor(now.level)),
        progressBar(now.percent, 'Progress to the next level'),
        h('span', { class: 'small muted' }, `${now.left} XP to level ${now.level + 1}${current ? `. Streak ${plural(current, 'day')}` : ''}`))),
    h('div', { class: 'section-head' }, h('h2', null, 'Daily quests'), h('span', { class: 'muted' }, cleared === 3 ? 'All cleared. Show-off' : `${cleared} of 3`)),
    h('ul', { class: 'quests' }, quests.map((q) => h('li', { class: q.done ? 'done' : null },
      h('span', { class: 'mark', 'aria-hidden': 'true' }, q.done ? statusIcon('completed') : null),
      h('span', null, h('b', null, q.name), h('span', { class: 'small muted' }, q.done ? `${q.task}. Done` : q.unit === 'minutes' ? `${q.task}: ${q.now} so far` : q.task)),
      h('span', { class: 'xp' }, `+${q.xp} XP`)))),
    minutes < 15 ? h('p', { class: 'small muted' }, 'On duty? The first quest alone keeps your streak. Even you have fifteen minutes.') : null);
}

/** Character sheet. */
function heroView() {
  const day = today();
  const xp = quest.xpTotal(state);
  const now = quest.levelFor(xp.total);
  const next = quest.toNextTitle(now.level);
  const row = (name, value) => h('li', null, h('div', { class: 'line' }, h('span', null, name), h('b', null, `${value} XP`)));
  return [
    h('a', { class: 'back', href: '#/today' }, icon('back'), 'Today'),
    h('section', { class: 'sheet' },
      h('span', { class: 'crest big' }, drawing(crest(), '0 0 100 104'), h('b', null, String(now.level))),
      h('h1', null, quest.titleFor(now.level)),
      progressBar(now.percent, 'Progress to the next level'),
      h('p', { class: 'muted' }, `${xp.total} XP. ${now.left} to level ${now.level + 1}.`),
      next ? h('p', null, `Next title in ${plural(next, 'level')}: ${quest.titleFor(now.level + next)}`) : null),
    h('dl', { class: 'figures plain' }, quest.attributes(state, day).map((a) =>
      h('div', null, h('dt', null, a.name), h('dd', null, String(a.value)), h('dd', { class: 'how' }, a.how)))),
    h('section', { class: 'section' }, h('h2', null, 'Last seven days'),
      h('ol', { class: 'seven' }, quest.lastSeven(state.sessions, day).map((d) => h('li', { class: d.studied ? 'on' : null, 'aria-label': `${dateLabel(d.date)}: ${d.studied ? 'studied' : 'no study'}` },
        dateLabel(d.date).split(/[ ,]/)[0].slice(0, 2))))),
    h('section', { class: 'section' }, h('h2', null, 'Where your XP came from'),
      h('ul', { class: 'list tree' }, row('Study minutes, 1 each', xp.study), row('Topics 50, subtopics 10', xp.topics), row('Daily quests', xp.quests), row('Floors cleared', xp.floors))),
  ];
}

function enterFloor(floor) {
  openChapters.add(floor.id);
  location.hash = `#/book/${floor.bookId}`;
}

/** One tower per subject. Chapters are floors; completing topics wears their guardians down. */
function towerView() {
  const head = h('header', { class: 'head' }, h('h1', null, 'The Tower'));
  if (!gameOn()) return [head, empty('Game mode is off.', h('a', { class: 'btn primary', href: '#/data' }, 'Open Data'))];
  if (!state.subjects.length) return [head, empty('No subjects yet. Add one to raise its tower.', h('button', { type: 'button', class: 'btn primary', onClick: addSubject }, 'Add subject'))];
  const subject = store.findSubject(state.meta.progressSubject) || state.subjects[0];
  const chooser = subjectChooser(subject.id);
  const floors = quest.floorsOf(subject.id, state.books, state.topics);
  if (!floors.length) {
    const syllabus = syllabusFor(subject);
    const offer = syllabus && !state.books.some((b) => b.subjectId === subject.id && b.name.toLowerCase() === syllabus.bookName.toLowerCase());
    return [head, chooser, h('div', { class: 'section' }, empty('A tower with no floors. Technically a field. Each chapter with topics becomes a floor.', offer
      ? h('button', { type: 'button', class: 'btn primary', 'data-key': 'syllabus', onClick: () => change(() => store.addSyllabus(subject.id, syllabus), 'Syllabus added') }, `Add ${syllabus.bookName}`)
      : h('a', { class: 'btn primary', href: `#/subject/${subject.id}` }, 'Open subject')))];
  }
  const face = (f) => faceOf(f, subject.id);
  const now = quest.facing(floors);
  const cleared = floors.filter((f) => f.cleared).length;
  return [
    head,
    chooser,
    h('p', { class: 'section' }, `${cleared} of ${plural(floors.length, 'floor')} cleared. ${!cleared ? 'The tower is not worried.' : cleared === floors.length ? 'The tower would like to surrender in writing.' : 'The tower has started locking doors.'}`),
    now ? h('section', { class: 'boss' },
      drawing(guardian(face(now), false, hurtBy(now)), '-6 -4 112 104', { class: 'looming' }),
      h('h2', null, guardianName(face(now))),
      h('p', null, `Floor ${now.number}: ${now.name}`),
      h('p', { class: 'quote' }, `“${taunt(face(now))[0]}”`),
      strength(now, guardianName(face(now))),
      h('p', { class: 'small' }, `${plural(now.left, 'topic')} left of ${now.total}. Reward: ${now.total * quest.XP.floorPerTopic} XP`),
      h('button', { type: 'button', class: 'btn primary', 'data-key': 'enter', onClick: () => challenge(now, subject.id) }, 'Face the guardian'))
      : h('section', { class: 'boss' }, h('h2', null, 'The tower is yours'), h('p', null, 'Every guardian has fallen. The rent is due on the first.')),
    h('p', { class: 'small muted section' }, 'Take the floors in any order. They are equally unimpressed.'),
    h('ul', { class: 'list floors' }, floors.map((f) => h('li', null, h('button', { type: 'button', class: `row floor${f.cleared ? ' cleared' : ''}`, 'data-key': `floor-${f.id}`, onClick: () => challenge(f, subject.id) },
      drawing(guardian(face(f), f.cleared, hurtBy(f)), '-6 -4 112 104'),
      h('span', null, h('b', null, `${f.number}. ${f.name}`), h('span', { class: 'small muted' }, f.cleared ? `${guardianName(face(f))} has fallen` : guardianName(face(f))), f.cleared ? null : strength(f, guardianName(face(f)))),
      h('span', { class: 'small' }, f.cleared ? 'Cleared' : `${f.left} left`))))),
  ];
}

/** Level-ups and fallen guardians get a moment of their own. */
function announce(before, after) {
  const from = quest.levelFor(before.total).level;
  const to = quest.levelFor(after.total).level;
  const old = new Set(before.cleared.map((f) => f.id));
  const fallen = after.cleared.find((f) => !old.has(f.id) && state.topics.some((t) => t.chapterId === f.id));
  if (to <= from && !fallen) return;
  const book = fallen && store.findBook(fallen.bookId);
  const index = fallen ? fallen.number - 1 + Math.max(0, state.subjects.findIndex((x) => x.id === book.subjectId)) * 5 : 0;
  const promoted = to > from && quest.titleFor(to) !== quest.titleFor(from);
  const dialog = h('dialog', { class: 'moment', 'aria-labelledby': 'moment-title' },
    fallen ? drawing(guardian(index, true), '-6 -4 112 104', { class: 'mask' }) : h('span', { class: 'crest big' }, drawing(crest(), '0 0 100 104'), h('b', null, String(to))),
    h('h2', { id: 'moment-title' }, fallen ? `${guardianName(index)} has fallen` : `Level ${to}`),
    h('p', { class: 'quote' }, fallen ? `“${taunt(index)[1]}”` : pickLine(LINES.levelUp, to)),
    fallen ? h('p', null, `Floor cleared: ${fallen.name}. +${fallen.total * quest.XP.floorPerTopic} XP`) : null,
    to > from ? h('p', null, fallen ? `You also reached level ${to}. Greedy.` : `${after.total} XP so far.`) : null,
    promoted ? h('p', { class: 'title' }, `New title: ${quest.titleFor(to)}`) : null,
    h('button', { type: 'button', class: 'btn primary', onClick: () => dialog.close() }, 'Continue'));
  setTimeout(() => openMoment(dialog), 60); // a form that caused the change closes first
}

function confirmDiscard() {
  openDialog({
    title: 'Discard this timer?',
    body: h('p', null, `${fmt(elapsedMs() / 60000)} will not be saved.`),
    submitLabel: 'Discard timer',
    danger: true,
    submit: () => change(store.discardTimer, 'Timer discarded'),
  });
}

/* ================= All sessions ================= */

let sessionLimit = 100;

function sessionsView() {
  const shown = state.sessions.slice(0, sessionLimit);
  const days = new Map();
  for (const x of shown) days.set(x.date, [...(days.get(x.date) || []), x]);
  return [
    h('a', { class: 'back', href: '#/today' }, icon('back'), 'Today'),
    h('header', { class: 'head' },
      h('div', null, h('h1', null, 'All sessions'), h('p', { class: 'muted' }, 'Tap a session to edit or delete it.')),
      h('button', { type: 'button', class: 'btn', onClick: () => openSessionForm(null) }, 'Log')),
    shown.length ? [...days].map(([day, list]) => h('section', null,
      h('div', { class: 'day' }, h('h3', null, dateLabel(day)),
        h('span', { class: 'muted' }, fmt(list.reduce((a, x) => a + x.minutes, 0)))),
      h('ul', { class: 'list' }, list.map(sessionRow))))
      : empty('No sessions yet. Log your first one.',
        h('button', { type: 'button', class: 'btn primary', onClick: () => openSessionForm(null) }, 'Log a session')),
    state.sessions.length > sessionLimit ? h('p', { class: 'section' },
      h('button', { type: 'button', class: 'btn wide', onClick: () => { sessionLimit += 100; render(); } }, 'Show older sessions')) : null,
  ];
}

/* ================= Subjects ================= */

function addSubject() {
  namePrompt({ title: 'Add subject', label: 'Subject name', submitLabel: 'Add subject',
    save: (name) => store.saveSubject(null, name), message: 'Subject added' });
}

function editSubject(subject) {
  namePrompt({ title: 'Edit subject', label: 'Subject name', value: subject.name,
    save: (name) => store.saveSubject(subject.id, name), message: 'Subject saved',
    extras: [['Delete subject', () => confirmDeleteSubject(subject), 'danger']] });
}

function confirmDeleteSubject(subject) {
  const books = state.books.filter((b) => b.subjectId === subject.id).length;
  const topics = state.topics.filter((t) => t.subjectId === subject.id && !t.parentId).length;
  const sessions = state.sessions.filter((x) => x.subjectId === subject.id);
  const choice = sessions.length ? select([
    ['keep', 'Keep them, shown as "Deleted subject"'],
    ['delete', 'Delete them too'],
  ], 'keep') : null;
  openDialog({
    title: `Delete ${subject.name}?`,
    body: [
      h('p', null, `This deletes ${plural(books, 'book')} and ${plural(topics, 'topic')}.`),
      choice ? field(`${plural(sessions.length, 'study session')}, ${fmt(stats.totalMinutes(sessions))}`, choice) : null,
    ],
    submitLabel: 'Delete subject',
    danger: true,
    submit: () => change(() => store.deleteSubject(subject.id, { deleteSessions: choice?.value === 'delete' }), 'Subject deleted'),
  });
}

const progressText = (p, unit = 'topic') =>
  (p.total ? `${p.completed} of ${plural(p.total, unit)} completed` : `No ${unit}s yet`);

function progressRow(href, item, progress, extra) {
  return h('li', null, h('a', { class: 'row', href, 'data-key': href },
    h('div', { class: 'top' }, h('span', null, item.name), h('span', null, `${progress.percent}%`)),
    progressBar(progress.percent, `${item.name}, topics completed`),
    h('p', { class: 'small muted' }, [progressText(progress), extra].filter(Boolean).join(', '))));
}

/* ---------- Search ---------- */

const search = { route: '', text: '' };

/**
 * A search box above a screen's normal content. While there is text in the box,
 * matching topics replace the content. scope: { subjectId } or { bookId } or {}.
 */
function searchable(scope, label, content) {
  if (search.route !== location.hash) Object.assign(search, { route: location.hash, text: '' });
  const books = state.books.filter((b) => (scope.bookId ? b.id === scope.bookId
    : !scope.subjectId || b.subjectId === scope.subjectId));
  const topics = state.topics.filter((t) => (scope.bookId ? t.bookId === scope.bookId
    : !scope.subjectId || t.subjectId === scope.subjectId));
  if (!topics.length && !books.some((b) => b.chapters.length)) return content;

  const input = h('input', { type: 'search', value: search.text, placeholder: label, 'aria-label': label,
    autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search', 'data-key': 'search' });
  const clear = h('button', { type: 'button', class: 'clear', 'aria-label': 'Clear search' }, icon('close'));
  const summary = h('p', { class: 'small muted', role: 'status' });
  const normal = h('div', null, content);
  const results = h('div');

  const draw = () => {
    const active = Boolean(store.searchKey(search.text));
    clear.hidden = !search.text;
    normal.hidden = active;
    results.hidden = !active;
    summary.hidden = !active;
    if (!active) { results.replaceChildren(); return; }
    const groups = store.searchTopics(search.text, books, topics);
    const count = groups.reduce((n, g) => n + g.topics.filter((t) => !t.parentId).length, 0);
    summary.textContent = groups.length ? `${plural(count, 'topic')} found` : 'No match. Try fewer letters or another word.';
    results.replaceChildren(...groups.map((g) => {
      const place = [scope.bookId || scope.subjectId ? null : store.findSubject(g.subjectId)?.name,
        scope.bookId ? null : g.book?.name].filter(Boolean).join(', ');
      return h('section', { class: 'group' },
        h('h2', { class: 'found' }, g.chapter ? `${g.number}. ${g.chapter.name}` : g.book ? 'No chapter' : 'Topics without a book'),
        place ? h('p', { class: 'small muted' }, place) : null,
        g.topics.length ? topicList(g.topics) : h('p', { class: 'small muted' }, 'No topics in this chapter yet.'));
    }));
  };
  const set = (text) => { search.text = text; draw(); };
  input.addEventListener('input', () => set(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); }); // hides the keyboard
  clear.addEventListener('click', () => { input.value = ''; set(''); input.focus(); });
  draw();
  return [h('div', { class: 'search' }, input, clear), summary, results, normal];
}

function subjectsView() {
  return [
    h('header', { class: 'head' }, h('h1', null, 'Subjects'),
      h('button', { type: 'button', class: 'btn', onClick: addSubject }, 'Add subject')),
    state.subjects.length
      ? searchable({}, 'Search all topics', h('ul', { class: 'list' }, state.subjects.map((subject) => progressRow(
        `#/subject/${subject.id}`, subject,
        stats.topicProgress(state.topics, (t) => t.subjectId === subject.id),
        fmt(stats.totalMinutes(state.sessions.filter((x) => x.subjectId === subject.id))),
      ))))
      : empty('No subjects yet. Add your first one.',
        h('button', { type: 'button', class: 'btn primary', onClick: addSubject }, 'Add subject')),
  ];
}

const missing = (what) => [empty(`This ${what} no longer exists.`, h('a', { class: 'btn primary', href: '#/subjects' }, 'Open Subjects'))];

function progressHead(item, progress, sessions, onEdit) {
  return [
    h('header', { class: 'head' }, h('h1', null, item.name),
      h('button', { type: 'button', class: 'btn', onClick: onEdit }, 'Edit')),
    progressBar(progress.percent, `${item.name}, topics completed`),
    h('p', { class: 'muted' }, `${progress.total ? `${progress.percent}%, ` : ''}${progressText(progress)}. ${fmt(stats.totalMinutes(sessions))} studied.`),
  ];
}

function subjectView(id) {
  const subject = store.findSubject(id);
  if (!subject) return missing('subject');
  const books = state.books.filter((b) => b.subjectId === id);
  const place = { subjectId: id, bookId: null, chapterId: null };
  const addBook = () => namePrompt({ title: 'Add book', label: 'Book title', submitLabel: 'Add book',
    save: (name) => store.saveBook(null, id, name), message: 'Book added' });
  const loose = state.topics.filter((t) => t.subjectId === id && !t.bookId);
  const syllabus = syllabusFor(subject);
  const offerSyllabus = syllabus
    && !books.some((b) => b.name.toLowerCase() === syllabus.bookName.toLowerCase());
  return [
    h('a', { class: 'back', href: '#/subjects' }, icon('back'), 'Subjects'),
    progressHead(subject, stats.topicProgress(state.topics, (t) => t.subjectId === id),
      state.sessions.filter((x) => x.subjectId === id), () => editSubject(subject)),
    searchable({ subjectId: id }, `Search ${subject.name}`, [h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Books'),
        h('button', { type: 'button', class: 'link', onClick: addBook }, 'Add book')),
      books.length ? h('ul', { class: 'list' }, books.map((book) => progressRow(
        `#/book/${book.id}`, book, stats.topicProgress(state.topics, (t) => t.bookId === book.id),
        fmt(stats.totalMinutes(state.sessions.filter((x) => x.bookId === book.id))),
      ))) : empty('No books yet. Add a book to list its chapters and topics.'),
      offerSyllabus ? h('div', { class: 'syllabus' },
        h('button', { type: 'button', class: 'btn wide', 'data-key': 'syllabus',
          onClick: () => change(() => store.addSyllabus(id, syllabus), 'Syllabus added') }, `Add ${syllabus.bookName}`),
        h('p', { class: 'small muted' }, `${syllabus.chapters.length} chapters, ${syllabus.chapters.reduce((n, c) => n + c.topics.length, 0)} topics. Your own entries stay as they are.`)) : null),
    h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, books.length ? 'Topics without a book' : 'Topics'),
        h('button', { type: 'button', class: 'link', onClick: () => addTopics(place) }, 'Add topics')),
      loose.length ? topicList(loose) : empty(books.length
        ? 'None. Topics can also sit directly under the subject.'
        : 'No topics yet. Add topics here, or add a book first.'))]),
  ];
}

/* ================= Book ================= */

/** Chapters opened since the app started. All others stay folded. */
const openChapters = new Set();

function bookView(id) {
  const book = store.findBook(id);
  if (!book) return missing('book');
  const subject = store.findSubject(book.subjectId);
  const topics = state.topics.filter((t) => t.bookId === id);
  const place = { subjectId: book.subjectId, bookId: id, chapterId: null };
  const loose = topics.filter((t) => !t.chapterId);
  const editBook = () => namePrompt({ title: 'Edit book', label: 'Book title', value: book.name,
    save: (name) => store.saveBook(id, book.subjectId, name), message: 'Book saved',
    extras: [['Delete book', () => confirmDeleteBook(book), 'danger']] });

  const chapterRow = (chapter, number) => {
    const key = chapter?.id || `loose-${id}`;
    const list = topics.filter((t) => t.chapterId === (chapter?.id || null));
    const p = stats.topicProgress(list);
    const title = chapter?.name || 'No chapter';
    const isOpen = openChapters.has(key);
    return h('li', null,
      h('button', { type: 'button', class: 'row chapter', 'data-key': `chapter-${key}`, 'aria-expanded': String(isOpen),
        onClick: () => { if (isOpen) openChapters.delete(key); else openChapters.add(key); render(); } },
      h('span', { class: 'number' }, number ? `${number}.` : ''),
      h('span', { class: 'title' }, title),
      h('span', { class: 'small muted' }, p.total ? `${p.completed} of ${p.total}` : 'Empty'),
      icon(isOpen ? 'up' : 'down')),
      isOpen ? h('div', { class: 'chapter-body' },
        p.total ? topicList(list) : h('p', { class: 'small muted' }, 'No topics in this chapter yet.'),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn', 'aria-label': `Add topics to ${title}`,
            onClick: () => addTopics({ ...place, chapterId: chapter?.id || null }) }, 'Add topics'),
          chapter ? h('button', { type: 'button', class: 'btn', 'aria-label': `Edit chapter ${title}`,
            onClick: () => editChapter(book, chapter) }, 'Edit chapter') : null)) : null);
  };

  return [
    h('a', { class: 'back', href: `#/subject/${book.subjectId}` }, icon('back'), subject?.name || 'Subject'),
    progressHead(book, stats.topicProgress(topics), state.sessions.filter((x) => x.bookId === id), editBook),
    searchable({ bookId: id }, 'Search topics and chapters', [
      !book.chapters.length && !topics.length
        ? h('div', { class: 'section' }, empty('This book is empty. Add its chapters, or add topics directly.')) : null,
      book.chapters.length
        ? h('ul', { class: 'list chapters' }, book.chapters.map((c, i) => chapterRow(c, i + 1)), loose.length ? chapterRow(null) : null)
        : loose.length ? h('div', { class: 'chapters' }, topicList(loose)) : null,
      h('div', { class: 'btn-row section' },
        h('button', { type: 'button', class: 'btn', onClick: () => addChapters(id) }, 'Add chapters'),
        h('button', { type: 'button', class: 'btn', onClick: () => { openChapters.add(`loose-${id}`); addTopics(place); } }, 'Add topics')),
    ]),
  ];
}

function confirmDeleteBook(book) {
  const topics = state.topics.filter((t) => t.bookId === book.id && !t.parentId).length;
  openDialog({
    title: `Delete ${book.name}?`,
    body: h('p', null, `This deletes ${plural(book.chapters.length, 'chapter')} and ${plural(topics, 'topic')}. Study hours stay under the subject.`),
    submitLabel: 'Delete book',
    danger: true,
    submit: async () => {
      const ok = await change(() => store.deleteBook(book.id), 'Book deleted');
      if (ok) location.replace(`#/subject/${book.subjectId}`);
      return ok;
    },
  });
}

function addChapters(bookId) {
  linesPrompt({ title: 'Add chapters', label: 'Chapter names', hint: 'One chapter or section per line.',
    submitLabel: 'Add chapters', save: (text) => store.addChapters(bookId, text), message: 'Chapters added' });
}

function editChapter(book, chapter) {
  const topics = state.topics.filter((t) => t.chapterId === chapter.id && !t.parentId).length;
  namePrompt({
    title: 'Edit chapter', label: 'Chapter name', value: chapter.name,
    save: (name) => store.renameChapter(book.id, chapter.id, name), message: 'Chapter saved',
    extras: [['Delete chapter', () => change(() => store.deleteChapter(book.id, chapter.id),
      topics ? `Chapter deleted. ${plural(topics, 'topic')} kept.` : 'Chapter deleted'), 'danger']],
  });
}

/* ================= Topics ================= */

function addTopics(place) {
  linesPrompt({ title: 'Add topics', label: 'Topic names',
    hint: 'One topic per line. Start a line with - to make it a subtopic of the topic above.',
    submitLabel: 'Add topics', save: (text) => store.addTopics(place, text), message: 'Topics added' });
}

const STATUS_LABEL = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' };
const statusIcon = (status) => s('svg', {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2,
  'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
}, status === 'completed' ? s('path', { d: 'M5 12.5l4.5 4.5L19 7.5' })
  : [s('circle', { cx: 12, cy: 12, r: 8 }),
    status === 'in_progress' ? s('path', { d: 'M12 4a8 8 0 0 1 0 16Z', fill: 'currentColor' }) : null]);

function markStatus(topic, status) {
  if (topic.status === status) return;
  change(() => store.setStatus(topic.id, status, today()), ({ count }) => {
    const more = count > 1 ? `, with ${plural(count - 1, 'linked item')}` : '';
    const floor = gameOn() && !topic.parentId && status === 'completed' ? floorOfTopic(store.findTopic(topic.id)) : null;
    const blow = floor && floor.left ? `. ${guardianName(floor.face)} staggers, ${floor.left} to go` : '';
    return `${STATUS_LABEL[status]}${more}${blow}.`;
  });
}

function topicList(topics) {
  const row = (topic, isSub) => {
    const subs = isSub ? null : stats.subtopicProgress(topics, topic.id);
    const facts = [
      subs?.total ? `${subs.completed} of ${plural(subs.total, 'subtopic')}` : null,
      topic.completedDate ? `Completed ${dateLabel(topic.completedDate, { weekday: false })}` : null,
    ].filter(Boolean).join('. ');
    return h('li', { class: isSub ? 'sub-item' : null },
      h('div', { class: isSub ? 'topic sub' : 'topic' },
        h('button', { type: 'button', class: 'topic-name', 'data-key': `topic-${topic.id}`, onClick: () => editTopic(topic) },
          h('b', null, topic.name), facts ? h('span', { class: 'small muted' }, facts) : null),
        h('div', { class: 'status', role: 'group', 'aria-label': `Status of ${topic.name}` },
          store.STATUSES.map((status) => h('button', {
            type: 'button', class: `s-${status}`, 'aria-pressed': String(topic.status === status),
            'aria-label': STATUS_LABEL[status], title: STATUS_LABEL[status], 'data-key': `${status}-${topic.id}`,
            onClick: () => markStatus(topic, status),
          }, statusIcon(status))))));
  };
  return h('ul', { class: 'list' }, topics.filter((t) => !t.parentId).flatMap((t) => [
    row(t, false), ...topics.filter((c) => c.parentId === t.id).map((c) => row(c, true)),
  ]));
}

function editTopic(topic) {
  const isSub = Boolean(topic.parentId);
  const noun = isSub ? 'subtopic' : 'topic';
  const name = h('input', { type: 'text', value: topic.name, maxlength: 200, autocomplete: 'off' });
  const nameField = field('Name', name);
  const completed = h('input', { type: 'date', value: topic.completedDate || today(), max: today() });
  const completedField = field('Completed date', completed);
  const status = select(store.STATUSES.map((x) => [x, STATUS_LABEL[x]]), topic.status, {
    onChange: () => { completedField.hidden = status.value !== 'completed'; },
  });
  completedField.hidden = topic.status !== 'completed';

  const books = state.books.filter((b) => b.subjectId === topic.subjectId);
  const place = h('div');
  let book = null;
  let chapter = null;
  const drawChapter = (value) => {
    const chapters = store.findBook(book?.value)?.chapters || [];
    chapter = chapters.length ? select([['', 'No chapter'], ...chapters.map((c) => [c.id, c.name])], value || '') : null;
    place.replaceChildren(...[book ? field('Book', book) : null, chapter ? field('Chapter', chapter) : null].filter(Boolean));
  };
  if (!isSub && books.length) {
    book = select([['', 'No book'], ...books.map((b) => [b.id, b.name])], topic.bookId || '', { onChange: () => drawChapter('') });
    drawChapter(topic.chapterId);
  }

  const subs = state.topics.filter((t) => t.parentId === topic.id).length;
  const remove = () => {
    const run = () => change(() => store.deleteTopic(topic.id, today()), isSub ? 'Subtopic deleted' : 'Topic deleted');
    if (!subs) { run(); return; }
    openDialog({
      title: `Delete ${topic.name}?`,
      body: h('p', null, `This also deletes ${plural(subs, 'subtopic')}. Study hours are kept.`),
      submitLabel: 'Delete topic', danger: true, submit: run,
    });
  };

  openDialog({
    title: `Edit ${noun}`,
    body: [nameField, field('Status', status), completedField, place],
    submitLabel: 'Save',
    extras: [
      ...(isSub ? [] : [['Add subtopics', () => linesPrompt({ title: `Add subtopics to ${topic.name}`, label: 'Subtopic names',
        hint: 'One subtopic per line.', submitLabel: 'Add subtopics',
        save: (text) => store.addSubtopics(topic.id, text, today()), message: 'Subtopics added' })]]),
      [`Delete ${noun}`, remove, 'danger'],
    ],
    submit: async () => {
      let undo;
      try {
        undo = await store.saveTopic(topic.id, {
          name: name.value, status: status.value, completedDate: completed.value,
          bookId: book?.value || null, chapterId: chapter?.value || null,
        }, today());
      } catch (error) {
        const onName = !store.cleanName(name.value);
        nameField.showError(onName ? error.message : '');
        completedField.showError(onName ? '' : error.message);
        return false;
      }
      return change(async () => undo, 'Topic saved');
    },
  });
}

/* ================= Progress ================= */

/** Subject switch shared by Progress and the Tower. The choice is remembered on the phone. */
function subjectChooser(id) {
  const pick = async (next) => { await remember('progressSubject', next); render(); };
  if (state.subjects.length === 1) return h('h2', null, state.subjects[0].name);
  return state.subjects.length <= 3
    ? h('div', { class: 'segmented', role: 'group', 'aria-label': 'Subject' }, state.subjects.map((x) => h('button', {
      type: 'button', 'aria-pressed': String(x.id === id), 'data-key': `progress-${x.id}`, onClick: () => pick(x.id) }, x.name)))
    : field('Subject', select(state.subjects.map((x) => [x.id, x.name]), id, { 'data-key': 'progress-subject', onChange: (e) => pick(e.target.value) }));
}

/** One subject at a time. */
function progressView() {
  const head = h('header', { class: 'head' }, h('h1', null, 'Progress'));
  if (!state.subjects.length) {
    return [head, empty('No subjects yet. Add one to track it.', h('button', { type: 'button', class: 'btn primary', onClick: addSubject }, 'Add subject'))];
  }
  const day = today();
  const subject = store.findSubject(state.meta.progressSubject) || state.subjects[0];
  const id = subject.id;
  const chooser = subjectChooser(id);

  const books = state.books.filter((b) => b.subjectId === id);
  const own = state.topics.filter((t) => t.subjectId === id);
  const p = stats.subjectProgress(state.topics, id, day);
  const sessions = state.sessions.filter((x) => x.subjectId === id);
  if (!p.total) {
    const syllabus = syllabusFor(subject);
    const offer = syllabus && !books.some((b) => b.name.toLowerCase() === syllabus.bookName.toLowerCase());
    return [head, chooser, h('div', { class: 'section' }, empty(`No topics in ${subject.name} yet. Progress is counted in topics.`, offer
      ? h('button', { type: 'button', class: 'btn primary', 'data-key': 'syllabus', onClick: () => change(() => store.addSyllabus(id, syllabus), 'Syllabus added') }, `Add ${syllabus.bookName}`)
      : h('a', { class: 'btn primary', href: `#/subject/${id}` }, 'Add topics')))];
  }

  const target = subject.targetDate || null;
  const plan = stats.targetPlan(p.left, target, day);
  const finish = stats.forecast(p.left, p.last30, day);
  const lastDay = [...stats.minutesByDay(sessions).keys()].sort().pop();
  const ago = lastDay ? stats.daysBetween(lastDay, day) : null;
  const figure = (term, value, cls) => h('div', { class: cls || null }, h('dt', null, term), h('dd', null, value));

  const parts = own.filter((t) => !t.parentId);
  const stack = h('div', { class: 'stack', role: 'img', 'aria-label': `${p.completed} completed, ${p.inProgress} in progress, ${p.notStarted} not started` },
    [['done', p.completed], ['doing', p.inProgress]].map(([cls, n]) => {
      const bit = h('i', { class: cls });
      bit.style.width = `${(n / p.total) * 100}%`;
      return bit;
    }));

  const weeks = stats.weeklyCompleted(state.topics, id, day);
  const most = Math.max(1, ...weeks.map((w) => w.count));

  const row = (name, href, list, open) => {
    const x = stats.topicProgress(list);
    return x.total ? h('li', null, h('a', { class: 'row', href, onClick: open }, h('div', { class: 'top' }, h('span', null, name), h('span', null, `${x.completed} of ${x.total}`)),
      progressBar(x.percent, `${name}, topics completed`, true))) : null;
  };
  const chapterRows = books.flatMap((book) => {
    const inBook = own.filter((t) => t.bookId === book.id);
    const link = `#/book/${book.id}`;
    return [
      ...book.chapters.map((c, i) => row(`${i + 1}. ${c.name}`, link, inBook.filter((t) => t.chapterId === c.id), () => openChapters.add(c.id))),
      row(book.chapters.length ? `${book.name}, no chapter` : book.name, link, inBook.filter((t) => !t.chapterId), () => openChapters.add(`loose-${book.id}`)),
    ];
  });
  const next = [...parts.filter((t) => t.status === 'in_progress'), ...parts.filter((t) => t.status === 'not_started')].slice(0, 3);
  const family = next.flatMap((t) => [t, ...own.filter((c) => c.parentId === t.id)]);

  return [
    head,
    chooser,
    h('section', { class: 'section', 'aria-label': `${subject.name} progress` },
      h('p', { class: 'percent' }, h('strong', null, `${p.percent}%`), ` ${p.completed} of ${plural(p.total, 'topic')}`),
      stack,
      h('p', { class: 'small key' }, h('span', { class: 'done' }, `${p.completed} completed`), h('span', { class: 'doing' }, `${p.inProgress} in progress`), h('span', null, `${p.notStarted} not started`))),
    h('dl', { class: 'figures plain' },
      figure('Completed, last 7 days', String(p.last7)), figure('Completed, last 30 days', String(p.last30)),
      figure('Hours, last 7 days', fmt(stats.totalMinutes(sessions, stats.resolveRange('7', day)))), figure('Hours, all time', fmt(stats.totalMinutes(sessions))),
      figure('Last studied', ago === null ? 'Never' : ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`),
      figure('Finish at 30-day pace', !p.left ? 'Finished' : finish ? dateLabel(finish, { weekday: false }) : 'Too early to tell')),
    h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Target'),
        h('button', { type: 'button', class: 'link', 'data-key': 'target', onClick: () => editTarget(subject) }, target ? 'Change date' : 'Set date')),
      !target ? h('p', { class: 'muted' }, 'Set a finish date to see how many topics a week it needs.')
        : !p.left ? h('p', null, 'All topics completed.')
          : plan.days <= 0 ? h('p', null, `The target date has passed with ${plural(p.left, 'topic')} left. Set a new date.`)
            : [h('p', null, h('strong', null, `${plural(plan.perWeek, 'topic')} a week`), ` to finish by ${dateLabel(target)}.`),
              h('p', { class: 'muted' }, `${plural(plan.days, 'day')} and ${plural(p.left, 'topic')} left. You completed ${p.last7} in the last 7 days.`)]),
    h('section', { class: 'section' }, h('h2', null, 'Next topics'),
      family.length ? h('div', { class: 'next' }, topicList(family)) : h('p', { class: 'muted' }, 'Nothing left. All topics are completed.')),
    h('section', { class: 'section' }, h('h2', null, 'Topics completed each week'),
      h('ul', { class: 'weeks' }, weeks.map((w, i) => {
        const bar = h('i');
        bar.style.width = `${(w.count / most) * 100}%`;
        return h('li', null, h('span', null, i === weeks.length - 1 ? 'This week' : dateLabel(w.date, { weekday: false })), h('span', { class: 'track' }, bar), h('b', null, String(w.count)));
      }))),
    h('section', { class: 'section' }, h('h2', null, 'Chapters'),
      h('ul', { class: 'list' }, chapterRows, row('Topics without a book', `#/subject/${id}`, own.filter((t) => !t.bookId)))),
  ];
}

function editTarget(subject) {
  const input = h('input', { type: 'date', value: subject.targetDate || '', min: stats.addDays(today(), 1) });
  const wrap = field('Finish date', input, 'Clear the box to remove the target.');
  openDialog({
    title: `${subject.name} target`,
    body: [wrap],
    submitLabel: 'Save date',
    submit: async () => {
      let undo;
      try {
        if (input.validity.badInput) throw new Error('Enter a valid date.');
        undo = await store.saveTarget(subject.id, input.value, today());
      } catch (error) {
        wrap.showError(error.message);
        return false;
      }
      return change(async () => undo, input.value ? 'Target saved' : 'Target removed');
    },
  });
}

/* ================= Statistics ================= */

const view = { preset: '7', from: '', to: '', unit: 'day' };
const MAX_DAYS_SHOWN = 366;

function niceStep(maxHours) {
  return [0.25, 0.5, 1, 2, 3, 4, 6, 12, 24, 48, 96].find((step) => maxHours / step <= 4) || Math.ceil(maxHours / 4);
}

function barChart(series, unit) {
  const label = (d) => (unit === 'week' ? `Week of ${dateLabel(d.date, { weekday: false })}` : dateLabel(d.date));
  const maxHours = Math.max(...series.map((d) => d.minutes)) / 60;
  const step = niceStep(maxHours || 1);
  const top = Math.max(step, Math.ceil(maxHours / step - 1e-9) * step);
  const plotH = 150;
  const padTop = 10;
  const axisW = 42;
  const available = Math.max(200, Math.min(640, document.documentElement.clientWidth) - 32 - 26 - axisW);
  const slot = Math.max(available / series.length, series.length > 31 ? 12 : 8);
  const width = slot * series.length;
  const bar = Math.min(28, Math.max(3, slot - (slot > 14 ? 6 : 2)));
  const y = (hours) => padTop + plotH - (hours / top) * plotH;
  const readout = h('p', { class: 'readout', 'aria-live': 'polite' }, 'Tap a bar to see its value');

  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const every = Math.ceil(58 / slot);
  const groups = series.map((d, i) => {
    const x = i * slot;
    const height = d.minutes ? Math.max(2, padTop + plotH - y(d.minutes / 60)) : 0;
    const left = x + (slot - bar) / 2;
    const r = Math.min(4, bar / 2, height);
    const base = padTop + plotH;
    return s('g', null,
      s('rect', { class: 'hit', x, y: 0, width: slot, height: base }),
      height ? s('path', { class: 'mark',
        d: `M${left} ${base}V${base - height + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${base}Z` }) : null);
  });
  const last = series.length - 1;
  const names = series.map((d, i) => {
    if ((last - i) % every !== 0) return null;
    const short = series.length <= 7 && unit === 'day'
      ? dateLabel(d.date).split(/[ ,]/)[0] : dateLabel(d.date, { weekday: false }).replace(/ \d{4}$/, '');
    const center = i * slot + slot / 2;
    const anchor = center < 18 ? 'start' : center > width - 18 ? 'end' : 'middle';
    return s('text', { x: anchor === 'start' ? i * slot : anchor === 'end' ? width : center, y: padTop + plotH + 18, 'text-anchor': anchor }, short);
  });

  let picked = -1;
  const choose = (i) => {
    if (i < 0 || i >= series.length) return;
    groups[picked]?.classList.remove('picked');
    picked = i;
    groups[i].classList.add('picked');
    readout.textContent = `${label(series[i])}: ${fmt(series[i].minutes)}`;
  };
  const height = padTop + plotH + 26;
  const plot = s('svg', {
    width, height, viewBox: `0 0 ${width} ${height}`, tabindex: 0, role: 'img',
    'aria-label': `Study hours per ${unit}, ${series.length} ${unit}s. Use the arrow keys, or open the table below.`,
    onPointerdown: (e) => pickAt(e),
    onPointermove: (e) => { if (e.pointerType === 'mouse') pickAt(e); },
    onKeydown: (e) => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!move) return;
      e.preventDefault();
      choose(picked < 0 ? last : picked + move);
    },
  }, ticks.map((v) => s('line', { class: 'grid', x1: 0, x2: width, y1: y(v), y2: y(v) })), groups, names);
  function pickAt(event) {
    choose(Math.floor((event.clientX - plot.getBoundingClientRect().left) / slot));
  }

  const scroll = h('div', { class: 'scroll' }, plot);
  requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
  return h('div', { class: 'chart' },
    readout,
    h('div', { class: 'plot' },
      s('svg', { width: axisW, height, 'aria-hidden': 'true' }, ticks.map((v) =>
        s('text', { x: axisW - 6, y: y(v) + 4, 'text-anchor': 'end' }, `${Number(v.toFixed(2))}h`))),
      scroll),
    h('details', null, h('summary', null, 'Show as table'),
      h('table', null,
        h('thead', null, h('tr', null, h('th', null, unit === 'week' ? 'Week' : 'Day'), h('th', null, 'Time'))),
        h('tbody', null, [...series].reverse().map((d) =>
          h('tr', null, h('td', null, label(d)), h('td', null, fmt(d.minutes))))))));
}

function statsView() {
  const day = today();
  if (!view.from) { view.from = stats.addDays(day, -29); view.to = day; }
  const segmented = (options, value, onPick, label) => h('div', { class: 'segmented', role: 'group', 'aria-label': label },
    options.map(([v, text]) => h('button', { type: 'button', 'aria-pressed': String(v === value),
      'data-key': `seg-${v}`, onClick: () => { onPick(v); render(); } }, text)));

  const parts = [
    h('header', { class: 'head' }, h('h1', null, 'Statistics')),
    segmented([['7', '7 days'], ['30', '30 days'], ['all', 'All time'], ['custom', 'Custom']], view.preset,
      (v) => { view.preset = v; }, 'Date range'),
  ];

  if (view.preset === 'custom') {
    const from = h('input', { type: 'date', value: view.from, max: day, 'data-key': 'from' });
    const to = h('input', { type: 'date', value: view.to, max: day, 'data-key': 'to' });
    const apply = () => { view.from = from.value; view.to = to.value; render(); };
    from.addEventListener('change', apply);
    to.addEventListener('change', apply);
    const toField = field('To', to);
    const fromField = field('From', from);
    parts.push(h('div', { class: 'pair section' }, fromField, toField));
    let problem = '';
    if (!stats.isDateKey(view.from) || !stats.isDateKey(view.to)) problem = 'Enter both dates.';
    else if (view.from > view.to) problem = 'The start date must be on or before the end date.';
    else if (view.to > day) problem = 'The end date is in the future.';
    if (problem) {
      parts.push(h('p', { class: 'field' }, h('span', { class: 'error', role: 'alert' }, problem)));
      return parts;
    }
  }

  const range = stats.resolveRange(view.preset, day, state.sessions, { from: view.from, to: view.to });
  const total = stats.totalMinutes(state.sessions, range);
  const average = stats.averagePerStudyDay(state.sessions, range);
  const streak = stats.streaks(state.sessions, day);
  const figure = (term, value, cls) => h('div', { class: cls || null }, h('dt', null, term), h('dd', null, value));

  parts.push(h('dl', { class: 'figures' },
    figure(range.from === range.to ? dateLabel(range.from)
      : `${dateLabel(range.from, { weekday: false })} to ${dateLabel(range.to, { weekday: false })}`, fmt(total), 'lead'),
    figure('Study days', String(average.studyDays)),
    figure('Average per study day', fmt(average.minutes)),
    figure('Current streak', plural(streak.current, 'day')),
    figure('Longest streak', plural(streak.longest, 'day'))));

  if (!state.sessions.length) {
    parts.push(h('section', { class: 'section' }, empty('No study time yet. Charts appear after your first session.',
      h('a', { class: 'btn primary', href: '#/today' }, 'Log a session'))));
  } else {
    let series;
    let note = null;
    if (view.unit === 'week') series = stats.weeklySeries(state.sessions, range);
    else {
      const span = stats.daysBetween(range.from, range.to) + 1;
      const from = span > MAX_DAYS_SHOWN ? stats.addDays(range.to, 1 - MAX_DAYS_SHOWN) : range.from;
      if (from !== range.from) note = `The daily chart shows the last ${MAX_DAYS_SHOWN} days. Weekly shows the full range.`;
      series = stats.dailySeries(state.sessions, { from, to: range.to });
    }
    parts.push(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Study hours')),
      segmented([['day', 'Daily'], ['week', 'Weekly']], view.unit, (v) => { view.unit = v; }, 'Chart interval'),
      barChart(series, view.unit),
      note ? h('p', { class: 'small muted' }, note) : null));
  }

  const hours = stats.hoursBreakdown(state.sessions, state.subjects, state.books, range);
  const share = (minutes) => (total ? (minutes / total) * 100 : 0);
  const line = (name, value, percent, label, thin) => [
    h('div', { class: 'line' }, h('span', null, name), h('span', null, value)), progressBar(percent, label, thin)];
  parts.push(h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, 'Hours by subject and book')),
    hours.length ? h('ul', { class: 'list tree' }, hours.map((row) => {
      const name = row.subject?.name || 'Deleted subject';
      return h('li', null, line(h('strong', null, name), fmt(row.minutes), share(row.minutes), `${name}, share of study time`),
        row.books.length ? h('ul', null, row.books.map((b) => h('li', { class: 'small' },
          line(b.book?.name || 'No book', fmt(b.minutes), share(b.minutes), `${b.book?.name || 'No book'}, share of study time`, true)))) : null);
    })) : empty('No subjects yet.', h('a', { class: 'btn primary', href: '#/subjects' }, 'Open Subjects'))));

  const done = stats.completionBreakdown(state.topics, state.subjects, state.books);
  const doneText = (p) => (p.total ? `${p.completed} of ${p.total}, ${p.percent}%` : 'No topics');
  if (done.length) {
    parts.push(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Topics completed')),
      h('p', { class: 'small muted' }, 'Current status. The date range does not apply here.'),
      h('ul', { class: 'list tree' }, done.map((row) => h('li', null,
        line(h('strong', null, row.subject.name), doneText(row), row.percent, `${row.subject.name}, topics completed`),
        row.books.length ? h('ul', null, row.books.map((b) => h('li', { class: 'small' },
          line(b.book?.name || 'No book', doneText(b), b.percent, `${b.book?.name || 'No book'}, topics completed`, true)))) : null)))));
  }
  return parts;
}

/* ================= Data ================= */

let storageProtected = null;
let installPrompt = null;

async function exportData() {
  const now = new Date();
  const text = JSON.stringify(store.buildBackup(state, now), null, 2);
  const file = new File([text], `study-tracker-${stats.toDateKey(now)}.json`, { type: 'application/json' });
  // The iPhone share sheet can save to Files. Other browsers download the file.
  if (isIos && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name === 'AbortError') toast('Export cancelled. No backup was made.');
      else toast(`Export failed. ${error.message}`);
      return;
    }
  } else {
    const url = URL.createObjectURL(file);
    const link = h('a', { href: url, download: file.name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  await remember('lastExportAt', now.toISOString());
  toast('Backup exported');
  render();
}

function importData(input) {
  const [file] = input.files;
  input.value = '';
  if (!file) return;
  file.text().then((text) => {
    const backup = store.parseBackup(text);
    const { data } = backup;
    const count = (d) => [plural(d.subjects.length, 'subject'), plural(d.books.length, 'book'),
      plural(d.topics.length, 'topic or subtopic', 'topics and subtopics'), plural(d.sessions.length, 'session')].join(', ');
    openDialog({
      title: 'Replace all data?',
      body: [
        h('p', null, h('strong', null, 'In the file: '), `${count(data)}.`,
          backup.exportedAt ? ` Exported ${dateLabel(stats.toDateKey(new Date(backup.exportedAt)), { year: true })}.` : ''),
        h('p', null, h('strong', null, 'On this phone now: '), `${count(state)}. This will be replaced.`),
      ],
      submitLabel: 'Replace data',
      danger: true,
      submit: () => change(() => store.restoreBackup(backup), 'Data imported', undefined, { celebrate: false }),
    });
  }).catch((error) => {
    openDialog({ title: 'Import failed', body: h('p', { role: 'alert' }, error.message), submitLabel: 'Close', submit: () => true });
  });
}

function dataView() {
  const last = state.meta.lastExportAt;
  const picker = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onChange: (e) => importData(e.target) });
  const canInstall = Boolean(installPrompt) && !isInstalled();
  return [
    h('header', { class: 'head' }, h('h1', null, 'Data')),
    backupNotice(false),
    h('p', null, 'Everything is stored on this phone only. A backup file is your only copy if the phone or app is lost.'),
    h('dl', { class: 'figures' }, h('div', { class: 'lead' },
      h('dt', null, 'Last export'),
      h('dd', { id: 'last-export' }, last ? dateLabel(stats.toDateKey(new Date(last)), { year: true, weekday: false }) : 'Never'))),
    h('div', { class: 'btn-row section' },
      h('button', { type: 'button', class: 'btn primary', 'data-key': 'export', onClick: exportData }, 'Export data'),
      h('button', { type: 'button', class: 'btn', 'data-key': 'import', onClick: () => picker.click() }, 'Import data'),
      picker),
    h('p', { class: 'small muted' }, 'Import replaces everything in the app with the file.'),
    canInstall ? h('section', { class: 'section' }, h('h2', null, 'Install'),
      h('p', { class: 'field' }, 'Add the app to your home screen.'),
      h('button', { type: 'button', class: 'btn', onClick: async () => {
        const prompt = installPrompt;
        installPrompt = null;
        await prompt.prompt();
        render();
      } }, 'Install app')) : null,
    installNotice() ? h('div', { class: 'section' }, installNotice()) : null,
    h('section', { class: 'section' }, h('h2', null, 'Game mode'),
      h('p', { class: 'muted' }, 'Levels, daily quests and the Tower. Turning it off hides them and changes no records.'),
      h('div', { class: 'segmented mode', role: 'group', 'aria-label': 'Game mode' }, [[false, 'On'], [true, 'Off']].map(([off, text]) => h('button', {
        type: 'button', 'aria-pressed': String(gameOn() !== off), 'data-key': `game-${text}`, onClick: async () => { await remember('gameOff', off); hideTaunt(); render(); } }, text))),
      gameOn() ? [h('h3', { class: 'section' }, 'Taunts'),
        h('p', { class: 'muted' }, 'Popups while the app is open. Relentless: about one a minute, and one every ten minutes while the timer runs.'),
        h('div', { class: 'segmented mode wide', role: 'group', 'aria-label': 'Taunts' }, [['relentless', 'Relentless'], ['calm', 'Now and then'], ['off', 'Off']].map(([mode, text]) => h('button', {
          type: 'button', 'aria-pressed': String(tauntMode() === mode), 'data-key': `taunt-${mode}`, onClick: async () => { await remember('tauntMode', mode); if (mode === 'off') hideTaunt(); else popTaunt('idle'); render(); } }, text)))] : null),
    h('section', { class: 'section' }, h('h2', null, 'Storage'),
      h('p', { class: 'muted' }, storageProtected === null ? 'This browser does not report storage protection.'
        : storageProtected ? 'Protected. The browser will not clear this data by itself when space runs low.'
          : 'Not protected. The browser may clear this data if the phone runs out of space. Install the app and export often.')),
  ];
}

/* ================= Router ================= */

const TABS = [['today', 'Today'], ['subjects', 'Subjects'], ['tower', 'Tower'], ['progress', 'Progress'], ['stats', 'Stats'], ['data', 'Data']];
const ROUTES = {
  today: ['today', todayView], sessions: ['today', sessionsView],
  subjects: ['subjects', subjectsView], subject: ['subjects', subjectView], book: ['subjects', bookView],
  hero: ['today', heroView], tower: ['tower', towerView], progress: ['progress', progressView], stats: ['stats', statsView], data: ['data', dataView],
};

let shownRoute = null;
let shownDay = null;

function render() {
  const [, name = 'today', id = ''] = location.hash.split('/');
  const [tab, screen] = ROUTES[name] || ROUTES.today;
  const main = document.getElementById('view');
  const focusKey = main.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  shownDay = today();
  document.documentElement.classList.toggle('game', gameOn());
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.dataset.plain ||= m.content; m.content = gameOn() ? '#0b1614' : m.dataset.plain; });
  main.replaceChildren(...[screen(id)].flat(Infinity).filter(Boolean));

  document.getElementById('tabs').replaceChildren(...TABS.filter(([key]) => key !== 'tower' || gameOn()).map(([key, label]) =>
    h('a', { href: `#/${key}`, 'aria-current': key === tab ? 'page' : null }, icon(key), label)));

  if (shownRoute !== location.hash) {
    if (shownRoute !== null) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
    shownRoute = location.hash;
  } else if (focusKey) {
    main.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }
}

/** Every second: move the clock, and redraw when the day changes. */
let litTicks = -1;
function tick() {
  tauntTick();
  if (shownDay && shownDay !== today()) { render(); return; }
  const output = document.getElementById('elapsed');
  if (!output || !state.meta.timer) return;
  output.textContent = clockText(elapsedMs());
  const voice = document.getElementById('narrator');
  if (voice && voice.textContent !== narration()) voice.textContent = narration();
  const lit = Math.floor(elapsedMs() / 60000) % 60;
  if (lit !== litTicks) {
    litTicks = lit;
    document.querySelectorAll('.face .tick').forEach((t, i) => t.classList.toggle('on', i < lit));
  }
}

/* ================= Offline support ================= */

async function registerWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  let reloading = false;
  const offer = (worker) => toast('A new version is ready.', [['Reload', () => {
    reloading = true;
    worker.postMessage('activate-update');
  }]], { sticky: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
      });
    });
  } catch (error) {
    console.warn('Offline support is off:', error);
  }
}

/* ================= Start ================= */

async function start() {
  try {
    await store.load();
  } catch (error) {
    console.warn(error);
    document.getElementById('view').replaceChildren(h('header', { class: 'head' }, h('h1', null, 'Storage is not available')),
      empty(`${error.message} Leave private browsing, or free some space, then try again.`,
        h('button', { type: 'button', class: 'btn primary', onClick: () => location.reload() }, 'Try again')));
    return;
  }
  render();
  window.addEventListener('hashchange', () => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    render();
  });
  window.addEventListener('resize', () => { if (location.hash === '#/stats' && !document.querySelector('dialog[open]')) onWidthChange(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (Date.now() - lastTaunt > 60000) popTaunt(state.meta.timer ? 'running' : 'open');
    tick();
  });
  popTaunt(state.meta.timer ? 'running' : 'open');
  setInterval(tick, 1000);
  registerWorker();
  try {
    if (navigator.storage?.persisted) {
      storageProtected = (await navigator.storage.persisted()) || (await navigator.storage.persist());
      if (location.hash === '#/data') render();
    }
  } catch (error) {
    console.warn('Storage protection could not be checked:', error);
  }
}

let lastWidth = window.innerWidth;
/** Redraw the chart on rotation. Height-only changes (keyboard, toolbar) are ignored. */
function onWidthChange() {
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  render();
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  if (location.hash === '#/data') render();
});
window.addEventListener('appinstalled', () => { installPrompt = null; if (location.hash === '#/data') render(); });

start();
