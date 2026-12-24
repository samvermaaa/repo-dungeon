// One project being played: the dungeon as it is now, and the progress that goes with it.
import { cleanSave, fileFor, growStatues, load, remember, store } from './progress.js';
import { scanProject } from './scan.js';

/** `name` is what to call the project; otherwise it is called after its folder. */
export function openSession(root, { onFile, name } = {}) {
  const file = fileFor(root);
  let data = load(file), made;
  function scan(report) {
    const project = scanProject(root, report), next = growStatues(name ? { ...project, name } : project, data.met, data.wins);
    if (made && next.dungeon.tooSmall) return;               // the project was moved away: play on with what is known
    made = next;
    data.met = remember(data.met, made.roster);
  }
  scan(onFile);
  const look = () => { try { scan(); } catch { /* not readable just now: the old dungeon is still good */ } };
  // progress is a kindness: the game must also run where it cannot write
  const keep = () => { try { store(file, data); return true; } catch { return false; } };
  if (!made.dungeon.tooSmall) keep();
  return {
    get dungeon() { return made.dungeon; },
    progress: () => ({ save: cleanSave(data.save, made.dungeon), wins: data.wins }),
    /** A commit in the game. */
    save(body) { const save = cleanSave(body, made.dungeon); if (!save) return false; data.save = save; return keep(); },
    /** The boss is beaten: the next run looks at the project again, and goes on to other rooms if there are more. */
    won(body) { if (body?.stamp !== made.dungeon.stamp) return false; data.wins++; data.save = null; look(); keep(); return true; },
    /** Start this run over. */
    again() { data.save = null; look(); keep(); return true; },
  };
}
