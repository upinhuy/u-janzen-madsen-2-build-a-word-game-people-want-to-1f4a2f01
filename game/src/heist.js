// The Vowel Thief — how each heist steals letters from a word.
// A round is a "slot board": one slot per letter. A slot is either revealed
// (the thief left it) or hidden (the player must guess it back).
// The scramble heist is different: no slots are hidden, the letters are dealt
// out shuffled and the player puts them back in order.
import { VOWELS } from './config.js';
import { shuffle } from './random.js';

/** Which slots of a word stay visible for a heist type. */
export function visibleSlots(word, heist) {
  const letters = word.split('');
  if (heist === 'vowels') return letters.map((letter) => !VOWELS.has(letter));
  if (heist === 'consonants') return letters.map((letter) => VOWELS.has(letter));
  if (heist === 'edges') {
    return letters.map((_, index) => index !== 0 && index !== letters.length - 1);
  }
  return letters.map(() => true); // scramble: every letter is shown, out of order
}

/**
 * Build a round's board from a word and a heist type.
 * Returns the slots (letter + revealed flag), the shuffled letter bank for a
 * scramble, and the letters the player still has to find.
 */
export function buildBoard(word, heist, random) {
  const visible = visibleSlots(word, heist);
  const slots = word.split('').map((letter, index) => ({
    letter,
    revealed: visible[index],
    guessed: false,
  }));
  const bank = heist === 'scramble'
    ? shuffle(word.split('').map((letter, index) => ({ letter, id: index })), random)
    : [];
  const hiddenLetters = slots.filter((slot) => !slot.revealed).map((slot) => slot.letter);
  return { slots, bank, hiddenLetters };
}

/** How many hidden slots are still unfilled. */
export function hiddenLeft(slots) {
  return slots.filter((slot) => !slot.revealed && !slot.guessed).length;
}

/** True when every slot is revealed or guessed: the word is caught. */
export function boardSolved(slots) {
  return slots.every((slot) => slot.revealed || slot.guessed);
}

/**
 * Guess one letter on a fill-in board (vowels, consonants, edges).
 * Returns 'hit' (the letter fills one or more slots), 'miss' (nowhere in the
 * word), or 'used' (already tried). The slots are updated in place.
 */
export function guessLetter(slots, letter, tried) {
  if (tried.has(letter)) return 'used';
  tried.add(letter);
  let hit = false;
  for (const slot of slots) {
    if (!slot.revealed && !slot.guessed && slot.letter === letter) {
      slot.guessed = true;
      hit = true;
    }
  }
  return hit ? 'hit' : 'miss';
}

/**
 * The scramble heist: the player picks letters from the shuffled bank, in
 * order, to rebuild the word. `picked` is the list of bank ids chosen so far.
 * Returns the current answer string.
 */
export function scrambleAnswer(bank, picked) {
  return picked.map((id) => bank.find((tile) => tile.id === id).letter).join('');
}

/** True when the scramble answer is the whole word, in the right order. */
export function scrambleSolved(word, answer) {
  return answer === word;
}
