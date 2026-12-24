// Room layouts, composed by hand. The game fills them in from your code.
// All positions are [u, v]: u from -14.6 (left) to 14.6 (right), v from -14.9 (near) to about 12.9 (far).
//
// doors:    the four ways out. `at` is where you leave, `path` leads there from the middle.
// items:    fixed pieces. `when` / `unless` list door sides: "when E is used" / "unless W is used".
// keep:     ovals [u, v, ru, rv] where no bush may grow, such as over the great roots.
// monsters: best spot first; the biggest monster gets the first one. A statue takes the last one when it is free.
// wisps:    best spots first, up to four are used.

// TODO: a beach, for code that talks to the outside world
export const LAYOUTS = {
  // a clearing under one enormous tree
  'old-tree': {
    clearings: [[.2, -1.7, 6.0, 3.4]], pools: [[11.5, -9.4, 5.2, 4.2]], streams: [], bridges: [],
    doors: {
      N: { at: [-5.9, 4.4], path: [[-3, -1], [-5.0, 1.2], [-5.5, 4.6]], r: .95, arch: [-5.4, 6.7] },
      S: { at: [-3.4, -13.2], path: [[-2.6, -3], [-3.8, -6], [-3, -17]], r: 1.45 },
      E: { at: [13.6, -1.0], path: [[4, -1.7], [9, -.8], [17, -1.2]], r: 1.15 },
      W: { at: [-13.6, -1.8], path: [[-4, -1.8], [-9, -1.4], [-17, -2.0]], r: 1.15 },
    },
    spawn: [-3.4, -7.6], monsters: [[4.2, -1.2], [-.6, .4], [8.9, -1.8], [-8.6, -1.6]], shrine: [-11.2, 3.6], chest: [9.2, 4.2], wisps: [[-8.6, -4.6], [-8.4, 3.8], [2.4, -7.6], [-9, -9]],
    items: [
      { piece: 'tree_great', at: [5.0, 9.4] },
      { piece: 'pot', at: [-10.0, 2.0] }, { piece: 'pot', at: [-12.2, 1.8] },
      { piece: 'crate', at: [11.6, 3.2], turn: 20 },
      { piece: 'rock_l_b', at: [12.8, -4.2], unless: 'E' }, { piece: 'rock_l_a', at: [14.6, -4.8] }, { piece: 'rock_s_a', at: [10.2, -4.3] },
      { piece: 'rock_m_a', at: [6.2, -8.2] }, { piece: 'rock_l_b', at: [4.8, -9.8], scale: .9 }, { piece: 'rock_s_b', at: [9.8, -9.3] },
      { piece: 'rock_l_a', at: [-14.6, -.6], unless: 'W' }, { piece: 'rock_m_b', at: [-12.7, -2.0], unless: 'W' }, { piece: 'bush_l_a', at: [-15.4, -3.4], unless: 'W' },
      { piece: 'rock_m_a', at: [-8.9, 8.2] }, { piece: 'rock_l_b', at: [13.4, .2], unless: 'E' }, { piece: 'bush_l_b', at: [15, -1.8], unless: 'E' },
      { piece: 'rock_m_b', at: [13.6, 4.4], scale: 1.4 },
      { piece: 'log', at: [-11.4, -6.0] }, { piece: 'mushrooms', at: [-11.4, -7.2] },
      { piece: 'lily', at: [10.6, -8.8] }, { piece: 'lily', at: [13.2, -10.6], mirror: true }, { piece: 'reeds_a', at: [7.4, -11.6] }, { piece: 'reeds_b', at: [15.0, -6.4] },
      { piece: 'tree_mid_a', at: [-6.2, 8.4], unless: 'N' }, { piece: 'bush_l_a', at: [-3.4, 6.9], unless: 'N' }, { piece: 'rock_l_a', at: [-6.6, 5.4], unless: 'N' }, { piece: 'bush_m_a', at: [-8.9, 6.4], unless: 'N' },
    ],
    keep: [[4.6, 6.4, 7.4, 3.4]],
    slabs: [[-6.0, 3.6], [-5.0, 2.2], [-3.9, 3.4], [-2.0, 1.0], [-.6, 2.0], [1.0, -5.3], [2.5, -4.6]],
    frame: ['frame_branch_high', 'frame_branch_low'],
  },

  // a stream with an old bridge; the way on is on the far side
  stream: {
    clearings: [[6.0, 3.6, 4.4, 2.5], [-5.4, -5.2, 4.8, 2.8]], pools: [[13.6, -10.6, 4.2, 3.2]], bridges: [{ points: [[-2.5, -2.5], [2.5, 2.5]], r: .95 }],
    streams: [{ points: [[-19, 11.5], [-12.5, 7.9], [-7.5, 5.8], [-3.4, 3.2], [0, 0], [3.4, -3.6], [8.4, -6.2], [12.5, -9.6], [18, -14]], r: 1.45 }],
    always: [{ points: [[-4.6, -4.8], [-2.3, -2.3]], r: .9 }, { points: [[2.3, 2.3], [4.6, 3.6]], r: .9 }],
    doors: {
      N: { at: [4.4, 5.9], path: [[6, 4], [4.9, 5.0], [4.9, 6.2]], r: .95, arch: [5.2, 8.2] },
      S: { at: [-3.4, -13.2], path: [[-5, -6], [-4.4, -9], [-3, -17]], r: 1.4 },
      E: { at: [13.6, 2.9], path: [[8, 3.6], [11, 3.4], [17, 2.8]], r: 1.15 },
      W: { at: [-13.6, -3.4], path: [[-7, -5], [-10.5, -3.6], [-17, -3.4]], r: 1.15 },
    },
    spawn: [-4.0, -10.4], monsters: [[7.7, 3.1], [-7.4, -4.6], [4.4, -8.8], [-2.2, -6.2]], shrine: [-11, .6], chest: [9.8, -.4], wisps: [[1.0, -8.2], [12.4, .2], [-10.2, -2.2], [1.2, 5.6]],
    items: [
      { piece: 'bridge', at: [0, 0] },
      { piece: 'tree_mid_a', at: [13.4, 8.4] }, { piece: 'tree_mid_b', at: [-13.4, 3.6] }, { piece: 'tree_mid_b', at: [8.6, 11.0], mirror: true }, { piece: 'tree_mid_a', at: [-2.6, 9.6], mirror: true },
      { piece: 'rock_m_a', at: [5.4, -5.2] }, { piece: 'rock_s_a', at: [6.8, -4.6] }, { piece: 'rock_m_b', at: [-7.9, 5.4] }, { piece: 'rock_s_b', at: [-4.4, 4.6] }, { piece: 'rock_l_b', at: [2.4, -6.0], scale: .8 }, { piece: 'rock_m_b', at: [-3.8, .8] },
      { piece: 'reeds_a', at: [-6.3, 3.4] }, { piece: 'reeds_b', at: [3.6, -1.2] }, { piece: 'reeds_a', at: [9.9, -4.9], mirror: true }, { piece: 'reeds_b', at: [8.0, -8.4] }, { piece: 'reeds_a', at: [-10.6, 8.9] },
      { piece: 'lily', at: [11.8, -9.6] }, { piece: 'lily', at: [14.2, -11.4], mirror: true }, { piece: 'lily', at: [-9.9, 6.9], scale: .8 },
      { piece: 'stump', at: [-11.0, -7.2] }, { piece: 'mushrooms', at: [-9.4, -8.4] }, { piece: 'pot', at: [-9.6, -.7] }, { piece: 'pot', at: [-12.4, -.9] }, { piece: 'log', at: [2.6, -11.2], mirror: true },
      { piece: 'rock_l_a', at: [14.6, 2.2], unless: 'E' }, { piece: 'bush_l_a', at: [13.4, 4.6], unless: 'E' }, { piece: 'rock_m_a', at: [12.6, 2.2], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.6, -3.4], unless: 'W' }, { piece: 'rock_m_b', at: [-12.8, -4.4], unless: 'W' },
      { piece: 'tree_mid_b', at: [4.6, 9.4], unless: 'N' }, { piece: 'bush_l_b', at: [6.6, 8.4], unless: 'N' }, { piece: 'rock_m_a', at: [3.4, 7.4], unless: 'N' },
    ],
    slabs: [[3.4, 6.0], [5.6, 5.6], [4.4, 4.4], [8.4, 1.8], [-7.6, -6.6], [-3.6, -7.2]],
    frame: ['frame_branch_green', 'frame_vines', 'frame_branch_low'],
  },

  // the corner of a fallen hall, paved and overgrown
  ruins: {
    clearings: [[.4, -.6, 6.8, 4.6]], pools: [], streams: [], bridges: [],
    doors: {
      N: { at: [2.4, 5.2], path: [[1, 1], [2.2, 4], [2.6, 5.8]], r: 1.0, arch: [3.5, 7.5] },
      S: { at: [2.6, -13.2], path: [[1, -4], [2.2, -8], [3, -17]], r: 1.4 },
      E: { at: [13.6, -3.6], path: [[5, -1.6], [9, -3.0], [17, -3.8]], r: 1.15 },
      W: { at: [-13.6, -4.0], path: [[-5, -1.6], [-9, -3.4], [-17, -4.2]], r: 1.15 },
    },
    spawn: [2.4, -8.6], monsters: [[.6, .2], [5.4, -1.2], [-5.0, -1.8], [9.0, -4.4]], shrine: [-10.6, 1.4], chest: [-8.4, 5.8], wisps: [[-8.0, -7.2], [11.6, 2.0], [4.6, -7.4], [-9.4, -2]],
    items: [
      { piece: 'wall_b', at: [.8, 10.2] }, { piece: 'wall_a', at: [7.6, 3.4] }, { piece: 'wall_a', at: [-1.9, 9.1], mirror: true }, { piece: 'wall_b', at: [-5.0, 6.0], mirror: true },
      { piece: 'wall_a', at: [3.7, 7.3], unless: 'N' }, { piece: 'pillar_broken', at: [-7.2, 4.0] }, { piece: 'pillar_broken', at: [10.2, .9], mirror: true },
      { piece: 'pillar_tall', at: [-6.2, .9] }, { piece: 'pillar_tall', at: [7.9, 1.2] }, { piece: 'pillar_fallen', at: [-3.4, -5.6] }, { piece: 'pillar_broken', at: [6.6, -5.0] },
      { piece: 'tree_mid_a', at: [-11.8, 8.6] }, { piece: 'tree_mid_b', at: [12.6, 6.4], mirror: true }, { piece: 'tree_mid_b', at: [-14.6, 3.2] }, { piece: 'tree_mid_a', at: [8.8, 10.6], mirror: true },
      { piece: 'rock_m_a', at: [-10.6, -8.6] }, { piece: 'rock_l_b', at: [11.4, -7.6] }, { piece: 'stump', at: [9.4, -9.6] }, { piece: 'mushrooms', at: [7.6, -10.0] }, { piece: 'crate', at: [-5.6, 3.7], turn: 12 }, { piece: 'pot', at: [-1.4, 5.8] }, { piece: 'pot', at: [-9.0, .2] },
      { piece: 'rock_l_a', at: [14.2, -3.4], unless: 'E' }, { piece: 'bush_l_a', at: [12.6, -2.2], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -4.4], unless: 'W' }, { piece: 'bush_l_b', at: [-12.6, -3.0], unless: 'W' },
    ],
    paving: [.4, -.4, 6.4, 5.2],
    slabs: [],
    frame: ['frame_branch_high', 'frame_branch_mid', 'frame_branch_low'],
  },

  // a ring of standing stones
  circle: {
    clearings: [[0, -1.2, 7.0, 4.4]], pools: [], streams: [], bridges: [],
    doors: {
      N: { at: [-1.2, 5.6], path: [[0, 1], [-1, 4], [-.8, 6.2]], r: 1.0, arch: [-.4, 7.9] },
      S: { at: [1.6, -13.2], path: [[0, -4], [1, -8], [2, -17]], r: 1.4 },
      E: { at: [13.6, -1.6], path: [[5, -1.2], [9, -1.3], [17, -1.8]], r: 1.15 },
      W: { at: [-13.6, -1.4], path: [[-5, -1.2], [-9, -1.0], [-17, -1.6]], r: 1.15 },
    },
    spawn: [1.0, -8.6], monsters: [[0, .8], [5.4, -1.8], [-5.4, -1.6], [.2, -4.2]], shrine: [-11.2, 3.8], chest: [11.2, 3.4], wisps: [[-8.4, -6.6], [8.6, -7.4], [-5.0, 5.4], [11.8, -4.6]],
    items: [
      { piece: 'menhir_a', at: [-6.4, 3.4] }, { piece: 'menhir_a', at: [5.0, 4.2] }, { piece: 'menhir_b', at: [8.6, 1.4] }, { piece: 'menhir_a', at: [8.6, -4.8] },
      { piece: 'menhir_b', at: [4.8, -7.0] }, { piece: 'menhir_a', at: [-4.6, -6.6] }, { piece: 'menhir_b', at: [-8.6, -4.2] }, { piece: 'menhir_b', at: [-9.0, 1.2] },
      { piece: 'tree_mid_a', at: [-12.8, 7.6] }, { piece: 'tree_mid_b', at: [13.6, 7.0], mirror: true }, { piece: 'tree_mid_b', at: [7.4, 9.8] }, { piece: 'tree_mid_a', at: [-7.0, 9.8], mirror: true },
      { piece: 'mushrooms', at: [-3.6, -9.4] }, { piece: 'mushrooms', at: [2.8, 5.0] }, { piece: 'rock_m_a', at: [-11.4, -7.8] }, { piece: 'rock_l_b', at: [12.0, -8.8] }, { piece: 'log', at: [7.0, -10.6] },
      { piece: 'rock_l_a', at: [14.2, -1.4], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -.2], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -1.6], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, -.2], unless: 'W' },
      { piece: 'tree_mid_b', at: [-.6, 8.8], unless: 'N' }, { piece: 'rock_l_b', at: [-1.6, 6.4], unless: 'N' }, { piece: 'bush_l_b', at: [.8, 7.0], unless: 'N' },
    ],
    slabs: [[-.9, 4.4], [-.4, 3.0], [-2.4, -4.6], [2.6, -4.9]],
    frame: ['frame_branch_green', 'frame_branch_low'],
  },

  // a path all the way around a still pond
  lake: {
    clearings: [], pools: [[0, -1.5, 4.5, 2.5]], streams: [], bridges: [],
    always: [{ points: [[7.2, -1.5], [6.4, .9], [4.0, 2.8], [0, 3.5], [-4.0, 2.8], [-6.4, .9], [-7.2, -1.5], [-6.4, -3.9], [-4.0, -5.8], [0, -6.5], [4.0, -5.8], [6.4, -3.9], [7.2, -1.5]], r: 1.35 }],
    doors: {
      N: { at: [-3.0, 6.2], path: [[-2.6, 3.0], [-2.9, 4.6], [-2.6, 6.8]], r: 1.0, arch: [-2.2, 8.5] },
      S: { at: [2.4, -13.2], path: [[1.6, -6.2], [2.0, -9], [3, -17]], r: 1.4 },
      E: { at: [13.6, -1.6], path: [[7.2, -1.5], [10, -1.2], [17, -1.8]], r: 1.15 },
      W: { at: [-13.6, -2.0], path: [[-7.2, -1.5], [-10, -1.8], [-17, -2.2]], r: 1.15 },
    },
    spawn: [2.0, -9.4], monsters: [[-6.4, 1.0], [6.6, .8], [-5.0, -5.4], [.8, 3.8]], shrine: [-11.0, 3.6], chest: [10.6, 3.8], wisps: [[7.6, -7.0], [-8.8, -6], [3.8, 6], [-9.2, 5.4]],
    items: [
      { piece: 'lily', at: [-1.2, -.8] }, { piece: 'lily', at: [2.0, -2.2], mirror: true }, { piece: 'lily', at: [-2.4, -2.6], scale: .8 }, { piece: 'reeds_a', at: [-3.6, .2] }, { piece: 'reeds_b', at: [3.7, -.4] }, { piece: 'reeds_b', at: [-3.2, -3.0], mirror: true }, { piece: 'reeds_a', at: [3.0, -3.4] },
      { piece: 'tree_mid_a', at: [-12.6, 8.0] }, { piece: 'tree_mid_b', at: [13.0, 7.8], mirror: true }, { piece: 'tree_mid_a', at: [5.6, 9.6], mirror: true }, { piece: 'tree_mid_b', at: [-8.0, 9.4] },
      { piece: 'stump', at: [-10.8, -8.2] }, { piece: 'mushrooms', at: [-8.6, -9.0] }, { piece: 'log', at: [10.6, -8.2], mirror: true }, { piece: 'rock_m_a', at: [9.6, -5.0] }, { piece: 'rock_s_a', at: [8.6, 2.6] }, { piece: 'rock_m_b', at: [-4.2, -9.6] },
      { piece: 'rock_l_a', at: [14.2, -1.6], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -.6], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -2.2], unless: 'W' }, { piece: 'bush_l_b', at: [-12.6, -1.0], unless: 'W' },
      { piece: 'tree_mid_b', at: [-2.4, 9.2], unless: 'N' }, { piece: 'bush_l_b', at: [-1.2, 7.0], unless: 'N' }, { piece: 'rock_l_b', at: [-3.6, 6.8], unless: 'N' },
    ],
    slabs: [[-2.8, 4.8], [2.0, -7.6], [1.6, -8.8]],
    frame: ['frame_vines', 'frame_branch_high'],
  },

  // someone slept here, and left in a hurry
  camp: {
    clearings: [[-.2, -1.6, 7.0, 4.2]], pools: [], streams: [], bridges: [],
    doors: {
      N: { at: [3.4, 5.6], path: [[1.5, 1], [2.8, 4], [3.6, 6.2]], r: 1.0, arch: [4.2, 7.9] },
      S: { at: [-1.8, -13.2], path: [[-1, -4], [-1.4, -8], [-1.6, -17]], r: 1.4 },
      E: { at: [13.6, -2.4], path: [[5, -1.8], [9, -2.2], [17, -2.6]], r: 1.15 },
      W: { at: [-13.6, -3.2], path: [[-5, -2], [-9, -3], [-17, -3.4]], r: 1.15 },
    },
    spawn: [-1.4, -8.8], monsters: [[4.0, -.8], [-5.8, -2.6], [8.8, -2.2], [-.6, -4.0]], shrine: [-11.4, 2.6], chest: [9.8, 3.4], wisps: [[-8.4, -6.8], [5.6, -7.8], [-9.0, 6.0], [7.2, 5.0]],
    items: [
      { piece: 'tent', at: [-6.2, 4.4] }, { piece: 'campfire', at: [-2.4, 1.8] }, { piece: 'log', at: [.8, 3.4] }, { piece: 'crate', at: [-9.0, 3.4], turn: 14 }, { piece: 'crate', at: [-3.2, 5.0], turn: -8 }, { piece: 'pot', at: [-4.4, 2.0] }, { piece: 'pot', at: [12.0, 2.8] },
      { piece: 'tree_mid_a', at: [-12.6, 7.4] }, { piece: 'tree_mid_b', at: [12.8, 7.2], mirror: true }, { piece: 'tree_mid_a', at: [9.0, 10.0] }, { piece: 'tree_mid_b', at: [-2.4, 10.0], mirror: true },
      { piece: 'stump', at: [8.6, -7.2] }, { piece: 'mushrooms', at: [10.4, -8.0] }, { piece: 'rock_l_b', at: [-11.4, -8.0] }, { piece: 'rock_m_a', at: [3.4, -9.4] }, { piece: 'rock_s_b', at: [-4.6, -7.2] },
      { piece: 'rock_l_a', at: [14.2, -2.4], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -1.2], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -3.4], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, -2.2], unless: 'W' },
      { piece: 'tree_mid_b', at: [4.0, 8.8], unless: 'N' }, { piece: 'rock_l_b', at: [3.0, 6.6], unless: 'N' }, { piece: 'bush_l_b', at: [5.2, 7.2], unless: 'N' },
    ],
    slabs: [[2.6, 3.6], [2.2, 2.4], [-1.4, -6.2]],
    frame: ['frame_branch_mid', 'frame_branch_low', 'frame_branch_green'],
  },

  // an old road crosses another
  crossing: {
    clearings: [[0, -1.4, 5.2, 3.3], [8.0, -5.6, 3.0, 2.0]], pools: [[-9.6, -8.4, 3.4, 2.4]], streams: [], bridges: [],
    doors: {
      N: { at: [1.6, 5.8], path: [[0, 0], [1.2, 3.6], [1.8, 6.4]], r: 1.25, arch: [2.4, 8.1] },
      S: { at: [-1.0, -13.2], path: [[0, -3], [-.4, -8], [-1, -17]], r: 1.6 },
      E: { at: [13.6, -.4], path: [[3, -1.2], [9, -.4], [17, -.4]], r: 1.4 },
      W: { at: [-13.6, -1.0], path: [[-3, -1.2], [-9, -1.4], [-17, -.8]], r: 1.4 },
    },
    spawn: [-.6, -9.0], monsters: [[.4, .2], [6.2, -1.4], [-6.0, -1.2], [8.2, -5.8]], shrine: [-10.8, 3.6], chest: [9.6, 4], wisps: [[-4.4, -5.6], [3.8, -7.4], [-5.4, 4.8], [12.4, -6.6]],
    items: [
      { piece: 'signpost', at: [3.6, 2.6] }, { piece: 'lantern', at: [-3.4, 2.6] }, { piece: 'lantern', at: [3.2, -4.6] }, { piece: 'fence', at: [-6.6, 2.6] }, { piece: 'fence', at: [6.6, 2.2], mirror: true }, { piece: 'fence', at: [-6.8, -4.4], mirror: true },
      { piece: 'tree_mid_a', at: [-7.4, 7.6] }, { piece: 'tree_mid_b', at: [12.8, 7.4], mirror: true }, { piece: 'tree_mid_a', at: [7.2, 9.4], mirror: true }, { piece: 'tree_mid_b', at: [-13.2, 7.0] },
      { piece: 'lily', at: [-9.4, -8.0] }, { piece: 'reeds_a', at: [-7.0, -9.4] }, { piece: 'reeds_b', at: [-12.4, -7.2] }, { piece: 'rock_m_a', at: [-6.2, -7.2] }, { piece: 'stump', at: [6.8, -10.2] }, { piece: 'mushrooms', at: [8.8, -9.4] }, { piece: 'crate', at: [11.0, -4.4], turn: 10 }, { piece: 'pot', at: [11.8, -5.6] },
      { piece: 'rock_l_a', at: [14.2, -.4], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, .8], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -1.0], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, .2], unless: 'W' },
      { piece: 'tree_mid_b', at: [2.2, 9.0], unless: 'N' }, { piece: 'rock_l_b', at: [1.2, 6.8], unless: 'N' }, { piece: 'bush_l_b', at: [3.4, 7.2], unless: 'N' },
    ],
    slabs: [[.6, 2.0], [1.2, 3.4], [-.4, -5.2], [-.6, -6.8], [5.0, -1.0], [-4.6, -1.0]],
    frame: ['frame_branch_high', 'frame_vines'],
  },

  // giant boulders, with a narrow way between them
  boulders: {
    clearings: [[2.4, -.8, 6.0, 3.6], [-6.4, -4.4, 4.2, 2.6]], pools: [], streams: [], bridges: [],
    always: [{ points: [[-6.4, -4.4], [2.4, -.8]], r: 1.5 }],
    doors: {
      N: { at: [-3.4, 5.4], path: [[0, 0], [-2.2, 3], [-3.0, 6]], r: 1.1, arch: [-2.6, 7.7] },
      S: { at: [-4.6, -13.2], path: [[-6, -5], [-5.2, -9], [-4.4, -17]], r: 1.4 },
      E: { at: [13.6, -1.8], path: [[6, -1.0], [10, -1.6], [17, -2.0]], r: 1.2 },
      W: { at: [-13.6, -4.6], path: [[-8, -4.6], [-11, -4.4], [-17, -4.8]], r: 1.2 },
    },
    spawn: [-5.0, -9.4], monsters: [[4.0, -.2], [-7.0, -4.2], [8.9, -1.6], [-1.0, -3.2]], shrine: [-10.6, 1.8], chest: [9.4, 4], wisps: [[4.6, -6.6], [-1.8, -7.6], [6.8, 4.6], [11.8, -5.4]],
    items: [
      { piece: 'rock_l_a', at: [-3.4, 1.0], scale: 1.25 }, { piece: 'rock_l_b', at: [-6.4, .4], scale: 1.3 }, { piece: 'rock_l_a', at: [1.6, -6.4], scale: 1.3 }, { piece: 'rock_m_a', at: [4.0, -5.0] }, { piece: 'rock_l_b', at: [8.0, -6.0], scale: 1.2 }, { piece: 'rock_m_b', at: [-8.4, 3.8] },
      { piece: 'rock_l_a', at: [2.6, 4.6], scale: 1.2 }, { piece: 'rock_m_b', at: [.6, 4.0] }, { piece: 'rock_s_a', at: [6.0, 2.8] }, { piece: 'rock_s_b', at: [-2.0, -5.2] }, { piece: 'rock_s_a', at: [-9.6, -7.0] },
      { piece: 'menhir_a', at: [12.4, 4.6] }, { piece: 'log', at: [-10.2, -9.2] }, { piece: 'mushrooms', at: [-8.0, -9.6] },
      { piece: 'tree_mid_a', at: [-12.4, 7.0] }, { piece: 'tree_mid_b', at: [8.4, 8.6], mirror: true }, { piece: 'tree_mid_b', at: [-7.0, 9.6] }, { piece: 'tree_mid_a', at: [14.2, 9.0], mirror: true },
      { piece: 'rock_l_b', at: [14.2, -2.0], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -.6], unless: 'E' },
      { piece: 'rock_l_b', at: [-14.2, -4.8], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, -3.6], unless: 'W' },
      { piece: 'tree_mid_b', at: [-2.8, 8.8], unless: 'N' }, { piece: 'rock_l_b', at: [-3.8, 6.4], unless: 'N' }, { piece: 'bush_l_b', at: [-1.6, 7.0], unless: 'N' },
    ],
    slabs: [[-2.6, 4.2], [-1.6, 2.6], [-5.2, -7.4]],
    frame: ['frame_branch_low', 'frame_branch_mid', 'frame_vines'],
  },
};

