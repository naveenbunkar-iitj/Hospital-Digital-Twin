# Hospital Digital Twin — St. Jude ICU Command Dashboard

This prototype implements the Round 2 mission requirements as a browser-based operational simulation.

## Delivered capabilities

- **Automated Ward Allocation algorithm**
  - Generates incoming patients with volatile vitals.
  - Computes dynamic risk scores from heart rate, SpO2, MAP, and respiratory rate.
  - Routes patients into ICU, stepdown, overflow, or waiting depending on risk and live capacity.

- **Operational Command Dashboard**
  - **Live ICU Bed Heatmap** with per-bed occupancy and severity color coding.
  - **Predictive Resource Consumption Graphs** for oxygen, medication load, and staffing burden.
  - **Patient Flow Timeline** that logs admission and routing decisions.
  - **Simulation Control Panel** with start/pause/reset controls, speed, and admission-rate tuning.

## Run locally

Open `index.html` directly in any modern browser.

No build step or external dependencies are required.
