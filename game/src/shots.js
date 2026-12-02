// The Vowel Thief — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real game forward from a fresh seeded game, so the
// frame is what a real player really sees, and the same seed always gives
// the same frame. The cover (start) shows the title and the how-to-play
// panel; play shows a round in progress with letters already caught; end
// shows a round just won, with its points breakdown.
import { guessLetter } from './heist.js';
import { newGame, startRound, winRound } from './state.js';

const SHOT_SEED = 7;

/** Stage the named scene on `game` and return the game, ready to render. */
export function stageShot(name, game) {
  if (name === 'play') return stagePlay(game);
  if (name === 'end') return stageEnd(game);
  return stageStart(game);
}

function stageStart() {
  const game = newGame(SHOT_SEED);
  game.best = 850;
  return game;
}

/** A mid-round frame: round 1, vowel heist, one vowel caught and one still
 *  hidden, so the board shows both a filled slot and a slot left to find. */
function stagePlay() {
  // Find a seed whose first word hides at least two different vowels, so one
  // guess leaves the word visibly unfinished.
  let game = null;
  for (let seed = 1; seed <= 200; seed += 1) {
    const candidate = newGame(seed);
    startRound(candidate);
    const hidden = [...new Set(candidate.board.slots.filter((slot) => !slot.revealed).map((slot) => slot.letter))];
    if (hidden.length >= 2) {
      game = candidate;
      guessLetter(game.board.slots, hidden[0], game.tried);
      const word = candidate.board.slots.map((slot) => slot.letter).join('');
      const count = word.split('').filter((letter) => letter === hidden[0]).length;
      game.message = `Nice! ${hidden[0]} appears ${count} time${count === 1 ? '' : 's'} in the word.`;
      break;
    }
  }
  game.secondsLeft = 31;
  game.score = 0;
  return game;
}

/** Round 1 won, with its points breakdown on screen. */
function stageEnd() {
  const game = newGame(SHOT_SEED);
  startRound(game);
  game.secondsLeft = 28;
  for (const slot of game.board.slots) {
    if (!slot.revealed) slot.guessed = true;
  }
  winRound(game);
  return game;
}
