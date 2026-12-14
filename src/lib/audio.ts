import type { SoundType } from "@/types/crm";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudio(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
    return true;
  } catch {
    return false;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.25
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function playAlertSound(soundType: SoundType, speakText?: string) {
  const ctx = getAudioContext();
  if (ctx) {
    if (soundType === "chime") {
      playTone(ctx, 587.33, 0, 0.28, "triangle", 0.3); // D5
      playTone(ctx, 880.0, 0.16, 0.45, "triangle", 0.32); // A5
      playTone(ctx, 1174.66, 0.32, 0.55, "sine", 0.22); // D6
    } else if (soundType === "ping") {
      playTone(ctx, 987.77, 0, 0.18, "sine", 0.32);
      playTone(ctx, 1318.51, 0.2, 0.22, "sine", 0.35);
      playTone(ctx, 987.77, 0.48, 0.18, "sine", 0.32);
      playTone(ctx, 1318.51, 0.68, 0.32, "sine", 0.35);
    } else if (soundType === "urgent") {
      for (let i = 0; i < 4; i++) {
        playTone(ctx, 880, i * 0.26, 0.12, "sawtooth", 0.22);
        playTone(ctx, 660, i * 0.26 + 0.12, 0.12, "sawtooth", 0.22);
      }
    } else if (soundType === "celebration") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(ctx, n, idx * 0.11, 0.36, "triangle", 0.3);
      });
      playTone(ctx, 1046.5, 0.5, 0.6, "sine", 0.28);
    }
  }

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(soundType === "urgent" ? [250, 100, 250, 100, 300] : [180, 80, 180]);
    } catch {
      // ignore vibration unsupported
    }
  }

  if (speakText && typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speakText);
      utterance.lang = "pt-BR";
      utterance.rate = 1.03;
      utterance.pitch = 1.0;
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 650);
    } catch {
      // ignore TTS errors
    }
  }
}
