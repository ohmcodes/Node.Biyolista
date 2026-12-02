// Starter sheets in compact notation. Compiled by scripts/build-sheets.js.
// Token: NOTE[+NOTE...]:BEATS   (e.g. D4:1  F#4:0.5  G3+D4:2 = double stop  R:1 = rest). '|' is ignored (bar line).
// V = the viola line you practise (C3 = open C string, G3, D4, A4 = open strings; range C3..A6). A = accompaniment the app plays (drone / chords).
// Only public-domain melodies or original exercises (CC0). Everything is written at sounding pitch = written pitch (alto clef).
const PD = 'Public Domain';
const ORIG = 'CC0 (original exercise)';
const SRC = 'Original exercise for Biyolista';
const x = (tok, n) => Array.from({ length: n }, () => tok).join(' '); // repeat a token: x('A4:0.5', 8)
const ud = (notes, b = 1) => [...notes, ...notes.slice(0, -1).reverse()].map((n, i, a) => `${n}:${i === a.length - 1 ? 2 : b}`).join(' '); // scale up and down

export default [
  {
    id: 'ex-open-strings', title: 'Open Strings (C G D A)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 70, key: 'C', license: ORIG, source: SRC,
    V: 'C3:1 G3:1 D4:1 A4:1 | A4:1 D4:1 G3:1 C3:1 | C3:2 G3:2 | D4:2 A4:2 | A4:2 D4:2 | G3:2 C3:2 | C3:1 C3:1 G3:1 G3:1 | D4:1 D4:1 A4:1 A4:1',
    A: 'G3:16',
  },
  {
    id: 'ex-long-bows', title: 'Long Bows (whole notes)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 52, key: 'C', license: ORIG, source: SRC,
    V: 'C3:4 | G3:4 | D4:4 | A4:4 | A4:4 | D4:4 | G3:4 | C3:4',
  },
  {
    id: 'ex-string-crossing', title: 'String Crossing Etude (D and A)', composer: 'Exercise', genre: 'etude', level: 'beginner',
    bpm: 80, key: 'D', license: ORIG, source: SRC,
    V: `${x('D4:0.5 A4:0.5', 4)} | ${x('E4:0.5 A4:0.5', 4)} | ${x('F#4:0.5 A4:0.5', 4)} | ${x('G4:0.5 A4:0.5', 4)} | ${x('G3:0.5 D4:0.5', 4)} | ${x('A3:0.5 D4:0.5', 4)} | ${x('B3:0.5 D4:0.5', 4)} | D4:4`,
  },
  {
    id: 'ex-d-major-1', title: 'D Major Scale (one octave)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 80, key: 'D', license: ORIG, source: SRC,
    V: ud(['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5']), A: 'D3+A3:16',
  },
  {
    id: 'ex-g-major-1', title: 'G Major Scale (one octave)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 80, key: 'G', license: ORIG, source: SRC,
    V: ud(['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4']), A: 'G3+D4:16',
  },
  {
    id: 'ex-c-major-1', title: 'C Major Scale (one octave)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 80, key: 'C', license: ORIG, source: SRC,
    V: ud(['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4']), A: 'C3+G3:16',
  },
  {
    id: 'ex-a-major-1', title: 'A Major Scale (one octave)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 80, key: 'A', license: ORIG, source: SRC,
    V: ud(['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G#4', 'A4']), A: 'A3+E4:16',
  },
  {
    id: 'ex-a-minor-1', title: 'A Minor Scale (natural, one octave)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 76, key: 'Am', license: ORIG, source: SRC,
    V: ud(['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4']), A: 'A3+E4:16',
  },
  {
    id: 'ex-c-major-2', title: 'C Major Scale (two octaves)', composer: 'Exercise', genre: 'technique', level: 'intermediate',
    bpm: 84, key: 'C', license: ORIG, source: SRC,
    V: ud(['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 0.5),
  },
  {
    id: 'ex-g-major-2', title: 'G Major Scale (two octaves)', composer: 'Exercise', genre: 'technique', level: 'intermediate',
    bpm: 84, key: 'G', license: ORIG, source: SRC,
    V: ud(['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], 0.5),
  },
  {
    id: 'ex-d-major-2', title: 'D Major Scale (two octaves)', composer: 'Exercise', genre: 'technique', level: 'intermediate',
    bpm: 84, key: 'D', license: ORIG, source: SRC,
    V: ud(['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C#6', 'D6'], 0.5),
  },
  {
    id: 'ex-a-major-2', title: 'A Major Scale (two octaves)', composer: 'Exercise', genre: 'technique', level: 'advanced',
    bpm: 84, key: 'A', license: ORIG, source: SRC,
    V: ud(['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G#4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'G#5', 'A5'], 0.5),
  },
  {
    id: 'ex-shifting', title: 'Shifting: 1st to 3rd Position (A string)', composer: 'Exercise', genre: 'technique', level: 'advanced',
    bpm: 66, key: 'A', license: ORIG, source: SRC,
    V: 'A4:1 B4:1 C#5:1 D5:1 | E5:1 F#5:1 G#5:1 A5:1 | A5:1 G#5:1 F#5:1 E5:1 | D5:1 C#5:1 B4:1 A4:1 | A4:2 E5:2 | A4:2 E5:2 | A4:4',
    A: 'A3+E4:16',
  },
  {
    id: 'ex-double-stops', title: 'Double Stops: Fifths and Sixths', composer: 'Exercise', genre: 'technique', level: 'advanced',
    bpm: 60, key: 'D', license: ORIG, source: SRC,
    V: 'D4+A4:2 E4+B4:2 | F#4+C#5:2 G4+D5:2 | G3+D4:2 A3+E4:2 | B3+F#4:2 C4+G4:2 | D4+B4:2 E4+C#5:2 | D4+A4:4',
  },
  {
    id: 'ex-alto-clef', title: 'Reading the Alto Clef (C clef tune)', composer: 'Exercise', genre: 'technique', level: 'beginner',
    bpm: 80, key: 'C', license: ORIG, source: SRC,
    V: 'C4:1 D4:1 E4:1 F4:1 | G4:2 E4:2 | F4:1 E4:1 D4:1 C4:1 | B3:2 C4:2 | C4:1 E4:1 G4:1 E4:1 | F4:1 A3:1 B3:1 D4:1 | C4:4',
    A: 'C3+G3:4 | C3+G3:4 | G3+D4:4 | C3+G3:4 | C3+G3:4 | G3+D4:4 | C3+G3:4',
  },
  {
    id: 'twinkle-twinkle', title: 'Twinkle, Twinkle, Little Star', composer: 'Traditional', genre: 'nursery', level: 'beginner',
    bpm: 100, key: 'D', license: PD, source: 'Traditional (public domain)',
    V: 'D4:1 D4:1 A4:1 A4:1 | B4:1 B4:1 A4:2 | G4:1 G4:1 F#4:1 F#4:1 | E4:1 E4:1 D4:2 | A4:1 A4:1 G4:1 G4:1 | F#4:1 F#4:1 E4:2 | A4:1 A4:1 G4:1 G4:1 | F#4:1 F#4:1 E4:2 | D4:1 D4:1 A4:1 A4:1 | B4:1 B4:1 A4:2 | G4:1 G4:1 F#4:1 F#4:1 | E4:1 E4:1 D4:2',
    A: 'D3+A3:4 | G3+D4:2 D3+A3:2 | G3+D4:2 D3+A3:2 | A3+E4:2 D3+A3:2 | D3+A3:2 A3+E4:2 | D3+A3:2 A3+E4:2 | D3+A3:2 A3+E4:2 | D3+A3:2 A3+E4:2 | D3+A3:4 | G3+D4:2 D3+A3:2 | G3+D4:2 D3+A3:2 | A3+E4:2 D3+A3:2',
  },
  {
    id: 'hot-cross-buns', title: 'Hot Cross Buns', composer: 'Traditional', genre: 'nursery', level: 'beginner',
    bpm: 100, key: 'D', license: PD, source: 'Traditional (public domain)',
    V: 'F#4:1 E4:1 D4:2 | F#4:1 E4:1 D4:2 | D4:0.5 D4:0.5 D4:0.5 D4:0.5 E4:0.5 E4:0.5 E4:0.5 E4:0.5 | F#4:1 E4:1 D4:2',
    A: 'D3:4 | D3:4 | D3:4 | D3:4',
  },
  {
    id: 'mary-had-a-little-lamb', title: 'Mary Had a Little Lamb', composer: 'Traditional', genre: 'nursery', level: 'beginner',
    bpm: 110, key: 'G', license: PD, source: 'Traditional (public domain)',
    V: 'B3:1 A3:1 G3:1 A3:1 | B3:1 B3:1 B3:2 | A3:1 A3:1 A3:2 | B3:1 D4:1 D4:2 | B3:1 A3:1 G3:1 A3:1 | B3:1 B3:1 B3:1 B3:1 | A3:1 A3:1 B3:1 A3:1 | G3:4',
    A: 'G3:4 | G3:4 | D3:4 | G3:4 | G3:4 | G3:4 | D3:2 D3:2 | G3:4',
  },
  {
    id: 'ode-to-joy', title: 'Ode to Joy', composer: 'L. v. Beethoven', genre: 'classical', level: 'beginner',
    bpm: 100, key: 'D', license: PD, source: 'Beethoven, Symphony No. 9 (public domain)',
    V: 'F#4:1 F#4:1 G4:1 A4:1 | A4:1 G4:1 F#4:1 E4:1 | D4:1 D4:1 E4:1 F#4:1 | F#4:1.5 E4:0.5 E4:2 | F#4:1 F#4:1 G4:1 A4:1 | A4:1 G4:1 F#4:1 E4:1 | D4:1 D4:1 E4:1 F#4:1 | E4:1.5 D4:0.5 D4:2',
    A: 'D3+A3:4 | A3+E4:4 | D3+A3:4 | A3+E4:4 | D3+A3:4 | A3+E4:4 | D3+A3:4 | A3+E4:2 D3+A3:2',
  },
  {
    id: 'lightly-row', title: 'Lightly Row', composer: 'Traditional', genre: 'folk', level: 'beginner',
    bpm: 100, key: 'G', license: PD, source: 'Traditional (public domain)',
    V: 'D4:1 B3:1 B3:2 | C4:1 A3:1 A3:2 | G3:1 A3:1 B3:1 C4:1 | D4:1 D4:1 D4:2 | D4:1 B3:1 B3:2 | C4:1 A3:1 A3:2 | G3:1 B3:1 D4:1 D4:1 | G3:4',
    A: 'G3+D4:4 | D3+A3:4 | G3+D4:4 | G3+D4:4 | G3+D4:4 | D3+A3:4 | G3+D4:4 | G3+D4:4',
  },
  {
    id: 'go-tell-aunt-rhody', title: 'Go Tell Aunt Rhody', composer: 'Traditional', genre: 'folk', level: 'beginner',
    bpm: 96, key: 'G', license: PD, source: 'Traditional (public domain)',
    V: 'B3:1 B3:1 A3:1 G3:1 | A3:2 D4:2 | G3:1 G3:1 A3:1 B3:1 | A3:3 R:1 | B3:1 B3:1 A3:1 G3:1 | A3:2 D4:2 | B3:1 A3:1 G3:1 A3:1 | G3:3 R:1',
    A: 'G3+D4:4 | D3+A3:4 | G3+D4:4 | D3+A3:4 | G3+D4:4 | D3+A3:4 | D3+A3:2 G3+D4:2 | G3+D4:4',
  },
  {
    id: 'long-long-ago', title: 'Long, Long Ago', composer: 'T. H. Bayly', genre: 'folk', level: 'beginner',
    bpm: 92, key: 'D', license: PD, source: 'T. H. Bayly, 1833 (public domain)',
    V: 'A3:1 | D4:1 D4:1 E4:1 F#4:1 | F#4:2 A4:1 A4:1 | G4:1 F#4:1 E4:1 D4:1 | E4:3 A3:1 | D4:1 D4:1 E4:1 F#4:1 | F#4:2 A4:1 A4:1 | B4:1 A4:1 G4:1 E4:1 | D4:3',
    A: 'D3+A3:4 | D3+A3:4 | G3+D4:4 | A3+E4:4 | D3+A3:4 | G3+D4:4 | A3+E4:4 | D3+A3:3',
  },
  {
    id: 'brahms-lullaby', title: 'Brahms Lullaby (Wiegenlied)', composer: 'J. Brahms', genre: 'classical', level: 'intermediate',
    bpm: 72, key: 'G', timeSig: [3, 4], license: PD, source: 'Brahms, Op. 49 No. 4 (public domain)',
    V: 'B3:1 B3:1 D4:1 | B3:1 B3:1 D4:1 | B3:1 D4:1 G4:1 | F#4:2 E4:1 | E4:1 D4:1 A3:1 | B3:1 C4:1 D4:1 | D4:3 | R:3',
    A: 'G3+D4:3 | G3+D4:3 | G3+D4:3 | D3+A3:3 | C3+G3:3 | G3+D4:3 | D3+A3:3 | G3+D4:3',
  },
  {
    id: 'amazing-grace', title: 'Amazing Grace', composer: 'Traditional', genre: 'worship', level: 'beginner',
    bpm: 66, key: 'G', timeSig: [3, 4], license: PD, source: 'Traditional hymn, J. Newton / New Britain (public domain)',
    V: 'D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:2 E4:1 | D4:2 D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | D5:3',
    A: 'G3+D4:3 | G3+D4:3 | C3+G3:3 | G3+D4:3 | G3+D4:3 | G3+D4:3 | C3+G3:3 | G3+D4:3',
  },
  {
    id: 'greensleeves', title: 'Greensleeves', composer: 'Traditional', genre: 'folk', level: 'intermediate',
    bpm: 80, key: 'Am', timeSig: [3, 4], license: PD, source: 'English traditional, c. 1580 (public domain)',
    V: 'A3:1 | C4:2 D4:1 | E4:1.5 F4:0.5 E4:1 | D4:2 B3:1 | G3:1.5 A3:0.5 B3:1 | C4:2 A3:1 | A3:1.5 G#3:0.5 A3:1 | B3:2 G#3:1 | E3:3',
    A: 'A3+E4:3 | A3+E4:3 | C3+G3:3 | G3+D4:3 | G3+D4:3 | A3+E4:3 | E3+B3:3 | E3+B3:3 | A3+E4:3',
  },
  {
    id: 'minuet-in-g', title: 'Minuet in G (simplified)', composer: 'C. Petzold', genre: 'baroque', level: 'intermediate',
    bpm: 120, key: 'G', timeSig: [3, 4], license: PD, source: 'Petzold, Notebook for Anna Magdalena Bach (public domain)',
    V: 'D5:1 G4:0.5 A4:0.5 B4:0.5 C5:0.5 | D5:1 G4:1 G4:1 | E5:1 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 | G5:1 G4:1 G4:1 | C5:1 D5:0.5 C5:0.5 B4:0.5 A4:0.5 | B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5 | F#4:1 G4:0.5 A4:0.5 B4:0.5 G4:0.5 | B4:3',
    A: 'G3+B3:3 | G3+B3:3 | C3+E3:3 | B3+D4:3 | A3+C4:3 | G3+D4:3 | D3+A3:3 | G3+D4:3',
  },
  {
    id: 'canon-in-d', title: 'Canon in D (viola line: the ground)', composer: 'J. Pachelbel', genre: 'baroque', level: 'beginner',
    bpm: 72, key: 'D', license: PD, source: 'Pachelbel, Canon in D (public domain)',
    V: 'D4:2 A3:2 | B3:2 F#3:2 | G3:2 D4:2 | G3:2 A3:2 | D4:2 A3:2 | B3:2 F#3:2 | G3:2 D4:2 | G3:2 A3:2',
    A: 'D3+F#3+A3:4 | B3+D4:4 | G3+B3+D4:4 | G3+B3+D4:2 A3+C#4+E4:2 | D3+F#3+A3:4 | B3+D4:4 | G3+B3+D4:4 | G3+B3+D4:2 A3+C#4+E4:2',
  },
  {
    id: 'jingle-bells', title: 'Jingle Bells (chorus)', composer: 'J. Pierpont', genre: 'holiday', level: 'beginner',
    bpm: 120, key: 'G', license: PD, source: 'J. Pierpont, 1857 (public domain)',
    V: 'B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:0.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:0.5 | C5:1 B4:1 B4:1 B4:0.5 B4:0.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2',
    A: 'G3+B3:4 | G3+B3:4 | G3+B3:4 | G3+B3:4 | C3+E3:4 | G3+B3:4 | D3+A3:2 G3+B3:2 | D3+A3:4',
  },
  {
    id: 'silent-night', title: 'Silent Night', composer: 'F. Gruber', genre: 'holiday', level: 'intermediate',
    bpm: 60, key: 'G', timeSig: [3, 4], license: PD, source: 'F. X. Gruber, 1818 (public domain)',
    V: 'D4:1.5 E4:0.5 D4:1 | B3:3 | D4:1.5 E4:0.5 D4:1 | B3:3 | A4:2 A4:1 | F#4:3 | G4:2 G4:1 | D4:3 | E4:2 E4:1 | G4:1.5 F#4:0.5 E4:1 | D4:1.5 E4:0.5 D4:1 | B3:3 | E4:2 E4:1 | G4:1.5 F#4:0.5 E4:1 | D4:1.5 E4:0.5 D4:1 | B3:3 | A4:2 A4:1 | C5:1.5 A4:0.5 F#4:1 | G4:3 | B4:3 | G4:1 D4:1 B3:1 | D4:1.5 C4:0.5 A3:1 | G3:3',
    A: 'G3+D4:3 | G3+D4:3 | G3+D4:3 | G3+D4:3 | D3+A3:3 | D3+A3:3 | G3+D4:3 | G3+D4:3 | C3+G3:3 | C3+G3:3 | G3+D4:3 | G3+D4:3 | C3+G3:3 | C3+G3:3 | G3+D4:3 | G3+D4:3 | D3+A3:3 | D3+A3:3 | G3+D4:3 | G3+D4:3 | G3+D4:3 | D3+A3:3 | G3+D4:3',
  },
  {
    id: 'waltz-in-d', title: 'Little Waltz in D', composer: 'Exercise', genre: 'waltz', level: 'beginner',
    bpm: 108, key: 'D', timeSig: [3, 4], license: ORIG, source: 'Original tune for Biyolista',
    V: 'D4:2 F#4:1 | A4:2 F#4:1 | G4:2 E4:1 | A4:3 | D4:2 F#4:1 | A4:2 D5:1 | B4:2 G4:1 | A4:3 | F#4:2 A4:1 | D5:2 B4:1 | G4:2 E4:1 | F#4:3 | E4:2 G4:1 | F#4:2 E4:1 | D4:3',
    A: 'D3+A3:3 | D3+A3:3 | G3+D4:3 | A3+E4:3 | D3+A3:3 | D3+A3:3 | G3+D4:3 | A3+E4:3 | D3+A3:3 | G3+D4:3 | C3+G3:3 | D3+A3:3 | A3+E4:3 | D3+A3:3 | D3+A3:3',
  },
  {
    id: 'march-of-the-violas', title: 'March of the Violas', composer: 'Exercise', genre: 'march', level: 'beginner',
    bpm: 112, key: 'G', license: ORIG, source: 'Original tune for Biyolista',
    V: 'G3:1 G3:1 B3:1 D4:1 | G4:2 D4:2 | C4:1 C4:1 E4:1 G4:1 | D4:2 B3:2 | A3:1 A3:1 C4:1 E4:1 | D4:1 B3:1 G3:2 | C4:1 D4:1 E4:1 F#4:1 | G4:4',
    A: 'G3+D4:4 | G3+D4:4 | C3+G3:4 | G3+D4:4 | D3+A3:4 | G3+D4:4 | C3+G3:2 D3+A3:2 | G3+D4:4',
  },
  {
    id: 'jig-in-d', title: 'Little Jig in D', composer: 'Exercise', genre: 'dance', level: 'intermediate',
    bpm: 110, key: 'D', timeSig: [6, 8], license: ORIG, source: 'Original tune for Biyolista',
    V: 'D4:0.5 F#4:0.5 A4:0.5 D5:1.5 | B4:0.5 A4:0.5 G4:0.5 F#4:1.5 | E4:0.5 G4:0.5 B4:0.5 E5:1.5 | C#5:0.5 B4:0.5 A4:0.5 A4:1.5 | D4:0.5 F#4:0.5 A4:0.5 D5:1.5 | B4:0.5 A4:0.5 G4:0.5 F#4:1.5 | G4:0.5 F#4:0.5 E4:0.5 A4:1 G4:0.5 | F#4:1.5 D4:1.5',
    A: 'D3+A3:3 | D3+A3:3 | A3+E4:3 | A3+E4:3 | D3+A3:3 | G3+D4:3 | A3+E4:3 | D3+A3:3',
  },
];
