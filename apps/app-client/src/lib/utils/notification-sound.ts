"use client";

const STORAGE_KEY = "academyos:notifications-muted";
const MIN_GAP_MS = 2_000;

const listeners = new Set<() => void>();
let memory: boolean | null = null;
let context: AudioContext | null = null;
let lastPlayedAt = 0;

export function isNotificationSoundMuted(): boolean {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setNotificationSoundMuted(muted: boolean) {
  memory = muted;
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
  } catch {
  }
  listeners.forEach((notify) => notify());
}

export function subscribeNotificationSound(notify: () => void) {
  listeners.add(notify);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    memory = null;
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function unlockNotificationSound() {
  const unlock = () => {
    try {
      context ??= new AudioContext();
      void context.resume();
    } catch {
    }
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

export function playNotificationSound() {
  if (isNotificationSoundMuted() || !context || context.state !== "running") return;
  const now = Date.now();
  if (now - lastPlayedAt < MIN_GAP_MS) return;
  lastPlayedAt = now;
  chime(context);
}

export function previewNotificationSound() {
  try {
    context ??= new AudioContext();
    void context.resume().then(() => context && chime(context));
  } catch {
  }
}

function chime(audio: AudioContext) {
  const start = audio.currentTime;
  for (const [index, frequency] of [880, 1318.5].entries()) {
    const at = start + index * 0.12;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "sine";
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.18, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.32);
  }
}
