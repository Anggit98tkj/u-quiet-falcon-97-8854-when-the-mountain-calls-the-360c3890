// When the Mountain Calls: tuning, palette and names in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

export const COLS = 60;
export const ROWS = 28;
export const TILE = 20;
export const VIEW_COLS = 44;
export const VIEW_ROWS = 21;

export const REGIONS = [
  { name: 'Pine Gate', note: 'the trailhead' },
  { name: 'Shrine Hollow', note: 'the clue waits here' },
  { name: 'Scree Slope', note: 'loose stone, hungry goats' },
  { name: 'Bandit Camp', note: 'cutthroats by the fire' },
  { name: 'Dark Hollow', note: 'no light reaches here' },
  { name: 'Wind Gap', note: 'the gale bites' },
  { name: 'Frozen Shelf', note: 'cold that eats the unready' },
  { name: 'Old Watch', note: 'ruined tower, last shelter' },
  { name: 'The Summit', note: 'where the quest ends' },
];

export const QUESTS = [
  {
    id: 'relic',
    title: 'RECOVER THE RELIC',
    goal: 'Find the Sunstone Idol on the Summit and carry it back to Pine Gate.',
    objective: 'Sunstone Idol',
    verb: 'Recover',
  },
  {
    id: 'curse',
    title: 'BREAK THE CURSE',
    goal: 'Ring the Cursed Bell on the Summit, then return to Pine Gate alive.',
    objective: 'Cursed Bell',
    verb: 'Break',
  },
  {
    id: 'beast',
    title: 'DRIVE OUT THE BEAST',
    goal: 'Slay the Mountain Beast on the Summit, then return to Pine Gate alive.',
    objective: 'Mountain Beast',
    verb: 'Drive out',
  },
];

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#171a22',
  panelEdge: '#3a4152',
  text: '#e8e4d8',
  muted: '#9aa3b2',
  dim: '#5d6675',
  gold: '#f2c94c',
  green: '#7ec850',
  red: '#e5534b',
  blue: '#4fc3f7',
  purple: '#c792ea',
  orange: '#f2994a',
  floor: '#b8b0a0',
  floorDim: '#6e6a60',
  wall: '#8a7f6a',
  snow: '#dfe8f2',
};

export const FONT = '"DejaVu Sans Mono", "Courier New", monospace';
export const BEST_KEY = 'mountain-calls.best';