// The village: no monsters. `folk` are where people stand, `statues` where statues go that have no room of their own.
// With no tests, the houses are ruins and nobody is home.
export const VILLAGES = {
  square: {
    clearings: [[0, -1.6, 8.4, 4.8]], pools: [], streams: [], bridges: [],
    doors: {
      N: { at: [-.2, 6.0], path: [[0, 2], [-.2, 4], [.2, 6.6]], r: 1.1, arch: [.6, 8.3] },
      S: { at: [-.6, -13.2], path: [[0, -5], [-.2, -9], [-.6, -17]], r: 1.5 },
      E: { at: [13.6, -2.0], path: [[7, -1.6], [10, -1.8], [17, -2.2]], r: 1.3 },
      W: { at: [-13.6, -2.0], path: [[-7, -1.6], [-10, -1.8], [-17, -2.2]], r: 1.3 },
    },
    spawn: [-.4, -7.4], monsters: [], shrine: [3.6, 2.6], chest: null, wisps: [[-3.4, -7.0], [6.4, -7.2], [-11.2, .8], [11.6, 1.2]],
    folk: [[-3.6, 1.4], [6.2, -.8], [-6.2, -3.6], [1.8, -4.4]], statues: [[-8.8, -5.6], [9.2, -5.2], [4.4, -9.2]],
    items: [
      { piece: 'house_a', at: [-7.4, 5.4] }, { piece: 'house_b', at: [8.4, 5.2], mirror: true }, { piece: 'well', at: [-.8, -1.2] }, { piece: 'flag', at: [-2.8, 4.4] }, { piece: 'lantern', at: [-4.6, -1.0] }, { piece: 'lantern', at: [5.0, 1.0] },
      { piece: 'crate', at: [4.8, 4.0], turn: 10 }, { piece: 'pot', at: [-3.9, 3.4] }, { piece: 'pot', at: [11.6, 3.4] }, { piece: 'fence', at: [-12.0, 3.0] }, { piece: 'fence', at: [12.6, -6.4] }, { piece: 'fence', at: [-12.4, -6.4], mirror: true },
      { piece: 'tree_mid_a', at: [-13.4, 7.8] }, { piece: 'tree_mid_b', at: [13.6, 8.2], mirror: true }, { piece: 'tree_mid_b', at: [-3.2, 10.4] }, { piece: 'stump', at: [-6.8, -9.4] },
      { piece: 'rock_l_a', at: [14.2, -2.0], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -.8], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -2.0], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, -.8], unless: 'W' },
      { piece: 'tree_mid_a', at: [.8, 9.0], unless: 'N' }, { piece: 'bush_l_b', at: [-.8, 7.0], unless: 'N' }, { piece: 'bush_l_a', at: [1.6, 6.8], unless: 'N' },
    ],
    slabs: [[-.2, 1.2], [-.1, 2.6], [.0, 4.0], [-.2, -4.4], [-.2, -5.8], [2.0, -1.6], [3.8, -1.6], [-3.2, -1.8]],
    frame: ['frame_branch_green', 'frame_branch_low'],
  },
  lane: {
    clearings: [[0, -2.2, 9.4, 3.6]], pools: [[10.8, -9.6, 4.0, 3.0]], streams: [], bridges: [],
    doors: {
      N: { at: [3.0, 6.0], path: [[1, 0], [2.6, 3], [3.4, 6.6]], r: 1.1, arch: [3.8, 8.3] },
      S: { at: [-2.4, -13.2], path: [[-1, -5], [-2, -9], [-2.4, -17]], r: 1.5 },
      E: { at: [13.6, -2.4], path: [[8, -2.2], [10, -2.4], [17, -2.6]], r: 1.3 },
      W: { at: [-13.6, -2.4], path: [[-8, -2.2], [-10, -2.4], [-17, -2.6]], r: 1.3 },
    },
    spawn: [-2.0, -8.0], monsters: [], shrine: [6.4, 1.2], chest: null, wisps: [[4.8, -7.0], [-8.6, -7.4], [-11.6, .6], [11.8, 1.6]],
    folk: [[-6.2, .4], [1.6, -1.6], [8.4, -3.8], [-3.6, -4.4]], statues: [[-7.0, -5.6], [4.4, -4.8], [-12.0, -6.2]],
    items: [
      { piece: 'house_b', at: [-10.0, 4.6] }, { piece: 'house_a', at: [-2.8, 6.4] }, { piece: 'house_b', at: [10.6, 5.4], mirror: true }, { piece: 'well', at: [-9.0, -1.4] }, { piece: 'flag', at: [.8, 3.8] }, { piece: 'lantern', at: [-5.8, 2.2] }, { piece: 'lantern', at: [4.6, 3.0] },
      { piece: 'crate', at: [-6.4, 4.0], turn: -8 }, { piece: 'pot', at: [7.4, 4.0] }, { piece: 'fence', at: [-5.6, -8.4] }, { piece: 'fence', at: [7.6, -6.0], mirror: true },
      { piece: 'lily', at: [10.4, -9.0] }, { piece: 'reeds_a', at: [7.8, -10.8] }, { piece: 'reeds_b', at: [13.8, -7.4] }, { piece: 'tree_mid_a', at: [-14.2, 8.0] }, { piece: 'tree_mid_b', at: [7.0, 10.2] }, { piece: 'log', at: [1.8, -10.4] },
      { piece: 'rock_l_a', at: [14.2, -2.4], unless: 'E' }, { piece: 'bush_l_a', at: [12.8, -1.2], unless: 'E' },
      { piece: 'rock_l_a', at: [-14.2, -2.4], unless: 'W' }, { piece: 'bush_l_b', at: [-12.8, -1.2], unless: 'W' },
      { piece: 'tree_mid_a', at: [3.8, 9.0], unless: 'N' }, { piece: 'bush_l_b', at: [2.6, 7.0], unless: 'N' }, { piece: 'bush_l_a', at: [4.8, 6.8], unless: 'N' },
    ],
    slabs: [[1.6, 1.0], [2.2, 2.4], [2.8, 4.0], [-1.2, -5.6], [-1.6, -6.8], [-4.2, -2.2], [4.6, -2.0], [6.2, -2.2]],
    frame: ['frame_vines', 'frame_branch_high'],
  },
};

