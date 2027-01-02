import { openWeightRules } from "./modeles-open-weight";
import { coutRules } from "./cout-projet-ia";
import { alternativeHistoryRules } from "./prix-history/alternative-sources";
import { convertedHistoryRules } from "./converted-history";
import { codingRules } from "./coding-agents";
import { subscriptionFigureRules } from "./prix-subscriptions";
import { frenchCaptureRules } from "./prix-fr";
import { historyRules } from "./prix-history";
import type { CitationRule } from "../citations";

const standardInput = {
  dataset: "prix-modeles-ia",
  metric: "pricing.input_usd",
  sourceUrl: "https://developers.openai.com/api/docs/pricing",
  archive: {
    digest: "ca6586d616630d39d11e74cea5242164bc3e3925333fd238e314f88b854dc73c",
    capturedAt: "2027-01-01T12:47:24.664211Z",
  },
  extractor: /Short <\/span>\$(\d+\.\d{2})<\/span>/,
};

export const rules: CitationRule[] = [
  {
    ...standardInput,
    id: "astra-short-input",
    key: "gpt-6.3-astra",
    figureIds: ["prix-01"],
    fixturePath: "gpt-6.3-astra.html",
    sha256: "432b27411fe2623ed1345aafd290780c531a5b09051c8ae25896de46bc4bf024",
    passage: 'Short </span>$8.00</span><span data-rate-context="long">',
    value: 8,
  },
  {
    ...standardInput,
    id: "sol-short-input",
    key: "gpt-6.2-sol",
    figureIds: ["prix-02"],
    fixturePath: "gpt-6.2-sol.html",
    sha256: "8125219683cc30ba429bccc1f652eab497d9d9d407caa51e6bf7daa58dc95011",
    passage: 'Short </span>$2.00</span><span data-rate-context="long">',
    value: 2,
  },
  ...historyRules,
  ...alternativeHistoryRules,
  ...convertedHistoryRules,
  ...frenchCaptureRules,
  ...subscriptionFigureRules,
  ...codingRules,
  ...coutRules,
  ...openWeightRules,
];
