// Screenshot scenes behind ?shot=start|play|return|end. Each one plays the
// real rules forward from a fresh world, steering the adventurer with a
// simple greedy walk (step toward a target tile, bump-attacking anything in
// the way), so every frame is what a short real game looks like and the same
// seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Dijkstra path over walkable tiles. An enemy's tile costs extra (the walk
// fights through it) instead of blocking the only corridor, so a guarded
// 1-wide corridor is a fight, never a dead end.
function findPath(world, tx, ty) {
  const start = world.player;
  if (start.x === tx && start.y === ty) return [];
  const key = (x, y) => y * 60 + x;
  const cost = new Map([[key(start.x, start.y), 0]]);
  const prev = new Map([[key(start.x, start.y), null]]);
  const open = [[0, start.x, start.y]];
  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i += 1) if (open[i][0] < open[best][0]) best = i;
    const [c, x, y] = open.splice(best, 1)[0];
    if (c > (cost.get(key(x, y)) ?? Infinity)) continue;
    if (x === tx && y === ty) {
      const steps = [[x, y]];
      let cur = [x, y];
      while (!(cur[0] === start.x && cur[1] === start.y)) {
        cur = prev.get(key(cur[0], cur[1]));
        steps.unshift(cur);
      }
      return steps.slice(1);
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= 60 || ny >= 28) continue;
      const t = world.tileAt(nx, ny);
      if (t === '#' || t === 'X') continue;
      const stepCost = world.enemyAt(nx, ny) ? 6 : 1;
      const nc = c + stepCost;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        prev.set(key(nx, ny), [x, y]);
        open.push([nc, nx, ny]);
      }
    }
  }
  return null;
}

// Walk toward (tx,ty) one turn at a time along a BFS path; attack foes
// that block the next step. Drinks a potion when badly hurt, as a careful
// player would.
function walkTo(world, tx, ty, maxTurns) {
  for (let i = 0; i < maxTurns; i += 1) {
    const p = world.player;
    if (p.x === tx && p.y === ty) return true;
    if (world.state.dead || world.state.won) return false;
    if (world.state.hp <= 12 && world.state.potions > 0) { world.turn({ type: 'potion' }); continue; }
    const path = findPath(world, tx, ty);
    if (!path || path.length === 0) return false;
    const [nx, ny] = path[0];
    world.turn({ type: 'move', dx: Math.sign(nx - p.x), dy: Math.sign(ny - p.y) });
  }
  return world.player.x === tx && world.player.y === ty;
}

// Walk to the tile beside (tx,ty), then bump-attack whatever stands there
// until it falls or the walker dies.
function walkBesideAndFight(world, tx, ty, maxTurns) {
  for (let i = 0; i < maxTurns; i += 1) {
    if (world.state.dead || world.state.won) return false;
    if (world.state.objectiveDone) return true;
    const foe = world.enemies.find((e) => e.x === tx && e.y === ty);
    if (!foe) return true;
    const p = world.player;
    const dist = Math.abs(p.x - tx) + Math.abs(p.y - ty);
    if (world.state.hp <= 12 && world.state.potions > 0) { world.turn({ type: 'potion' }); continue; }
    if (dist === 1) { world.turn({ type: 'move', dx: Math.sign(tx - p.x), dy: Math.sign(ty - p.y) }); continue; }
    // Nearest free tile beside the foe.
    let best = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ax = tx + dx; const ay = ty + dy;
      if (world.tileAt(ax, ay) === '#' || world.tileAt(ax, ay) === 'X') continue;
      if (world.enemyAt(ax, ay)) continue;
      const d = Math.abs(ax - p.x) + Math.abs(ay - p.y);
      if (!best || d < best.d) best = { d, x: ax, y: ay };
    }
    if (!best) return false;
    if (!walkTo(world, best.x, best.y, 60)) return false;
  }
  return world.state.objectiveDone;
}

function pickupHere(world) {
  world.turn({ type: 'pickup' });
}

function stageClueAndGear(world) {
  // Shrine clue in Region 2, then the torch in Region 4.
  const items = world.items.slice();
  const clue = items.find((i) => i.kind === 'clue');
  if (clue) { walkTo(world, clue.x, clue.y, 400); pickupHere(world); }
  const torch = world.items.find((i) => i.kind === 'torch');
  if (torch) { walkTo(world, torch.x, torch.y, 400); pickupHere(world); }
  const sword = world.items.find((i) => i.kind === 'sword');
  if (sword) { walkTo(world, sword.x, sword.y, 400); pickupHere(world); }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    stageClueAndGear(world);
    // Walk beside a living enemy and stop there: an ordinary encounter with
    // a real choice on screen. Try a few foes until one is beside us.
    for (let attempt = 0; attempt < 4 && !world.state.choice; attempt += 1) {
      if (world.state.dead) break;
      let foe = null; let best = Infinity;
      for (const e of world.enemies) {
        const d = Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y);
        if (d > 1 && d < best) { best = d; foe = e; }
      }
      if (!foe) break;
      const p = world.player;
      const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
        .filter((s) => world.tileAt(s.x, s.y) !== '#' && world.tileAt(s.x, s.y) !== 'X' && !world.enemyAt(s.x, s.y));
      spots.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
      if (spots[0]) walkTo(world, spots[0].x, spots[0].y, 300);
      if (world.state.choice) break;
      // The foe we walked to may have died on the way: wait a turn so a
      // nearby foe can step beside us instead.
      world.turn({ type: 'wait' });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'return') {
    stageClueAndGear(world);
    // Reach the Summit objective, complete it, then step back toward home:
    // the rockfall and the storm are now on screen.
    const objective = world.items.find((i) => i.kind === 'relic' || i.kind === 'bell');
    const beast = world.enemies.find((e) => e.kind === 'beast');
    if (objective) { walkTo(world, objective.x, objective.y, 800); pickupHere(world); }
    else if (beast) walkBesideAndFight(world, beast.x, beast.y, 400);
    if (world.state.objectiveDone && !world.state.dead) {
      // Head home, but stop mid-pass: the return shot shows the changed
      // pass (rockfall, storm, new wraiths), not the victory screen.
      walkTo(world, world.gate.x, world.gate.y, 60);
    }
    return { screen: world.state.dead || world.state.won ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    stageClueAndGear(world);
    const objective = world.items.find((i) => i.kind === 'relic' || i.kind === 'bell');
    const beast = world.enemies.find((e) => e.kind === 'beast');
    if (objective) { walkTo(world, objective.x, objective.y, 800); pickupHere(world); }
    else if (beast) walkBesideAndFight(world, beast.x, beast.y, 400);
    if (!world.state.dead && world.state.objectiveDone) {
      walkTo(world, world.gate.x, world.gate.y, 900);
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // start: the title screen over a fresh mountain.
  return { screen: SCREEN_TITLE, best: 0 };
}
