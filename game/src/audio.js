// The Vowel Thief — sound effects, synthesized live with the Web Audio API.
// No sound files are shipped: every beep is an oscillator, so the game stays
// fully offline and the dossier stays small. Sounds can be muted with M.
let context = null;
let muted = false;

/** True when sound is off. */
export function isMuted() {
  return muted;
}

/** Flip the mute switch and return the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (typeof window === 'undefined') return null;
  if (context === null) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

/** Play one short tone: a frequency, a length, and a wave shape. */
function tone(frequency, seconds, type, volume) {
  if (muted) return;
  const audio = audioContext();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + seconds);
}

/** A bright pop when a guessed letter lands in the word. */
export function playHit() {
  tone(660, 0.12, 'sine', 0.18);
  setTimeout(() => tone(880, 0.14, 'sine', 0.18), 60);
}

/** A low buzz when a guessed letter is nowhere in the word. */
export function playMiss() {
  tone(160, 0.22, 'sawtooth', 0.1);
}

/** A little click when a tile or key is pressed. */
export function playClick() {
  tone(440, 0.05, 'triangle', 0.1);
}

/** A rising arpeggio when a word is caught. */
export function playWin() {
  [523, 659, 784, 1047].forEach((frequency, index) => {
    setTimeout(() => tone(frequency, 0.18, 'sine', 0.18), index * 90);
  });
}

/** A falling sigh when a round is lost. */
export function playLose() {
  [392, 330, 262].forEach((frequency, index) => {
    setTimeout(() => tone(frequency, 0.22, 'triangle', 0.14), index * 130);
  });
}

/** A tick when the clock drops under ten seconds. */
export function playTick() {
  tone(980, 0.05, 'square', 0.05);
}
