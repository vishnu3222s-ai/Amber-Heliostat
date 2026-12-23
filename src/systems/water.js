export class WaterSystem {
  constructor(enabled) {
    this.enabled = enabled;
    this.baseSurface = 520;
    this.surfaceY = this.baseSurface;
  }

  update(elapsed) {
    const rises = this.enabled ? Math.floor(elapsed / 10) : 0;
    this.surfaceY = Math.max(382, this.baseSurface - rises * 17);
  }

  isSubmerged(mirror) {
    return this.enabled && mirror.leverY >= this.surfaceY;
  }

  get percentage() {
    return Math.max(0, Math.min(100, Math.round((520 - this.surfaceY) / 138 * 100)));
  }

  draw(context, elapsed) {
    if (!this.enabled) return;
    const wave = Math.sin(elapsed * 2.2) * 3;
    const top = this.surfaceY + wave;
    context.save();
    const gradient = context.createLinearGradient(0, top, 0, 560);
    gradient.addColorStop(0, "rgba(58, 154, 157, .66)");
    gradient.addColorStop(0.25, "rgba(29, 101, 111, .77)");
    gradient.addColorStop(1, "rgba(18, 54, 65, .94)");
    context.fillStyle = gradient;
    context.fillRect(0, top, 1000, 560 - top);
    context.strokeStyle = "rgba(148, 239, 218, .8)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, top);
    for (let x = 0; x <= 1000; x += 10) {
      context.lineTo(x, top + Math.sin(x * 0.025 + elapsed * 2.2) * 2);
    }
    context.stroke();
    context.fillStyle = "rgba(184, 255, 229, .75)";
    context.font = "9px Consolas, monospace";
    context.fillText(`RISING WATER · ${this.percentage}%`, 22, top + 18);
    for (let i = 0; i < 10; i += 1) {
      const x = (i * 117 + elapsed * 18) % 1000;
      const y = top + 25 + ((i * 29) % Math.max(30, 520 - top - 35));
      context.fillStyle = `rgba(171, 238, 219, ${0.12 + (i % 3) * 0.06})`;
      context.beginPath();
      context.arc(x, y, 1 + (i % 2), 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
}
