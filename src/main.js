const canvas = document.querySelector("#scene");
const context = canvas.getContext("2d");
const timeControl = document.querySelector("#time-control");
const azimuthControl = document.querySelector("#azimuth-control");
const tiltControl = document.querySelector("#tilt-control");
const autoButton = document.querySelector("#auto-mode");
const manualButton = document.querySelector("#manual-mode");
const resetButton = document.querySelector("#reset-tracker");

const SITE_LATITUDE = 35 * Math.PI / 180;
const SOLAR_DECLINATION = 15 * Math.PI / 180;
const DIRECT_NORMAL_IRRADIANCE = 950;
const COLLECTOR_AREA = 4.05;
const SUNLIGHT_DETECTION_MIN_ALTITUDE = 3 * Math.PI / 180;
const COLLECTOR_ACTIVATION_THRESHOLD = 0.1;
const HELIOSTAT_POSITION = { east: 0, north: 0, up: 1.8 };
const RECEIVER_POSITION = { east: 9, north: 2, up: 12 };
let trackingMode = "auto";

function dot(a, b) {
  return a.east * b.east + a.north * b.north + a.up * b.up;
}

function normalize(vector) {
  const length = Math.hypot(vector.east, vector.north, vector.up);
  if (length === 0) return { east: 0, north: 0, up: 1 };
  return {
    east: vector.east / length,
    north: vector.north / length,
    up: vector.up / length,
  };
}

function solarPosition(time) {
  const hourAngle = (time - 12) * 15 * Math.PI / 180;
  const east = -Math.cos(SOLAR_DECLINATION) * Math.sin(hourAngle);
  const north = Math.cos(SITE_LATITUDE) * Math.sin(SOLAR_DECLINATION)
    - Math.sin(SITE_LATITUDE) * Math.cos(SOLAR_DECLINATION) * Math.cos(hourAngle);
  const up = Math.sin(SITE_LATITUDE) * Math.sin(SOLAR_DECLINATION)
    + Math.cos(SITE_LATITUDE) * Math.cos(SOLAR_DECLINATION) * Math.cos(hourAngle);
  const altitude = Math.asin(Math.max(-1, Math.min(1, up)));
  const azimuth = (Math.atan2(east, north) * 180 / Math.PI + 360) % 360;
  return { direction: normalize({ east, north, up }), altitude, azimuth };
}

function detectsSunlight(solar) {
  return solar.altitude >= SUNLIGHT_DETECTION_MIN_ALTITUDE
    && DIRECT_NORMAL_IRRADIANCE > 0;
}

function targetDirection() {
  return normalize({
    east: RECEIVER_POSITION.east - HELIOSTAT_POSITION.east,
    north: RECEIVER_POSITION.north - HELIOSTAT_POSITION.north,
    up: RECEIVER_POSITION.up - HELIOSTAT_POSITION.up,
  });
}

function idealOrientation(sunDirection, target) {
  const normal = normalize({
    east: sunDirection.east + target.east,
    north: sunDirection.north + target.north,
    up: sunDirection.up + target.up,
  });
  return {
    azimuth: (Math.atan2(normal.east, normal.north) * 180 / Math.PI + 360) % 360,
    tilt: Math.acos(Math.max(-1, Math.min(1, normal.up))) * 180 / Math.PI,
  };
}

function mirrorNormal(azimuth, tilt) {
  const azimuthRadians = azimuth * Math.PI / 180;
  const tiltRadians = tilt * Math.PI / 180;
  return {
    east: Math.sin(azimuthRadians) * Math.sin(tiltRadians),
    north: Math.cos(azimuthRadians) * Math.sin(tiltRadians),
    up: Math.cos(tiltRadians),
  };
}

function reflectedDirection(sunDirection, normal) {
  const incoming = {
    east: -sunDirection.east,
    north: -sunDirection.north,
    up: -sunDirection.up,
  };
  const projection = 2 * dot(incoming, normal);
  return normalize({
    east: incoming.east - projection * normal.east,
    north: incoming.north - projection * normal.north,
    up: incoming.up - projection * normal.up,
  });
}

function formatTime(decimalHours) {
  const hours = Math.floor(decimalHours);
  const minutes = Math.round((decimalHours - hours) * 60);
  const normalizedHours = minutes === 60 ? hours + 1 : hours;
  const normalizedMinutes = minutes === 60 ? 0 : minutes;
  return `${String(normalizedHours).padStart(2, "0")}:${String(normalizedMinutes).padStart(2, "0")}`;
}

