export class GameAudio {
  constructor() {
    this.enabled = false;
    this.context = null;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled && !this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.context = new AudioContext();
    }
    if (enabled && this.context?.state === "suspended") this.context.resume();
  }

  tone(frequency, duration = 0.12, type = "sine", volume = 0.035) {
    if (!this.enabled || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + duration);
  }

  select() { this.tone(470, 0.08, "triangle"); }
  adjust() { this.tone(220, 0.035, "sine", 0.016); }
  illuminate() { this.tone(720, 0.22, "sine", 0.05); }
  hazard() { this.tone(120, 0.38, "sawtooth", 0.04); }
  victory() { this.tone(660, 0.32); window.setTimeout(() => this.tone(880, 0.4), 170); }
}
