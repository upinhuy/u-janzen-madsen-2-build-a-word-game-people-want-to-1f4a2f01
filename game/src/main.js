// The Vowel Thief — the game's controller: it boots the game, wires every
// button and key to the state, runs the round clock, and redraws the screen
// after each move. With ?shot=start|play|end in the URL it stages one fixed
// screenshot scene instead, with no clock running.
import { ROUND_SECONDS } from './config.js';
import { boardSolved, guessLetter, hiddenLeft, scrambleAnswer, scrambleSolved } from './heist.js';
import { attachKeyboard } from './input.js';
import { render, updateTimer } from './render.js';
import { stageShot } from './shots.js';
import { advance, currentRound, loseRound, newGame, startRound, winRound, wrongGuess } from './state.js';
import { playClick, playHit, playLose, playMiss, playTick, playWin, toggleMute } from './audio.js';

const BEST_KEY = 'vowel-thief-best';
const TICK_MS = 100;

let game = null;
let clock = null;

/** Read the saved best score from this browser, or 0 when there is none. */
function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Save the best score in this browser. */
function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A browser that blocks storage still plays: the score just is not kept.
  }
}

/** Stop the round clock, if one is running. */
function stopClock() {
  if (clock !== null) {
    clearInterval(clock);
    clock = null;
  }
}

/** Start the round clock: the timer falls, ticks under ten seconds, and a
 *  round ends in defeat when it reaches zero. */
function startClock() {
  stopClock();
  let lastWholeSecond = Math.ceil(game.secondsLeft);
  clock = setInterval(() => {
    if (game.screen !== 'play') {
      stopClock();
      return;
    }
    game.secondsLeft = Math.max(0, game.secondsLeft - TICK_MS / 1000);
    updateTimer(game);
    const wholeSecond = Math.ceil(game.secondsLeft);
    if (wholeSecond !== lastWholeSecond) {
      lastWholeSecond = wholeSecond;
      if (wholeSecond <= 10 && wholeSecond > 0) playTick();
    }
    if (game.secondsLeft <= 0) {
      stopClock();
      game.message = 'Time ran out!';
      loseRound(game);
      playLose();
      render(game, handlers);
    }
  }, TICK_MS);
}

/** Guess one letter: a tile pick in a scramble, a slot guess otherwise. */
function onGuessLetter(letter) {
  if (!game || game.screen !== 'play') return;
  const round = currentRound(game);
  if (round.heist === 'scramble') {
    const tile = game.board.bank.find((candidate) => candidate.letter === letter && !game.picked.includes(candidate.id));
    if (tile) onPickTile(tile.id);
    return;
  }
  if (game.tried.has(letter)) return;
  const before = hiddenLeft(game.board.slots);
  const result = guessLetter(game.board.slots, letter, game.tried);
  if (result === 'hit') {
    const found = before - hiddenLeft(game.board.slots);
    game.message = `Nice! ${letter} appears ${found} time${found === 1 ? '' : 's'} in the word.`;
    playHit();
    render(game, handlers, { type: 'hit', letters: [letter] });
    if (boardSolved(game.board.slots)) {
      stopClock();
      winRound(game);
      playWin();
      render(game, handlers);
    }
    return;
  }
  game.message = `No ${letter} in this word — a key is lost! (${game.keys - 1} left)`;
  playMiss();
  const lost = wrongGuess(game);
  if (lost) {
    stopClock();
    playLose();
  }
  render(game, handlers, { type: 'miss', letters: [letter] });
}

/** Pick one shuffled tile in a scramble, and check the word when it is full. */
function onPickTile(id) {
  if (!game || game.screen !== 'play') return;
  if (currentRound(game).heist !== 'scramble') return;
  if (game.picked.includes(id)) return;
  game.picked.push(id);
  playClick();
  const word = currentRound(game).entry.word;
  if (game.picked.length === word.length) checkScramble();
  else render(game, handlers);
}

