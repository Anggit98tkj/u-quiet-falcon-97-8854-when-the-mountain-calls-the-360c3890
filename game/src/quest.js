// One seed, one quest. The clue is always true: it names the region that
// holds the gear the Summit demands, and the Summit itself.
import { QUESTS, REGIONS } from './config.js';

const GEAR_CLUES = [
  'The Summit is dark. Carry a TORCH from the Bandit Camp, or walk blind.',
  'The Frozen Shelf freezes the uncloaked. Take the WARM CLOAK from the Old Watch.',
  'The Beast shrugs off a dull blade. Take the IRON SWORD from the Wind Gap.',
  'The Summit is dark. Carry a TORCH from the Bandit Camp, or walk blind.',
];

export function questForSeed(seed) {
  const quest = QUESTS[((seed % 3) + 3) % 3];
  const gearHint = GEAR_CLUES[seed % GEAR_CLUES.length];
  return {
    ...quest,
    clue: `TRUE CLUE: ${gearHint} The ${quest.objective} waits in Region 9, ${REGIONS[8].name}.`,
    clueShort: gearHint,
    region: 9,
  };
}
