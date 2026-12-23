export const LEVELS = {
  tutorial: {
    id: "tutorial",
    name: "Amber Cavern Tutorial",
    subtitle: "FIELD 01 · TWO-NODE HELIOSTAT",
    holdSeconds: 14,
    deadlineSeconds: 105,
    hazards: false,
    water: false,
    movementSpeed: 175,
    rotationSpeed: 105,
    mirrors: [
      { name: "North mount", x: 300, y: 318, minX: 205, maxX: 505, angle: 6, target: 0 },
      { name: "South mount", x: 520, y: 390, minX: 410, maxX: 665, angle: 15, target: 0 },
    ],
    collectors: [
      { name: "Amber receiver", x: 788, y: 190, minX: 700, maxX: 870, speed: 0.62, phase: 0.3 },
    ],
    crystals: [{ x: 180, y: 380 }, { x: 900, y: 300 }, { x: 640, y: 480 }],
  },
  finale: {
    id: "finale",
    name: "Amber Heliostat Finale",
    subtitle: "FIELD 02 · FLOOD + RESIN HAZARD",
    holdSeconds: 18,
    deadlineSeconds: 125,
    hazards: true,
    water: true,
    movementSpeed: 205,
    rotationSpeed: 118,
    mirrors: [
      { name: "Upper heliostat", x: 355, y: 310, minX: 200, maxX: 595, angle: 7, target: 0 },
      { name: "Lower heliostat", x: 575, y: 395, minX: 400, maxX: 700, angle: 1, target: 1 },
    ],
    collectors: [
      { name: "West collector", x: 790, y: 178, minX: 680, maxX: 890, speed: 0.78, phase: 0.2 },
      { name: "East collector", x: 835, y: 270, minX: 700, maxX: 925, speed: 0.72, phase: 2.3 },
    ],
    crystals: [{ x: 190, y: 375 }, { x: 925, y: 345 }, { x: 660, y: 490 }, { x: 495, y: 155 }],
  },
};

export function getLevel(id) {
  const level = LEVELS[id];
  if (!level) throw new Error(`Unknown heliostat level: ${id}`);
  return level;
}
