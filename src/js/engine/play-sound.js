/**
 * Play a sound from the start, cutting it off if it is still playing.
 * @param {HTMLAudioElement} sound
 */
export function playSound(sound) {
  sound.currentTime = 0;
  sound.play().catch(() => {}); // the browser blocks sounds until the player interacts with the page
}