// The boss's lair: one wide, empty floor. `far` is where the boss waits, across from the door you came in by.
export const LAIRS = {
  lair: {
    clearings: [[0, -1.8, 11.4, 6.2]], pools: [], streams: [], bridges: [],
    doors: {
      N: { at: [-.2, 6.2], path: [[0, 2], [-.2, 4], [.2, 6.8]], r: 1.3, arch: [.6, 8.5] },
      S: { at: [0, -13.2], path: [[0, -5], [0, -9], [0, -17]], r: 1.7 },
      E: { at: [13.6, -1.8], path: [[9, -1.8], [11, -1.8], [17, -1.8]], r: 1.5 },
      W: { at: [-13.6, -1.8], path: [[-9, -1.8], [-11, -1.8], [-17, -1.8]], r: 1.5 },
    },
    far: { N: [0, -4.6], S: [0, 1.6], E: [-6.0, -1.6], W: [6.0, -1.6] },
    spawn: [0, -9.6], monsters: [[0, 1.6]], shrine: null, chest: null, wisps: [],
    items: [
      { piece: 'crystal_a', at: [-8.8, 5.0] }, { piece: 'crystal_a', at: [9.0, 5.2], mirror: true }, { piece: 'crystal_b', at: [-5.0, 6.6] }, { piece: 'crystal_b', at: [5.2, 6.8] }, { piece: 'crystal_b', at: [-12.8, 1.8] }, { piece: 'crystal_a', at: [13.0, 1.8] },
      { piece: 'crystal_a', at: [-12.0, -6.8], mirror: true }, { piece: 'crystal_b', at: [11.8, -7.4] }, { piece: 'crystal_b', at: [-7.4, -9.2], mirror: true }, { piece: 'crystal_b', at: [6.6, -9.8] },
      { piece: 'ribs', at: [-9.6, 8.0] }, { piece: 'skull', at: [9.6, -9.2] }, { piece: 'ribs', at: [10.2, 8.6], mirror: true },
      { piece: 'rock_l_a', at: [-14.6, 4.6] }, { piece: 'rock_l_b', at: [14.8, 4.8] }, { piece: 'rock_l_a', at: [-14.2, -9.0] }, { piece: 'rock_l_b', at: [14.2, -9.6] },
      { piece: 'crystal_a', at: [14.0, -1.8], unless: 'E' }, { piece: 'rock_l_a', at: [13.4, -3.0], unless: 'E' },
      { piece: 'crystal_a', at: [-14.0, -1.8], unless: 'W' }, { piece: 'rock_l_b', at: [-13.4, -3.0], unless: 'W' },
      { piece: 'crystal_a', at: [.2, 8.0], unless: 'N' }, { piece: 'rock_l_a', at: [-1.4, 7.4], unless: 'N' }, { piece: 'rock_l_b', at: [1.8, 7.6], unless: 'N' },
    ],
    slabs: [],
    frame: ['frame_branch_mid', 'frame_branch_low'],
  },
};

