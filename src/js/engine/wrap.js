/**
 * Wrap x into [0, size), also for negative x.
 * @param {number} x
 * @param {number} size
 * @returns {number}
 */
export function wrap(x, size) {
  return ((x % size) + size) % size;
}
