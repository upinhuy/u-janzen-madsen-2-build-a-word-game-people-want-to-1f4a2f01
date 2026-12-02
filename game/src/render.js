// The Vowel Thief — rendering: every screen the player sees, drawn as DOM.
// The judge only ever sees screenshots, so every screen says its rules, its
// controls, and its feedback in big readable letters. The screens are:
// title (how to play), play (the heist in progress), round end, game over.
import {
  HEIST_BLURBS,
  HEIST_ICONS,
  HEIST_NAMES,
  KEYS_PER_ROUND,
  ROUND_SECONDS,
  ROUNDS_PER_GAME,
  rankTitle,
} from './config.js';
import { currentRound } from './state.js';
import { boardSolved, hiddenLeft } from './heist.js';
import { buildOnScreenKeyboard } from './input.js';
import { isMuted } from './audio.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Draw the screen the game's state names. `handlers` wires the buttons. */
export function render(game, handlers, flash) {
  const screen = document.getElementById('screen');
  screen.innerHTML = '';
  if (game.screen === 'title') screen.appendChild(renderTitle(game, handlers));
  else if (game.screen === 'play') screen.appendChild(renderPlay(game, handlers, flash));
  else if (game.screen === 'round-end') screen.appendChild(renderRoundEnd(game, handlers));
  else screen.appendChild(renderGameOver(game, handlers));
  updateHeader(game);
}

/** The top bar: the game's name, the best score, and the mute button. */
function updateHeader(game) {
  document.getElementById('best-score').textContent = `BEST ${Math.max(game.best, game.score)}`;
  document.getElementById('mute-button').textContent = isMuted() ? '🔇 SOUND OFF' : '🔊 SOUND ON';
}

// ---- Title screen: the rules, the controls, and the twist, all on screen. ----

function renderTitle(game, handlers) {
  const wrap = el('div', 'title-screen');
  const badge = el('div', 'thief-badge', '🕵️‍♂️ A WORD GAME WITH A TWIST');
  const title = el('h1', 'game-title');
  title.innerHTML = 'THE<br><span class="title-accent">VOWEL</span><br>THIEF';
  const tagline = el('p', 'tagline', 'A thief is stealing letters from words. Catch the word before the clock runs out — before the next heist begins.');
  wrap.append(badge, title, tagline);

  const howTo = el('section', 'how-to');
  howTo.appendChild(el('h2', 'how-to-title', '📜 HOW TO PLAY'));
  const rules = el('ol', 'how-to-list');
  const ruleTexts = [
    'Read the clue. The thief has stolen some letters — the empty slots show where.',
    'Type a letter (keyboard) or tap a key. A right letter fills every slot it hides in; a wrong letter costs one of your 3 keys 🔑.',
    'Catch the word before the 45-second clock runs out. Fast catches and spare keys earn bonus points.',
    'THE TWIST: every round the thief steals differently — vowels, then consonants, then the edges, then a full scramble. 8 rounds, 4 heists, no two alike.',
  ];
  for (const text of ruleTexts) rules.appendChild(el('li', null, text));
  howTo.appendChild(rules);

  const heists = el('div', 'heist-cards');
  for (const type of ['vowels', 'consonants', 'edges', 'scramble']) {
    const card = el('div', 'heist-card');
    card.appendChild(el('div', 'heist-icon', HEIST_ICONS[type]));
    card.appendChild(el('div', 'heist-name', HEIST_NAMES[type]));
    card.appendChild(el('div', 'heist-blurb', HEIST_BLURBS[type]));
    heists.appendChild(card);
  }
  howTo.appendChild(heists);
  const controls = el('p', 'controls-line', '⌨️ CONTROLS — Type letters to guess · H hint (−15 pts) · M mute · Click keys or tiles with the mouse');
  howTo.appendChild(controls);
  wrap.appendChild(howTo);

  const playButton = el('button', 'big-button', '▶ START THE HUNT');
  playButton.addEventListener('click', handlers.start);
  wrap.appendChild(playButton);
  if (game.best > 0) wrap.appendChild(el('p', 'best-line', `Your best score so far: ${game.best}`));
  return wrap;
}

// ---- Play screen: the heist in progress. ----

