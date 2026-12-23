function clock(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export class GameHUD {
  constructor() {
    this.nodes = Object.fromEntries([
      "level-index", "level-subtitle", "scene-title", "assignment-title", "solar-readout",
      "solar-subreadout", "tracking-indicator", "tracking-state", "timer-readout",
      "collector-readout", "collector-detail", "water-readout", "water-detail",
      "mirror-readout", "mirror-detail", "deadline-readout", "hold-progress", "control-hint",
      "selected-name", "selected-state", "position-readout", "angle-readout",
      "hazard-warning", "hazard-detail", "pause-button", "restart-button", "toast",
    ].map((id) => [id, document.getElementById(id)]));
    this.toastTimeout = 0;
  }

  showToast(message) {
    const toast = this.nodes.toast;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 1700);
  }

  setLevel(level) {
    this.nodes["level-index"].textContent = level.name.toUpperCase();
    this.nodes["level-subtitle"].textContent = level.subtitle;
    this.nodes["scene-title"].textContent = level.name;
    this.nodes["assignment-title"].textContent = level.name;
    this.nodes["pause-button"].disabled = false;
    this.nodes["restart-button"].disabled = false;
  }

  update(game) {
    if (!game.level) return;
    const litCount = game.collectors.filter((collector) => collector.lit).length;
    const allLit = litCount === game.collectors.length;
    const percent = Math.round(litCount / game.collectors.length * 100);
    const mirror = game.selectedMirror;
    const submerged = mirror ? game.water.isSubmerged(mirror) : false;
    const stunned = mirror?.stunRemaining > 0;

    this.nodes["solar-readout"].textContent = game.water.enabled
      ? `FLOOD ${game.water.percentage}%`
      : game.state === "playing" ? "SUN ACTIVE" : "STANDBY";
    this.nodes["solar-subreadout"].textContent = game.state === "playing"
      ? `${litCount} of ${game.collectors.length} receivers illuminated`
      : "Select a field assignment to begin";
    this.nodes["tracking-state"].textContent = game.state !== "playing"
      ? "SYSTEM STANDBY"
      : allLit ? "BEAM LOCKED" : litCount > 0 ? "PARTIAL LIGHT" : "ALIGN HELIOSTATS";
    this.nodes["tracking-indicator"].classList.toggle("inactive", game.state !== "playing" || !allLit);
    this.nodes["timer-readout"].innerHTML = `${clock(game.holdRemaining)}<small></small>`;
    this.nodes["collector-readout"].innerHTML = `${percent}<small>%</small>`;
    this.nodes["collector-detail"].textContent = `${litCount}/${game.collectors.length} receivers active`;
    this.nodes["water-readout"].innerHTML = `${game.water.percentage}<small>%</small>`;
    this.nodes["water-detail"].textContent = !game.water.enabled
      ? "Cave floor dry"
      : `Water rises every 10 seconds · ${clock(Math.max(0, 10 - (game.elapsed % 10)))} to next rise`;
    this.nodes["deadline-readout"].textContent = clock(Math.max(0, game.level.deadlineSeconds - game.elapsed));
    this.nodes["hold-progress"].style.width = `${Math.max(0, Math.min(100, (1 - game.holdRemaining / game.level.holdSeconds) * 100))}%`;
    this.nodes["selected-name"].textContent = mirror?.name || "None";
    this.nodes["position-readout"].textContent = mirror ? `${Math.round(mirror.x)} / ${mirror.minX}–${mirror.maxX}` : "--";
    this.nodes["angle-readout"].textContent = mirror ? `${Math.round(mirror.angle)}°` : "--";
    this.nodes["mirror-readout"].textContent = mirror
      ? stunned ? "STUCK" : submerged ? "SUBMERGED" : "ACTIVE"
      : "--";
    this.nodes["mirror-detail"].textContent = mirror
      ? stunned ? `Resin hardens for ${mirror.stunRemaining.toFixed(1)}s`
        : submerged ? "Wet lever · controls slowed"
          : game.traces[mirror.index]?.targetIndex >= 0 ? "Beam reaches its receiver" : "Beam needs realignment"
      : "Click a mount to select";
    this.nodes["selected-state"].textContent = !mirror ? "IDLE"
      : stunned ? "STUCK" : submerged ? "WET" : game.traces[mirror.index]?.targetIndex >= 0 ? "ON TARGET" : "ALIGN";
    this.nodes["selected-state"].style.color = stunned ? "#ff9f62" : submerged ? "#8de1e0" : "#a7e8c5";

    const warning = game.hazards.warning;
    const alertParts = [];
    if (game.level.hazards) alertParts.push(warning);
    if (game.mirrors.some((item) => game.water.isSubmerged(item))) alertParts.push("A lower control lever is underwater; movement is reduced.");
    if (game.elapsed > game.level.deadlineSeconds * 0.78) alertParts.push("Cave deadline approaching.");
    this.nodes["hazard-warning"].classList.toggle("active", game.level.hazards || alertParts.length > 0);
    this.nodes["hazard-detail"].textContent = alertParts.join(" ") || "No active resin threat detected.";

    this.nodes["control-hint"].textContent = game.state !== "playing"
      ? "Choose a field assignment, then align a heliostat with the moving collector."
      : stunned ? "Amber resin has locked this mount. Select another mirror while it hardens."
        : submerged ? "The lever is underwater. Mirror controls respond more slowly."
          : allLit ? "All collectors are lit. Hold the line until the timer reaches zero!"
            : "Select the mirror for each receiver. Rotate to steer its beam and move to follow the collector.";
  }
}
