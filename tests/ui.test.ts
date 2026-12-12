import { describe, expect, it } from "vitest";
import { buildEvaluationCsv, escapeHtml, presetCustomerProfile, safeCsvCell } from "../src/ui";
import { FEATURE_COLUMNS, type Customer, type CustomerValues, type Dataset } from "../src/data";
import { fitDecisionTree, fitLogisticRegression, fitPreprocessor, transformRows } from "../src/ml";

function makeCustomer(overrides: Partial<CustomerValues>, churn: "Yes" | "No" = "No"): Customer {
  const base: CustomerValues = Object.fromEntries(FEATURE_COLUMNS.map((c) => [c, "No"])) as CustomerValues;
  base.gender = "Female";
  base.SeniorCitizen = "0";
  base.tenure = "12";
  base.Contract = "One year";
  base.InternetService = "DSL";
  base.PaymentMethod = "Bank transfer (automatic)";
  base.MonthlyCharges = "55";
  base.TotalCharges = "660";
  return {
    customerID: "",
    churn,
    values: { ...base, ...overrides },
  };
}

describe("ChurnLab UI helpers, CSV formula safety, and cohort presets", () => {
  it("neutralizes dangerous spreadsheet formula prefixes in exported CSV cells", () => {
    expect(safeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(safeCsvCell("+2+3")).toBe("'+2+3");
    expect(safeCsvCell("-10")).toBe("'-10");
    expect(safeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(safeCsvCell("\tcmd")).toBe("'\tcmd");
    expect(safeCsvCell('Month-to-month, "Fiber"')).toBe('"Month-to-month, ""Fiber"""');
    expect(safeCsvCell("Two year")).toBe("Two year");
  });

  it("escapes untrusted HTML characters in user-supplied messages and fields", () => {
    expect(escapeHtml(`<img src=x onerror="alert('xss')">&`)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;",
    );
  });

  it("picks cohort presets and builds sanitized held-out evaluation CSV output", () => {
    const rows: Customer[] = [];
    for (let i = 0; i < 40; i++) {
      rows.push(
        makeCustomer(
          {
            Contract: "Month-to-month",
            InternetService: "Fiber optic",
            tenure: "2",
            MonthlyCharges: "94",
          },
          "Yes",
        ),
      );
      rows.push(
        makeCustomer(
          {
            Contract: "Two year",
            InternetService: "DSL",
            tenure: "60",
            MonthlyCharges: "45",
          },
          "No",
        ),
      );
      rows.push(
        makeCustomer(
          {
            Contract: "One year",
            tenure: "24",
            MonthlyCharges: "62",
          },
          "No",
        ),
      );
    }

    const dataset: Dataset = {
      rows,
      source: "Synthetic unit test",
      headers: [...FEATURE_COLUMNS, "Churn"],
      hasCustomerId: false,
      duplicateIds: 0,
      missing: {},
    };

    const highRisk = presetCustomerProfile(dataset, "high-risk");
    const loyal = presetCustomerProfile(dataset, "loyal");
    expect(highRisk?.values.Contract).toBe("Month-to-month");
    expect(loyal?.values.Contract).toBe("Two year");

    const pre = fitPreprocessor(rows);
    const vecs = transformRows(rows, pre);
    const labels = rows.map((r) => r.churn === "Yes");
    const log = fitLogisticRegression(vecs, labels);
    const tree = fitDecisionTree(vecs, labels, 4, 10);
    const metrics = { accuracy: 0.9, precision: 0.85, recall: 0.88, f1: 0.86, rocAuc: 0.92, tn: 70, fp: 10, fn: 8, tp: 32 };

    const csv = buildEvaluationCsv(
      {
        logistic: { model: log, preprocessor: pre, validationLabels: labels, validationProbabilities: labels.map(() => 0.5), testMetrics: metrics },
        tree: { model: tree, preprocessor: pre, validationLabels: labels, validationProbabilities: labels.map(() => 0.5), testMetrics: metrics },
        selected: "logistic",
        trainCount: 84,
        validationCount: 18,
        testCount: 18,
        runDate: "2026-12-12",
      },
      highRisk ? { row: highRisk, selected: "logistic", threshold: 0.5 } : undefined,
    );

    expect(csv).toContain("heldout_test,Logistic Regression,roc_auc,0.92");
    expect(csv).toContain("prediction,Logistic Regression,churn_probability,");
  });
});
