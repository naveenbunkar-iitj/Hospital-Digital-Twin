const CAPACITY = {
  icuBeds: 24,
  stepDownBeds: 16,
  overflowBeds: 12,
};

const state = {
  running: false,
  speed: 1,
  admissionsPerMinute: 10,
  tickSeconds: 6,
  simulatedMinute: 0,
  patients: [],
  timeline: [],
  resources: {
    oxygen: [],
    meds: [],
    staff: [],
  },
};

const el = {
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  speedRange: document.getElementById("speedRange"),
  speedValue: document.getElementById("speedValue"),
  admissionRange: document.getElementById("admissionRange"),
  admissionValue: document.getElementById("admissionValue"),
  heatmap: document.getElementById("heatmap"),
  timeline: document.getElementById("timeline"),
  kpis: document.getElementById("kpis"),
  canvas: document.getElementById("resourceCanvas"),
};

let intervalId = null;

const rand = (min, max) => Math.random() * (max - min) + min;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function generateVitals() {
  return {
    heartRate: Math.round(rand(55, 150)),
    spo2: Math.round(rand(78, 100)),
    map: Math.round(rand(52, 100)),
    respRate: Math.round(rand(10, 34)),
  };
}

function calculateRisk(vitals) {
  const heartPenalty = clamp((vitals.heartRate - 95) / 55, 0, 1) * 25;
  const spo2Penalty = clamp((92 - vitals.spo2) / 14, 0, 1) * 35;
  const mapPenalty = clamp((65 - vitals.map) / 18, 0, 1) * 25;
  const respPenalty = clamp((vitals.respRate - 22) / 15, 0, 1) * 15;
  return Math.round(heartPenalty + spo2Penalty + mapPenalty + respPenalty);
}

function classifyRisk(score) {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "med";
  return "low";
}

function patientFromAdmission(id) {
  const vitals = generateVitals();
  const risk = calculateRisk(vitals);
  return {
    id,
    vitals,
    risk,
    riskClass: classifyRisk(risk),
    ward: null,
    losRemaining: Math.round(rand(30, 210)),
  };
}

function wardAllocation(patient, occupancy) {
  if (patient.risk >= 50 && occupancy.icu < CAPACITY.icuBeds) return "ICU";
  if (patient.risk >= 25 && occupancy.stepDown < CAPACITY.stepDownBeds) return "STEPDOWN";
  if (occupancy.overflow < CAPACITY.overflowBeds) return "OVERFLOW";
  return "WAITING";
}

function updatePatients() {
  state.patients.forEach((patient) => {
    patient.losRemaining -= state.tickSeconds;
    if (Math.random() < 0.35) {
      patient.vitals = generateVitals();
      patient.risk = calculateRisk(patient.vitals);
      patient.riskClass = classifyRisk(patient.risk);
    }
  });
  state.patients = state.patients.filter((p) => p.losRemaining > 0 && p.ward !== "WAITING");
}

function simulateAdmissions() {
  const admissionsThisTick = Math.max(1, Math.round((state.admissionsPerMinute * state.tickSeconds) / 60));
  const occupancy = {
    icu: state.patients.filter((p) => p.ward === "ICU").length,
    stepDown: state.patients.filter((p) => p.ward === "STEPDOWN").length,
    overflow: state.patients.filter((p) => p.ward === "OVERFLOW").length,
  };

  for (let i = 0; i < admissionsThisTick; i += 1) {
    const patient = patientFromAdmission(`P${Date.now().toString(36)}${i}`);
    patient.ward = wardAllocation(patient, occupancy);

    if (patient.ward === "ICU") occupancy.icu += 1;
    if (patient.ward === "STEPDOWN") occupancy.stepDown += 1;
    if (patient.ward === "OVERFLOW") occupancy.overflow += 1;

    state.patients.push(patient);

    const msg = `[t+${state.simulatedMinute}m] ${patient.id} risk ${patient.risk} (${patient.riskClass}) → ${patient.ward}`;
    state.timeline.unshift(msg);
  }

  state.timeline = state.timeline.slice(0, 40);
}

