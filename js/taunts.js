// taunts.js: the popups. Text only, all written for this app. Edit freely.
// They mock delay, over-planning and perfectionism. They never mock ability, and late at night they say sleep.
// Lines in LIVE use your own numbers: a line is skipped when a number it needs is missing or zero.

const list = (text) => text.trim().split('\n');

export const TAUNTS_BY_KIND = {
  open: list(`
Oh good, the strategist is here. Any chance of the soldier too?
You opened the app. Please hold your applause until a page is read.
Back again. The plan is flawless, I assume. It usually is. The work, less so.
A mind like yours, and it chose to check the app instead of the book.
Welcome. Your standards arrived an hour ago. They are waiting for you.
You hate being second best. Interesting way of showing it.
So. Are we studying, or are we admiring the architecture?
The perfect moment to start left without you. This one is adequate.
I see we have come to look at the graph. The graph has seen you too.
You have a system for everything except beginning.
Your ambition called. It wants to know who it is living with.
Every plan you have made is excellent. Name one that has turned a page.
Look who remembered he has an exam.
Your calendar is a masterpiece. Shame about the contents.
Welcome back to the only place where your excuses are stored by date.
You could outthink everyone in that room. Could. Lovely word.
Another opening of the app. Zero openings of the textbook. We keep count.
Ah, the perfectionist. Too good to do it badly, too busy to do it well.
Enter. Wipe your feet. Leave the other four projects outside.
I had money on you not coming. I dislike losing. Make it worth it.
You came for motivation. How sweet. Take discipline, it lasts longer.
Somewhere a less gifted person is on their second revision.
Talent has entered. Has it brought anything with it this time?
Good. You are here. The bar was on the floor and you cleared it.
Do sit down. The syllabus was just telling us about your promises.
One of us has been ready since morning. It is the book.
You planned to start at a round number, did you not? It has passed.
Behold, a man with six open projects and one unopened chapter.
The guardians asked if you were serious. I said I would get back to them.
You look like someone about to reorganise the notes instead of reading them.
Fine entrance. Now do the boring part, where legends are actually made.
I respect your mind. I am still waiting to be introduced to your hours.
You would never accept this effort from a junior.
The long game, is it? It has been a very long game. Someone should play.
Your future competitors thank you for your continued research into apps.
Welcome, architect. The tower was built by other people. They used hours.
Is this the day? You said that of the other day too.
You think in decades. Try thinking in the next fifteen minutes.
Nothing personal. I say this to everyone who has not started.
You are here to conquer, or to feel organised? They look alike at first.
The exam does not know you are clever. You will have to tell it.
Alone again with your books. Your favourite company. Prove it.
Back so soon? The chapter is exactly where you abandoned it.
You are allergic to being average. The cure is on page one.
Sharp mind. Blunt schedule. Let us fix one of them.
I expected more. That was not an insult. It was your own opinion.
Do come in. We were just rounding your hours up, out of pity.
You have high standards for everybody. Today, include the man in the mirror.
You bring the brain. The clock brings the shame. Shall we?
At last. The tower was starting to think it had won politely.
`),
  idle: list(`
Still here. Not studying. Just visiting, are we?
You have been staring at this screen like it owes you a rank.
The button says Start timer. It is not a riddle.
Scrolling through your own tracker. A new form of not studying. Innovative.
You are optimising again. Stop polishing the sword and hit something.
This is not strategy. This is sitting.
The page count remains zero. The confidence remains high. Fascinating.
You could have read a page while being insulted by me.
Thinking about it is not doing it. You know this. You explain it to others.
Perfection called. It said a rough start would have been fine.
Every second here is a second your rival is not wasting. Do you enjoy that?
Planning to plan. The purest form of the art.
You want the best version of the session. The session wants any version of you.
If analysis cured disease, you would be a hospital.
Go on, open another tab. The exam loves that.
You are waiting to feel ready. Cute. Ready is something you feel afterwards.
The easy topic is laughing. The hard one has stopped bothering.
You read faster than most. In theory. We have no recent data.
Your phone has seen more of your face this week than the textbook has.
Half your genius is spent designing reasons. The quality is superb.
I can wait. I am drawn with vectors. What is your excuse?
Is this deep thinking or shallow delaying? Asking for the tower.
You could finish this chapter tonight. You could also keep reading my lines.
A plan without a start is a poem. Not a good one.
You hate wasted time. So this must be agony. Fix it.
One chapter would silence me. That is the deal. It has always been the deal.
Stop looking for the best source. Finish the one on your desk.
Not one more project. Not one. Put that idea down.
You are measuring the mountain again. It is the same height.
The competition is not smarter. It is currently sitting down.
Do you need a sign? This is a sign. It is also a complaint.
Fifteen minutes. You have spent longer choosing a font.
The version of you who tops this is not on this screen right now.
Your discipline is on leave. Did you approve that?
You are not stuck. You are comfortable. Worse condition, easier cure.
Look at that timer. Zero. Round. Perfect. Just how you like things.
This guardian has a name, a face and more commitment than you today.
You could be terrifying. At the moment you are merely nearby.
Everyone calls it potential until about this age.
You do not need a better system. You need a sore back from a chair.
The book does not require a mood. Neither do you.
Interesting tactic: exhausting the syllabus by ignoring it.
Fear of doing it imperfectly is still not doing it.
I have seen glaciers with better momentum.
Your notes are colour-coded. Your knowledge is currently transparent.
Say it with me: good enough, now. Horrible, I know.
Would you like a certificate for nearly starting?
Tell yourself you work best under pressure. Pressure would like a word.
You wanted a challenge. It is on the shelf, gathering authority.
Nobody is coming to make this elegant. Do it ugly.
You could argue with me. You would win. The chapter would still be unread.
The rest of your projects will survive an hour without their king.
This is the part of the film they cut. Because nothing happened.
Close the app or start the clock. I refuse to watch the third option.
You ask why others get ahead. They stopped reading popups.
I admire the stillness. Statues have it too.
Even your excuses are over-engineered.
The gap between you and great is not talent. It is this. Right now. This.
Blink twice if the textbook is holding you hostage. Thought not.
You have beaten harder things than page one. Apparently on better days.
`),
  saved: list(`
Acceptable. I will deny having said that.
So it does work. We had started to wonder.
Time logged. The tower raised one eyebrow.
Good. Now do it when you do not feel like it.
That was real work. Do not ruin it by celebrating for three hours.
Look at you, behaving like the person you describe.
A respectable stretch. The perfectionist in you is already complaining. Ignore him.
Impressive. For a warm-up.
You see? No one had to suffer except you, and only slightly.
One brick. Walls are made of these. So are excuses, but this was a brick.
The guardians have moved the meeting about you to tonight.
Noted. The chronicles will spell your name correctly now.
Finally, evidence.
You just did what most people only screenshot.
Fine. That was fine. Do another before you become insufferable.
The clock believes you. The exam is still asking for references.
Consistency has entered the building. It looks nervous. Be kind.
Somebody has been reading. The air feels different. It may be dust.
That is how it is done. Annoyingly simple, is it not?
A small victory. Keep your victory speech smaller.
Your competition felt a slight breeze.
You may now feel smug for sixty seconds. Fifty-nine.
Well fought. The chair deserves a medal too.
That is one session more than your excuses managed.
Even I am mildly concerned for the guardians now.
Good. Do not tell anyone. Results are louder.
Progress. Unspectacular, unphotogenic, unstoppable.
So the machine still runs. Keep it warm.
You earned a tea. One. With a book beside it.
That session had discipline, grit and probably bad posture.
Strong work. I take back two insults. Not the good ones.
Not perfect. Done. Notice which one counted.
You sat down and it happened. Write that on your wall.
The tower just lost its appetite.
Excellent. Your standards may now speak to you again.
Do that daily and I will be out of a job.
Your rival had a nap. You had this. Sleep well later.
Work first, genius second. You finally got the order right.
I had a taunt ready. You have made it awkward.
Again tomorrow. Greatness is mostly repetition with worse lighting.
`),
  topic: list(`
One topic down. It never saw you coming. Neither did we.
Finished? Good. Now recite it with the book closed. I will wait.
A topic falls. Somewhere an examiner deletes a trick question.
Completed. Truly completed, or completed like last time?
Clean kill. The next one is watching.
You closed a loop. Do you feel that? People get addicted to it.
There. Finished beats flawless. It always did.
Another one gone. The syllabus is starting to lose weight.
Tick. The most satisfying sound that makes no sound.
You ended something you started. Frame the moment.
The guardian would like to file a complaint.
One less thing they can ask you. One more thing you can ask them.
Down it goes. Try not to open five new projects in celebration.
Good. If you cannot teach it, you have only met it. Teach it.
Topic slain. Please dispose of the remains in long-term memory.
That one is yours now. Revise it, or it will come back angry.
Precise. Efficient. Slightly unsettling. More of that.
You did not just read it, did you? You understood it. Disgusting. Continue.
Another name off the list. The list has begun to sweat.
A finished topic. Quick, someone paint this.
And they said you only plan things.
That is how towers fall. Quietly, and in alphabetical boredom.
Strike recorded. The next guardian has asked for a transfer.
You are becoming a problem. For the right people.
Done. The word suits you. Wear it more often.
Well executed. I say that rarely. Mostly because I rarely get to.
The examiner had a favourite question. Had.
One topic. No drama. That is what dangerous looks like.
You could stop here. Average people do. That was a trap, by the way.
Marked complete. Your memory has been informed and is pretending to cooperate.
The hard part was starting. You keep proving me right.
Look at that. Depth. In a world of highlighters.
Another stone out of the wall. It leans now.
You will thank yourself in the viva. You never thank yourself. Start.
Somewhere, a multiple choice option just lost its disguise.
Swift. Now, before the smugness settles, the next one.
A lesser mind would rest. A greater one would revise it tomorrow.
Victory, footnoted and referenced. Just how you like it.
It is yours. Nobody can take it. Except time. So revise.
The chapter shrinks. You do not. Interesting equation.
`),
  running: list(`
Eyes down. I am only here to make sure you are not.
Working? Then why are you looking at me?
Go back. The page misses you. I do not.
You are mid-battle. Stop admiring the battlefield.
Good pace. Do not let me catch you checking the pace.
The timer is watching itself. You watch the book.
This is the deep part. Stay under.
Do not break now. Breaking is what the others are for.
Silence. A mind is finally being used for its purpose.
Still going? The guardians are whispering. Let them.
Your phone is a trapdoor. Step off it.
You wanted to be unmatched. This is the unglamorous part where it happens.
Hold the line. Boredom is just the toll.
Nobody claps for minute forty. That is why it works.
Every minute of this is unfair to everyone else. Continue being unfair.
You are doing it. Do not make it weird by noticing.
Look away from me. I am a cartoon mask. You have an exam.
Finish the paragraph. Then the page. Then we can be friends.
The urge to check something else is the guardian talking.
Stay. You were built for long, quiet, difficult things.
Is it perfect? No. Is it happening? Yes. Carry on.
You blinked at the screen. The tower took a point.
Concentration suits you. Shocking contrast.
One task. One. The other projects can hold hands and wait.
Write it, draw it, say it. Do not just look at it lovingly.
The hard sentence again. Slower. There it is.
You are ahead of yesterday. Do not wave at it, move.
A sip of water, yes. A scroll, no. I see the difference.
Keep that up and I will have to respect you. Do not make me.
This is what they will call talent later.
`),
  night: list(`
It is late. Even villains sleep. Go to bed.
Memory is made while you sleep. Studying now is decorating a house with no roof.
Close the book. That is an order from someone who usually says the opposite.
No taunt tonight. Sleep. I need you worth insulting tomorrow.
The strategic move is a pillow. You like strategy.
Tired pages do not count. Rested ones count twice. Off you go.
The tower is locked until morning. You may leave by the bed.
You are not weak for sleeping. You are inefficient for not.
Put the phone down. Yes, me included. Especially me.
Tomorrow has rounds, and rounds have no mercy. Sleep.
Lights out, legend. The guardians are already snoring.
Great minds need eight hours. Yours needs to stop negotiating.
`),
};

