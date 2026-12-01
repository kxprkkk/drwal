// Seeded PRNG (Mulberry32) + 2D Gradient/Value Noise for deterministic procedural winter forests
window.ForestNoise = (function () {
  function hashSeed(str) {
    if (typeof str === 'number') return str >>> 0;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2D(ix, iz, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function createNoise(seedInput) {
    const seed = hashSeed(seedInput);

    function smooth(t) {
      return t * t * (3 - 2 * t);
    }

    function value2D(x, z) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = smooth(x - ix);
      const fz = smooth(z - iz);

      const v00 = hash2D(ix, iz, seed);
      const v10 = hash2D(ix + 1, iz, seed);
      const v01 = hash2D(ix, iz + 1, seed);
      const v11 = hash2D(ix + 1, iz + 1, seed);

      const nx0 = v00 + (v10 - v00) * fx;
      const nx1 = v01 + (v11 - v01) * fx;
      return nx0 + (nx1 - nx0) * fz;
    }

    function fbm(x, z, octaves = 3, lacunarity = 2.05, gain = 0.5) {
      let sum = 0;
      let amp = 1;
      let freq = 1;
      let maxAmp = 0;
      for (let i = 0; i < octaves; i++) {
        sum += value2D(x * freq + i * 31.7, z * freq - i * 19.3) * amp;
        maxAmp += amp;
        amp *= gain;
        freq *= lacunarity;
      }
      return sum / maxAmp;
    }

    function chunkRng(cx, cz) {
      const h = (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(seed, 83492791)) >>> 0;
      return mulberry32(h);
    }

    return {
      seed,
      value2D,
      fbm,
      chunkRng,
      rand: mulberry32(seed),
    };
  }

  return { createNoise, mulberry32, hashSeed };
})();