function updateReadouts(solar, target, azimuth, tilt, reflected, sunlightDetected, collectorPower) {
  const aimError = sunlightDetected
    ? Math.acos(Math.max(-1, Math.min(1, dot(reflected, target)))) * 180 / Math.PI
    : null;
  const quality = aimError === null
    ? null
    : Math.max(0, Math.round(100 * Math.exp(-((aimError / 8) ** 2))));
  const altitudeDegrees = solar.altitude * 180 / Math.PI;

  document.querySelector("#solar-readout").textContent = `${Math.round(altitudeDegrees)}°`;
  document.querySelector("#solar-subreadout").textContent =
    `Azimuth ${Math.round(solar.azimuth).toString().padStart(3, "0")}° · Elevation ${altitudeDegrees.toFixed(1)}°`;
  document.querySelector("#aim-error").textContent = aimError === null ? "--" : `${aimError.toFixed(1)}°`;
  document.querySelector("#beam-quality").innerHTML = quality === null ? "--" : `${quality}<small>%</small>`;
  document.querySelector("#collector-power").innerHTML = `${collectorPower.toFixed(1)}<small> kW</small>`;
  const sensor = document.querySelector("#sun-sensor");
  sensor.classList.toggle("inactive", !sunlightDetected);
  document.querySelector("#sun-sensor-indicator").classList.toggle("inactive", !sunlightDetected);
  document.querySelector("#sun-sensor-state").textContent = sunlightDetected
    ? `DETECTED · ${DIRECT_NORMAL_IRRADIANCE} W/m²`
    : "NO LIGHT · 0 W/m²";
  document.querySelector("#time-output").textContent = formatTime(Number(timeControl.value));
  document.querySelector("#azimuth-output").textContent = `${Math.round(azimuth).toString().padStart(3, "0")}°`;
  document.querySelector("#tilt-output").textContent = `${Math.round(tilt)}°`;

  const state = document.querySelector("#tracking-state");
  const mechanismState = document.querySelector("#mechanism-state");
  document.querySelector("#tracking-indicator").classList.toggle("inactive", !sunlightDetected);
  if (!sunlightDetected) {
    state.textContent = "NO SUNLIGHT";
    mechanismState.textContent = "STANDBY";
  } else if (trackingMode === "auto") {
    state.textContent = "AUTO TRACKING";
    mechanismState.textContent = collectorPower >= COLLECTOR_ACTIVATION_THRESHOLD ? "ACTIVE" : "ALIGN";
  } else if (collectorPower >= COLLECTOR_ACTIVATION_THRESHOLD && aimError < 2) {
    state.textContent = "MANUAL · ON TARGET";
    mechanismState.textContent = "ACTIVE";
  } else {
    state.textContent = "MANUAL OVERRIDE";
    mechanismState.textContent = collectorPower < COLLECTOR_ACTIVATION_THRESHOLD
      ? "ALIGN TO SUN"
      : aimError > 45 ? "CHECK ALIGNMENT" : "ADJUSTING";
  }
}