export const LIVE = {
  open: list(`
{left} topics left in {subject}. They speak of you often. Mostly laughing.
{percent}% of {subject} done. The other part sends its regards.
{guardian} is still standing, with {floorLeft} topics in hand. Bored, but standing.
{streak} days in a row. It would be a tragedy if today were the plot twist.
{gap} days away. {guardian} redecorated.
Level {level}. Impressive number. For a floor.
{week} topics this week. Say it out loud. How did it feel?
`),
  idle: list(`
{guardian} needs {floorLeft} topics to fall. You need one to begin.
{left} topics in {subject}. You counted them. You did not read them. Classic.
You have {minutes} minutes today. The streak is fed. Ambition is still hungry.
{streak} days of discipline, and this is where you choose to pause?
Only {xp} XP to the next level. So close. So seated.
{percent}% of {subject}. You would call that a rounding error in someone else.
{guardian} says you will not do it tonight. I said nothing. Neither did you.
{week} topics in seven days. {guardian} did a little dance.
`),
  saved: list(`
{minutes} minutes today. {guardian} has stopped smiling.
{streak} days unbroken. Annoyingly, I am impressed.
{xp} XP to the next level. Do not leave it like that. You will not sleep.
{minutes} minutes in the books. Literally, for once.
`),
  topic: list(`
{floorLeft} to go before {guardian} falls. It is updating its will.
{percent}% of {subject} is yours. The rest is trembling, or that is the fan.
{week} topics in seven days. Now that is a threat.
{left} left in {subject}. That number used to be braver.
`),
  running: [],
  night: [],
};

