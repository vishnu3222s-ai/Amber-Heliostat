import { Game } from "./game.js";

const screens = {
  menu: document.getElementById("screen-menu"),
  levels: document.getElementById("screen-levels"),
  instructions: document.getElementById("screen-instructions"),
  pause: document.getElementById("screen-pause"),
  victory: document.getElementById("screen-victory"),
  gameover: document.getElementById("screen-gameover"),
};

function showScreen(name) {
  Object.entries(screens).forEach(([screenName, element]) => {
    element.classList.toggle("hidden", screenName !== name);
  });
}

const game = new Game(document.getElementById("scene"), {
  onScreen(name) {
    showScreen(name === "none" ? null : name);
  },
  onFinish(won, level, reason) {
    const nextButton = document.getElementById("next-level-button");
    const hasNext = won && level.id === "tutorial";
    nextButton.textContent = hasNext ? "Continue to the finale →" : "Choose another assignment →";
    nextButton.dataset.action = hasNext ? "next" : "levels";
    document.getElementById("victory-copy").textContent = won
      ? `${level.name} stabilized. Every collector held the sunlight until the beam timer expired.`
      : "The cavern deadline has passed. Recalibrate the heliostats and try again.";
    document.getElementById("gameover-copy").textContent = reason
      || "The cave deadline has passed. Recalibrate the heliostats and try again.";
  },
});

document.getElementById("play-button").addEventListener("click", () => showScreen("levels"));
document.getElementById("instructions-button").addEventListener("click", () => showScreen("instructions"));
document.getElementById("instructions-back").addEventListener("click", () => {
  showScreen("menu");
});
document.querySelectorAll(".level-card").forEach((button) => {
  button.addEventListener("click", () => game.startLevel(button.dataset.level));
});
document.getElementById("pause-button").addEventListener("click", () => game.togglePause());
document.getElementById("resume-button").addEventListener("click", () => game.togglePause());
document.getElementById("restart-button").addEventListener("click", () => game.restart());
document.getElementById("pause-restart-button").addEventListener("click", () => game.restart());
document.getElementById("menu-button").addEventListener("click", () => game.returnToMenu());
document.getElementById("brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  game.returnToMenu();
});
document.getElementById("victory-menu-button").addEventListener("click", () => game.returnToMenu());
document.getElementById("gameover-menu-button").addEventListener("click", () => game.returnToMenu());
document.getElementById("try-again-button").addEventListener("click", () => game.restart());
document.getElementById("next-level-button").addEventListener("click", (event) => {
  if (event.currentTarget.dataset.action === "next") game.startLevel("finale");
  else showScreen("levels");
});
document.querySelectorAll("[data-screen]").forEach((button) => {
  button.addEventListener("click", () => showScreen(button.dataset.screen));
});
document.getElementById("sound-button").addEventListener("click", (event) => {
  const enabled = event.currentTarget.getAttribute("aria-pressed") !== "true";
  game.audio.setEnabled(enabled);
  event.currentTarget.setAttribute("aria-pressed", String(enabled));
  event.currentTarget.textContent = `Sound: ${enabled ? "on" : "off"}`;
  if (enabled) game.audio.select();
});

showScreen("menu");
