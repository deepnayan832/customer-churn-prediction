import "./styles.css";
import {
  FEATURE_COLUMNS,
  NUMERIC_COLUMNS,
  buildCsvReport,
  parseCsvFile,
  parseDataset,
  type CustomerValues,
} from "./data";
import { predict, transformCustomer } from "./ml";
import {
  DEMO_PRESETS,
  renderDashboard,
  syncOrbTheme,
  updateModelSelectionView,
  updatePredictionView,
  updateThresholdView,
  type DashboardState,
  type ModelKey,
  type TrainedResults,
} from "./ui";

const root = (() => {
  const element = document.querySelector<HTMLElement>("#app");
  if (!element) throw new Error("Application root element is missing.");
  return element;
})();

function initialTheme(): "light" | "dark" {
  try {
    const stored = localStorage.getItem("churnlab-theme");
    return stored === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#08111d" : "#089189";
}

const state: DashboardState = {
  dataset: { rows: [], source: "Loading sample", headers: [], hasCustomerId: false, duplicateIds: 0, missing: {} },
  defaultDataset: { rows: [], source: "Loading sample", headers: [], hasCustomerId: false, duplicateIds: 0, missing: {} },
  trained: null,
  selected: "logistic",
  contract: null,
  threshold: 0.5,
  theme: initialTheme(),
  loading: true,
  error: "",
  message: "",
  predictionRow: null,
  formError: "",
};
applyTheme(state.theme);

function setupCinematicCursor(): void {
  if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cursor = document.createElement("div");
  cursor.className = "cursor-ring";
  cursor.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursor);
  let frame = 0;
  let x = -100;
  let y = -100;
  window.addEventListener("pointermove", (event) => {
    x = event.clientX;
    y = event.clientY;
    if (!frame) {
      frame = requestAnimationFrame(() => {
        cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        cursor.classList.add("active");
        frame = 0;
      });
    }
  }, { passive: true });
  document.addEventListener("pointerover", (event) => {
    const target = event.target;
    cursor.classList.toggle("hovering", target instanceof Element && Boolean(target.closest("button, a, input, select")));
  });
  document.addEventListener("pointerleave", () => cursor.classList.remove("active"));
}

setupCinematicCursor();