function predictResources() {
  const oxygen = state.patients.reduce((sum, p) => sum + (p.risk >= 50 ? 3.5 : 1.3), 0);
  const meds = state.patients.reduce((sum, p) => sum + (p.risk >= 75 ? 5.2 : p.risk >= 50 ? 3 : 1.2), 0);
  const staff = state.patients.reduce((sum, p) => sum + (p.ward === "ICU" ? 1 : 0.5), 0);

  state.resources.oxygen.push(oxygen);
  state.resources.meds.push(meds);
  state.resources.staff.push(staff);

  ["oxygen", "meds", "staff"].forEach((k) => {
    state.resources[k] = state.resources[k].slice(-60);
  });
}

function renderHeatmap() {
  const beds = state.patients.filter((p) => p.ward === "ICU").slice(0, CAPACITY.icuBeds);
  const html = [];
  for (let i = 0; i < CAPACITY.icuBeds; i += 1) {
    const patient = beds[i];
    if (!patient) {
      html.push(`<div class="bed empty">Bed ${i + 1}<small>empty</small></div>`);
    } else {
      html.push(
        `<div class="bed ${patient.riskClass}">Bed ${i + 1}<small>${patient.id}<br />Risk ${patient.risk}</small></div>`,
      );
    }
  }
  el.heatmap.innerHTML = html.join("");
}

function renderTimeline() {
  el.timeline.innerHTML = state.timeline.map((item) => `<li>${item}</li>`).join("");
}

function renderKPIs() {
  const icu = state.patients.filter((p) => p.ward === "ICU").length;
  const step = state.patients.filter((p) => p.ward === "STEPDOWN").length;
  const over = state.patients.filter((p) => p.ward === "OVERFLOW").length;
  const waiting = state.patients.filter((p) => p.ward === "WAITING").length;

  const kpis = [
    ["ICU occupancy", `${icu}/${CAPACITY.icuBeds}`],
    ["Stepdown", `${step}/${CAPACITY.stepDownBeds}`],
    ["Overflow", `${over}/${CAPACITY.overflowBeds}`],
    ["Waiting", `${waiting}`],
  ];

  el.kpis.innerHTML = kpis
    .map(([label, value]) => `<div class="stat"><strong>${value}</strong><br/><small>${label}</small></div>`)
    .join("");
}

function drawSeries(ctx, points, color, maxVal, width, height, pad) {
  if (points.length === 0) return;
  const stepX = (width - pad * 2) / Math.max(points.length - 1, 1);

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();

  points.forEach((value, index) => {
    const x = pad + index * stepX;
    const y = height - pad - (value / maxVal) * (height - pad * 2);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();
}

function renderResourceGraph() {
  const ctx = el.canvas.getContext("2d");
  const { width, height } = el.canvas;
  const pad = 25;

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "#2e3f61";
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  const allValues = [...state.resources.oxygen, ...state.resources.meds, ...state.resources.staff, 10];
  const maxVal = Math.max(...allValues);

  drawSeries(ctx, state.resources.oxygen, "#66d9ef", maxVal, width, height, pad);
  drawSeries(ctx, state.resources.meds, "#f39c12", maxVal, width, height, pad);
  drawSeries(ctx, state.resources.staff, "#ec7063", maxVal, width, height, pad);
}

function renderAll() {
  renderHeatmap();
  renderTimeline();
  renderKPIs();
  renderResourceGraph();
}

function tick() {
  state.simulatedMinute += state.tickSeconds / 60;
  updatePatients();
  simulateAdmissions();
  predictResources();
  renderAll();
}

function restartInterval() {
  if (intervalId) clearInterval(intervalId);
  if (!state.running) return;
  const ms = 1000 / state.speed;
  intervalId = setInterval(tick, ms);
}

el.startBtn.addEventListener("click", () => {
  state.running = true;
  restartInterval();
});

el.pauseBtn.addEventListener("click", () => {
  state.running = false;
  if (intervalId) clearInterval(intervalId);
});

el.resetBtn.addEventListener("click", () => {
  state.running = false;
  if (intervalId) clearInterval(intervalId);
  state.simulatedMinute = 0;
  state.patients = [];
  state.timeline = [];
  state.resources = { oxygen: [], meds: [], staff: [] };
  renderAll();
});

el.speedRange.addEventListener("input", (e) => {
  state.speed = Number(e.target.value);
  el.speedValue.textContent = `${state.speed.toFixed(1)}x`;
  restartInterval();
});

el.admissionRange.addEventListener("input", (e) => {
  state.admissionsPerMinute = Number(e.target.value);
  el.admissionValue.textContent = `${state.admissionsPerMinute}`;
});

renderAll();
