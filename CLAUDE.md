# Music stand

A guitar and piano practice app: song sheets, tabs, sheet music, chords and theory, tuner, metronome, drum pads, loops, and control of real gear. Live at https://toml-toml.github.io/Music-stand/ (GitHub Pages serves the `main` branch). Used on an iPad Home Screen, computers and a phone, often with no connection.

This repository is **public**. Never commit keys, private links, or the owner's personal files.

## How it's built

- Plain JavaScript, HTML and CSS. No build step, no packages, no framework. Files are classic scripts that share top-level names, loaded in the order in `index.html`. Check a name isn't already used before adding one.
- Must work offline, so nothing may depend on a CDN. Online lookups (artwork, tempos) are extras that fail quietly.
- Everything at the top of the screen is placed from `--top`. The installed desktop app can hide its title bar (window controls overlay), which makes `--top` bigger.
- A song's key comes from `Mu.keyOf`: its chords, or for a tab the notes behind the fret numbers. Transposing never changes a tab's key, because tab lines don't transpose.
- **New piano lesson:** add a line to `lessons.js`, then run `python tests/run.py learn`. Never change an existing `id`; progress is saved under it.
- **MIDIWeb on the iPad** has no service worker, so `Update.bare` in `start.js` handles updates there, and it has no offline copy. A device stuck on old files is fixed by opening `fresh.html` once. It can also lose IndexedDB but keep localStorage; `mend` in `cloud.js` fetches the songs again. `tests/nosw.py` and `tests/sync.py` cover both.
- **Icons:** `icon.png` (dark, rounded corners) is the installed app on computers. `icon-light.png` is the Home Screen icon from Safari. `icon-square.png` is the dark one with square corners, for making a MIDIWeb shortcut by hand.
- **New file:** add it to `index.html` and to `FILES` in `sw.js`.

| File | What it does |
|---|---|
| `app.js` | Screens, navigation, chord sheets, metronome, settings |
| `store.js` | The library, in IndexedDB. Songs, folders, ink and gear are all records |
| `users.js` | Friends as separate users. Every library starts empty: never build songs into the app, not even public-domain ones. `tests/songs.js` holds sample pieces for the tests only |
| `audio.js` | `Snd`: the audio context, sampled piano and guitar, microphone listening |
| `gear.js` | MIDI: Launchpad (`LP`), USB piano, looper. The Gear page |
| `loops.js`, `drums.js` | Loops, drum kit, beat maker and lessons |
| `grooves.js` | Extra beats, kits, fills and background sounds for the drums. How to add a beat is at the top |
| `rec.js` | `Rec`: one shared, exactly timed input (amp USB, interface or microphone), and `Count`, the count-in. Loads before `loops.js` |
| `notate.js` | Playing to a click becomes sheet music (USB piano) or a tab (guitar, single notes only). Opened from Add, next to Write a Tab, not from Record |
| `takes.js` | Recordings for a song: sound, video and files, played together or saved as one file. They stay on the device and never sync. Each take has `off`, its place in seconds on a timeline the song's takes share; recording can start anywhere on it. Several inputs record at once (`Rec.line`), each its own take, plus the app's own sound from `Snd.tap` and the USB piano's notes baked into sound. New sounds in the app should also connect to `Snd.tap`; clicks and takes must not |
| `phrases.js` | Reading practice, two made-up bars at a time. Levels are `PHRASES` in `lessons.js` |
| `recap.js` | The yearly recap, worked out from `plays.js` |
| `tube.js` | `Tube`: plays the open song from YouTube in a small player. The song keeps its video in `yt` (id, start time, length, scroll pace). Its length sets the auto-scroll: 100% reaches the bottom as the video ends (`vid`, `pace`, `bump` in `app.js`). There is no free lookup without a key, so the person picks the video once. The video has to stay visible |
| `inspo.js`, `pen.js` | Links to videos (nothing loads until Show is pressed); songwriting. The player's own songs are chord sheets marked `own` |
| `check.js` | Gear Check: what is plugged in and working, with a report to copy. Ask for it first when gear misbehaves |
| `amp.js`, `units.js` | Fender Mustang LT editor over USB (WebHID). Once allowed, it connects by itself (`Amp.auto`) and follows each song's `tone` |
| `intune.js` | `InTune`: a note when the guitar is well out of tune, heard over the amp's USB while a song is open. Never triggers a permission prompt by itself |
| `match.js` | `Match`: evens out preset volumes by measuring each one over the amp's USB sound while the user strums |
| `score.js`, `tab.js`, `learn.js`, `theory.js`, `music.js` | Sheet music (alphaTab), tab writer, note reading, chords and theory |
| `lessons.js` | The piano reading lessons, one line each. How to add one is explained at the top |
| `clip.js`, `parts.js`, `scan.js`, `ink.js` | Cleaning up pasted tabs, several parts per song, paper scanner, drawing on pages |
| `extension/` | Chrome extension: an Add to Music Stand button on Ultimate Guitar pages. One press adds the page the person is looking at; it never collects pages by itself. The app's side is `Adder` in `clip.js`. Not part of the offline copy |
| `cloud.js` | Sync through a private GitHub repository. Records with `prog` (lesson progress, play counts) merge by the higher number; everything else, newest edit wins |
| `plays.js` | Hidden play counts (30 seconds on screen is a play), and what the Stand suggests. Months and days are kept for a yearly recap |
| `todo.js` | App To-Do, in settings: the owner's ideas, work in progress, bugs and finished things. Kept in the private library, never here |
| `art.js`, `tempo.js` | Cover art, artist photos, tempo lookup |
| `start.js`, `sw.js` | Starting up, updates, the offline copy |

