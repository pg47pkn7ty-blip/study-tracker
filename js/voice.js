// voice.js: the narrator and the guardians. Text only, all written for this app. Edit freely.
// The joke is on procrastination, exams and the tower. Late at night it always votes for sleep.

export const LINES = {
  morning: ['Morning. The tower had hoped you overslept.', 'A new day. The syllabus has not become shorter overnight. We checked.', 'Rise, hero. Or at least sit up near a book.',
    'The guardians are having tea. This is what we call an opening.', 'Fate knocks. Fate would also settle for fifteen minutes.'],
  afternoon: ['Half the day is gone. The tower says thank you.', 'Post-lunch and pre-regret. The perfect window.', 'The timer reads zero. Bold. Minimalist. Concerning.',
    'Somewhere a guardian is telling your story as a bedtime comedy.', 'The book is right there. It has been right there since morning.'],
  evening: ['Evening falls. Dramatically, unlike your page count.', 'Duty is done. Now the other duty, the one nobody claps for.', 'The torches are lit. The chair is empty. The irony is free.',
    'One quarter of an hour. Empires were not built in it, but streaks were.', 'Tonight the tower expects nothing. Ruin its evening.'],
  night: ['It is late. Even the guardians have gone to bed. Consider it.', 'No legend was ever born of three hours of sleep. Go.', 'The tower will still be here tomorrow. It has nowhere else to be.'],
  running: ['The clock runs. The guardians have stopped laughing.', 'Look at that. Studying. In this economy.', 'Do not touch the phone. Yes, you are holding it. Put it down.',
    'Page by page, the tower grows uncomfortable.', 'A hush falls over floor three. They can hear you reading.', 'Keep going. This is the montage part.',
    'Every minute here is a minute they cannot use against you in the viva.', 'Somewhere a consultant feels a chill and does not know why.'],
  started: ['Fifteen minutes. The streak lives. The critics are stunned.', 'You have begun. Statistically, the worst part is over.', 'First blood. It was a paper cut, but it counts.'],
  strong: ['An hour or more. Who are you, and what did you do with yourself?', 'The tower has requested a rest day. Denied.', 'Quests cleared. The guardians have formed a committee.',
    'Outstanding. Suspiciously outstanding.'],
  back: ['You return. The dust had started paying rent.', 'Ah, the prodigal surgeon. The books kept your place. Barely.', 'A gap in the chronicle. Historians will call it a dramatic pause.'],
  first: ['Every legend begins at zero. Yours is extremely at zero.', 'The tower stands before you. It did not get up.'],
  levelUp: ['The heavens open. It is mostly rain, but still.', 'Trumpets. A small choir. Someone coughs.', 'Power surges through you. Or it is the canteen coffee.',
    'The ground trembles. Maintenance has been informed.', 'You are now slightly harder to humiliate on rounds.'],
};

/** One entry per guardian name in guardians.js, same order: [entrance, last words] */
export const TAUNTS = [
  ['I have guarded this floor for centuries. You could not guard a tea break.', 'Impossible. You actually read the chapter.'],
  ['I eat unread notes. You have kept me very well fed.', 'So... hungry... you revised everything...'],
  ['Sit, child. Tell me again how you will start on Monday.', 'It was not even Monday. How dare you.'],
  ['I am slow, old and still ahead of your schedule.', 'Overtaken. By you. The shame will outlive me.'],
  ['Nine stitches hold me together. What holds your plan together?', 'Ten. It was always going to take ten.'],
  ['Speak up. I cannot hear you over the sound of unopened books.', 'I... have... no comeback.'],
  ['I swallowed the light. You were using it to scroll anyway.', 'Too bright. Turn the learning off.'],
  ['Discipline, is it? Mine rusted. Yours was never delivered.', 'Polished. By a resident. Unthinkable.'],
  ['I hold a warrant for all the topics you said you would do later.', 'Case dismissed. I dislike this precedent.'],
  ['One bite and you will forget the classification. You had not learnt it? Easier still.', 'You recited it. With subtypes. Monster.'],
  ['Many came to this floor. Most were looking for the canteen.', 'You were not looking for the canteen, were you.'],
  ['I burn at the thought of you finishing. It has been a very cool year.', 'Extinguished by a man with a highlighter.'],
  ['Drawn to the lamp, are we? One of us studies near it.', 'The lamp was yours all along. Annoying.'],
  ['I have splinters older than your attention span.', 'You focused. For an entire chapter. I need to lie down.'],
  ['I wept for the last resident. He too had a colour-coded timetable.', 'You used the timetable. No one uses the timetable.'],
  ['I grind the unprepared. Business has been excellent.', 'Closed until further notice. Thank you, I suppose.'],
  ['I am the last shift. Nobody hands over to me and leaves smiling.', 'Handover complete. Nothing pending. I hate it.'],
];

export const RETREAT = ['A tactical retreat. Very tactical. Very retreat.', 'The guardian waves politely. This is worse than laughter.', 'You left. The door was heavy, no one blames you. Much.'];

/** Steady choice: the same seed gives the same line, so the text does not flicker. */
export const pickLine = (list, seed) => list[((Math.floor(seed) % list.length) + list.length) % list.length];

/**
 * What the narrator says on Today.
 * minutes: studied today. gap: days since the last study day before today, null if none ever.
 */
export function narrator({ hour, minutes, running, elapsedMinutes = 0, gap, seed }) {
  const late = hour >= 23 || hour < 5;
  if (running) return late ? LINES.night[1] : pickLine(LINES.running, seed + elapsedMinutes / 10);
  if (late) return pickLine(LINES.night, seed);
  if (minutes >= 60) return pickLine(LINES.strong, seed);
  if (minutes >= 15) return pickLine(LINES.started, seed);
  if (!minutes && gap === null) return pickLine(LINES.first, seed);
  if (!minutes && gap > 1) return pickLine(LINES.back, seed);
  return pickLine(hour < 12 ? LINES.morning : hour < 17 ? LINES.afternoon : LINES.evening, seed + (hour >> 1));
}
