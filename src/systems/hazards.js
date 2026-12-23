import { circleIntersectsRect } from "./collision.js";

export class ResinHazards {
  constructor(enabled) {
    this.enabled = enabled;
    this.drips = [];
    this.nextSpawn = 4;
    this.randomSeed = 1474;
    this.lastImpact = null;
  }

  random() {
    this.randomSeed = (this.randomSeed * 1664525 + 1013904223) >>> 0;
    return this.randomSeed / 4294967296;
  }

  update(dt, elapsed, mirrors) {
    this.lastImpact = null;
    if (!this.enabled) return;
    while (elapsed >= this.nextSpawn) {
      this.drips.push({
        x: 175 + this.random() * 690,
        y: 75 + this.random() * 35,
        radius: 5 + this.random() * 3,
        speed: 108 + this.random() * 55,
        wobble: this.random() * 8,
      });
      this.nextSpawn += 6.5 + this.random() * 3;
    }
    for (let i = this.drips.length - 1; i >= 0; i -= 1) {
      const drip = this.drips[i];
      drip.y += drip.speed * dt;
      drip.x += Math.sin(elapsed * 2 + drip.wobble) * 10 * dt;
      const struck = mirrors.find((mirror) => circleIntersectsRect(drip, mirror.bounds));
      if (struck) {
        struck.hitByResin();
        this.lastImpact = struck.name;
        this.drips.splice(i, 1);
      } else if (drip.y > 485) {
        this.drips.splice(i, 1);
      }
    }
  }

  draw(context, elapsed) {
    if (!this.enabled) return;
    const warning = 4.5 - (this.nextSpawn - elapsed);
    if (warning > 0 && warning < 4.5) {
      const x = 175 + ((Math.sin(this.nextSpawn * 7) + 1) * 0.5) * 690;
      context.save();
      context.strokeStyle = `rgba(255, 157, 75, ${0.12 + (warning / 4.5) * 0.3})`;
      context.setLineDash([3, 6]);
      context.beginPath();
      context.moveTo(x, 105);
      context.lineTo(x, 430);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = "#ffb35f";
      context.beginPath();
      context.arc(x, 102, 3 + Math.sin(elapsed * 8) * 1.2, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    for (const drip of this.drips) {
      context.save();
      context.shadowColor = "#ff9c45";
      context.shadowBlur = 13;
      context.fillStyle = "#d97c32";
      context.beginPath();
      context.moveTo(drip.x, drip.y - drip.radius * 1.8);
      context.quadraticCurveTo(drip.x + drip.radius, drip.y, drip.x, drip.y + drip.radius);
      context.quadraticCurveTo(drip.x - drip.radius, drip.y, drip.x, drip.y - drip.radius * 1.8);
      context.fill();
      context.restore();
    }
  }

  get warning() {
    return !this.enabled ? "No active resin threat detected." : "Resin drops can lock a mirror for 3 seconds.";
  }
}