function train(): void {
  state.loading = true;
  state.error = "";
  state.predictionRow = null;
  renderDashboard(root, state);
  let worker: Worker | undefined;
  const finish = ({ result, error }: { result?: TrainedResults; error?: string }) => {
    worker?.terminate();
    state.trained = result ?? null;
    state.selected = result?.selected ?? "logistic";
    state.threshold = 0.5;
    state.error = error ?? "";
    state.loading = false;
    renderDashboard(root, state);
  };
  const fail = () => finish({ error: "Could not start training. Allow local web workers and retry." });
  try {
    worker = new Worker(new URL("./train.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event) => finish(event.data as { result?: TrainedResults; error?: string });
    worker.onerror = fail;
    worker.onmessageerror = fail;
    worker.postMessage(state.dataset);
  } catch {
    fail();
  }
}

function showPredictionError(message: string): void {
  state.formError = message;
  const error = root.querySelector<HTMLElement>("#form-error");
  if (error) error.textContent = message;
}

function handlePrediction(form: HTMLFormElement): void {
  if (!state.trained) return;
  const data = new FormData(form);
  const values = Object.fromEntries(
    FEATURE_COLUMNS.map((column) => [column, String(data.get(column) ?? "").trim()]),
  ) as CustomerValues;

  for (const column of FEATURE_COLUMNS) {
    const value = values[column];
    if (!value) {
      showPredictionError("Complete every customer field before estimating risk.");
      return;
    }
    if (NUMERIC_COLUMNS.includes(column)) {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) {
        showPredictionError("Enter a valid, non-negative number for " + column + ".");
        return;
      }
      if ((column === "SeniorCitizen" && number !== 0 && number !== 1) ||
          (column === "tenure" && !Number.isInteger(number))) {
        showPredictionError(column + " must be a whole-number value in its supported range.");
        return;
      }
    }
  }

  state.formError = "";
  state.predictionRow = { values, churn: "No", customerID: "" };
  const errEl = root.querySelector<HTMLElement>("#form-error");
  if (errEl) errEl.textContent = "";
  updatePredictionView(root, state);
}

async function handleFile(file: File): Promise<void> {
  if (state.loading) return;
  state.loading = true;
  try {
    const dataset = await parseCsvFile(file);
    state.dataset = dataset;
    state.contract = null;
    state.trained = null;
    state.selected = "logistic";
    state.threshold = 0.5;
    state.error = "";
    state.message =
      "Loaded locally: " + dataset.rows.length + " rows" +
      (dataset.duplicateIds ? "; removed " + dataset.duplicateIds + " duplicate IDs." : ".");
    train();
  } catch (error) {
    state.loading = false;
    state.message =
      "CSV was not loaded: " +
      (error instanceof Error ? error.message : "The file could not be read.");
    renderDashboard(root, state);
  }
}

function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function applyPreset(presetId: string): void {
  const preset = DEMO_PRESETS.find((item) => item.id === presetId);
  const form = root.querySelector<HTMLFormElement>("#customer-form");
  if (!preset || !form) return;
  let missingValues = 0;
  for (const column of FEATURE_COLUMNS) {
    const field = form.elements.namedItem(column);
    const val = preset.values[column];
    if (field instanceof HTMLSelectElement) {
      const hasOption = [...field.options].some((opt) => opt.value === val);
      if (hasOption) field.value = val;
      else {
        field.value = "";
        missingValues += 1;
      }
    } else if (field instanceof HTMLInputElement) {
      field.value = val;
    }
  }
  if (missingValues > 0) {
    showPredictionError(
      "Preset partially applied: " +
        missingValues +
        " categorical value(s) are not present in the loaded dataset. Choose matching options manually.",
    );
  } else {
    state.formError = "";
    const errEl = root.querySelector<HTMLElement>("#form-error");
    if (errEl) errEl.textContent = "";
    if (state.trained) handlePrediction(form);
  }
}

root.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const presetBtn = target.closest<HTMLButtonElement>("[data-preset]");
  if (presetBtn?.dataset.preset) {
    applyPreset(presetBtn.dataset.preset);
    return;
  }
  const button = target.closest<HTMLButtonElement>("[data-action]");
  if (!button || button.disabled) return;
  if (state.loading && ["upload", "train", "reset"].includes(button.dataset.action ?? "")) return;

  if (button.dataset.action === "upload") {
    root.querySelector<HTMLInputElement>("#csv-file")?.click();
  } else if (button.dataset.action === "theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("churnlab-theme", state.theme); } catch {}
    applyTheme(state.theme);
    const isDark = state.theme === "dark";
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    button.textContent = isDark ? "Light" : "Dark";
    syncOrbTheme(state.theme);
  } else if (button.dataset.action === "export-metrics" && state.trained) {
    const trained = state.trained;
    const fmt = (v: number | null) => (v === null ? "Not defined" : (v * 100).toFixed(2) + "%");
    const rows = (["logistic", "tree"] as const).map((key) => {
      const m = trained[key].testMetrics;
      return [
        state.dataset.source,
        key === "logistic" ? "Logistic Regression" : "Decision Tree",
        key === trained.selected ? "Yes" : "No",
        fmt(m.accuracy),
        fmt(m.precision),
        fmt(m.recall),
        fmt(m.f1),
        fmt(m.rocAuc),
        m.tp,
        m.fp,
        m.tn,
        m.fn,
      ];
    });
    downloadCsv(
      "churnlab-model-metrics.csv",
      buildCsvReport(
        ["Dataset Source", "Model", "Default Selected", "Accuracy", "Precision", "Recall", "F1 Score", "ROC-AUC", "TP", "FP", "TN", "FN"],
        rows,
      ),
    );
  } else if (button.dataset.action === "export-prediction" && state.trained && state.predictionRow) {
    const candidate = state.trained[state.selected];
    const prob = predict(candidate.model, transformCustomer(state.predictionRow, candidate.preprocessor));
    const flagged = prob >= state.threshold ? "Yes" : "No";
    downloadCsv(
      "churnlab-customer-estimate.csv",
      buildCsvReport(
        ["Model", "Threshold", "Estimated Probability", "Flagged", ...FEATURE_COLUMNS],
        [[
          state.selected === "logistic" ? "Logistic Regression" : "Decision Tree",
          (state.threshold * 100).toFixed(0) + "%",
          (prob * 100).toFixed(2) + "%",
          flagged,
          ...FEATURE_COLUMNS.map((c) => state.predictionRow!.values[c]),
        ]],
      ),
    );
  } else if (button.dataset.action === "train") {
    train();
  } else if (button.dataset.action === "reset") {
    state.dataset = state.defaultDataset;
    state.contract = null;
    state.trained = null;
    state.selected = "logistic";
    state.threshold = 0.5;
    state.error = "";
    state.message = "Reset complete. The local IBM sample is active; uploaded rows and their model results were cleared.";
    state.predictionRow = null;
    state.formError = "";
    train();
  }
});

root.addEventListener("change", (event) => {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.id === "csv-file") {
    const file = target.files?.[0];
    target.value = "";
    if (file) void handleFile(file);
  } else if (target instanceof HTMLSelectElement && target.id === "model-choice") {
    state.selected = target.value as ModelKey;
    updateModelSelectionView(root, state);
  }
});

root.addEventListener("input", (event) => {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.id === "threshold") {
    state.threshold = Number(target.value);
    updateThresholdView(root, state);
  }
});

root.addEventListener("submit", (event) => {
  const target = event.target;
  if (target instanceof HTMLFormElement && target.id === "customer-form") {
    event.preventDefault();
    handlePrediction(target);
  }
});

async function initialize(): Promise<void> {
  renderDashboard(root, state);
  try {
    const response = await fetch(import.meta.env.BASE_URL + "data/telco-customer-churn.csv");
    if (!response.ok) throw new Error("The bundled sample dataset could not be loaded.");
    const text = await response.text();
    const dataset = parseDataset(text, "IBM Telco sample");
    state.dataset = dataset;
    state.defaultDataset = dataset;
    state.message =
      "Source: IBM Telco Customer Churn sample · " + dataset.rows.length +
      " rows · " + dataset.duplicateIds + " duplicate IDs removed.";
    train();
  } catch (error) {
    state.loading = false;
    state.error =
      error instanceof Error
        ? error.message
        : "The sample dataset could not be loaded. Import a compatible CSV to continue.";
    state.message = "Sample data did not load. Import a compatible CSV file to begin.";
    renderDashboard(root, state);
  }
}

void initialize();
