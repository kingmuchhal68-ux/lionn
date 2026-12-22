let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  } catch {
    // Audio silently unavailable
  }
}

export const soundFX = {
  click(enabled: boolean) {
    if (!enabled) return;
    playTone(520, 0.05, 'triangle', 0.03);
  },
  chip(enabled: boolean) {
    if (!enabled) return;
    playTone(880, 0.06, 'sine', 0.035);
    playTone(1320, 0.05, 'sine', 0.025, 0.03);
  },
  spin(enabled: boolean) {
    if (!enabled) return;
    playTone(260, 0.08, 'triangle', 0.03);
    playTone(330, 0.08, 'triangle', 0.025, 0.06);
  },
  dice(enabled: boolean) {
    if (!enabled) return;
    playTone(390, 0.05, 'square', 0.02);
    playTone(460, 0.05, 'square', 0.02, 0.06);
    playTone(540, 0.06, 'square', 0.022, 0.12);
  },
  win(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.14, 'triangle', 0.05);
    playTone(659.25, 0.16, 'triangle', 0.05, 0.08);
    playTone(783.99, 0.24, 'triangle', 0.06, 0.16);
  },
  lose(enabled: boolean) {
    if (!enabled) return;
    playTone(310, 0.14, 'sine', 0.04);
    playTone(245, 0.22, 'sine', 0.035, 0.09);
  },
};
