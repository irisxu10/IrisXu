/* ==========================================================================
   ADAPTIVE SURFACES — CONTENT (the single source)
   --------------------------------------------------------------------------
   Every visible word, every artwork path and every feature position lives
   here. The banknote images are Iris's final artwork, rendered from
   assets/source/XX_Oberthur [Print1].pdf (see assets/README.md).
   ========================================================================== */

window.AS = window.AS || {};

/* --------------------------------------------------------------------------
   ARTWORK — one folder per denomination, derived once from the source PDF.
     <side>-master.png   lossless master (1505 × 860; upright backs 860 × 1505)
     <side>.jpg          full-size web image
     <side>-960.jpg      mid / mobile
     <side>-420.jpg      thumbnail
   side = front | back (as printed on the sheet) | back-portrait (upright, to read)
   -------------------------------------------------------------------------- */
const art = (id) => {
  const set = (s) => ({
    master: `assets/specimen/${id}/${s}-master.png`,
    full: `assets/specimen/${id}/${s}.jpg`,
    mid: `assets/specimen/${id}/${s}-960.jpg`,
    thumb: `assets/specimen/${id}/${s}-420.jpg`,
  });
  return { front: set('front'), back: set('back'), upright: set('back-portrait') };
};

/* the note's true proportion: 378 × 216 pt (5.25 × 3 in) */
AS.ASPECT = 1.75;

/* --------------------------------------------------------------------------
   FEATURES — measured on the final artwork, in percent of the note's width
   and height (front, as printed). The back mirrors the front (the sheet
   turns about its vertical axis), so its watermark sits on the right.
   Only the categories documented for the project are named on screen.
   -------------------------------------------------------------------------- */
const FRONT_COMMON = {
  watermark: { x: 3.5, y: 25, w: 20.5, h: 50 },
  thread: { x: 28.2, band: { x: 25, w: 7 } },     // centre line of the windows; the light band around them
};

AS.notes = [
  {
    id: 'turtle', value: '1', species: 'Turtle', phrase: 'Shield. Endure. Survive.',
    sentence: 'It carries its protection with it through the open water.',
    palette: ['#056042', '#093F2B', '#178365', '#529F80', '#91B797', '#D8E0D5'],
    art: art('turtle'),
    features: {
      ...FRONT_COMMON,
      windows: [[3, 21], [30, 48], [48, 65.5], [79, 96]],
      tactile: [{ x: 96.8, y: 7 }],
      eye: { x: 75.5, y: 53 },
      skin: { x: 50, y: 36, label: 'Head scutes' },
      watermarkImage: 'Shell plates',
      windowMotif: 'Clustered plates',
    },
  },
  {
    id: 'thorny', value: '5', species: 'Thorny Devil', phrase: 'Collect. Channel. Sustain.',
    sentence: 'In a dry land, its skin gathers moisture and channels it.',
    palette: ['#835328', '#AA692C', '#643717', '#A2845D', '#CF8C45', '#E4DBD0'],
    art: art('thorny'),
    features: {
      ...FRONT_COMMON,
      windows: [[3, 21], [32.5, 49.5], [50, 67.5], [79, 96]],
      tactile: [{ x: 96.8, y: 7 }, { x: 96.8, y: 17 }],
      eye: { x: 72.7, y: 51 },
      skin: { x: 61, y: 21, label: 'Spines' },
      watermarkImage: 'Spined crest',
      windowMotif: 'Converging channels',
    },
  },
  {
    id: 'chameleon', value: '10', species: 'Chameleon', phrase: 'Sense. Shift. Blend.',
    sentence: 'It reads its surroundings and shifts its colour, region by region.',
    palette: ['#5A356D', '#492457', '#745888', '#A2648D', '#923D5D', '#DDD5D9'],
    art: art('chameleon'),
    features: {
      ...FRONT_COMMON,
      windows: [[3, 21], [32, 49.5], [50.5, 67], [79, 96]],
      tactile: [{ x: 93.2, y: 12 }, { x: 96.8, y: 7 }, { x: 96.8, y: 17 }],
      eye: { x: 75, y: 45 },
      skin: { x: 50, y: 66, label: 'Scale field' },
      watermarkImage: 'Coiled spiral',
      windowMotif: 'Dot matrix',
    },
  },
  {
    id: 'gecko', value: '20', species: 'Gecko', phrase: 'Hold. Release. Move.',
    sentence: 'It holds sheer surfaces through countless small points of contact.',
    palette: ['#8B090D', '#B22D1D', '#6E0309', '#DE4D19', '#CB644E', '#E8D7D1'],
    art: art('gecko'),
    features: {
      ...FRONT_COMMON,
      windows: [[3, 21], [32, 49.5], [50.5, 67], [78, 95.5]],
      tactile: [{ x: 93.6, y: 7 }, { x: 96.8, y: 7 }, { x: 93.6, y: 17 }, { x: 96.8, y: 17 }],
      eye: { x: 75.5, y: 45 },
      skin: { x: 50, y: 42, label: 'Granular scales' },
      watermarkImage: 'Gecko foot',
      windowMotif: 'Toe-pad ridges',
    },
  },
  {
    id: 'snake', value: '100', species: 'Snake', phrase: 'Shed. Renew. Grow.',
    sentence: 'It grows by leaving behind the surface it has outgrown.',
    palette: ['#0D4F5C', '#1D737F', '#2A9EAC', '#54857F', '#7FAFB1', '#DAE3E2'],
    art: art('snake'),
    features: {
      ...FRONT_COMMON,
      windows: [[20.5, 38], [55, 72.5], [79, 96]],
      tactile: [{ x: 96.5, y: 7 }, { x: 96.5, y: 15 }, { x: 96.5, y: 30 }, { x: 96.5, y: 39.5 }, { x: 96.5, y: 70 }],
      eye: { x: 70.5, y: 46 },
      skin: { x: 86, y: 62, label: 'Overlapping scales' },
      watermarkImage: 'Scale field',
      windowMotif: 'Paired loops',
    },
  },
];
AS.note = (id) => AS.notes.find((n) => n.id === id);

