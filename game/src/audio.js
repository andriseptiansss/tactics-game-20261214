// Tiny WebAudio synth: steel, spells and victory horns, no audio files.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.1, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function clang(delay = 0, gain = 0.09) {
  tone(1900, 0.14, "square", gain * 0.5, 1400, delay);
  tone(2600, 0.1, "triangle", gain * 0.6, 1900, delay);
  tone(180, 0.16, "sine", gain, 90, delay);
}

export function playEvent(kind) {
  switch (kind) {
    case "select": tone(660, 0.07, "triangle", 0.06); break;
    case "move": tone(320, 0.09, "sine", 0.045, 380); break;
    case "hit": clang(); break;
    case "crit": clang(0, 0.13); tone(990, 0.2, "sawtooth", 0.05, 660, 0.03); break;
    case "miss": tone(900, 0.16, "sine", 0.05, 1400); break;
    case "heal": [659, 880, 1108].forEach((f, i) => tone(f, 0.2, "sine", 0.07, null, i * 0.08)); break;
    case "phase": tone(262, 0.22, "triangle", 0.09); tone(196, 0.3, "triangle", 0.09, null, 0.14); break;
    case "win": [392, 523, 659, 784].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, null, i * 0.13)); break;
    case "lose": [330, 262, 196].forEach((f, i) => tone(f, 0.4, "sine", 0.1, null, i * 0.18)); break;
    default: break;
  }
}
