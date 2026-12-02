// The Vowel Thief — a small seeded random number generator and the shuffles
// and picks the game needs. A fixed seed always deals the same game, which is
// how the screenshot scenes stay identical every time they are taken.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A new array with the items shuffled, using the given random function. */
export function shuffle(items, random) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Pick `count` different items from a list, in random order. */
export function pickDifferent(items, count, random) {
  return shuffle(items, random).slice(0, count);
}

/** Pick one item at random. */
export function pickOne(items, random) {
  return items[Math.floor(random() * items.length)];
}
