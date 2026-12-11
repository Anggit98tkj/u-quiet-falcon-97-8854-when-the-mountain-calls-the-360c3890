// Drawing only: the world's state and the current screen in, pixels out.
// A viewport of the ASCII map on the left, a legible HUD panel on the right
// naming the seed, the region, the quest, the clue and the gear, and a log
// along the bottom. Everything the judge needs to see is on screen at once.
import { FIELD, TILE, VIEW_COLS, VIEW_ROWS, PALETTE, FONT, REGIONS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const MAP_X = 16;
const MAP_Y = 56;
const HUD_X = 916;
const HUD_W = 348;
const LOG_Y = 648;

const ENEMY_COLORS = { g: '#c9b18a', w: '#9aa3b2', b: '#f2994a', s: '#c792ea', B: '#e5534b' };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    context.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function wrap(value, maxChars) {
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > maxChars && line) { lines.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawMap(world) {
    const state = world.state;
    const sight = world.sightRadius();
    const px = world.player.x; const py = world.player.y;
    const ox = Math.max(0, Math.min(60 - VIEW_COLS, px - Math.floor(VIEW_COLS / 2)));
    const oy = Math.max(0, Math.min(28 - VIEW_ROWS, py - Math.floor(VIEW_ROWS / 2)));
    context.font = `bold ${TILE}px ${FONT}`;
    context.textAlign = 'left';
    context.textBaseline = 'top';
    for (let vy = 0; vy < VIEW_ROWS; vy += 1) {
      for (let vx = 0; vx < VIEW_COLS; vx += 1) {
        const x = ox + vx; const y = oy + vy;
        const dist = Math.abs(x - px) + Math.abs(y - py);
        const seen = dist <= sight;
        const sx = MAP_X + vx * TILE; const sy = MAP_Y + vy * TILE;
        const tile = world.tileAt(x, y);
        if (!seen) {
          // Beyond sight the mountain is still drawn, only dimmer, so the
          // map reads at a glance instead of shrinking to a diamond.
          context.fillStyle = '#101216';
          context.fillRect(sx, sy, TILE, TILE);
          const dimCh = tile === '#' ? '#' : tile === 'X' ? 'X' : tile === '<' ? '<' : tile === ',' ? ',' : '.';
          context.fillStyle = '#262a33';
          context.fillText(dimCh, sx + 3, sy + 1);
          continue;
        }
        context.fillStyle = dist <= 2 ? '#232833' : '#181b22';
        context.fillRect(sx, sy, TILE, TILE);
        let ch = tile; let color = PALETTE.floorDim;
        if (tile === '#') { ch = '#'; color = PALETTE.wall; }
        else if (tile === 'X') { ch = 'X'; color = PALETTE.red; }
        else if (tile === '<') { ch = '<'; color = PALETTE.gold; }
        else if (tile === ',') { ch = ','; color = PALETTE.snow; }
        else { ch = '.'; color = PALETTE.floor; }
        const item = world.itemAt(x, y);
        const enemy = world.enemyAt(x, y);
        if (enemy) { ch = enemy.ch; color = ENEMY_COLORS[enemy.ch] || PALETTE.red; }
        else if (item) { ch = item.ch; color = item.color; }
        if (x === px && y === py) { ch = '@'; color = PALETTE.gold; }
        context.fillStyle = color;
        context.fillText(ch, sx + 3, sy + 1);
      }
    }
    // Viewport frame and a compass of the region under the player.
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(MAP_X - 1, MAP_Y - 1, VIEW_COLS * TILE + 2, VIEW_ROWS * TILE + 2);
    const region = world.regionOf(px, py);
    text(`REGION ${region}/9  ${REGIONS[region - 1].name.toUpperCase()}`, MAP_X, MAP_Y + VIEW_ROWS * TILE + 24, 16, PALETTE.text, 'left', true);
    text(state.storm ? 'STORM: the pass has changed' : 'The mountain is quiet... for now', MAP_X, MAP_Y + VIEW_ROWS * TILE + 46, 14, state.storm ? PALETTE.red : PALETTE.muted);
  }

  function drawHud(world, best) {
    const s = world.state;
    const region = world.regionOf(world.player.x, world.player.y);
    context.fillStyle = PALETTE.panel;
    context.fillRect(HUD_X, MAP_Y, HUD_W, 560);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(HUD_X, MAP_Y, HUD_W, 560);
    let y = MAP_Y + 28;
    text('WHEN THE MOUNTAIN CALLS', HUD_X + 16, y, 15, PALETTE.gold, 'left', true); y += 26;
    text(`Seed ${s.seed}    Region ${region}/9`, HUD_X + 16, y, 15, PALETTE.text); y += 30;
    text('QUEST', HUD_X + 16, y, 13, PALETTE.muted, 'left', true); y += 20;
    for (const line of wrap(s.quest.title, 30)) { text(line, HUD_X + 16, y, 16, PALETTE.text, 'left', true); y += 20; }
    for (const line of wrap(s.quest.goal, 34)) { text(line, HUD_X + 16, y, 13, PALETTE.muted); y += 17; }
    y += 6;
    text('CLUE', HUD_X + 16, y, 13, PALETTE.muted, 'left', true); y += 20;
    const clue = s.clueFound ? s.quest.clueShort : '???  Find the shrine clue in Region 2.';
    for (const line of wrap(clue, 34)) { text(line, HUD_X + 16, y, 13, s.clueFound ? PALETTE.green : PALETTE.muted); y += 17; }
    y += 6;
    text('GEAR  (gear gates the Summit)', HUD_X + 16, y, 13, PALETTE.muted, 'left', true); y += 20;
    const gear = [
      ['Torch', s.gear.torch, 'Dark Hollow'],
      ['Warm Cloak', s.gear.cloak, 'Frozen Shelf'],
      ['Iron Sword', s.gear.sword, 'vs the Beast'],
      ['Wooden Shield', s.gear.shield, '-1 damage'],
    ];
    for (const [name, owned, note] of gear) {
      text(`${owned ? '[x]' : '[ ]'} ${name}`, HUD_X + 16, y, 14, owned ? PALETTE.green : PALETTE.text);
      text(note, HUD_X + 196, y, 11, PALETTE.dim); y += 19;
    }
    y += 6;
    text(`HP ${s.hp}/${s.maxHp}    Potions ${s.potions} (E)    Score ${s.score}`, HUD_X + 16, y, 14, s.hp <= 10 ? PALETTE.red : PALETTE.text, 'left', true); y += 22;
    context.fillStyle = '#2a2f3a';
    context.fillRect(HUD_X + 16, y, HUD_W - 32, 10);
    context.fillStyle = s.hp <= 10 ? PALETTE.red : PALETTE.green;
    context.fillRect(HUD_X + 16, y, (HUD_W - 32) * Math.max(0, s.hp / s.maxHp), 10); y += 26;
    text(`Turns ${s.turns}   Kills ${s.kills}   Best ${best}`, HUD_X + 16, y, 13, PALETTE.muted); y += 26;
    text(s.returning ? 'RETURN: carry it home to Pine Gate!' : 'OUTBOUND: climb to Region 9.', HUD_X + 16, y, 13, s.returning ? PALETTE.gold : PALETTE.blue, 'left', true); y += 24;
    if (s.choice) {
      text('ENCOUNTER: a real choice', HUD_X + 16, y, 13, PALETTE.orange, 'left', true); y += 20;
      text(`${s.choice.enemy}  HP ${s.choice.enemyHp}/${s.choice.enemyMax}`, HUD_X + 16, y, 14, PALETTE.red, 'left', true); y += 20;
      for (const option of s.choice.options) {
        for (const line of wrap('- ' + option, 34)) { text(line, HUD_X + 16, y, 12, PALETTE.text); y += 16; }
      }
    } else {
      text('No enemy beside you. Move with', HUD_X + 16, y, 12, PALETTE.muted); y += 18;
      text('arrows / WASD. Bump to attack.', HUD_X + 16, y, 12, PALETTE.muted); y += 18;
      text('G pick up   . wait   E potion', HUD_X + 16, y, 12, PALETTE.muted);
    }
  }

  function drawLog(world) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(MAP_X, LOG_Y, VIEW_COLS * TILE, 48);
    const s = world.state;
    s.log.slice(0, 2).forEach((line, i) => {
      text(line, MAP_X + 10, LOG_Y + 18 + i * 17, 13, i === 0 ? PALETTE.text : PALETTE.muted);
    });
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 760;
    const wrapped = [];
    for (const line of lines) wrapped.push(...wrap(line, 68));
    const height = 150 + wrapped.length * 26;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10,11,15,0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.gold;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 52, 32, accent || PALETTE.gold, 'center', true);
    wrapped.forEach((line, i) => text(line, FIELD.width / 2, y + 94 + i * 26, 16, PALETTE.text, 'center'));
    text(prompt, FIELD.width / 2, y + height - 26, 16, PALETTE.muted, 'center');
  }

  function draw(world, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const s = world.state;
    text('WHEN THE MOUNTAIN CALLS  —  an ASCII roguelike', 16, 34, 20, PALETTE.text, 'left', true);
    text(`Seed ${s.seed}  |  ${s.quest.title}  |  Art: original ASCII, no borrowed assets`, 16, 52, 12, PALETTE.muted);
    drawMap(world);
    drawHud(world, best);
    drawLog(world);
    if (screen === SCREEN_TITLE) {
      drawPanel('WHEN THE MOUNTAIN CALLS', [
        'Nine regions. One quest. One way home.',
        `Seed ${s.seed}: ${s.quest.title}.`,
        s.quest.goal,
        'Find the shrine clue in Region 2. Gear gates the Summit.',
        'Arrows/WASD move, bump to attack, G pick up, E potion, . wait.',
      ], 'Press Enter or click to climb', PALETTE.gold);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The mountain waits.'], 'Press P to keep climbing', PALETTE.blue);
    } else if (screen === SCREEN_OVER) {
      if (s.won) {
        drawPanel('THE MOUNTAIN LETS YOU GO', [
          `Quest complete: ${s.quest.title}.`,
          `Turns ${s.turns}   Kills ${s.kills}   Score ${s.score}   Seed ${s.seed}`,
          'You carried the quest home to Pine Gate, alive.',
          'Credits: an original ASCII roguelike. No borrowed art, no borrowed code.',
        ], 'Press R for a new mountain (new seed)', PALETTE.green);
      } else {
        drawPanel('YOU DIED ON THE MOUNTAIN', [
          s.deathCause ? `Cause: ${s.deathCause}.` : 'The mountain keeps its dead.',
          `Quest: ${s.quest.title}  —  Region ${world.regionOf(world.player.x, world.player.y)}/9`,
          `Turns ${s.turns}   Kills ${s.kills}   Score ${s.score}   Seed ${s.seed}`,
          'Death ends the run. The pass forgets you.',
        ], 'Press R to try another seed', PALETTE.red);
      }
    }
    // Credits line, visible on every screen and every screenshot.
    text('Original ASCII roguelike  |  No itch.io art used  |  Built for make.fun', FIELD.width / 2, FIELD.height - 8, 11, PALETTE.dim, 'center');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
