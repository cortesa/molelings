export function hash(x, y, seed) {
  let n = Math.imul(x + 739, 374761393) ^ Math.imul(y + 911, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function noise(x, y, size, seed) {
  const x0 = Math.floor(x / size), y0 = Math.floor(y / size);
  const a = x / size - x0, b = y / size - y0;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const upper = hash(x0, y0, seed) * (1 - u) + hash(x0 + 1, y0, seed) * u;
  const lower = hash(x0, y0 + 1, seed) * (1 - u) + hash(x0 + 1, y0 + 1, seed) * u;
  return upper * (1 - v) + lower * v;
}
