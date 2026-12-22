import type { Customer, Dataset } from "./data";
import type { CandidateResult, ModelKey, TrainedResults } from "./ui";
import {
  calculateMetrics,
  churnTargets,
  fitDecisionTree,
  fitLogisticRegression,
  fitPreprocessor,
  predict,
  stratifiedSplit,
  transformRows,
} from "./ml";

function labelsFor(rows: Customer[]): boolean[] {
  return churnTargets(rows);
}

function trainCandidates(dataset: Dataset): TrainedResults {
  const split = stratifiedSplit(dataset.rows, 42);
  const validationLabels = labelsFor(split.validation);
  const testLabels = labelsFor(split.test);

  const selectionPreprocessor = fitPreprocessor(split.train);
  const selectionTrain = transformRows(split.train, selectionPreprocessor);
  const selectionValidation = transformRows(split.validation, selectionPreprocessor);
  const selectionLabels = labelsFor(split.train);
  const logisticForSelection = fitLogisticRegression(selectionTrain, selectionLabels);
  const treeForSelection = fitDecisionTree(selectionTrain, selectionLabels, 4, 30);
  const logisticValidationProbabilities = selectionValidation.map((vector) =>
    predict(logisticForSelection, vector),
  );
  const treeValidationProbabilities = selectionValidation.map((vector) =>
    predict(treeForSelection, vector),
  );
  const logisticValidationF1 =
    calculateMetrics(validationLabels, logisticValidationProbabilities).f1 ?? -1;
  const treeValidationF1 =
    calculateMetrics(validationLabels, treeValidationProbabilities).f1 ?? -1;
  const selected: ModelKey =
    logisticValidationF1 >= treeValidationF1 ? "logistic" : "tree";

  const finalPreprocessor = selectionPreprocessor;
  const testFeatures = transformRows(split.test, finalPreprocessor);
  const logisticModel = logisticForSelection;
  const treeModel = treeForSelection;
  const logisticTestProbabilities = testFeatures.map((vector) => predict(logisticModel, vector));
  const treeTestProbabilities = testFeatures.map((vector) => predict(treeModel, vector));

  const candidate = (
    model: CandidateResult["model"],
    testProbabilities: number[],
  ): CandidateResult => ({
    model,
    preprocessor: finalPreprocessor,
    validationLabels,
    validationProbabilities:
      model.kind === "logistic"
        ? logisticValidationProbabilities
        : treeValidationProbabilities,
    testLabels,
    testProbabilities,
    testMetrics: calculateMetrics(testLabels, testProbabilities),
  });

  return {
    logistic: candidate(logisticModel, logisticTestProbabilities),
    tree: candidate(treeModel, treeTestProbabilities),
    selected,
    trainCount: split.train.length,
    validationCount: split.validation.length,
    testCount: split.test.length,
    runDate: new Date().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
  };
}

self.onmessage = (event: MessageEvent<Dataset>) => {
  try {
    self.postMessage({ result: trainCandidates(event.data) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Training failed." });
  }
};
