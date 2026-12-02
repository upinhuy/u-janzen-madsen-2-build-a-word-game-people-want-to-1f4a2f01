// The Vowel Thief — game constants: the numbers that shape every heist.
// One game is 8 rounds. Each round is one word, one heist type, one timer.
// The heist types rotate so a different kind of letter is stolen each round:
// the thief never steals the same way twice in a row.
export const ROUNDS_PER_GAME = 8;
export const ROUND_SECONDS = 45;
export const KEYS_PER_ROUND = 3;
export const WRONG_LETTER_POINTS = -5;
export const SOLVE_BASE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 5;
export const KEY_BONUS_POINTS = 20;
export const STREAK_BONUS_PER_STREAK = 10;
export const HINT_COST_POINTS = 15;

// The four heists, in the order they strike. Round 1 steals vowels, round 2
// steals consonants, round 3 steals the edges, round 4 scrambles everything,
// then the cycle repeats with longer words.
export const HEIST_TYPES = ['vowels', 'consonants', 'edges', 'scramble'];
export const HEIST_NAMES = {
  vowels: 'VOWEL HEIST',
  consonants: 'CONSONANT HEIST',
  edges: 'EDGE HEIST',
  scramble: 'SCRAMBLE HEIST',
};
export const HEIST_BLURBS = {
  vowels: 'The thief stole every vowel! Fill the empty slots to catch the word.',
  consonants: 'The thief stole every consonant! Only the vowels are left standing.',
  edges: 'The thief stole the first and last letters! The middle is all you get.',
  scramble: 'The thief shook the word apart! Put its letters back in order.',
};
export const HEIST_ICONS = {
  vowels: '🅰️',
  consonants: '🔤',
  edges: '✂️',
  scramble: '🌀',
};

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Rank titles for the final score screen, from first-time thief-catcher to legend.
export function rankTitle(score, solved, rounds) {
  if (solved === rounds) return 'LEGENDARY SLEUTH';
  if (score >= 1400) return 'MASTER SLEUTH';
  if (score >= 1000) return 'SHARP DETECTIVE';
  if (score >= 600) return 'WORD HUNTER';
  if (solved >= 4) return 'ROOKIE SLEUTH';
  return 'THIEF STILL AT LARGE';
}
