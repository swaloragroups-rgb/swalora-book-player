// The rustle of a turning page
import { useUIStore } from "@/store/useUIStore";

let sound: HTMLAudioElement | undefined;
let timer = 0;

/** Loads the sound, so the first turn has it at once. */
export function loadFlipSound(): HTMLAudioElement {
  if (!sound) {
    sound = new Audio("./audio/pageflip.mp3");
    sound.preload = "auto";
  }
  return sound;
}

/** `delay` (ms) brings the rustle to the moment the page moves fastest. */
export function playFlipSound(delay = 0): void {
  window.clearTimeout(timer);
  if (useUIStore.getState().openItem?.item.type === "audio") return; // not over a lesson being listened to
  timer = window.setTimeout(() => {
    const audio = loadFlipSound();
    audio.currentTime = 0;
    audio.play().catch(() => {}); // the browser may refuse sound; the page turns anyway
  }, delay);
}
