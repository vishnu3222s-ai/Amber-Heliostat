const MOVE_KEYS = new Set(["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "ArrowUp", "ArrowDown"]);

export class PlayerControls {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.keys = new Set();
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", () => this.keys.clear());
  }

  onKeyDown(event) {
    if (MOVE_KEYS.has(event.code) || event.code === "Space") event.preventDefault();
    if (event.repeat && ["Space", "KeyR", "Escape"].includes(event.code)) return;
    if (event.code === "Space") this.callbacks.pause();
    else if (event.code === "KeyR") this.callbacks.restart();
    else if (event.code === "Escape") this.callbacks.menu();
    else if (MOVE_KEYS.has(event.code)) this.keys.add(event.code);
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
  }

  update(dt, game) {
    if (game.state !== "playing") return;
    const mirror = game.selectedMirror;
    if (!mirror || mirror.stunRemaining > 0) return;
    const move = Number(this.keys.has("KeyD") || this.keys.has("ArrowRight"))
      - Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft"));
    const rotate = Number(this.keys.has("KeyW") || this.keys.has("ArrowUp"))
      - Number(this.keys.has("KeyS") || this.keys.has("ArrowDown"));
    if (move === 0 && rotate === 0) return;
    const submerged = game.water.isSubmerged(mirror);
    const response = submerged ? 0.43 : 1;
    mirror.move(move, dt, game.level.movementSpeed * response);
    mirror.rotate(rotate, dt, game.level.rotationSpeed * response);
    game.controlsChanged = true;
  }
}