function drawScene(sun, normal, reflected, aimError, azimuth, tilt, sunlightDetected, collectorActive) {
  const width = canvas.width;
  const height = canvas.height;
  const groundY = 430;
  const mirror = { x: 420, y: groundY - 38 };
  const receiver = { x: 790, y: 180 };
  const azimuthRadians = azimuth * Math.PI / 180;
  const tiltRadians = tilt * Math.PI / 180;
  const panelAxis = {
    east: Math.cos(azimuthRadians),
    north: -Math.sin(azimuthRadians),
    up: 0,
  };
  const panelSlope = {
    east: Math.cos(tiltRadians) * Math.sin(azimuthRadians),
    north: Math.cos(tiltRadians) * Math.cos(azimuthRadians),
    up: -Math.sin(tiltRadians),
  };
  const projectVector = (vector) => ({
    x: vector.east * 34 + vector.north * 31,
    y: vector.north * 8 - vector.up * 22.3,
  });
  context.clearRect(0, 0, width, height);

  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#192c35");
  sky.addColorStop(1, "#20363a");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(120, 225, 190, 0.035)";
  context.beginPath();
  context.arc(520, 325, 280, Math.PI, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(158, 190, 184, 0.13)";
  context.lineWidth = 1;
  for (let x = 70; x < width; x += 70) {
    context.beginPath();
    context.moveTo(x, 65);
    context.lineTo(x, groundY);
    context.stroke();
  }
  for (let y = 110; y < groundY; y += 55) {
    context.beginPath();
    context.moveTo(24, y);
    context.lineTo(width - 24, y);
    context.stroke();
  }

  context.fillStyle = "#263c3a";
  context.fillRect(0, groundY, width, height - groundY);
  context.strokeStyle = "#69827a";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, groundY);
  context.lineTo(width, groundY);
  context.stroke();

  const sunOffset = projectVector(sun.direction);
  const sunPoint = {
    x: mirror.x + sunOffset.x * 12,
    y: mirror.y + sunOffset.y * 12,
  };
  const sunlightRays = [-0.42, 0, 0.42].map((panelOffset) => {
    const offset = projectVector({
      east: panelAxis.east * panelOffset,
      north: panelAxis.north * panelOffset,
      up: panelAxis.up * panelOffset,
    });
    const hit = { x: mirror.x + offset.x, y: mirror.y + offset.y };
    return {
      hit,
      start: { x: hit.x + sunOffset.x * 12, y: hit.y + sunOffset.y * 12 },
    };
  });

  function drawRay(start, end, color, width, glow) {
    context.save();
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = "round";
    context.shadowColor = color;
    context.shadowBlur = glow;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
    context.restore();
  }

  function drawArrowHead(start, end, color) {
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLength = 8;
    context.save();
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(end.x, end.y);
    context.lineTo(
      end.x - headLength * Math.cos(angle - Math.PI / 6),
      end.y - headLength * Math.sin(angle - Math.PI / 6),
    );
    context.moveTo(end.x, end.y);
    context.lineTo(
      end.x - headLength * Math.cos(angle + Math.PI / 6),
      end.y - headLength * Math.sin(angle + Math.PI / 6),
    );
    context.stroke();
    context.restore();
  }

  if (sunlightDetected) {
    for (const [index, ray] of sunlightRays.entries()) {
      drawRay(ray.start, ray.hit, "rgba(255, 189, 86, 0.24)", 5, 14);
      drawRay(ray.start, ray.hit, index === 1 ? "#ffe2a1" : "rgba(255, 189, 86, 0.72)", index === 1 ? 2 : 1.2, 4);
    }
    drawArrowHead(sunlightRays[1].start, sunlightRays[1].hit, "#ffe2a1");

    context.save();
    context.shadowColor = "#ffbd56";
    context.shadowBlur = 22;
    context.fillStyle = "#ffbd56";
    context.beginPath();
    context.arc(Math.max(38, Math.min(width - 38, sunPoint.x)), Math.max(38, sunPoint.y), 17, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = "#ffe4a8";
    context.beginPath();
    context.arc(Math.max(38, Math.min(width - 38, sunPoint.x)), Math.max(38, sunPoint.y), 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#ffd98e";
    context.font = "11px 'DM Mono', monospace";
    context.fillText("DIRECT SUNLIGHT", Math.max(18, Math.min(width - 150, sunPoint.x - 52)), Math.max(20, sunPoint.y - 27));
  } else {
    context.fillStyle = "#8b9b9d";
    context.font = "11px 'DM Mono', monospace";
    context.fillText("SUN BELOW HORIZON", 42, 48);
  }

  context.strokeStyle = "#c46e59";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(receiver.x, groundY);
  context.lineTo(receiver.x, receiver.y);
  context.stroke();
  context.fillStyle = "#ff855e";
  context.fillRect(receiver.x - 26, receiver.y - 8, 52, 16);
  context.strokeStyle = "#ffc2a8";
  context.lineWidth = 1;
  context.strokeRect(receiver.x - 26, receiver.y - 8, 52, 16);
  context.fillStyle = "#f4c1aa";
  context.font = "12px 'DM Mono', monospace";
  context.fillText("RECEIVER", receiver.x - 32, receiver.y - 23);

  const beamOffset = projectVector(reflected);
  const beamRays = sunlightRays.map(({ hit }) => ({
    start: hit,
    end: { x: hit.x + beamOffset.x * 13.8, y: hit.y + beamOffset.y * 13.8 },
  }));
  const incidence = Math.max(0, dot(sun.direction, normal));
  if (sunlightDetected && incidence > 0) {
    for (const [index, ray] of beamRays.entries()) {
      drawRay(ray.start, ray.end, "rgba(120, 225, 190, 0.2)", 7, 18);
      drawRay(ray.start, ray.end, index === 1 ? "#c4ffe8" : "rgba(120, 225, 190, 0.78)", index === 1 ? 2.5 : 1.4, 7);
    }
    drawArrowHead(beamRays[1].start, beamRays[1].end, "#c4ffe8");
  }

  context.save();
  context.setLineDash([5, 6]);
  context.strokeStyle = "rgba(255, 133, 94, 0.65)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(mirror.x, mirror.y);
  context.lineTo(receiver.x, receiver.y);
  context.stroke();
  context.restore();

  const receiverLit = collectorActive && aimError < 3;
  context.save();
  context.shadowColor = receiverLit ? "#78e1be" : "#ff855e";
  context.shadowBlur = receiverLit ? 18 : 0;
  context.fillStyle = receiverLit ? "#c4ffe8" : "#744b45";
  context.beginPath();
  context.arc(receiver.x, receiver.y, receiverLit ? 5 : 3, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.fillStyle = "#263b3b";
  context.beginPath();
  context.ellipse(mirror.x, groundY + 1, 29, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#7e9b90";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(mirror.x, groundY + 1, 29, 8, 0, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#536c65";
  context.fillRect(mirror.x - 6, mirror.y + 2, 12, groundY - mirror.y - 2);
  context.fillStyle = "#a9c1b7";
  context.beginPath();
  context.arc(mirror.x, mirror.y, 8, 0, Math.PI * 2);
  context.fill();

  const panelCorner = (axisSign, slopeSign) => {
    const offset = projectVector({
      east: axisSign * panelAxis.east * 1.35 + slopeSign * panelSlope.east * 0.75,
      north: axisSign * panelAxis.north * 1.35 + slopeSign * panelSlope.north * 0.75,
      up: axisSign * panelAxis.up * 1.35 + slopeSign * panelSlope.up * 0.75,
    });
    return { x: mirror.x + offset.x, y: mirror.y + offset.y };
  };
  const corners = [
    panelCorner(-1, -1),
    panelCorner(1, -1),
    panelCorner(1, 1),
    panelCorner(-1, 1),
  ];
  context.beginPath();
  context.moveTo(corners[0].x, corners[0].y);
  for (const corner of corners.slice(1)) context.lineTo(corner.x, corner.y);
  context.closePath();
  context.save();
  context.fillStyle = "rgba(194, 198, 174, 0.92)";
  context.shadowColor = "#ffbd56";
  context.shadowBlur = 15 * incidence;
  context.fill();
  context.strokeStyle = incidence > 0.1 ? "#ffe2a1" : "#819890";
  context.lineWidth = 2;
  context.stroke();
  context.restore();
  context.strokeStyle = "#78e1be";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(corners[0].x, corners[0].y);
  context.lineTo(corners[2].x, corners[2].y);
  context.stroke();

  context.fillStyle = "#a9c4bb";
  context.font = "11px 'DM Mono', monospace";
  context.fillText("SOLAR COLLECTOR", mirror.x - 56, groundY + 27);
  context.fillStyle = "#81989a";
  context.font = "10px 'DM Mono', monospace";
  context.fillText(`AZ ${Math.round(azimuth).toString().padStart(3, "0")}° · PITCH ${Math.round(tilt)}°`, mirror.x - 71, groundY + 45);

  const normalOffset = projectVector(normal);
  const normalEnd = {
    x: mirror.x + normalOffset.x * 64,
    y: mirror.y + normalOffset.y * 64,
  };
  context.strokeStyle = "rgba(218, 236, 225, 0.65)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(mirror.x, mirror.y);
  context.lineTo(normalEnd.x, normalEnd.y);
  context.stroke();
}

function update() {
  const time = Number(timeControl.value);
  const solar = solarPosition(time);
  const target = targetDirection();
  const sunlightDetected = detectsSunlight(solar);
  const ideal = idealOrientation(solar.direction, target);

  if (trackingMode === "auto") {
    azimuthControl.value = String(Math.round(sunlightDetected ? ideal.azimuth : 180));
    tiltControl.value = String(Math.round(sunlightDetected ? ideal.tilt : 0));
  }

  const azimuth = Number(azimuthControl.value);
  const tilt = Number(tiltControl.value);
  const normal = mirrorNormal(azimuth, tilt);
  const reflected = reflectedDirection(solar.direction, normal);
  const incidence = Math.max(0, dot(solar.direction, normal));
  const collectorPower = sunlightDetected
    ? DIRECT_NORMAL_IRRADIANCE * COLLECTOR_AREA * incidence / 1000
    : 0;
  const collectorActive = collectorPower >= COLLECTOR_ACTIVATION_THRESHOLD;
  const aimError = Math.acos(Math.max(-1, Math.min(1, dot(reflected, target)))) * 180 / Math.PI;

  updateReadouts(solar, target, azimuth, tilt, reflected, sunlightDetected, collectorPower);
  drawScene(solar, normal, reflected, aimError, azimuth, tilt, sunlightDetected, collectorActive);
}

function setMode(mode) {
  trackingMode = mode;
  const automatic = mode === "auto";
  autoButton.classList.toggle("active", automatic);
  manualButton.classList.toggle("active", !automatic);
  autoButton.setAttribute("aria-pressed", String(automatic));
  manualButton.setAttribute("aria-pressed", String(!automatic));
  document.querySelector("#mode-description").textContent = automatic
    ? "Controller calculates the bisector angle and follows the sun."
    : "Adjust both drives manually and watch the reflected beam move.";
  azimuthControl.disabled = automatic;
  tiltControl.disabled = automatic;
  update();
}

timeControl.addEventListener("input", update);
azimuthControl.addEventListener("input", update);
tiltControl.addEventListener("input", update);
autoButton.addEventListener("click", () => setMode("auto"));
manualButton.addEventListener("click", () => setMode("manual"));
resetButton.addEventListener("click", () => setMode("auto"));

setMode("auto");
