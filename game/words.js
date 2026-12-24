// Everything the game says. It reports what was counted and never judges anyone's code.
const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
export const base = path => path.split('/').at(-1);
export const where = (file, line) => `${file}:${line}`;
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const call = name => (/^[\w$]+$/.test(name) ? `${name}()` : name);

export const BEATEN = { beetle: 'REFACTORED', centipede: 'EXTRACTED', mimic: 'HANDLED', boss: 'SHIPPED' };
/** The name over a monster's head. */
export const nameOf = f => (f.type === 'centipede' ? call(f.name) : f.type === 'mimic' ? 'IGNORED ERROR' : base(f.file));

/** What a monster was, in words: a title, what the game noticed, and where to look. */
export function cardFor(foe, dungeon) {
  if (foe.type === 'centipede') return { title: call(foe.name), text: `This function is ${count(foe.lines, 'line')} long. Smaller pieces are easier to test.`, where: where(foe.file, foe.line) };
  if (foe.type === 'mimic') return { title: 'An ignored error', text: `An error is caught here and nothing is done with it.${foe.spots.length > 1 ? ` There ${foe.spots.length === 2 ? 'is 1 more' : `are ${foe.spots.length - 1} more`} in this folder.` : ''} A log line or a short comment is enough.`, where: where(foe.file, foe.line) };
  const long = foe.moves?.[0] ?? foe.part, tail = long ? ` Its longest function is ${call(long.name)}, ${count(long.lines, 'line')}.` : '';
  if (foe.type === 'boss') return { title: base(foe.file), text: `${count(foe.lines, 'line')}${foe.changes ? `, changed in ${count(foe.changes, 'commit')}` : ''}.${tail}`, where: where(foe.file, foe.line) };
  return { title: base(foe.file), text: `${count(foe.lines, 'line')}. The middle file of this project has ${dungeon.median.toLocaleString('en')}.${tail}`, where: where(foe.file, foe.line) };
}

export function wispCard({ notes }) {
  const [first, ...rest] = notes;
  return { title: 'A note someone left', text: first.text.length > 160 ? `${first.text.slice(0, 157)}...` : first.text || 'TODO', where: where(first.file, first.line), more: rest.length ? `This wisp also carries ${count(rest.length, 'more note', 'more notes')}. They are on your list at the end.` : '' };
}

/** What the people in the village say. */
export const tips = d => [
  `${count(d.about.tests, 'test file')} keep${d.about.tests === 1 ? 's' : ''} this village safe. ${d.hearts > 3 ? `That is why you carry ${d.hearts} hearts.` : 'With more tests you would carry more hearts.'}`,
  'Fangs open? Press Shift to roll. Nothing can hurt you while you roll.',
  'Touch a glowing stone to commit. It heals you and saves your place.',
  'Some chests blink. Watch one for a while before you open it.',
];
/** The one command that starts the game. */
export const START = 'npx github:samvermaaa/repo-dungeon';
export const HINT = {
  walk: 'Arrow keys or WASD to walk', touch: 'This game needs a keyboard. Open it on a computer to play.', swing: 'Space to swing your sword', roll: 'Shift to roll through an attack', chest: 'Space to open', core: 'Take the core',
  boss: left => `The way is shut. Beat ${count(left, 'more monster')} and it opens.`,
  open: 'The way to the boss is open',
};
export const reverted = e => (e.found ? 'git reflog: your lost work was found again' : e.saved ? 'Reverted to your last commit' : 'Reverted to the start. Touch a glowing stone to commit.');