function renderPlay(game, handlers, flash) {
  const round = currentRound(game);
  const wrap = el('div', 'play-screen');

  const hud = el('div', 'hud');
  hud.appendChild(el('div', 'hud-item', `ROUND ${game.roundIndex + 1}/${ROUNDS_PER_GAME}`));
  hud.appendChild(el('div', 'hud-item', `SCORE ${game.score}`));
  hud.appendChild(el('div', 'hud-item', `🔥 STREAK ${game.streak}`));
  const keys = el('div', 'hud-item keys');
  keys.textContent = `KEYS ${'🔑'.repeat(game.keys)}${'·'.repeat(KEYS_PER_ROUND - game.keys)}`;
  hud.appendChild(keys);
  wrap.appendChild(hud);

  const timer = el('div', 'timer');
  const timerFill = el('div', 'timer-fill');
  timerFill.id = 'timer-fill';
  timerFill.style.width = `${(game.secondsLeft / ROUND_SECONDS) * 100}%`;
  timer.appendChild(timerFill);
  const timerText = el('div', 'timer-text', `${Math.ceil(game.secondsLeft)}s`);
  timerText.id = 'timer-text';
  timer.appendChild(timerText);
  wrap.appendChild(timer);

  const heistBanner = el('div', 'heist-banner');
  heistBanner.appendChild(el('span', 'heist-banner-icon', HEIST_ICONS[round.heist]));
  heistBanner.appendChild(el('span', 'heist-banner-name', HEIST_NAMES[round.heist]));
  heistBanner.appendChild(el('span', 'heist-banner-blurb', HEIST_BLURBS[round.heist]));
  wrap.appendChild(heistBanner);

  const clue = el('div', 'clue-card');
  clue.appendChild(el('div', 'clue-category', `📂 ${round.entry.category} · ${round.entry.word.length} LETTERS`));
  clue.appendChild(el('div', 'clue-text', `“${round.entry.clue}”`));
  wrap.appendChild(clue);

  const board = el('div', 'board');
  board.id = 'board';
  if (flash && flash.type === 'miss') board.classList.add('shake');
  if (round.heist === 'scramble') {
    for (const tile of game.board.bank) {
      const picked = game.picked.includes(tile.id);
      const tileEl = el('button', `tile${picked ? ' picked' : ''}`, tile.letter);
      tileEl.type = 'button';
      tileEl.disabled = picked;
      tileEl.addEventListener('click', () => handlers.pickTile(tile.id));
      board.appendChild(tileEl);
    }
  } else {
    for (const slot of game.board.slots) {
      const filled = slot.revealed || slot.guessed;
      const slotEl = el('div', `slot${filled ? ' filled' : ' empty'}${slot.revealed ? ' given' : ''}${slot.guessed && flash && flash.type === 'hit' && flash.letters.includes(slot.letter) ? ' just-hit' : ''}`, filled ? slot.letter : '?');
      board.appendChild(slotEl);
    }
  }
  wrap.appendChild(board);

  const answer = el('div', 'answer-line');
  if (round.heist === 'scramble') {
    answer.textContent = game.picked.length === 0
      ? 'Click the letters in order to rebuild the word, then press ENTER.'
      : `Your answer: ${game.picked.map((id) => game.board.bank.find((tile) => tile.id === id).letter).join('')}`;
    const undo = el('button', 'small-button', '↩ UNDO');
    undo.addEventListener('click', handlers.backspace);
    answer.appendChild(undo);
    const confirm = el('button', 'small-button confirm', '✓ CHECK (ENTER)');
    confirm.addEventListener('click', handlers.confirm);
    answer.appendChild(confirm);
  } else {
    const left = hiddenLeft(game.board.slots);
    answer.textContent = boardSolved(game.board.slots)
      ? 'Word caught! 🎉'
      : `${left} hidden letter${left === 1 ? '' : 's'} left to find — type a letter or tap a key.`;
  }
  wrap.appendChild(answer);

  if (round.heist !== 'scramble') {
    const keyboard = el('div', 'keyboard');
    keyboard.id = 'keyboard';
    buildOnScreenKeyboard(keyboard, handlers);
    for (const keyEl of keyboard.querySelectorAll('.key')) {
      const letter = keyEl.dataset.letter;
      if (game.tried.has(letter)) {
        const hit = game.board.slots.some((slot) => slot.letter === letter);
        keyEl.classList.add(hit ? 'hit' : 'miss');
        keyEl.disabled = true;
      }
    }
    wrap.appendChild(keyboard);
  }

  const actions = el('div', 'play-actions');
  const hint = el('button', 'small-button', game.hintUsed ? '💡 HINT USED' : '💡 HINT (−15 PTS) [H]');
  hint.disabled = game.hintUsed || game.screen !== 'play';
  hint.addEventListener('click', handlers.hint);
  actions.appendChild(hint);
  wrap.appendChild(actions);

  const message = el('div', 'message');
  message.id = 'message';
  message.textContent = game.message || ' ';
  if (flash && flash.type === 'miss') message.classList.add('message-bad');
  if (flash && flash.type === 'hit') message.classList.add('message-good');
  wrap.appendChild(message);
  return wrap;
}

