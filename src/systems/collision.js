export function rayIntersectsRect(origin, direction, rect, maxDistance = Infinity) {
  let near = 0;
  let far = maxDistance;
  const axes = [
    { start: origin.x, delta: direction.x, min: rect.x, max: rect.x + rect.width },
    { start: origin.y, delta: direction.y, min: rect.y, max: rect.y + rect.height },
  ];

  for (const axis of axes) {
    if (Math.abs(axis.delta) < 1e-8) {
      if (axis.start < axis.min || axis.start > axis.max) return null;
      continue;
    }
    let first = (axis.min - axis.start) / axis.delta;
    let second = (axis.max - axis.start) / axis.delta;
    if (first > second) [first, second] = [second, first];
    near = Math.max(near, first);
    far = Math.min(far, second);
    if (near > far) return null;
  }
  return far >= 0 && near <= maxDistance ? Math.max(0, near) : null;
}

export function circleIntersectsRect(circle, rect) {
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

export function pointDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
