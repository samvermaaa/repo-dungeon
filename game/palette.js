// The art direction. Each ramp: an outline colour, then five tones from shadow to light.
const BASE = {
  grass:  ['1f2b1b', '30471f', '557024', '848f22', 'b0ad28', 'd3cb46'],
  dirt:   ['3f231f', '56302a', '784232', '97573c', 'b0704a', 'c98d5f'],
  bark:   ['1c1215', '331d1e', '512e27', '724430', '94603d', 'b5804f'],
  stone:  ['23231f', '3b3d38', '585b4e', '7b7c64', '9e9d7e', 'c4c2a0'],
  leaf:   ['11201c', '1a3325', '275030', '3f6e31', '688d33', '98ab40'],
  autumn: ['45191a', '74281f', 'a53b22', 'cf5e2b', 'e98a3c', 'f7bb5c'],
  steel:  ['1a1c2e', '343c5a', '586988', '8699b0', 'bccad2', 'f1f5ea'],
  gold:   ['3a2214', '7b4a1e', 'b2762c', 'dda53b', 'f4d05f', 'fff2a8'],
  red:    ['360f1b', '6c1824', '9f2528', 'cc3b2d', 'e86340', 'f99a68'],
  blue:   ['141833', '21305d', '2c4b87', '3b6fae', '5d9bca', '9dcfe1'],
  shell:  ['0c0814', '1a1229', '2a1c40', '43295f', '684383', '9c70ad'],
  wood:   ['26140f', '4b2a1d', '6f4128', '955e35', 'b98249', 'dbac6c'],
  bone:   ['4a3230', '8a6f5c', 'b99d7b', 'dcc69a', 'f3e5bf', 'fffbe6'],
  water:  ['14444c', '1d6872', '2b8b93', '49b2ae', '80d6c5', 'd9f7e6'],
  dark:   Array(6).fill('0d0a12'),
  mint:   ['1f8f7c', '57dcb6', '7df0cb', '9bf8d8', 'c6ffe9', 'ffffff'],
  error:  ['7c1030', 'f0385a', 'ff5a68', 'ff7f7c', 'ffb09c', 'ffffff'],
  blob:   Array(6).fill('241a22'),
  petal:  ['8d8a72', 'cfcab0', 'f0ecd2', 'fffdf0', 'ffffff', 'ffffff'],
  lamp:   ['a8481f', 'f08a2e', 'ffb93f', 'ffdc6a', 'fff3b8', 'ffffff'],
  fern:   ['172a1c', '264822', '416b26', '6a8f2c', '9ab238', 'cdd05a'],
};
const MOOD = {
  summer: {},
  deep: {                                                    // old, damp and blue-green
    grass: ['12241f', '1b3a2d', '2c5838', '47773c', '6d9845', 'a0bd58'], leaf: ['0b191d', '11302f', '1b4a40', '2d684b', '4f8955', '86ad66'],
    fern: ['0f2322', '1c4330', '2f693f', '4f8e48', '83b558', 'c0d678'], dirt: ['2f2023', '432b2f', '5e3d3a', '7b5546', '977056', 'b48f6c'],
    stone: ['1c2224', '313b3d', '4b5856', '6c7a70', '91a08e', 'bccbb2'], bark: ['17111a', '2a1c25', '43302f', '61463a', '826448', 'a68960'],
    petal: ['6f86a0', 'b9cfe0', 'd8ecf4', 'f0fcff', 'ffffff', 'ffffff'],
  },
  autumn: {                                                  // late light on dry grass
    grass: ['2c2216', '4b3b1d', '745e28', 'a3832e', 'c8a43b', 'e8c860'], leaf: ['1a1f17', '2b331d', '475022', '6d7029', '968e34', 'c1b04a'],
    fern: ['26230f', '443f1b', '6e6423', '9a872d', 'c4ab3f', 'e6cf66'], dirt: ['3a1f22', '52292b', '733a33', '925140', 'ad6c50', 'c98d68'],
    water: ['1b3d50', '265c73', '398092', '5fa7ac', '97cfc4', 'e3f5e4'],
  },
  dusk: {                                                    // the lair: ash, violet and cold stone
    grass: ['14121f', '211d31', '322c45', '473f5a', '5f5570', '7d7289'], dirt: ['241c2b', '372b3d', '4d3c4f', '655062', '7e6776', '9c848e'], leaf: ['100f1c', '1c1a2d', '2c2942', '413b57', '5a5270', '7b718c'],
    fern: ['17142a', '28223f', '3e3459', '594a75', '7b6892', 'a18fb0'], stone: ['1c1a26', '312e40', '48445a', '655f76', '867f92', 'b0a8b5'], bark: ['130f1a', '241b2b', '382a3d', '513e52', '6e576c', '907888'],
    autumn: ['2a0f22', '4b1830', '71233c', '9a3145', 'c24a50', 'e4756a'], petal: ['6f5f86', 'a996bd', 'cbb9d6', 'efe2f2', 'ffffff', 'ffffff'],
  },
};

/** Colours for a mood, as one flat list in ramp order: six [r, g, b] per ramp. */
export function colours(ramps, mood) {
  return ramps.flatMap(name => (MOOD[mood][name] ?? BASE[name]).map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
}
