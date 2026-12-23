export class Mirror {
  constructor(config, index) {
    this.name = config.name;
    this.x = config.x;
    this.y = config.y;
    this.minX = config.minX;
    this.maxX = config.maxX;
    this.angle = config.angle;
    this.targetIndex = config.target;
    this.index = index;
    this.stunRemaining = 0;
  }

  get leverY() {
    return this.y + 46;
  }

  update(dt) {
    this.stunRemaining = Math.max(0, this.stunRemaining - dt);
  }

  move(direction, dt, speed) {
    this.x = Math.max(this.minX, Math.min(this.maxX, this.x + direction * speed * dt));
  }

  rotate(direction, dt, speed) {
    this.angle = Math.max(-65, Math.min(65, this.angle + direction * speed * dt));
  }

  get bounds() {
    return { x: this.x - 26, y: this.y - 13, width: 52, height: 26 };
  }

  hitByResin() {
    this.stunRemaining = 3.2;
  }

  draw(context, selected, submerged, illuminated) {
    context.save();
    context.strokeStyle = "#705039";
    context.lineWidth = 6;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(this.minX, this.y + 21);
    context.lineTo(this.maxX, this.y + 21);
    context.stroke();
    context.strokeStyle = "#bd8750";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(this.minX, this.y + 21);
    context.lineTo(this.maxX, this.y + 21);
    context.stroke();

    context.fillStyle = "#513a27";
    context.fillRect(this.x - 4, this.y + 4, 8, 24);
    context.fillStyle = this.stunRemaining > 0 ? "#97634c" : "#c28b4d";
    context.beginPath();
    context.arc(this.x, this.y + 1, 10, 0, Math.PI * 2);
    context.fill();

    context.translate(this.x, this.y);
    context.rotate(this.angle * Math.PI / 180);
    context.shadowColor = illuminated ? "#b9ffe0" : "#ffbf5b";
    context.shadowBlur = selected ? 15 : illuminated ? 9 : 4;
    const gradient = context.createLinearGradient(-33, -4, 33, 4);
    gradient.addColorStop(0, "#957959");
    gradient.addColorStop(0.48, illuminated ? "#edfff0" : "#ffe7b0");
    gradient.addColorStop(1, "#95653b");
    context.fillStyle = gradient;
    context.fillRect(-33, -4, 66, 8);
    context.shadowBlur = 0;
    context.strokeStyle = "#f9d99d";
    context.lineWidth = 1.2;
    context.strokeRect(-33, -4, 66, 8);
    context.restore();

    if (selected) {
      context.save();
      context.strokeStyle = "#ffe09a";
      context.lineWidth = 1;
      context.setLineDash([3, 4]);
      context.beginPath();
      context.arc(this.x, this.y, 26, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = "#ffe2a1";
      context.font = "10px Consolas, monospace";
      context.fillText(`${this.name.toUpperCase()}  ${Math.round(this.angle)}°`, this.x - 54, this.y - 25);
      context.restore();
    }

    context.save();
    context.strokeStyle = submerged ? "#6bb7c2" : "#aa7746";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(this.x, this.y + 13);
    context.lineTo(this.x, this.y + 38);
    context.lineTo(this.x + (this.index === 0 ? -12 : 12), this.y + 46);
    context.stroke();
    context.fillStyle = submerged ? "#459ca8" : "#d59a50";
    context.beginPath();
    context.arc(this.x + (this.index === 0 ? -12 : 12), this.y + 46, 4, 0, Math.PI * 2);
    context.fill();
    if (submerged) {
      context.fillStyle = "#a9f0e2";
      context.font = "8px Consolas, monospace";
      context.fillText("WET LEVER", this.x - 25, this.y + 61);
    }
    if (this.stunRemaining > 0) {
      context.fillStyle = "#ffb36b";
      context.font = "bold 9px Consolas, monospace";
      context.fillText(`RESIN ${this.stunRemaining.toFixed(1)}s`, this.x - 28, this.y - 16);
    }
    context.restore();
  }
}
