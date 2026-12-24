// Decides which layout and mood each room gets, so neighbours never look alike.
import { LAYOUTS, VILLAGES } from './layouts.js';
import { hash, random } from './seed.js';

const MOODS = ['summer', 'deep', 'autumn'];

export function castRooms(dungeon) {
  const rnd = random(dungeon.seed), layouts = Object.keys(LAYOUTS), rest = layouts.slice(1), villages = Object.keys(VILLAGES);
  for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; }
  const order = [layouts[0], ...rest];                       // every run starts under the great tree
  let n = 0;
  return new Map(dungeon.rooms.map(r => {
    const seed = hash(`${dungeon.seed}/${r.id}`), i = r.kind === 'forest' ? n++ : 0;
    const look = r.kind === 'forest' ? { layout: order[i % order.length], mood: MOODS[(i + Math.floor(i / MOODS.length)) % MOODS.length] } : r.kind === 'village' ? { layout: villages[seed % villages.length], mood: r.ruined ? 'deep' : 'summer' } : { layout: 'lair', mood: 'dusk' };
    return [r.id, { seed, ...look, ...(r.id === dungeon.start ? { entrance: 'S', mirror: false } : {}) }];
  }));
}