/** Take back the last picked tile in a scramble. */
function onBackspace() {
  if (!game || game.screen !== 'play') return;
  if (currentRound(game).heist !== 'scramble') return;
  game.picked.pop();
  playClick();
  render(game, handlers);
}

/** Check the scramble answer: a win when it matches, a lost key otherwise. */
function checkScramble() {
  const word = currentRound(game).entry.word;
  const answer = scrambleAnswer(game.board.bank, game.picked);
  if (scrambleSolved(word, answer)) {
    stopClock();
    winRound(game);
    playWin();
    render(game, handlers);
    return;
  }
  game.message = `"${answer}" is not the word — a key is lost! Try again.`;
  playMiss();
  game.picked = [];
  const lost = wrongGuess(game);
  if (lost) {
    stopClock();
    playLose();
  }
  render(game, handlers, { type: 'miss', letters: [] });
}

/** Confirm the scramble answer early (the ENTER key or the CHECK button). */
function onConfirm() {
  if (!game || game.screen !== 'play') return;
  if (currentRound(game).heist !== 'scramble') return;
  const word = currentRound(game).entry.word;
  if (game.picked.length < word.length) {
    game.message = `Not finished yet — pick ${word.length - game.picked.length} more letter${word.length - game.picked.length === 1 ? '' : 's'}.`;
    render(game, handlers);
    return;
  }
  checkScramble();
}

/** Reveal one hidden letter for 15 points, once per round. In a scramble it
 *  picks the next correct tile instead. */
function onHint() {
  if (!game || game.screen !== 'play') return;
  if (game.hintUsed) return;
  const round = currentRound(game);
  if (round.heist === 'scramble') {
    const word = round.entry.word;
    const nextLetter = word[game.picked.length];
    const tile = game.board.bank.find((candidate) => candidate.letter === nextLetter && !game.picked.includes(candidate.id));
    if (!tile) return;
    game.picked.push(tile.id);
    game.hintUsed = true;
    game.score = Math.max(0, game.score - 15);
    game.message = `Hint: the next letter is ${nextLetter} (−15 pts).`;
    playClick();
    render(game, handlers);
    return;
  }
  const hidden = game.board.slots.filter((slot) => !slot.revealed && !slot.guessed);
  if (hidden.length === 0) return;
  const slot = hidden[Math.floor(Math.random() * hidden.length)];
  slot.guessed = true;
  game.tried.add(slot.letter);
  game.hintUsed = true;
  game.score = Math.max(0, game.score - 15);
  game.message = `Hint: the letter ${slot.letter} is revealed (−15 pts).`;
  playClick();
  render(game, handlers, { type: 'hit', letters: [slot.letter] });
  if (boardSolved(game.board.slots)) {
    stopClock();
    winRound(game);
    playWin();
    render(game, handlers);
  }
}

/** Every button and key the game answers to. */
const handlers = {
  start() {
    game = newGame((Date.now() % 2147483647) + 1);
    game.best = loadBest();
    startRound(game);
    playClick();
    render(game, handlers);
    startClock();
  },
  next() {
    playClick();
    const more = advance(game);
    if (more) {
      render(game, handlers);
      startClock();
    } else {
      saveBest(game.best);
      render(game, handlers);
    }
  },
  again() {
    playClick();
    handlers.start();
  },
  guessLetter: onGuessLetter,
  pickTile: onPickTile,
  backspace: onBackspace,
  confirm: onConfirm,
  hint: onHint,
  mute() {
    toggleMute();
    if (game) render(game, handlers);
  },
};

/** Boot the game: a screenshot scene when ?shot= is set, else the title. */
function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    game = stageShot(shot);
    // A staged scene may carry its own best score; keep the higher of it and
    // the one this browser saved.
    game.best = Math.max(game.best, loadBest());
    render(game, handlers);
    return;
  }
  game = newGame((Date.now() % 2147483647) + 1);
  game.best = loadBest();
  render(game, handlers);
  attachKeyboard(handlers);
  document.getElementById('mute-button').addEventListener('click', handlers.mute);
}

boot();
