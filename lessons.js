// The piano lessons, in the order they are taught. To add one, add a line here; nothing else needs changing. Then run: python tests/run.py learn
//   id    short and never changed later: progress is saved under it. Lines can be moved, and new ones can go in the middle.
//   t, d  the title and the line under it. x is the explanation shown in the lesson.
//   clef  'treble', 'bass', 'grand', 'none' (shows the note's name instead of a staff) or 'beat' (note lengths; needs no notes)
//   q     what it can ask, as MIDI numbers (middle C is 60): nat(from, to) is every white key between two notes. A black key is { m: 61, s: 1 } for a sharp or { m: 61, f: 1 } for a flat.
//   lo, hi  the ends of the keyboard on screen. Every note in q has to be inside.
// A new kind of exercise, such as reading a phrase in time, needs its own code in learn.js.
const nat = (a, b) => { const o = []; for (let m = a; m <= b; m++) if (isW(m)) o.push({ m }); return o; };
const LESSONS = [
  { id: 'keys', t: 'The Keys', d: 'Find C D E F G A B', clef: 'none', q: nat(60, 71), lo: 60, hi: 83, x: 'C is the white key just left of each pair of black keys. The white keys go up C D E F G A B, then repeat.' },
  { id: 'rh', t: 'Right Hand Position', d: 'Treble staff, C to G', clef: 'treble', q: nat(60, 67), lo: 60, hi: 72, x: 'The note on its own line below the staff is middle C. Right thumb on middle C, one finger per white key.' },
  { id: 'treble', t: 'Treble Staff', d: 'Lines E G B D F, spaces F A C E', clef: 'treble', q: nat(60, 79), lo: 60, hi: 84, x: 'Lines from the bottom: E G B D F. Spaces: F A C E.' },
  { id: 'lh', t: 'Left Hand Position', d: 'Bass staff, C to G', clef: 'bass', q: nat(48, 55), lo: 48, hi: 60, x: 'Little finger on the C below middle C, one finger per white key.' },
  { id: 'bass', t: 'Bass Staff', d: 'Lines G B D F A, spaces A C E G', clef: 'bass', q: nat(41, 60), lo: 41, hi: 60, x: 'Lines from the bottom: G B D F A. Spaces: A C E G. Middle C sits one line above.' },
  { id: 'grand', t: 'Grand Staff', d: 'Treble and bass together', clef: 'grand', q: nat(43, 77), lo: 43, hi: 77, x: 'The top staff is usually the right hand, the bottom staff the left. Middle C sits between them.' },
  { id: 'acc', t: 'Sharps and Flats', d: 'Black keys', clef: 'treble', q: [61, 63, 66, 68, 70, 73, 75].flatMap(m => [{ m, s: 1 }, { m, f: 1 }]).concat(nat(60, 74)), lo: 60, hi: 76, x: '♯ is the next key up. ♭ is the next key down. C♯ and D♭ are the same key.' },
  { id: 'beat', t: 'Note Lengths', d: 'Whole, half, quarter, eighth', clef: 'beat', x: 'A dot adds half the note’s length again.' }
];
