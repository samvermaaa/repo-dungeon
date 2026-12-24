// Where the path and the water are. Painting, planting and walking all ask this one question, so they always agree.
// Coordinates: u runs right on screen, v runs away from the viewer.

const segment = (u, v, [a, b], [c, d]) => {
  const x = c - a, y = d - b, t = Math.max(0, Math.min(1, ((u - a) * x + (v - b) * y) / (x * x + y * y || 1)));
  return Math.hypot(u - a - x * t, v - b - y * t);
};
const oval = (u, v, [a, b, ru, rv]) => (Math.hypot((u - a) / ru, (v - b) / rv) - 1) * Math.min(ru, rv);
const line = (u, v, { points, r }) => {
  let d = Infinity;
  for (let i = 1; i < points.length; i++) d = Math.min(d, segment(u, v, points[i - 1], points[i]));
  return d - r;
};

/** Signed distances to the nearest path and water: negative is inside. */
export function fieldAt({ clearings = [], paths = [], pools = [], streams = [] }, u, v) {
  let path = 99, water = 99;
  for (const c of clearings) path = Math.min(path, oval(u, v, c));
  for (const p of paths) path = Math.min(path, line(u, v, p));
  for (const p of pools) water = Math.min(water, oval(u, v, p));
  for (const s of streams) water = Math.min(water, line(u, v, s));
  return { path, water };
}

export const onBridge = ({ bridges = [] }, u, v) => bridges.some(b => line(u, v, b) < 0);

export function mirrorField(f) {
  const p = ([u, ...rest]) => [-u, ...rest], many = list => list?.map(x => ({ ...x, points: x.points.map(p) }));
  return { clearings: f.clearings?.map(p), pools: f.pools?.map(p), paths: many(f.paths), streams: many(f.streams), bridges: many(f.bridges) };
}
