import type { Customer } from "./data";

export interface Cohort {
  customers: number;
  churned: number;
}

export const DISPLAYED_CONTRACT_LIMIT = 12;

export function largestCohorts(contracts: ReadonlyMap<string, Cohort>) {
  return [...contracts].sort(([leftLabel, left], [rightLabel, right]) =>
    right.customers - left.customers || leftLabel.localeCompare(rightLabel),
  ).slice(0, DISPLAYED_CONTRACT_LIMIT);
}

export function summarizeCohorts(rows: readonly Customer[]) {
  const all: Cohort = { customers: rows.length, churned: 0 };
  const contracts = new Map<string, Cohort>();

  for (const row of rows) {
    const contract = row.values.Contract.trim();
    let cohort = contracts.get(contract);
    if (!cohort) {
      cohort = { customers: 0, churned: 0 };
      contracts.set(contract, cohort);
    }
    cohort.customers++;
    if (row.churn === "Yes") {
      cohort.churned++;
      all.churned++;
    }
  }

  return { all, contracts };
}
