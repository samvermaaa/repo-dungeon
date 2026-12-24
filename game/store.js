// Where a run is kept: with the program that started the game or, on the demo page, in this browser.

export function serverStore(stamp, save, ask = fetch) {
  const send = async (to, body) => {
    const r = await ask(to, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${to}: ${r.status}`);
  };
  return { saved: () => save, save: s => send('../save', s), won: () => send('../won', { stamp }) };
}

/** `box` has get and set, and never throws. */
export function demoStore(stamp, box) {
  const KEY = 'repo-dungeon demo run';
  return {
    saved() { try { const s = JSON.parse(box.get(KEY)); return s?.stamp === stamp ? s : null; } catch { return null; /* not ours, or broken: start afresh */ } },
    async save(s) { box.set(KEY, JSON.stringify(s)); },
    async won() { box.set(KEY, ''); },
  };
}
