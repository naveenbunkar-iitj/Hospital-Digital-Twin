# Hospital Digital Twin — St. Jude ICU Operational Command Dashboard

A browser-based **Hospital Digital Twin** prototype for simulating ICU logistics under extreme operational stress.

This project models continuous patient inflow, unstable vitals, dynamic risk scoring, and constrained bed capacity to support rapid operational decisions in the St. Jude ICU scenario.

---

## Mission alignment

This implementation maps directly to the Round 2 challenge deliverables:

1. **Automated Ward Allocation**
   - Continuously generates admissions.
   - Calculates patient risk from real-time-style vitals.
   - Routes each patient to **ICU**, **STEPDOWN**, **OVERFLOW**, or **WAITING** based on risk and capacity.

2. **Operational Command Dashboard**
   - **Live ICU Bed Heatmap** showing occupancy and severity.
   - **Predictive Resource Consumption Graphs** (oxygen, meds, staff).
   - **Patient Flow Timeline** with routing decisions.
   - **Simulation Control Panel** with start/pause/reset and intensity controls.

---

## Feature overview

### 1) Simulation Control Panel
- Start, pause, and reset simulation state.
- Tune simulation speed (`0.5x` to `3.0x`).
- Adjust admissions pressure (`2` to `20` admissions/minute).
- Monitor KPI counters for ICU, stepdown, overflow, and waiting patients.

### 2) Automated Risk Scoring
Each synthetic admission includes:
- Heart rate
- SpO2
- Mean arterial pressure (MAP)
- Respiratory rate

A composite risk score is computed and categorized into:
- `low`
- `med`
- `high`
- `critical`

### 3) Ward Allocation Logic
Allocation priority is capacity-aware:
1. High-risk patients are preferentially sent to ICU (if available).
2. Medium-risk patients go to stepdown (if available).
3. Remaining capacity is consumed in overflow.
4. If all units are full, patients are marked waiting.

### 4) Predictive Resource Signals
The simulation produces rolling forecasts for:
- Oxygen consumption
- Medication burden
- Staff workload

These are visualized in a live-updating time series chart.

### 5) Patient Flow Timeline
A chronological event stream logs each admission with:
- simulated timestamp,
- patient ID,
- risk score and category,
- ward destination.

---

## Project structure

```text
.
├── index.html   # Dashboard layout and panel structure
├── styles.css   # Visual design and risk/occupancy styling
├── app.js       # Simulation engine, allocation logic, and rendering
└── README.md    # Project documentation
```

---

## Quick start

### Option A: Open directly
1. Open `index.html` in a modern browser.
2. Click **Start** to run the digital twin.

### Option B: Serve locally (recommended)

```bash
python -m http.server 8000
```

Then open: <http://localhost:8000>

No build step and no external dependencies are required.

---

## Operating notes

- This is a simulation prototype for operational planning; it is **not** a medical device.
- Risk and resource formulas are intentionally simplified for transparency and speed.
- You can stress-test behavior by increasing both simulation speed and admissions/minute.

---

## Suggested next enhancements

- Add configurable triage policies (e.g., pediatric priority, ventilator-first mode).
- Introduce clinician shift schedules and fatigue effects.
- Add scenario playback and seed-based deterministic runs.
- Export timeline and KPI snapshots to CSV.
- Add alerts for threshold breaches (ICU saturation, waiting queue growth).
