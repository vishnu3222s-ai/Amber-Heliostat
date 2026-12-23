import { getLevel } from "./levels.js";
import { Mirror } from "./entities/mirror.js";
import { Collector } from "./entities/collector.js";
import { GameHUD } from "./hud.js";
import { PlayerControls } from "./systems/controls.js";
import { GameAudio } from "./systems/audio.js";
import { WaterSystem } from "./systems/water.js";
import { ResinHazards } from "./systems/hazards.js";
import { drawSun, drawSunlight, traceMirror } from "./systems/sunlight.js";
import { pointDistance } from "./systems/collision.js";

const WIDTH = 1000;
const HEIGHT = 560;

export class Game {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    if (!this.context) throw new Error("This browser does not support the Canvas 2D game renderer.");
    this.callbacks = callbacks;
    this.hud = new GameHUD();
    this.audio = new GameAudio();
    this.level = null;
    this.state = "menu";
    this.elapsed = 0;
    this.holdRemaining = 0;
    this.mirrors = [];
    this.collectors = [];
    this.traces = [];
    this.selectedIndex = -1;
    this.water = new WaterSystem(false);
    this.hazards = new ResinHazards(false);
    this.particles = [];
    this.particleClock = 0;
    this.controlsChanged = false;
    this.lastTimestamp = 0;
    this.onCanvasClick = this.onCanvasClick.bind(this);
    this.canvas.addEventListener("pointerdown", this.onCanvasClick);
    this.controls = new PlayerControls({
      pause: () => this.togglePause(),
      restart: () => this.restart(),
      menu: () => this.returnToMenu(),
    });
    this.frame = this.frame.bind(this);
    window.requestAnimationFrame(this.frame);
  }

  get selectedMirror() {
    return this.mirrors[this.selectedIndex] || null;
  }

  startLevel(levelId) {
    this.level = getLevel(levelId);
    this.mirrors = this.level.mirrors.map((config, index) => new Mirror(config, index));
    this.collectors = this.level.collectors.map((config, index) => new Collector(config, index));
    this.water = new WaterSystem(this.level.water);
    this.hazards = new ResinHazards(this.level.hazards);
    this.elapsed = 0;
    this.holdRemaining = this.level.holdSeconds;
    this.selectedIndex = 0;
    this.traces = [];
    this.particles = [];
    this.particleClock = 0;
    this.state = "playing";
    this.hud.setLevel(this.level);
    this.hud.update(this);
    this.callbacks.onScreen("none");
    this.audio.select();
  }

  restart() {
    if (this.level) this.startLevel(this.level.id);
  }

  togglePause() {
    if (this.state === "playing") {
      this.state = "paused";
      this.callbacks.onScreen("pause");
    } else if (this.state === "paused") {
      this.state = "playing";
      this.callbacks.onScreen("none");
    }
  }

  returnToMenu() {
    this.state = "menu";
    this.callbacks.onScreen("menu");
    this.hud.update(this);
  }

  finish(won, reason = "") {
    if (this.state !== "playing") return;
    this.state = won ? "victory" : "gameover";
    if (won) this.audio.victory();
    this.callbacks.onFinish(won, this.level, reason);
    this.callbacks.onScreen(won ? "victory" : "gameover");
  }

  onCanvasClick(event) {
    if (this.state !== "playing") return;
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * WIDTH / rect.width;
    const y = (event.clientY - rect.top) * HEIGHT / rect.height;
    let nearest = -1;
    let distance = 31;
    this.mirrors.forEach((mirror, index) => {
      const current = pointDistance({ x, y }, { x: mirror.x, y: mirror.y });
      if (current < distance) {
        nearest = index;
        distance = current;
      }
    });
    if (nearest >= 0) {
      this.selectedIndex = nearest;
      this.audio.select();
      this.hud.showToast(`${this.mirrors[nearest].name} selected`);
      this.hud.update(this);
    }
  }

  update(dt) {
    if (this.state !== "playing") return;
    this.elapsed += dt;
    for (const mirror of this.mirrors) mirror.update(dt);
    for (const collector of this.collectors) collector.update(this.elapsed);
    this.water.update(this.elapsed);
    this.hazards.update(dt, this.elapsed, this.mirrors);
    if (this.hazards.lastImpact) {
      this.audio.hazard();
      this.hud.showToast(`${this.hazards.lastImpact} hit by hardening resin!`);
      this.holdRemaining = Math.min(this.level.holdSeconds, this.holdRemaining + 1.5);
    }
    this.traces = this.mirrors.map((mirror) => traceMirror(mirror, this.collectors));
    this.collectors.forEach((collector) => {
      collector.lit = this.traces.some((trace) => trace.targetIndex === collector.index);
      collector.energy = collector.lit ? Math.min(1, collector.energy + dt * 2.5) : Math.max(0, collector.energy - dt * 3);
    });

    const allLit = this.collectors.every((collector) => collector.lit);
    if (allLit) this.holdRemaining = Math.max(0, this.holdRemaining - dt);
    this.controls.update(dt, this);
    this.updateParticles(dt);
    this.hud.update(this);
    this.controlsChanged = false;

    if (this.holdRemaining <= 0) this.finish(true);
    else if (this.elapsed >= this.level.deadlineSeconds) {
      this.finish(false, "The cave deadline passed before all collectors could be stabilized.");
    }
  }

  updateParticles(dt) {
    this.particleClock += dt;
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    if (this.particleClock < 0.1) return;
    this.particleClock = 0;
    for (const collector of this.collectors) {
      if (!collector.lit) continue;
      this.particles.push({
        x: collector.x + (Math.random() - 0.5) * 36,
        y: collector.y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 18,
        vy: -15 - Math.random() * 22,
        life: 0.35 + Math.random() * 0.35,
      });
    }
  }

  frame(timestamp) {
    const dt = this.lastTimestamp === 0 ? 0 : Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    this.update(dt);
    this.draw();
    window.requestAnimationFrame(this.frame);
  }

  draw() {
    const context = this.context;
    this.drawCavern(context);
    if (this.level) this.drawLevel(context);
    if (this.state === "paused") {
      context.fillStyle = "rgba(12, 8, 6, .25)";
      context.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  drawCavern(context) {
    const background = context.createLinearGradient(0, 0, 0, HEIGHT);
    background.addColorStop(0, "#241911");
    background.addColorStop(0.48, "#322015");
    background.addColorStop(1, "#17110e");
    context.fillStyle = background;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    const light = context.createRadialGradient(80, 68, 5, 80, 68, 600);
    light.addColorStop(0, "rgba(255, 195, 91, .23)");
    light.addColorStop(0.4, "rgba(205, 117, 44, .08)");
    light.addColorStop(1, "rgba(45, 24, 14, 0)");
    context.fillStyle = light;
    context.fillRect(0, 0, WIDTH, 480);

    context.fillStyle = "#20160f";
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(WIDTH, 0);
    context.lineTo(WIDTH, 95);
    context.lineTo(935, 105);
    context.lineTo(875, 92);
    context.lineTo(830, 119);
    context.lineTo(765, 101);
    context.lineTo(718, 127);
    context.lineTo(650, 108);
    context.lineTo(598, 137);
    context.lineTo(520, 108);
    context.lineTo(450, 129);
    context.lineTo(390, 98);
    context.lineTo(330, 125);
    context.lineTo(270, 100);
    context.lineTo(215, 125);
    context.lineTo(158, 95);
    context.lineTo(102, 117);
    context.lineTo(58, 89);
    context.lineTo(0, 106);
    context.closePath();
    context.fill();

    context.fillStyle = "#4a2d1c";
    const teeth = [
      [134, 98, 21, 54], [290, 104, 18, 38], [428, 111, 28, 63],
      [600, 117, 17, 47], [766, 105, 25, 62], [913, 99, 22, 43],
    ];
    for (const [x, y, width, height] of teeth) {
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + width, y + 3);
      context.lineTo(x + width * 0.65, y + height);
      context.lineTo(x + width * 0.45, y + height + 5);
      context.lineTo(x + width * 0.3, y + height * 0.48);
      context.closePath();
      context.fill();
    }

    for (let i = 0; i < 13; i += 1) {
      const x = 28 + i * 79;
      const y = 175 + ((i * 43) % 120);
      context.fillStyle = i % 2 ? "rgba(114, 68, 38, .20)" : "rgba(8, 6, 5, .15)";
      context.beginPath();
      context.ellipse(x, y, 35 + (i % 3) * 7, 18 + (i % 4) * 3, -0.2, 0, Math.PI * 2);
      context.fill();
    }

    context.fillStyle = "#38251a";
    context.beginPath();
    context.moveTo(0, 463);
    context.lineTo(1000, 463);
    context.lineTo(1000, 560);
    context.lineTo(0, 560);
    context.closePath();
    context.fill();
    context.fillStyle = "#62432b";
    context.fillRect(0, 463, 1000, 3);
    context.fillStyle = "rgba(255, 195, 107, .08)";
    context.fillRect(0, 466, 1000, 2);
    for (let i = 0; i < 28; i += 1) {
      const x = (i * 79) % 1000;
      const y = 480 + ((i * 31) % 75);
      context.fillStyle = i % 2 ? "#49301f" : "#2b2118";
      context.beginPath();
      context.ellipse(x, y, 18 + (i % 4) * 5, 5 + (i % 3) * 2, 0, 0, Math.PI * 2);
      context.fill();
    }

    drawSun(context, this.elapsed);
    this.drawCrystals(context);
    context.fillStyle = "rgba(255, 225, 175, .38)";
    for (let i = 0; i < 20; i += 1) {
      const x = (i * 131 + this.elapsed * (3 + i % 3)) % WIDTH;
      const y = 125 + ((i * 67) % 320) + Math.sin(this.elapsed + i) * 5;
      context.globalAlpha = 0.2 + ((i % 4) * 0.12);
      context.beginPath();
      context.arc(x, y, 1 + (i % 2), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  drawCrystals(context) {
    const crystals = this.level?.crystals || [{ x: 180, y: 380 }, { x: 900, y: 300 }, { x: 640, y: 480 }];
    crystals.forEach(({ x, y }, index) => {
      const pulse = 0.7 + Math.sin(this.elapsed * 2 + index) * 0.15;
      context.save();
      context.shadowColor = "#fcae42";
      context.shadowBlur = 12 * pulse;
      context.fillStyle = index % 2 ? "#8c4e25" : "#bd702e";
      context.beginPath();
      context.moveTo(x, y - 22);
      context.lineTo(x + 10, y - 4);
      context.lineTo(x + 7, y + 17);
      context.lineTo(x - 4, y + 20);
      context.lineTo(x - 12, y + 2);
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = `rgba(255, 213, 135, ${pulse * 0.7})`;
      context.beginPath();
      context.moveTo(x, y - 17);
      context.lineTo(x + 4, y - 2);
      context.lineTo(x - 1, y + 8);
      context.lineTo(x - 3, y - 3);
      context.closePath();
      context.fill();
      context.restore();
    });
  }

  drawLevel(context) {
    for (const collector of this.collectors) {
      context.fillStyle = "#513321";
      context.fillRect(collector.minX - 10, collector.y + 27, collector.maxX - collector.minX + 20, 6);
      context.fillStyle = "#be8b54";
      context.fillRect(collector.minX - 10, collector.y + 27, collector.maxX - collector.minX + 20, 2);
    }

    this.mirrors.forEach((mirror, index) => {
      const trace = this.traces[index] || { direction: null, targetIndex: -1, distance: null };
      drawSunlight(context, mirror, trace, this.elapsed);
    });
    this.collectors.forEach((collector) => collector.draw(context));
    this.mirrors.forEach((mirror, index) => {
      mirror.draw(context, index === this.selectedIndex, this.water.isSubmerged(mirror), this.traces[index]?.targetIndex >= 0);
    });
    this.hazards.draw(context, this.elapsed);
    this.water.draw(context, this.elapsed);
    this.drawParticles(context);
    if (this.state === "playing" && this.collectors.every((collector) => collector.lit)) {
      context.save();
      context.fillStyle = "#c8ffe0";
      context.font = "bold 11px Consolas, monospace";
      context.textAlign = "center";
      context.shadowColor = "#86ffc1";
      context.shadowBlur = 12;
      context.fillText("ALL RECEIVERS STABLE · HOLD THE LIGHT", WIDTH / 2, 35);
      context.restore();
    }
  }

  drawParticles(context) {
    for (const particle of this.particles) {
      context.globalAlpha = Math.max(0, particle.life / 0.7);
      context.fillStyle = "#c8ffe1";
      context.beginPath();
      context.arc(particle.x, particle.y, 1.6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }
}