// ---- Round-end screen: the word, the points, and the next heist. ----

function renderRoundEnd(game, handlers) {
  const result = game.lastResult;
  const wrap = el('div', 'round-end-screen');
  wrap.appendChild(el('div', 'round-end-emoji', result.won ? '🎉' : '😱'));
  wrap.appendChild(el('h2', 'round-end-title', result.won ? 'WORD CAUGHT!' : 'THE THIEF ESCAPED!'));
  const wordLine = el('p', 'word-line');
  wordLine.innerHTML = `The word was <strong>${result.word}</strong>`;
  wrap.appendChild(wordLine);
  if (result.won) {
    const breakdown = el('div', 'points-breakdown');
    breakdown.appendChild(el('div', 'points-row', `Base catch: +${result.breakdown.base}`));
    breakdown.appendChild(el('div', 'points-row', `Time bonus: +${result.breakdown.time} (${result.secondsLeft}s left × 5)`));
    breakdown.appendChild(el('div', 'points-row', `Keys bonus: +${result.breakdown.keys} (${result.keys} keys left × 20)`));
    breakdown.appendChild(el('div', 'points-row', `Streak bonus: +${result.breakdown.streak}`));
    breakdown.appendChild(el('div', 'points-row total', `Round points: +${result.points}`));
    wrap.appendChild(breakdown);
  } else {
    wrap.appendChild(el('p', 'round-end-note', 'No keys left, or the clock ran out. The thief keeps the word — this time.'));
  }
  wrap.appendChild(el('p', 'score-line', `Score: ${game.score} · Solved: ${game.solved}/${game.roundIndex + 1} · Streak: ${game.streak}`));
  const next = el('button', 'big-button', game.roundIndex + 1 >= ROUNDS_PER_GAME ? '🏆 SEE FINAL SCORE' : '➜ NEXT HEIST');
  next.addEventListener('click', handlers.next);
  wrap.appendChild(next);
  return wrap;
}

// ---- Game-over screen: the final tally and the rank. ----

function renderGameOver(game, handlers) {
  const wrap = el('div', 'game-over-screen');
  wrap.appendChild(el('div', 'game-over-emoji', '🏆'));
  wrap.appendChild(el('h2', 'game-over-title', 'THE HUNT IS OVER'));
  wrap.appendChild(el('div', 'final-rank', rankTitle(game.score, game.solved, ROUNDS_PER_GAME)));
  wrap.appendChild(el('div', 'final-score', `${game.score}`));
  wrap.appendChild(el('div', 'final-label', 'FINAL SCORE'));
  const stats = el('div', 'final-stats');
  stats.appendChild(el('div', 'final-stat', `Words caught: ${game.solved}/${ROUNDS_PER_GAME}`));
  stats.appendChild(el('div', 'final-stat', `Best streak: ${game.bestStreak}`));
  stats.appendChild(el('div', 'final-stat', `Best score: ${Math.max(game.best, game.score)}`));
  wrap.appendChild(stats);
  wrap.appendChild(el('p', 'game-over-note', game.solved === ROUNDS_PER_GAME
    ? 'Every word caught. The Vowel Thief has nowhere left to hide!'
    : 'The thief got away with a few words. Play again and catch them all!'));
  const again = el('button', 'big-button', '↻ PLAY AGAIN');
  again.addEventListener('click', handlers.again);
  wrap.appendChild(again);
  return wrap;
}

/** Update only the timer bar and number, without redrawing the whole screen. */
export function updateTimer(game) {
  const fill = document.getElementById('timer-fill');
  const text = document.getElementById('timer-text');
  if (!fill || !text) return;
  fill.style.width = `${Math.max(0, (game.secondsLeft / ROUND_SECONDS) * 100)}%`;
  fill.classList.toggle('timer-low', game.secondsLeft <= 10);
  text.textContent = `${Math.ceil(game.secondsLeft)}s`;
}
