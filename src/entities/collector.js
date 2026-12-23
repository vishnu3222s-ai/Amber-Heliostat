export class Collector {
  constructor(config, index) {
    Object.assign(this, config);
    this.index = index;
    this.baseX = config.x;
    this.width = 62;
    this.height = 25;
    this.lit = false;
    this.energy = 0;
  }

  update(elapsed) {
    const midpoint = (this.minX + this.maxX) / 2;
    const amplitude = (this.maxX - this.minX) / 2;
    this.x = midpoint + Math.sin(elapsed * this.speed + this.phase) * amplitude;
  }

  get bounds() {
    return { x: this.x - this.width / 2, y: this.y - this.height / 2, width: this.width, height: this.height };
  }

  draw(context) {
    const rect = this.bounds;
    context.save();
    context.fillStyle = "#35271e";
    context.fillRect(rect.x - 5, rect.y + 13, 10, 30);
    context.fillStyle = "#74462a";
    context.fillRect(rect.x - 27, rect.y + 40, 54, 7);
    context.shadowColor = this.lit ? "#b9ffe0" : "#ff9b59";
    context.shadowBlur = this.lit ? 22 : 4;
    const gradient = context.createLinearGradient(rect.x, rect.y, rect.x + rect.width, rect.y + rect.height);
    gradient.addColorStop(0, this.lit ? "#b8ffdf" : "#a85d32");
    gradient.addColorStop(0.5, this.lit ? "#eaffda" : "#e39c4e");
    gradient.addColorStop(1, this.lit ? "#86dfbc" : "#76452d");
    context.fillStyle = gradient;
    context.beginPath();
    context.roundRect(rect.x, rect.y, rect.width, rect.height, 5);
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = this.lit ? "#d9ffe5" : "#e5ae68";
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = this.lit ? "#2e6650" : "#472f21";
    for (let x = rect.x + 8; x < rect.x + rect.width - 4; x += 10) {
      context.fillRect(x, rect.y + 5, 5, 14);
    }
    context.fillStyle = this.lit ? "#caffdf" : "#d9b17a";
    context.font = "8px Consolas, monospace";
    context.textAlign = "center";
    context.fillText(this.lit ? "CHARGED" : `RECEIVER ${this.index + 1}`, this.x, rect.y - 7);
    context.textAlign = "start";
    context.restore();
  }
}