/* --------------------------------------------------------------------------
   CHAPTERS — one grammar for all five (LOCK):
   field → approach → surface → behaviour → translation → specimen → inspect.
   `at` = where each phase begins (0–1 of the chapter's scroll length).
   Only the words and the habitat change (CHANGE).
   -------------------------------------------------------------------------- */
const PHASE_AT = { field: 0.00, approach: 0.12, surface: 0.29, behaviour: 0.43, translation: 0.56, specimen: 0.79, inspect: 0.90 };
const LABEL = { field: 'Field', approach: 'Approach', surface: 'Surface', behaviour: 'Behaviour', translation: 'Translation', specimen: 'Specimen', inspect: 'Inspection' };
const phases = (t) => Object.keys(PHASE_AT).map((id) => ({ id, at: PHASE_AT[id], label: LABEL[id], text: t[id] || '' }));
const SPECIMEN_LINE = 'The line becomes<br>the banknote.';

AS.chapter = {
  length: 8,                 // scroll length of every chapter, in viewport heights
  turtle: {
    phases: phases({
      field: 'Open water. The light arrives<br>filtered, and never stops moving.',
      approach: 'Over the sand the light<br>breaks into a moving net.',
      surface: 'A shell —<br>plates fitted edge to edge.',
      behaviour: 'Shield.<br>The current parts around a protected space.',
      translation: 'The curves of the light are measured,<br>then engraved.',
      specimen: SPECIMEN_LINE,
    }),
    hint: { pointer: 'Move through the water', touch: 'Touch and hold the water' },
  },
  thorny: {
    phases: phases({
      field: 'Red earth under a hard sun.<br>Nothing here is wasted.',
      approach: 'Closer, the ground is grain,<br>ridge and dry channel.',
      surface: 'A skin of spines,<br>with grooves between them.',
      behaviour: 'Collect. Channel.<br>The grooves lead moisture inward.',
      translation: 'Ridges become contours;<br>channels become engraved line.',
      specimen: SPECIMEN_LINE,
    }),
    hint: { pointer: 'Draw across the ground', touch: 'Touch and hold the ground' },
  },
  chameleon: {
    phases: phases({
      field: 'Under the canopy,<br>light comes through in pieces.',
      approach: 'Leaves resolve into planes,<br>veins and branches.',
      surface: 'A coiled tail;<br>a field of small scales.',
      behaviour: 'Sense. Shift.<br>Colour moves slowly, one region at a time.',
      translation: 'Vein, branch and scale<br>become one engraved network.',
      specimen: SPECIMEN_LINE,
    }),
    hint: { pointer: 'Rest on a leaf', touch: 'Touch and hold a leaf' },
  },
  gecko: {
    phases: phases({
      field: 'Night. A vertical surface of stone,<br>lit from one side.',
      approach: 'Closer, the wall resolves into grain,<br>fracture and points of contact.',
      surface: 'A gecko holds on —<br>through many small points of contact.',
      behaviour: 'Hold. Release. Move.<br>Many small contacts, never one grip.',
      translation: 'The surface is measured,<br>then engraved.',
      specimen: SPECIMEN_LINE,
    }),
    hint: { pointer: 'Move across the surface', touch: 'Touch and hold the surface' },
  },
  snake: {
    phases: phases({
      field: 'Low ground — rock and grass<br>in a cool, low light.',
      approach: 'The terrain runs<br>in long, unbroken contours.',
      surface: 'Scale after scale,<br>in continuous rows.',
      behaviour: 'Shed. Renew.<br>The surface leaves an old layer behind.',
      translation: 'Contour, scale and lateral line<br>become one security rhythm.',
      specimen: SPECIMEN_LINE,
    }),
    hint: { pointer: 'Move along the ground', touch: 'Touch and drag along the ground' },
  },
};

/* --------------------------------------------------------------------------
   INSPECTION — the same five modes for every denomination (LOCK).
   TILT and LIGHT are ways of looking at the printed image; they do not
   claim a production technology.
   -------------------------------------------------------------------------- */
