import { rayIntersectsRect } from "./collision.js";

export const SUN_DIRECTION = Object.freeze({ x: 0.84, y: 0.543 });
export const SUN_ORIGIN = Object.freeze({ x: 66, y: 77 });

export function reflectedDirection(mirror, incoming = SUN_DIRECTION) {
  const radians = mirror.angle * Math.PI / 180;
  const normal = { x: -Math.sin(radians), y: Math.cos(radians) };
  const projection = 2 * (incoming.x * normal.x + incoming.y * normal.y);
  const x = incoming.x - projection * normal.x;
  const y = incoming.y - projection * normal.y;
  const magnitude = Math.hypot(x, y) || 1;
  return { x: x / magnitude, y: y / magnitude };
}

export function traceMirror(mirror, collectors) {
  if (mirror.stunRemaining > 0) return { direction: null, targetIndex: -1, distance: null };
  const direction = reflectedDirection(mirror);
  const targetIndex = mirror.targetIndex;
  const target = collectors[targetIndex];
  if (!target || direction.x <= 0.04) return { direction, targetIndex: -1, distance: null };
  const distance = rayIntersectsRect({ x: mirror.x, y: mirror.y }, direction, target.bounds, 950);
  return { direction, targetIndex: distance === null ? -1 : targetIndex, distance };
}

export function drawSunlight(context, mirror, trace, elapsed) {
  const source = {
    x: mirror.x - SUN_DIRECTION.x * 295,
    y: mirror.y - SUN_DIRECTION.y * 295,
  };
  context.save();
  context.lineCap = "round";
  context.strokeStyle = "rgba(255, 190, 91, .12)";
  context.lineWidth = 14;
  context.beginPath();
  context.moveTo(source.x, source.y);
  context.lineTo(mirror.x, mirror.y);
  context.stroke();
  context.strokeStyle = "rgba(255, 218, 147, .72)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(source.x, source.y);
  context.lineTo(mirror.x, mirror.y);
  context.stroke();
  const pulse = 3 + Math.sin(elapsed * 4 + mirror.index) * 1.2;
  context.fillStyle = "#ffe1a0";
  context.shadowColor = "#ffba4d";
  context.shadowBlur = 13;
  context.beginPath();
  context.arc(mirror.x, mirror.y, pulse, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  if (trace.direction) {
    const maxLength = trace.distance === null ? 340 : trace.distance;
    const endpoint = {
      x: mirror.x + trace.direction.x * maxLength,
      y: mirror.y + trace.direction.y * maxLength,
    };
    const hit = trace.distance !== null;
    context.strokeStyle = hit ? "rgba(153, 255, 204, .20)" : "rgba(255, 197, 104, .12)";
    context.lineWidth = hit ? 13 : 7;
    context.beginPath();
    context.moveTo(mirror.x, mirror.y);
    context.lineTo(endpoint.x, endpoint.y);
    context.stroke();
    const dashOffset = (elapsed * 34) % 18;
    context.setLineDash([10, 9]);
    context.lineDashOffset = -dashOffset;
    context.strokeStyle = hit ? "#c4ffde" : "#f2c071";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(mirror.x, mirror.y);
    context.lineTo(endpoint.x, endpoint.y);
    context.stroke();
    context.setLineDash([]);
  }
  context.restore();
}

export function drawSun(context, elapsed) {
  const x = 70;
  const y = 52 + Math.sin(elapsed * 0.8) * 2;
  context.save();
  context.shadowColor = "#ffc45e";
  context.shadowBlur = 35;
  const glow = context.createRadialGradient(x, y, 2, x, y, 28);
  glow.addColorStop(0, "#fff3c4");
  glow.addColorStop(0.35, "#ffd071");
  glow.addColorStop(1, "rgba(255, 181, 73, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, 29, 0, Math.PI * 2);
  context.fill();
  context.restore();
}
