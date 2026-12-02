// The Vowel Thief — the game's state: which screen is showing, which round
// is being played, the score, the streak, the keys, and the clock.
// The state machine has four screens: title, play, round end, game over.
import {
  HEIST_TYPES,
  KEYS_PER_ROUND,
  KEY_BONUS_POINTS,
  ROUND_SECONDS,
  ROUNDS_PER_GAME,
  SOLVE_BASE_POINTS,
  STREAK_BONUS_PER_STREAK,
  TIME_BONUS_PER_SECOND,
  WRONG_LETTER_POINTS,
} from './config.js';
import { LONG_WORDS, MEDIUM_WORDS, SHORT_WORDS } from './words.js';
import { buildBoard } from './heist.js';
import { makeRandom, pickDifferent } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'round-end';
export const SCREEN_GAME_OVER = 'game-over';

/** Deal a fresh game: 8 words, no repeats, with the heist of each round. */
export function newGame(seed) {
  const random = makeRandom(seed);
  // Draw each pool's words in one pass, so no word can be dealt twice.
  const short = pickDifferent(SHORT_WORDS, 2, random);
  const medium = pickDifferent(MEDIUM_WORDS, 4, random);
  const long = pickDifferent(LONG_WORDS, 2, random);
  const dealt = [...short, ...medium, ...long];
  const rounds = [];
  for (let index = 0; index < ROUNDS_PER_GAME; index += 1) {
    rounds.push({
      entry: dealt[index],
      heist: HEIST_TYPES[index % HEIST_TYPES.length],
    });
  }
  return {
    seed,
    random,
    rounds,
    roundIndex: 0,
    screen: SCREEN_TITLE,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    best: 0,
    board: null,
    tried: new Set(),
    picked: [],
    keys: KEYS_PER_ROUND,
    secondsLeft: ROUND_SECONDS,
    hintUsed: false,
    lastResult: null,
    message: '',
  };
}

/** Start a round: build its board, reset its keys, clock, and guesses. */
export function startRound(game) {
  const round = game.rounds[game.roundIndex];
  game.board = buildBoard(round.entry.word, round.heist, game.random);
  game.tried = new Set();
  game.picked = [];
  game.keys = KEYS_PER_ROUND;
  game.secondsLeft = ROUND_SECONDS;
  game.hintUsed = false;
  game.message = '';
  game.screen = SCREEN_PLAY;
  return round;
}

/** The round currently being played. */
export function currentRound(game) {
  return game.rounds[game.roundIndex];
}

/** The round is won: bank the points, grow the streak, count the solve. */
export function winRound(game) {
  const breakdown = {
    base: SOLVE_BASE_POINTS,
    time: Math.round(game.secondsLeft) * TIME_BONUS_PER_SECOND,
    keys: game.keys * KEY_BONUS_POINTS,
    streak: game.streak * STREAK_BONUS_PER_STREAK,
  };
  const points = breakdown.base + breakdown.time + breakdown.keys + breakdown.streak;
  game.score += points;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.solved += 1;
  game.lastResult = {
    won: true,
    points,
    word: currentRound(game).entry.word,
    breakdown,
    secondsLeft: Math.ceil(game.secondsLeft),
    keys: game.keys,
  };
  game.screen = SCREEN_ROUND_END;
  return points;
}

/** The round is lost: the streak breaks and the word is shown. */
export function loseRound(game) {
  game.streak = 0;
  game.lastResult = { won: false, points: 0, word: currentRound(game).entry.word };
  game.screen = SCREEN_ROUND_END;
}

/** A wrong guess costs a key and five points. Returns true when keys run out. */
export function wrongGuess(game) {
  game.keys -= 1;
  game.score = Math.max(0, game.score + WRONG_LETTER_POINTS);
  if (game.keys <= 0) {
    loseRound(game);
    return true;
  }
  return false;
}

/** Move to the next round, or to the game-over screen after the last one. */
export function advance(game) {
  game.roundIndex += 1;
  if (game.roundIndex >= ROUNDS_PER_GAME) {
    game.best = Math.max(game.best, game.score);
    game.screen = SCREEN_GAME_OVER;
    return false;
  }
  startRound(game);
  return true;
}
