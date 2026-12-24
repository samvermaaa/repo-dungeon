// Small retro sounds, made on the spot. No sound files.
// A sound is a list of notes: [wave, from Hz, to Hz, seconds, loudness, start]. "noise" is a hiss through a filter.
export const SOUNDS = {
  swing: [['noise', 1800, 500, .10, .16, 0]],
  hit: [['square', 260, 90, .09, .20, 0], ['noise', 2600, 700, .06, .22, 0]],
  beaten: [['square', 330, 80, .26, .18, 0], ['noise', 1500, 200, .30, .22, .03], ['square', 523, 523, .07, .12, .22], ['square', 784, 784, .12, .12, .29]],
  hurt: [['sawtooth', 240, 70, .22, .24, 0], ['noise', 900, 200, .14, .20, 0]],
  fall: [['square', 392, 370, .16, .16, 0], ['square', 330, 311, .16, .16, .18], ['square', 262, 120, .50, .18, .36]],
  revert: [['triangle', 220, 440, .16, .22, 0], ['triangle', 330, 660, .20, .20, .12]],
  roll: [['noise', 500, 1200, .16, .12, 0]],
  warn: [['square', 700, 700, .05, .10, 0], ['square', 930, 930, .06, .10, .07]],
  notice: [['square', 520, 700, .07, .08, 0]],
  lunge: [['noise', 900, 2600, .10, .14, 0]],
  leap: [['square', 180, 520, .20, .12, 0]],
  thud: [['sine', 130, 45, .22, .5, 0], ['noise', 500, 120, .16, .3, 0]],
  slam: [['sine', 110, 32, .45, .7, 0], ['noise', 700, 80, .34, .45, 0]],
  spit: [['square', 640, 240, .12, .12, 0], ['square', 720, 260, .12, .10, .04]],
  charge: [['sawtooth', 70, 150, .5, .22, 0], ['noise', 300, 900, .45, .16, 0]],
  roar: [['sawtooth', 95, 60, .9, .34, 0], ['sawtooth', 142, 82, .9, .20, .02], ['noise', 700, 180, .9, .22, 0]],
  rage: [['sawtooth', 130, 80, .5, .30, 0], ['noise', 900, 250, .5, .20, 0]],
  open: [['triangle', 880, 440, .20, .20, 0]],
  cut: [['square', 1200, 1800, .05, .10, 0]],
  wisp: [['triangle', 784, 784, .08, .24, 0], ['triangle', 1047, 1047, .08, .24, .08], ['triangle', 1319, 1319, .18, .24, .16]],
  commit: [['triangle', 523, 523, .10, .26, 0], ['triangle', 659, 659, .10, .26, .10], ['triangle', 784, 784, .10, .26, .20], ['triangle', 1047, 1047, .34, .28, .30], ['sine', 2093, 2093, .5, .06, .30]],
  chest: [['square', 392, 392, .07, .12, 0], ['square', 523, 523, .07, .12, .08], ['square', 659, 659, .07, .12, .16], ['square', 784, 784, .2, .14, .24]],
  wake: [['sawtooth', 110, 440, .22, .26, 0], ['square', 440, 220, .16, .16, .2]],
  door: [['noise', 300, 700, .14, .10, 0]],
  locked: [['square', 150, 140, .09, .16, 0], ['square', 150, 130, .12, .16, .12]],
  talk: [['square', 440, 520, .04, .07, 0], ['square', 580, 500, .05, .07, .07]],
  win: [[0, 523], [.13, 659], [.26, 784], [.39, 1047], [.60, 784], [.73, 1047]].flatMap(([s, f]) => [['square', f, f, s === .73 ? .6 : .12, .14, s], ['triangle', f / 2, f / 2, s === .73 ? .6 : .12, .24, s]]),
};

export function createSound({ on = true } = {}) {
  let ctx = null, out = null, hiss = null;
  const last = new Map();
  function start() {
    if (ctx || !globalThis.AudioContext) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = .5;
    out.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return {
    get on() { return on; },
    toggle() { on = !on; return on; },
    /** Browsers only allow sound after a key press or click. */
    unlock() { start(); if (ctx?.state === 'suspended') ctx.resume(); },
    play(name) {
      if (!on || !ctx || !SOUNDS[name] || ctx.currentTime - (last.get(name) ?? -1) < .04) return;
      last.set(name, ctx.currentTime);
      for (const [wave, from, to, time, loud, at] of SOUNDS[name]) {
        const t = ctx.currentTime + at, gain = ctx.createGain(), noise = wave === 'noise', src = noise ? ctx.createBufferSource() : ctx.createOscillator();
        let end = src;
        if (noise) { const f = ctx.createBiquadFilter(); src.buffer = hiss; src.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + time); src.connect(f); end = f; }
        else { src.type = wave; src.frequency.setValueAtTime(from, t); src.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + time); }
        gain.gain.setValueAtTime(loud, t);
        gain.gain.exponentialRampToValueAtTime(.001, t + time);
        end.connect(gain).connect(out);
        src.start(t);
        src.stop(t + time + .02);
      }
    },
  };
}
