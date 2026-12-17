import { describe, expect, it } from "vitest";
import { DISPLAYED_CONTRACT_LIMIT, largestCohorts, summarizeCohorts } from "../src/cohorts";
import { FEATURE_COLUMNS, type Customer, type CustomerValues } from "../src/data";

function row(contract: string, churn: "Yes" | "No", index = 0): Customer {
  const values = Object.fromEntries(
    FEATURE_COLUMNS.map((column) => [column, "No"]),
  ) as CustomerValues;
  values.Contract = contract;
  return { values, churn, customerID: `customer-${index}` };
}

describe("summarizeCohorts", () => {
  it("counts customers and churned labels per contract", () => {
    const { all, contracts } = summarizeCohorts([
      row("Month-to-month", "Yes", 1),
      row("Month-to-month", "No", 2),
      row("One year", "No", 3),
    ]);

    expect(all).toEqual({ customers: 3, churned: 1 });
    expect(contracts.get("Month-to-month")).toEqual({ customers: 2, churned: 1 });
    expect(contracts.get("One year")).toEqual({ customers: 1, churned: 0 });
  });

  it("trims contract labels and keeps blank contracts in their own group", () => {
    const { contracts } = summarizeCohorts([
      row("  Two year  ", "No", 1),
      row("", "Yes", 2),
    ]);

    expect(contracts.get("Two year")).toEqual({ customers: 1, churned: 0 });
    expect(contracts.get("")).toEqual({ customers: 1, churned: 1 });
  });

  it("returns an empty summary for an empty dataset", () => {
    const { all, contracts } = summarizeCohorts([]);
    expect(all).toEqual({ customers: 0, churned: 0 });
    expect(contracts.size).toBe(0);
  });
});

describe("largestCohorts", () => {
  it("orders cohorts by customer count and caps the chart at the display limit", () => {
    const { contracts } = summarizeCohorts(
      Array.from({ length: DISPLAYED_CONTRACT_LIMIT + 3 }, (_, index) =>
        row(`Contract ${index}`, "No", index),
      ).concat([row("Contract 0", "No", 100)]),
    );

    const visible = largestCohorts(contracts);
    expect(visible).toHaveLength(DISPLAYED_CONTRACT_LIMIT);
    expect(visible[0]).toEqual(["Contract 0", { customers: 2, churned: 0 }]);
  });

  it("breaks ties by label so rendering is deterministic", () => {
    const { contracts } = summarizeCohorts([
      row("Beta", "No", 1),
      row("Alpha", "No", 2),
    ]);

    expect(largestCohorts(contracts).map(([label]) => label)).toEqual(["Alpha", "Beta"]);
  });
});
