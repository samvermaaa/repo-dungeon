// Remembers which keys are down. A tap that is over before anyone looked still counts for a moment.
const WAYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
const ACTS = { Space: 'swing', KeyJ: 'swing', ShiftLeft: 'roll', ShiftRight: 'roll', KeyK: 'roll' };
const TAP = 5;                                               // how many looks a tap on a walking key lasts

export function createKeys() {
  const held = new Set(), tapped = new Map(), acts = new Set();
  return {
    /** Returns true if this is a key of the game. `again` marks the repeats a held key sends. */
    press(code, again = false) {
      if (Object.hasOwn(ACTS, code)) { held.add(code); if (!again) acts.add(ACTS[code]); return true; }
      if (!Object.hasOwn(WAYS, code)) return false;
      held.add(code);
      if (!again) tapped.set(code, TAP);
      return true;
    },
    release(code) { held.delete(code); },
    clear() { held.clear(); tapped.clear(); acts.clear(); },
    /** What to do now: x and y are each -1, 0 or 1. Holding swing keeps swinging; every roll needs its own press. */
    read() {
      const on = [...new Set([...held, ...tapped.keys()])].map(c => WAYS[c]).filter(Boolean), has = (i, n) => on.some(w => w[i] === n);
      for (const [c, n] of tapped) if (n > 1) tapped.set(c, n - 1); else tapped.delete(c);
      const swing = acts.has('swing') || held.has('Space') || held.has('KeyJ'), roll = acts.has('roll');
      acts.clear();
      return { x: has(0, 1) - has(0, -1), y: has(1, 1) - has(1, -1), swing, roll };
    },
  };
}