`alphatab.js`, `pdf.js`, `pdfworker.js`, `bravura.js`, `samples.js`, `kit.js` and `soundfont.js` are libraries and sound data. Don't open them whole, and don't reformat them.

## Trying a change

`python serve.py`, then open http://localhost:8000 in **Chrome** (Web MIDI needs Chrome or Edge). The local page has its own library, empty at first. With a sync key it is a sandbox (`box` in `cloud.js`): it copies the real library in and never sends anything out, and Sync Devices, Start Over makes a fresh copy. Keep it that way; `tests/sync.py` checks it. Only one tab should use the Launchpad at a time, so close the live app first.

## Tests

`pip install playwright` and `playwright install chromium` once, then `python tests/run.py`. They run the app in a hidden browser with a pretend Launchpad, piano, amp and GitHub. They can't tell how the real hardware feels. "Service worker ... sandboxed" errors are harmless.

## Going live

1. Run the tests. Don't ship if any fail.
2. Raise the version in **both** `sw.js` (`music-stand-N`) and `start.js` (`BUILD = N`). They must match, or devices won't update. This number only ever goes up. People see `VERSION` in `start.js`: 0.35 and so on until the owner calls testing finished, then 1.0, 1.1.
3. `git pull`, commit, push to `main`. Pages takes about a minute and a half.
4. On each device: settings, then Check for Updates.

## Launchpad Pro (the original, not mk3)

- SysEx id `0x10`. It needs standalone mode (`F0 00 20 29 02 10 21 01 F7`) **before** the Programmer layout (`F0 00 20 29 02 10 2C 03 F7`).
- Use only the Standalone port: the second of three, and on Windows it can be called `MIDIIN2` / `MIDIOUT2 (Launchpad Pro)`.
- Pads are notes 11 to 88 (row, then column). Round buttons are control changes: top 91 to 98, bottom 1 to 8, left 10 to 80, right 19 to 89.
- Light colors go out as SysEx `0B`, values 0 to 63, at most 78 lights a message.
- Left side: eight loops. Bottom row: start or stop all, undo, hold to clear all, click, then loop length Auto, 1, 2 or 4 bars. Those last four count the beat (amber is beat 1) while time is running. Hold an empty loop while playing and it loops on release. `beats` (Beats per Bar) is shared by the metronome, lights and loops; the drum beats keep their own: 4, or 3 for a waltz (`q: 12` steps). The left and bottom rows are drawn on screen only when a Pro is connected.
- Holding a loop with something in it: play to add notes, or let go after 650 ms to clear it. Nothing clears while the button is still down.
- The Launchpad has four modes: drums, scale, chords, and loop volumes (`mix`), one column per loop.
- Recorded loops keep their sound as a blob on the device (`clip-…`). Another device gets the loop without the sound.
- Snap and its strength only change what a loop plays. `ev` keeps the original timing.
- Players hit the next "1" while closing a loop. `once` and `hush` in `loops.js` stop that doubling the first note; `tests/seam.py` covers it.
- Beats: 0 to 6 are presets, 7 and up are the player's own, or a preset from `grooves.js` (marked `pre`) that joined when first picked. Songs store a beat by index, so never remove one from the list; empty ones are hidden and reused.

## Keep it fast

- When a pad is hit: sound first, then the Launchpad's lights, then the screen in `nextFrame`. Never put page work before the sound.
- Sounds played by hand go through `Snd.live`, not `Snd.out`, whose compressor adds 6 ms.
- Timed sounds are scheduled ahead on the audio clock, never with a bare `setTimeout`.
- Bluetooth speakers are slow whatever the code does. The readout above the pads shows the delay.
- Pad to sound is roughly Base + Output + Input. About 50 ms (10 + 40) on wired Windows speakers was clearly felt as lag. Before changing code, turn off Windows "Audio enhancements" and any sound software (such as Sonic Studio), then restart Chrome: it felt a little better, though Output still read 40.
- The real fix on Windows was the driver. Realtek's only allowed 10 ms steps; switching to Microsoft's "High Definition Audio Device" in Device Manager took Base from 10 to 2.7 and Output from 40 to 8. Try this on any Windows computer that reads Base 10.

## Dialogs

The one `#dlg` is shared, and its `close` event arrives late. A close handler must check `D.open` first, or it can shut down the page that replaced it. Two lists with the same ids must never be on screen together.

## Style

- Simple, fast and professional, with its own look. Not generic, not a copy of Apple Music or Spotify. No filler text and no permanent player bar.
- Everything should be obvious without instructions. Adding songs should be very easy.
- Buttons use Title Case; sentences are short and plain. Respect light and dark, phone width, and reduced motion.
- Don't copy other people's tabs into the app in bulk.
- Answer briefly and lead with the result. Update this file without announcing it.

## Not tested on real hardware yet

The USB piano on an iPad, the looper, and recording from a microphone or camera.

Working on real hardware: the Launchpad Pro on the iPad, sync, and the Mustang LT50 (control and USB recording). Windows had the amp's input switched off, under the name “Internal AUX Jack (Mustang LT 50)”: Sound settings, Recording, Show Disabled Devices, Enable. Its USB level is set on the amp itself, not by the master volume; Boost in `rec.js` makes up the rest. The amp sometimes misses a write, so always go through `Amp.put`, which reads back and retries.