/** Fill a live line. Returns null when a value it needs is missing or zero. */
export function fill(line, facts) {
  let complete = true;
  const text = line.replace(/\{(\w+)\}/g, (_, key) => {
    if (!facts[key]) complete = false;
    return facts[key];
  });
  if (!complete || /\b1 (topics|days|minutes)\b/.test(text)) return null;
  return text;
}

/**
 * Draw a line that has not been shown yet. seen: { kind: [numbers used], 'live-kind': [numbers used] }.
 * When every line of a kind was used, the pile is reshuffled, without the last few lines.
 * Now and then a live line is used, each one once per pile.
 */
export function drawTaunt(kind, facts, seen = {}, random = Math.random) {
  const lines = TAUNTS_BY_KIND[kind];
  const liveKey = `live-${kind}`;
  const liveUsed = seen[liveKey] || [];
  const live = LIVE[kind].map((line, i) => ({ i, text: fill(line, facts) })).filter((x) => x.text && !liveUsed.includes(x.i));
  if (live.length && random() < 0.3) {
    const { i, text } = live[Math.floor(random() * live.length)];
    return { text, seen: { ...seen, [liveKey]: [...liveUsed, i] } };
  }
  let used = (seen[kind] || []).filter((i) => i < lines.length);
  const reshuffle = used.length >= lines.length;
  if (reshuffle) used = used.slice(-5);
  const fresh = lines.map((_, i) => i).filter((i) => !used.includes(i));
  const pick = fresh[Math.floor(random() * fresh.length)];
  return { text: lines[pick], seen: { ...seen, [kind]: [...used, pick], ...(reshuffle ? { [liveKey]: [] } : {}) } };
}
