// The mountain: nine connected regions, the adventurer, the monsters, the
// gear, the quest and the changed pass home. No drawing and no browser here,
// only rules. A turn is one player action; monsters then take theirs.
import { COLS, ROWS, REGIONS } from './config.js';
import { questForSeed } from './quest.js';
import { rollInt } from './random.js';

export const TILE_WALL = '#';
export const TILE_FLOOR = '.';
export const TILE_DOOR = '+';
export const TILE_GATE = '<';
export const TILE_RUBBLE = 'X';
export const TILE_SNOW = ',';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_KILL = 2;
export const EVENT_PICKUP = 4;
export const EVENT_QUEST = 8;
export const EVENT_DEAD = 16;
export const EVENT_WIN = 32;
export const EVENT_CLUE = 64;

const ENEMY_TYPES = {
  goat: { ch: 'g', name: 'mountain goat', hp: 6, dmg: 1, color: '#c9b18a', xp: 5 },
  wolf: { ch: 'w', name: 'grey wolf', hp: 9, dmg: 2, color: '#9aa3b2', xp: 10 },
  bandit: { ch: 'b', name: 'bandit', hp: 12, dmg: 3, color: '#f2994a', xp: 15 },
  wraith: { ch: 's', name: 'snow wraith', hp: 14, dmg: 4, color: '#c792ea', xp: 20 },
  beast: { ch: 'B', name: 'Mountain Beast', hp: 30, dmg: 5, color: '#e5534b', xp: 100 },
};

const REGION_ENEMIES = [
  ['goat'], ['goat', 'wolf'], ['goat', 'wolf'], ['bandit', 'wolf'],
  ['wraith', 'bandit'], ['wolf', 'wraith'], ['wraith'], ['bandit', 'wraith'], ['beast', 'wraith'],
];

function regionOf(x, y) {
  const rx = Math.min(2, Math.floor(x / (COLS / 3)));
  const ry = Math.min(2, Math.floor(y / (ROWS / 3)));
  return ry * 3 + rx + 1;
}

