# Study Tracker

Offline study tracker for one person. Logs study hours and completed topics, and shows statistics. No account, no server, no tracking. Plain HTML, CSS and JavaScript: no framework, no dependencies, no build step.

## Files

| Path | Purpose |
|---|---|
| `index.html` | App shell. Its security policy allows connections to the app's own files only |
| `css/styles.css` | Layout, light mode and dark mode |
| `js/app.js` | Screens, dialogs, timer, export and import |
| `js/store.js` | IndexedDB wrapper, validation, edits, migrations, backup format |
| `js/stats.js` | Calculations only |
| `js/syllabus.js` | Ready-made topic lists, adapted from the NMC curricula |
| `sw.js` | Service worker. Stores all app files for offline use |
| `manifest.webmanifest`, `icons/` | Install details and icons |
| `tests/` | Tests for Node or a browser |
| `package.json` | Lets Node read the files as modules. Installs nothing |
| `netlify.toml` | Tells Netlify there is nothing to build. Unused elsewhere |

## 1. Run on a computer

1. Unzip. Open a terminal in the folder that contains `index.html`.
2. Run `python3 -m http.server 8080` (Windows: `py -m http.server 8080`).
3. Open `http://localhost:8080`.

Opening `index.html` by double-click does not work. Browsers block modules and service workers on `file://`.

Run the tests: `npm test` (Node 18 or later), or open `http://localhost:8080/tests/`.

## 2. Put it online, free

A phone installs a PWA only from an `https://` address. Hosting serves the app files. Your study data never leaves the phone.

Choose one address and keep it. Data belongs to the address. If you change it, export first and import at the new one.

### Option A: GitHub Pages

1. Sign in at github.com. Create a new **public** repository named `study-tracker`. (On the free plan, Pages needs a public repository. The code is public, your data is not.)
2. On the empty repository page, choose **uploading an existing file**.
3. On a computer, open the unzipped folder. Select everything inside it, folders included, and drag it onto the page. `index.html` must be at the top level.
4. Choose **Commit changes**.
5. Open **Settings > Pages**. Source: **Deploy from a branch**. Branch: `main`, folder: `/ (root)`. Choose **Save**.
6. Wait a few minutes. Open `https://YOUR-USERNAME.github.io/study-tracker/`.

### Option B: Netlify Drop

1. Create a free account and log in. A site dropped without an account is deleted if you do not claim it.
2. Open `https://app.netlify.com/drop`.
3. Drag the unzipped folder onto the page.
4. Open the `https://....netlify.app` address it gives you.

## 3. Add to the home screen

### iPhone (Safari)

1. Open the `https://` address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**. On some versions it is under **More**.
3. If you see **Open as Web App**, leave it on. Tap **Add**.
4. Open the app from the new icon while online, and wait for the Today screen. It now works offline.

Log sessions only in the installed app. Safari and the installed app keep separate data.

### Android (Chrome)

1. Open the `https://` address in **Chrome**.
2. Tap the menu (three dots), then **Install app** or **Add to Home screen > Install**. The app's Data screen also shows an **Install app** button when Chrome allows it.
3. Open the app from the new icon.

## Progress

- The Progress tab tracks each subject separately: percent, topics in progress, recent pace, next topics, weekly count and every chapter.
- Set a finish date for a subject to see the topics needed each week.
- The finish estimate uses the last 30 days and needs at least 3 completed topics.

## Game mode

An original levelling game on top of the tracker. Turn it off or on under Data. It changes no records.

- **XP:** 1 per study minute, 50 per topic, 10 per subtopic. Clearing a floor gives 20 per topic on it. All of it is worked out from your records, so undoing something takes its XP back.
- **Daily quests:** 15 minutes (15 XP), 1 topic (25 XP), 60 minutes (40 XP). There is no penalty for a missed day.
- **Levels:** level 2 needs 100 XP, and each level after it needs 25 more than the last. A new title comes every five levels.
- **Tower:** each chapter with topics is a floor with a guardian. Completing topics wears it down.

Rules are in `js/quest.js`, drawings in `js/guardians.js`, the narrator in `js/voice.js`, and the popups in `js/taunts.js`.

**Popups** appear only while the app is open. No line repeats until all of its kind were shown. Change the pace or turn them off under Data. Font: Grenze Gotisch, SIL Open Font License (`fonts/OFL.txt`).

## Find a chapter or topic

- Chapters are numbered and folded. Tap one to open it.
- The search box on Subjects, a subject or a book finds chapters, topics and subtopics. British and American spellings both work.

## Backups

- **Data > Export data** makes `study-tracker-YYYY-MM-DD.json`. On iPhone choose **Save to Files**, then iCloud Drive. On Android the file goes to Downloads. Move a copy off the phone.
- **Data > Import data** replaces everything in the app. It shows counts first. **Undo** is offered for 8 seconds after.
- A warning appears when 30 days pass without an export.
- Deleting the app from the phone can delete its data. Export first.

## How figures are calculated

- **Midnight:** a session with a start time is split between the days it covers. A session without a start time belongs to its date.
- **Current streak:** consecutive days with a session, ending today. If today has none yet, the run ending yesterday still counts.
- **Average:** total time divided by days with study time. Empty days are not counted.
- **Weeks** start on Monday. Only days inside the chosen range count.
- **Topic percentage:** completed topics divided by all topics. Subtopics have their own count under each topic.
- **Deleted items:** deleting a topic or book keeps its hours. Deleting a subject asks what to do with its sessions.

## Change the app later

1. Edit the files.
2. Raise `VERSION` at the top of `sw.js`. Without this, phones keep the old files.
3. If you add a file the app needs, add it to `FILES` in `sw.js`.
4. Upload again to the same address.
5. Open the app online. Tap **Reload** when it says a new version is ready.

### Change the data format

`SCHEMA_VERSION` in `js/store.js` is 1. It covers both the database and the backup files.

1. Raise `SCHEMA_VERSION` to 2.
2. Add `2(db, tx) { ... }` to `DB_MIGRATIONS`. It upgrades the database on the phone.
3. Add `2(data) { return { ...data }; }` to `BACKUP_MIGRATIONS`. It upgrades version 1 backup files on import.
4. If you add a table or a field, also update `DATA_STORES` and `parseBackup`.
5. Keep the old steps. A phone on version 1 runs every step in order.
