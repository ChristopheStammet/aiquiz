# Original or Fake: iPad kiosk version

The same quiz as the desktop version, packaged to run on an iPad in kiosk mode. It needs **no server software**: the pages are plain static files, and the leaderboard and artwork statistics are stored **on the iPad** and can be **exported later** (CSV for Excel, or a JSON backup that can be restored).

Requires iPadOS 15.4 or newer (16+ recommended). **Not tested on a real iPad**: it was tested with a desktop browser (touch input, iPad screen sizes, offline mode). Please do a full test run on your iPad before using it at an event.

---

## Files

```text
ipad/
├── index.html              Page and all the logic
├── quiz.css                Styling
├── questions.json          Quiz content (same format as the desktop version)
├── manifest.webmanifest    Lets the page install as a full-screen app
├── sw.js                   Offline support (needs HTTPS)
├── icons/                  App icon
└── assets/                 Your artwork images: copy the folder from the desktop version
    ├── examples/           monalisa_original.jpg, monalisa_during.jpg, monalisa_after.jpg
    └── ...
```

Copy your existing `assets/` folder next to `index.html`. `questions.json` is the same file as in the desktop version, so edits to the questions work the same way.

---

## Setting up the iPad

An iPad cannot open a local HTML file, so the files have to be served once from a web address.

1. **Put the folder on a web server**, for example the university's web space, GitHub Pages, or any static hosting. **HTTPS is strongly recommended**: only then does the iPad store the whole quiz for offline use. (Over plain `http://` on a local network, the quiz works, but needs that server to be reachable every time it starts.)
2. On the iPad, open the address in **Safari**, tap *Share* then *Add to Home Screen*. Always start the quiz from this Home Screen icon: it runs full-screen, and its stored data is kept separate from Safari tabs.
3. Open the quiz from the icon once while online. Wait until the start screen shows. After that, the app and all artwork work **without any network connection**.
4. **Lock the iPad to the quiz** with *Guided Access*: Settings > Accessibility > Guided Access > on, set a passcode. Open the quiz, triple-click the side/home button, tap *Start*. (Large deployments can use *Single App Mode* through MDM instead.)
5. Settings that keep a kiosk running: *Display & Brightness > Auto-Lock > Never*; plug the iPad into power; turn on Do Not Disturb; lock the orientation if you want only landscape or portrait.

Both orientations are supported.

### Updating the quiz later

- Changes to `index.html`, `quiz.css` and `questions.json` reach the iPad by themselves the next time it starts online.
- **Artwork images** are cached for speed. If you replace an image under the same file name, or add images, change `CACHE_VERSION` in `sw.js` (for example `'v2'`), upload, and start the quiz once while online.

---

## What visitors see

Identical to the desktop version: instructions, the quiz, then a **name screen with a large on-screen keyboard** (the iPad's own keyboard is never used), then the leaderboard and the artwork statistics.

- A visitor who leaves the name empty is saved as **Visitor 1, 2, 3, ...** (continuing after the highest number stored).
- **Idle reset:** after 90 seconds without a touch, the quiz returns to the start screen. A run that was still being played is dropped. A visitor who finished but walked away from the name screen is saved under their `Visitor N` name. Change `idleResetSeconds` in `index.html` (`0` turns it off).
- Pinch zoom, text selection and the image long-press menu are switched off.

---

## Staff area: export, restore, delete

It is hidden from visitors. On the **start screen, tap the small heading "FIND THE ORIGINAL ARTWORK" 7 times within 5 seconds**, then enter the PIN.

**Change the PIN before deploying:** `adminPin` at the top of the script in `index.html` (default `1234`). The PIN only keeps curious visitors out; it is not strong security.

| Function | What it does |
|---|---|
| Summary | Runs stored, answers counted, runs **not exported yet**, date of the last export, and whether the browser protects the storage |
| Export leaderboard (CSV) | Rank, player, correct, questions, accuracy, time, finish time. Columns are separated by `;` and the file starts with a byte-order mark, so Excel in a German/French/Luxembourg setup opens it correctly. Names that look like spreadsheet formulas are neutralised. |
| Export statistics (CSV) | One row per image: how often it was chosen, per artwork, with the share of wrong answers |
| Full backup (JSON) | Leaderboard and statistics together |
| Share / Save | Opens the iPad share sheet: *Save to Files*, AirDrop, Mail... (shown when the device supports sharing files). Closing the sheet does not count as an export. |
| Download | Plain file download, as a fallback |
| Runs list | Newest first. **Delete** (tap twice) removes a single run, for example an inappropriate name |
| Restore backup | Loads a backup JSON file and **replaces** everything on the iPad (it asks first). Files from other games are rejected. |
| Delete all data | Clears leaderboard and statistics (tap twice) |

Tip: export while *Guided Access* is switched off (triple-click, passcode), so the share sheet and Files app are reachable. Do a **Full backup** at the end of each event day.

### Where the data lives, and how to not lose it

The data is stored in the browser storage of the installed Home Screen app. It survives restarts, power loss and updates of the quiz. It is **deleted** if the app is removed from the Home Screen, if *Settings > Safari > Clear History and Website Data* is used, or if the iPad is reset. iOS can also clear the data of web content that has not been used for a long time (the Home Screen app is largely exempt). So: **export regularly**. The staff area shows how many runs have not been exported yet.

Data format (the same as the desktop version's files):
- leaderboard: `{ playerName, correctAnswers, totalQuestions, elapsedMs, finishedAt }`
- statistics: `{ questionId: { optionId: timesChosen } }`

---

## Settings in `index.html` (top of the script)

`CONFIG`: `leaderboardDisplayCount`, `playerNameMaxLength`, `placeholderNamePrefix` ("Visitor"), `keyboardLayout` (`qwertz` / `qwerty` / `azerty`), `idleResetSeconds`, `adminPin`, `adminTapCount`, `adminTapWindowMs`.

## Limits

- Data is on **one iPad**: several iPads each have their own leaderboard. Merging means exporting from each and combining the CSV files.
- A visitor with a Bluetooth keyboard cannot type a name; the on-screen keyboard is the only input (by design: no iOS keyboard pop-up).
- The wake lock (keeps the screen on) needs iPadOS 16.4+; with older versions, rely on Auto-Lock *Never*.
