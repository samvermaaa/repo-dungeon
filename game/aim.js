// Directions. A `face` is the angle a character is turned to, in degrees; its front looks along -y of the model.
const DEG = Math.PI / 180, S2 = Math.SQRT1_2;

export const faceTo = (du, dv) => Math.atan2(du - dv, -(du + dv)) / DEG;
/** The unit step [du, dv] in the direction of a face. */
export const ahead = face => { const x = Math.sin(face * DEG), y = -Math.cos(face * DEG); return [(x + y) * S2, (y - x) * S2]; };
/** Signed difference between two angles, from -180 to 180. */
export const turnBetween = (from, to) => ((to - from) % 360 + 540) % 360 - 180;
export const turnTowards = (from, to, most) => from + Math.max(-most, Math.min(most, turnBetween(from, to)));
export const far = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