AS.inspect = {
  modes: [
    { id: 'look',    key: '1', label: 'Look',         note: 'The final artwork.' },
    { id: 'surface', key: '2', label: 'Surface',      note: 'Move the loupe across the note, or choose a detail.' },
    { id: 'tilt',    key: '3', label: 'Tilt',         note: 'Drag across the note, or use ← →. Light glances over the thread windows and tactile marks.' },
    { id: 'light',   key: '4', label: 'Light',        note: 'Press and hold the note against the light: watermark area and security thread.' },
    { id: 'turn',    key: '5', label: 'Front / Back', note: 'One sheet, two designed surfaces.' },
  ],
  holdKey: 'Press 4 again to hold the light.',
  labels: {
    front: 'Front',
    back: 'Back',
    thread: 'Security thread',
    windows: 'Thread windows',
    watermark: 'Watermark area',
    tactile: 'Tactile marks',
    eye: 'Eye',
  },
};

/* --------------------------------------------------------------------------
   COMPARE — two denominations at a time, one category at a time.
   Regions are percent of the front (or of the upright back).
   -------------------------------------------------------------------------- */
AS.compare = {
  categories: [
    { id: 'surface',   label: 'Surface',   side: 'front', region: 'eye',
      text: 'The eye side carries the animal’s surface at close range.' },
    { id: 'color',     label: 'Colour',    side: 'front', region: null,
      text: 'One palette per denomination, sampled from the printed note.' },
    { id: 'watermark', label: 'Watermark', side: 'front', region: { x: 1.5, y: 18, w: 24.5, h: 64 },
      text: 'The same oval on every note; the image inside it changes.' },
    { id: 'thread',    label: 'Thread',    side: 'front', region: { x: 23.5, y: 0, w: 9.5, h: 100 },
      text: 'One position for the thread; each window carries its own motif.' },
    { id: 'pattern',   label: 'Pattern',   side: 'front', region: { x: 30, y: 58, w: 36, h: 42 },
      text: 'Transparent linework, drawn from each habitat’s own geometry.' },
    { id: 'strategy',  label: 'Biological strategy', side: 'upright', region: null,
      text: 'The full-body side: three words for one way of meeting the world.' },
  ],
  defaults: ['gecko', 'snake'],
};

/* --------------------------------------------------------------------------
   SECURITY / SURFACE — the shared system, shown across all five notes.
   -------------------------------------------------------------------------- */
AS.security = [
  { id: 'watermark', label: 'Watermark area', region: { x: 1.5, y: 18, w: 24.5, h: 64 },
    text: 'An oval at the left of every front. The image inside it changes with the animal.' },
  { id: 'thread', label: 'Security thread', region: { x: 23.5, y: 0, w: 9.5, h: 100 },
    text: 'A vertical thread with windows, in the same place on every note.' },
  { id: 'tactile', label: 'Tactile marks', region: { x: 89, y: 0, w: 11, h: 76 },
    text: 'One to five marks at the upper right: one more for each step in value.' },
  { id: 'linework', label: 'Security linework', region: { x: 34, y: 60, w: 30, h: 40 },
    text: 'Fine, transparent linework that crosses the animal and its ground.' },
  { id: 'numeral', label: 'Denomination', region: { x: 0, y: 0, w: 26, h: 26 },
    text: 'The value at upper left and lower right, in one typeface across the series.' },
];

/* --------------------------------------------------------------------------
   TEXT
   -------------------------------------------------------------------------- */
AS.copy = {
  mark: 'Adaptive Surfaces',

  opening: {
    title: 'Adaptive Surfaces',
    line: 'A banknote series shaped by how living surfaces<br>respond to their environments.',
    cue: 'Scroll',
  },

  system: {
    kicker: 'One format · five surfaces',
    title: 'Five animals.<br>One system.',
    lock: '<b>Shared</b> format, denomination hierarchy, watermark area, thread, tactile marks, inspection.',
    change: '<b>Adapts</b> habitat, light, line, colour, surface.',
    grammar: ['Field', 'Approach', 'Surface', 'Behaviour', 'Translation', 'Specimen', 'Inspection'],
  },

  series: {
    kicker: 'The series',
    title: 'One family',
    front: 'Fronts',
    back: 'Backs',
    lock: '<b>Shared</b> size, layout, watermark, thread, numerals.',
    change: '<b>Adapts</b> animal, palette, linework, the motif in each window.',
  },

  compare: {
    kicker: 'Compare',
    title: 'Two at a time',
    a: 'First note',
    b: 'Second note',
  },

  security: {
    kicker: 'Security · surface',
    title: 'One shared system',
    note: 'Features are named by category only. No production process is implied by the images.',
  },

  specimens: {
    kicker: 'Final specimens',
    title: 'Ten surfaces',
  },

  detail: {
    close: 'Close',
    zoom: 'Zoom in',
    fit: 'Fit',
    prev: 'Previous',
    next: 'Next',
    hint: 'Drag or arrow keys to move · + / − to zoom · Esc to close',
  },

  closing: {
    quote: '“Adaptation is not about becoming the same —<br>it is about finding your own way to belong.”',
    values: '1 · 5 · 10 · 20 · 100',
  },
};
