export const GAME_CONFIG = {
  title: "Game Project",
  width: 960,
  height: 540,
  playableArea: {
    x: 24,
    y: 24,
    width: 912,
    height: 492,
  },
  physics: {
    gravity: 900,
    jumpSpeed: 430,
  },
  colliders: [
    { name: "cave-floor", x: 24, y: 430, width: 912, height: 86 },
  ],
};
