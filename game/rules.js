// Every number that decides how the game feels. Distances are in ground units (the hero is about 1 wide), times in seconds.
export const STEP = 1 / 60;

export const HERO = {
  walk: 5.2, away: 1.35,                                     // walking away from or towards the viewer is sped up, because the ground is seen at an angle
  swing: .34, lands: .10, reach: 1.9, arc: 80, buffer: .2,   // how long a swing takes, when it lands, how far and how wide
  roll: .40, rollSpeed: 11.5, rest: .28,                     // a roll goes through everything unharmed
  safe: 1.25, knock: .22, knockSpeed: 9,                     // after losing a heart
  fall: 1.7,
};
export const BEETLE = { notice: 7.5, leash: 11, walk: 2.4, near: 1.35, warn: .62, lunge: .20, lungeSpeed: 13, rest: .85, wait: [.35, 1.1] };
export const CENTIPEDE = { notice: 9, walk: 3.0, turn: 150, near: 4.6, gap: .92, scale: 1.2, warn: .62, dash: .52, dashSpeed: 11.5, rest: 1.0, wait: [.7, 1.6] };
export const MIMIC = { scale: 1.5, blink: 6.5, hop: 2.1, hopTime: .34, near: 6.2, warn: .60, leap: .46, land: 1.75, rest: 1.05, wait: [.25, .7] };
export const BOSS = {
  scale: 2.3, body: 2.35, floor: [0, -1.8, 10.2, 5.2],       // the floor it stays on: centre and radii
  walk: 1.9, roar: 1.3, wait: [.55, 1.1], open: 1.9, stun: 2.4, shakes: 3,                  // after 3 hits in one opening it shakes you off
  charge: { warn: .95, lock: .28, speed: 15, width: 1.75 }, spit: { warn: .80, speed: 5.6, orb: .46, life: 4.5 }, slam: { warn: .55, air: .95, lock: .38, land: 2.7, ring: 6.6, far: 9, thick: .5 },
  fall: 2.6,
};
export const TOUCH = { stone: 2.05, wisp: 1.05, chest: 2.3, folk: 2.2, statue: 3.0, core: 1.3 };
export const FADE = .28;
