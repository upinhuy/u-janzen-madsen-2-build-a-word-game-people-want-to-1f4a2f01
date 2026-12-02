// The Vowel Thief — input: the physical keyboard and the on-screen keyboard.
// Both speak the same language: a letter guess, a tile pick, backspace,
// confirm, a hint, or mute. The game only listens while a round is playing.
import { ALPHABET } from './config.js';

/** Is this key a letter the game accepts? */
export function isLetterKey(key) {
  return typeof key === 'string' && key.length === 1 && ALPHABET.includes(key.toUpperCase());
}

/**
 * Route one physical key press to the right handler.
 * Letters guess, Backspace undoes a scramble pick, Enter confirms a scramble,
 * H asks for a hint, M mutes. Returns true when the key was used by the game.
 */
export function handleKey(key, handlers) {
  if (isLetterKey(key)) {
    handlers.guessLetter(key.toUpperCase());
    return true;
  }
  if (key === 'Backspace') {
    handlers.backspace();
    return true;
  }
  if (key === 'Enter') {
    handlers.confirm();
    return true;
  }
  if (key === 'h' || key === 'H') {
    handlers.hint();
    return true;
  }
  if (key === 'm' || key === 'M') {
    handlers.mute();
    return true;
  }
  return false;
}

/**
 * Listen for physical key presses on the window. Letters and controls are
 * routed through handleKey; anything else is left alone.
 */
export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (handleKey(event.key, handlers)) event.preventDefault();
  });
}

/**
 * Build the on-screen keyboard (three rows, A to Z) inside `element`.
 * Clicking a key calls handlers.guessLetter with its letter; keys already
 * tried are disabled by the renderer, so a click here is always a fresh guess.
 */
export function buildOnScreenKeyboard(element, handlers) {
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  element.innerHTML = '';
  for (const row of rows) {
    const rowElement = document.createElement('div');
    rowElement.className = 'keyboard-row';
    for (const letter of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.textContent = letter;
      key.dataset.letter = letter;
      key.addEventListener('click', () => handlers.guessLetter(letter));
      rowElement.appendChild(key);
    }
    element.appendChild(rowElement);
  }
}