/** What the hero bumps into: circles [x, y, r] in the piece's own axes, before turning. */
const row = (from, to, r) => Array.from({ length: Math.ceil((to - from) / r) + 1 }, (_, i, ) => [Math.min(to, from + i * r), .3, r]);
export const SOLIDS = {
  tree_great: [[0, 0, 3.4]], tree_mid_a: [[0, 0, .8]], tree_mid_b: [[0, 0, .7]], tree_far_a: [], tree_far_b: [],
  bush_l_a: [[0, 0, 1.4]], bush_l_b: [[0, 0, 1.3]], bush_m_a: [[0, 0, .9]], bush_m_b: [[0, 0, .9]], bush_s_a: [[0, 0, .5]], bush_s_b: [[0, 0, .5]],
  rock_l_a: [[0, 0, 1.6]], rock_l_b: [[0, 0, 1.35]], rock_m_a: [[0, 0, .85]], rock_m_b: [[0, 0, .8]], rock_s_a: [[0, 0, .5]], rock_s_b: [[0, 0, .4]],
  log: [[-1.0, -1.7, .6], [-.3, -.9, .6], [0, 0, .6], [.3, .9, .6], [1.0, 1.7, .6]].map(([x, y, r]) => [y * .7 + x * .35, y * .7 + x * -.35, r]),
  stump: [[0, 0, 1.1]], arch: [[-2.3, -.1, .9], [2.3, -.1, .9], [-1.2, .5, .7], [0, .6, .7], [1.2, .5, .7]], shrine: [[0, 0, 1.15]], chest: [[0, 0, .95]], crate: [[0, 0, .65]], pot: [[0, 0, .4]],
  pillar_tall: [[0, 0, .75]], pillar_broken: [[0, 0, .75]], pillar_fallen: [[0, -2.1, .7], [0, -1.2, .6], [0, -.2, .6], [0, .8, .6], [0, 1.9, .6]],
  wall_a: row(-2.2, 2.2, .55), wall_b: row(-1.4, 1.4, .55), lantern: [[0, 0, .45]], signpost: [[0, 0, .25]],
  house_a: [[-1.3, 0, 1.75], [0, 0, 1.8], [1.3, 0, 1.75], [-1.9, -1.2, .6], [-1.9, 1.2, .6], [1.9, -1.2, .6], [1.9, 1.2, .6]], house_b: [[-.9, 0, 1.6], [.9, 0, 1.6], [-1.5, -1.1, .5], [-1.5, 1.1, .5], [1.5, -1.1, .5], [1.5, 1.1, .5]], house_ruin: [[-1.3, 0, 1.75], [0, 0, 1.8], [1.3, 0, 1.75], [-1.9, -1.2, .6], [-1.9, 1.2, .6], [1.9, -1.2, .6], [1.9, 1.2, .6]],
  well: [[0, 0, 1.15]], fence: [[-1.2, 0, .3], [-.6, 0, .3], [0, 0, .3], [.6, 0, .3], [1.2, 0, .3]], flag: [[0, 0, .35]], plinth: [[0, 0, 1.5]], menhir_a: [[0, 0, .75]], menhir_b: [[0, 0, .65]], campfire: [[0, 0, 1.1]],
  tent: [[-.8, 0, 1.3], [.8, 0, 1.3]], crystal_a: [[0, 0, 1.1]], crystal_b: [[0, 0, .8]], ribs: [[-1.7, 0, .9], [-.8, 0, .9], [.1, 0, .9], [1.0, 0, .8], [1.9, 0, .5]], skull: [[0, 0, 1.0]],
};