export function createWorld(random, seed) {
  const quest = questForSeed(seed);
  const tiles = [];
  const rooms = [];
  let player = null;
  let enemies = [];
  let items = [];
  let gate = { x: 0, y: 0 };
  let objectivePos = { x: 0, y: 0 };
  let shrinePos = { x: 0, y: 0 };

  const state = {
    seed, quest, turns: 0, kills: 0, score: 0,
    hp: 36, maxHp: 36, potions: 3,
    gear: { torch: false, cloak: false, sword: false, shield: false },
    clueFound: false, objectiveDone: false, returning: false,
    changed: false, dead: false, won: false, deathCause: '',
    log: [], choice: null, storm: false,
  };

  function log(msg) {
    state.log.unshift(msg);
    if (state.log.length > 4) state.log.length = 4;
  }

  function tileAt(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TILE_WALL;
    return tiles[y][x];
  }

  function walkable(x, y) {
    const t = tileAt(x, y);
    return t !== TILE_WALL && t !== TILE_RUBBLE;
  }

  function carveRoom(x0, y0, x1, y1) {
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        tiles[y][x] = random() < 0.12 ? TILE_SNOW : TILE_FLOOR;
      }
    }
  }

  function carveCorridor(x0, y0, x1, y1) {
    let x = x0; let y = y0;
    while (x !== x1) { tiles[y][x] = TILE_FLOOR; x += Math.sign(x1 - x); }
    while (y !== y1) { tiles[y][x] = TILE_FLOOR; y += Math.sign(y1 - y); }
    tiles[y][x] = TILE_FLOOR;
  }

  function freeFloorInRegion(region) {
    for (let tries = 0; tries < 200; tries += 1) {
      const r = rooms[region - 1];
      const x = rollInt(random, r.x0 + 1, r.x1 - 1);
      const y = rollInt(random, r.y0 + 1, r.y1 - 1);
      if (tileAt(x, y) === TILE_FLOOR && !(player && player.x === x && player.y === y)) return { x, y };
    }
    return { x: rooms[region - 1].cx, y: rooms[region - 1].cy };
  }

  function addEnemy(kind, x, y) {
    const t = ENEMY_TYPES[kind];
    enemies.push({ kind, ch: t.ch, name: t.name, hp: t.hp, maxHp: t.hp, dmg: t.dmg, color: t.color, xp: t.xp, x, y });
  }

  function addItem(kind, name, ch, color, x, y) {
    items.push({ kind, name, ch, color, x, y });
  }

  function build() {
    for (let y = 0; y < ROWS; y += 1) {
      tiles[y] = [];
      for (let x = 0; x < COLS; x += 1) tiles[y][x] = TILE_WALL;
    }
    const rw = Math.floor(COLS / 3); const rh = Math.floor(ROWS / 3);
    for (let r = 0; r < 9; r += 1) {
      const gx = (r % 3) * rw; const gy = Math.floor(r / 3) * rh;
      const x0 = gx + 1 + rollInt(random, 0, 2);
      const y0 = gy + 1 + rollInt(random, 0, 1);
      const x1 = gx + rw - 2 - rollInt(random, 0, 2);
      const y1 = gy + rh - 2 - rollInt(random, 0, 1);
      carveRoom(x0, y0, x1, y1);
      rooms.push({ x0, y0, x1, y1, cx: Math.floor((x0 + x1) / 2), cy: Math.floor((y0 + y1) / 2) });
    }
    // Connect regions 1..9 in order, plus two loops so the pass is never a line.
    for (let r = 0; r < 8; r += 1) carveCorridor(rooms[r].cx, rooms[r].cy, rooms[r + 1].cx, rooms[r + 1].cy);
    carveCorridor(rooms[1].cx, rooms[1].cy, rooms[5].cx, rooms[5].cy);
    carveCorridor(rooms[3].cx, rooms[3].cy, rooms[7].cx, rooms[7].cy);
    // Doors where corridors meet room edges are just floor; mark region borders.
    gate = { x: rooms[0].cx, y: rooms[0].cy };
    tiles[gate.y][gate.x] = TILE_GATE;
    shrinePos = freeFloorInRegion(2);
    addItem('clue', 'Shrine Clue', '?', '#f2c94c', shrinePos.x, shrinePos.y);
    objectivePos = freeFloorInRegion(9);
    if (quest.id === 'relic') addItem('relic', 'Sunstone Idol', '*', '#f2c94c', objectivePos.x, objectivePos.y);
    else if (quest.id === 'curse') addItem('bell', 'Cursed Bell', '*', '#c792ea', objectivePos.x, objectivePos.y);
    // Gear, each gated to its own region: torch in 4, cloak in 8, sword in 6, shield in 3.
    const torchSpot = freeFloorInRegion(4); addItem('torch', 'Torch', '/', '#f2994a', torchSpot.x, torchSpot.y);
    const cloakSpot = freeFloorInRegion(8); addItem('cloak', 'Warm Cloak', '[', '#4fc3f7', cloakSpot.x, cloakSpot.y);
    const swordSpot = freeFloorInRegion(6); addItem('sword', 'Iron Sword', '/', '#e8e4d8', swordSpot.x, swordSpot.y);
    const shieldSpot = freeFloorInRegion(3); addItem('shield', 'Wooden Shield', '[', '#7ec850', shieldSpot.x, shieldSpot.y);
    for (let r = 1; r <= 9; r += 1) {
      const count = r === 9 ? 2 : 2;
      for (let i = 0; i < count; i += 1) {
        const p = freeFloorInRegion(r);
        const kinds = REGION_ENEMIES[r - 1];
        addEnemy(kinds[rollInt(random, 0, kinds.length - 1)], p.x, p.y);
      }
    }
    if (quest.id === 'beast') {
      const p = freeFloorInRegion(9);
      addEnemy('beast', p.x, p.y);
      objectivePos = p;
    }
    // Potions scattered along the way.
    for (const r of [2, 5, 7]) {
      const p = freeFloorInRegion(r);
      addItem('potion', 'Healing Potion', '!', '#e5534b', p.x, p.y);
    }
    player = { x: gate.x, y: gate.y + 1, hp: state.hp };
    if (!walkable(player.x, player.y)) player.y = gate.y;
  }

  function enemyAt(x, y) {
    return enemies.find((e) => e.x === x && e.y === y) || null;
  }

  function itemAt(x, y) {
    return items.find((i) => i.x === x && i.y === y) || null;
  }

  function sightRadius() {
    const region = regionOf(player.x, player.y);
    if (region === 5 && !state.gear.torch) return 4;
    return state.gear.torch ? 12 : 10;
  }

  function applyReturnChange() {
    if (state.changed) return;
    state.changed = true; state.returning = true; state.storm = true;
    // Rockfall seals the direct corridor between regions 5 and 6: find its
    // midpoint tiles and turn them to rubble, and open the long way round.
    const midX = Math.floor((rooms[4].cx + rooms[5].cx) / 2);
    const midY = Math.floor((rooms[4].cy + rooms[5].cy) / 2);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const x = midX + dx; const y = midY + dy;
        if (tileAt(x, y) === TILE_FLOOR && !(x === player.x && y === player.y)) tiles[y][x] = TILE_RUBBLE;
      }
    }
    // The storm drives new wraiths onto the pass.
    for (const r of [4, 6, 8]) {
      const p = freeFloorInRegion(r);
      addEnemy('wraith', p.x, p.y);
    }
    log('ROCKFALL! The direct pass is sealed with rubble. Find the long way home.');
    log('A storm rises. New wraiths stalk the changed pass.');
  }

  function completeObjective() {
    state.objectiveDone = true;
    if (quest.id === 'relic') log('You lift the Sunstone Idol. It is warm as a coal. Now RUN home.');
    else if (quest.id === 'curse') log('The bell rings once, clear and cold. The curse breaks. Now RUN home.');
    else log('The Mountain Beast falls. The pass is free. Now RUN home.');
    applyReturnChange();
  }

  function damagePlayer(amount, cause) {
    const blocked = state.gear.shield ? 1 : 0;
    const taken = Math.max(1, amount - blocked);
    state.hp -= taken;
    player.hp = state.hp;
    if (state.hp <= 0) {
      state.hp = 0; state.dead = true; state.deathCause = cause;
      log(`You die: ${cause}.`);
      return EVENT_DEAD;
    }
    return EVENT_HIT;
  }

  function monsterTurn() {
    let events = EVENT_NONE;
    for (let index = 0; index < enemies.length; index += 1) {
      const e = enemies[index];
      if (state.dead || state.won) break;
      // Monsters are slower than the adventurer: each one acts every
      // other turn, so a careful player can outrun or outfight them.
      if ((state.turns + index) % 2 === 1) continue;
      const dist = Math.abs(e.x - player.x) + Math.abs(e.y - player.y);
      if (dist === 1) {
        events |= damagePlayer(e.dmg, `slain by a ${e.name}`);
        continue;
      }
      if (dist > 4) continue;
      const dx = Math.sign(player.x - e.x); const dy = Math.sign(player.y - e.y);
      const stepX = Math.abs(player.x - e.x) >= Math.abs(player.y - e.y);
      const nx = e.x + (stepX ? dx : 0); const ny = e.y + (stepX ? 0 : dy);
      if (walkable(nx, ny) && !enemyAt(nx, ny) && !(nx === player.x && ny === player.y)) { e.x = nx; e.y = ny; }
    }
    return events;
  }

  function attack(enemy) {
    const base = state.gear.sword ? 9 : 5;
    const dmg = base + rollInt(random, 0, 3);
    enemy.hp -= dmg;
    log(`You hit the ${enemy.name} for ${dmg}.`);
    if (enemy.hp <= 0) {
      enemies = enemies.filter((e) => e !== enemy);
      state.kills += 1; state.score += enemy.xp;
      log(`The ${enemy.name} falls. +${enemy.xp} score.`);
      if (enemy.kind === 'beast' && quest.id === 'beast') completeObjective();
      return EVENT_KILL;
    }
    return EVENT_NONE;
  }

  // One player turn. Returns event flags. `action` is {type:'move',dx,dy} or
  // {type:'wait'} | {type:'pickup'} | {type:'potion'}.
  function turn(action) {
    if (state.dead || state.won) return EVENT_NONE;
    let events = EVENT_NONE;
    state.turns += 1;
    if (action.type === 'move') {
      const nx = player.x + action.dx; const ny = player.y + action.dy;
      const foe = enemyAt(nx, ny);
      if (foe) {
        // Bump to attack: the ordinary encounter's choice is fight, and the
        // cost of fighting is the hit you take back.
        events |= attack(foe);
      } else if (walkable(nx, ny)) {
        player.x = nx; player.y = ny;
      } else {
        log(tileAt(nx, ny) === TILE_RUBBLE ? 'Rubble blocks the way. The pass has changed.' : 'Solid rock.');
      }
    } else if (action.type === 'pickup') {
      const item = itemAt(player.x, player.y);
      if (!item) log('Nothing here to take.');
      else if (item.kind === 'clue') {
        items = items.filter((i) => i !== item);
        state.clueFound = true; events |= EVENT_CLUE;
        log('CLUE READ: ' + quest.clueShort);
      } else if (item.kind === 'torch') { items = items.filter((i) => i !== item); state.gear.torch = true; events |= EVENT_PICKUP; log('You take the TORCH. The dark no longer blinds you.'); }
      else if (item.kind === 'cloak') { items = items.filter((i) => i !== item); state.gear.cloak = true; events |= EVENT_PICKUP; log('You take the WARM CLOAK. The cold loses its teeth.'); }
      else if (item.kind === 'sword') { items = items.filter((i) => i !== item); state.gear.sword = true; events |= EVENT_PICKUP; log('You take the IRON SWORD. Your blows bite deeper.'); }
      else if (item.kind === 'shield') { items = items.filter((i) => i !== item); state.gear.shield = true; events |= EVENT_PICKUP; log('You take the WOODEN SHIELD. Blows hurt 1 less.'); }
      else if (item.kind === 'potion') { items = items.filter((i) => i !== item); state.potions += 1; events |= EVENT_PICKUP; log('You pocket a healing potion.'); }
      else if (item.kind === 'relic') { items = items.filter((i) => i !== item); events |= EVENT_QUEST; completeObjective(); }
      else if (item.kind === 'bell') { items = items.filter((i) => i !== item); events |= EVENT_QUEST; completeObjective(); }
    } else if (action.type === 'potion') {
      if (state.potions <= 0) log('No potions left.');
      else if (state.hp >= state.maxHp) log('Already at full health.');
      else { state.potions -= 1; state.hp = Math.min(state.maxHp, state.hp + 15); player.hp = state.hp; log('You drink. +15 HP.'); }
    }
    // The mountain itself fights back: cold without a cloak, dark without a torch.
    const region = regionOf(player.x, player.y);
    if (region === 7 && !state.gear.cloak && state.turns % 3 === 0) {
      events |= damagePlayer(1, 'frozen on the Frozen Shelf without a cloak');
      if (!(events & EVENT_DEAD)) log('The cold bites. -1 HP. (A Warm Cloak would stop this.)');
    }
    if (!state.dead) events |= monsterTurn();
    // Catching your breath: slow healing when nothing is beside you.
    if (!state.dead && !state.won && state.turns % 5 === 0 && state.hp < state.maxHp) {
      const near = enemies.some((e) => Math.abs(e.x - player.x) + Math.abs(e.y - player.y) <= 1);
      if (!near) { state.hp += 1; player.hp = state.hp; }
    }
    // Winning: stand on the gate, quest done, on the way home.
    if (!state.dead && state.returning && player.x === gate.x && player.y === gate.y) {
      state.won = true; events |= EVENT_WIN;
      state.score += 100;
      log('You step through Pine Gate, alive, quest done. THE MOUNTAIN LETS YOU GO.');
    }
    state.choice = null;
    const foe = enemies.find((e) => Math.abs(e.x - player.x) + Math.abs(e.y - player.y) === 1);
    if (foe && !state.dead && !state.won) {
      state.choice = {
        enemy: foe.name, enemyHp: foe.hp, enemyMax: foe.maxHp,
        options: ['Attack (bump into it)', 'Drink potion (E) if hurt', 'Lure it to a doorway', 'Wait (.) and let it come'],
      };
    }
    return events;
  }

  function reset() {
    enemies = []; items = []; rooms.length = 0;
    state.turns = 0; state.kills = 0; state.score = 0;
    state.hp = 36; state.potions = 3;
    state.gear = { torch: false, cloak: false, sword: false, shield: false };
    state.clueFound = false; state.objectiveDone = false; state.returning = false;
    state.changed = false; state.dead = false; state.won = false; state.deathCause = '';
    state.log = []; state.choice = null; state.storm = false;
    build();
    log(`Seed ${seed}. Quest: ${quest.title}.`);
    log('Reach Region 9, the Summit. Find the shrine clue in Region 2 first.');
  }

  build();
  log(`Seed ${seed}. Quest: ${quest.title}.`);
  log('Reach Region 9, the Summit. Find the shrine clue in Region 2 first.');

  return {
    state, reset, turn,
    get tiles() { return tiles; },
    get player() { return player; },
    get enemies() { return enemies; },
    get items() { return items; },
    get gate() { return gate; },
    get rooms() { return rooms; },
    tileAt, regionOf, sightRadius, enemyAt, itemAt,
  };
}
