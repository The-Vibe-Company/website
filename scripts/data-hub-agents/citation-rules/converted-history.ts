import type { CitationRule } from "../citations";

type Rate = { sourceValue: string; value: number; extractor: RegExp };
type Evidence = Pick<CitationRule, "sourceUrl" | "publishedModel" | "archive" | "sha256">;

function prices(
  id: string,
  evidence: Evidence,
  input: Rate,
  output: Rate,
  sourceUnit: NonNullable<CitationRule["sourceConversion"]>["source_unit"] = "USD / 1K tokens",
): CitationRule[] {
  const factor = sourceUnit === "USD / 1K tokens" ? "1000" : "0.01";
  return ([["input", input], ["output", output]] as const).map(([direction, rate]) => {
    const { sourceValue, value, extractor } = rate;
    return {
      ...evidence,
      id: id + "-" + direction,
      dataset: "prix-modeles-ia",
      metric: `pricing.${direction}_usd`,
      key: id,
      figureIds: [id],
      fixturePath: `prix-history/${id}.html`,
      publishedPriceUrl: evidence.sourceUrl,
      extractor,
      value,
      sourceConversion: {
        source_value: sourceValue,
        source_unit: sourceUnit,
        conversion: { factor, to_unit: "USD / 1M tokens" },
      },
    };
  });
}

// OpenAI's launch tariff applies equally to input and output.
const flatTariff = { sourceValue: "0.002", value: 2, extractor: /priced at \$(\d+\.\d+) per 1k tokens,/ };

// The DevDay announcement declares the unit once, above the list of model rates.
function devDayRate(rate: RegExp) {
  return new RegExp(String.raw`^all prices below are expressed per 1,000 tokens\)[\s\S]+?` + rate.source);
}

export const convertedHistoryRules: CitationRule[] = [
  ...prices("prix-hist-01", {
    sourceUrl: "https://openai.com/index/introducing-chatgpt-and-whisper-apis/",
    publishedModel: "gpt-3.5-turbo",
    archive: {
      digest: "6c0f66f97580c1806fd201c9dbbe4e6e0b8ff92eb8583b977e76c7ccc83ab754",
      capturedAt: "2027-01-02T11:40:07.819000Z",
    },
    sha256: "c75416926fb9f14de650171eee50181a6f75252270684dfbdbbef86dca482e6f",
  },
    flatTariff, flatTariff,
  ),
  ...prices("prix-hist-02", {
    sourceUrl: "https://openai.com/index/gpt-4-research/",
    publishedModel: "gpt-4 (8K)",
    archive: {
      digest: "720bb16abff9fd2563690d3069971291b3ca7abcd20660f52b9d603e69f5b850",
      capturedAt: "2027-01-02T11:40:08.480000Z",
    },
    sha256: "3ca9874a83cf0a1f285e32e80871b22fc76425d27985c7ad4d4138553eedd83b",
  },
    { sourceValue: "0.03", value: 30, extractor: /Pricing is \$(\d+\.\d+) per 1k prompt tokens/ },
    { sourceValue: "0.06", value: 60, extractor: /and \$(\d+\.\d+) per 1k completion tokens/ },
  ),
  ...prices("prix-hist-03", {
    sourceUrl: "https://openai.com/index/gpt-4-research/",
    publishedModel: "gpt-4-32k",
    archive: {
      digest: "720bb16abff9fd2563690d3069971291b3ca7abcd20660f52b9d603e69f5b850",
      capturedAt: "2027-01-02T11:40:08.480000Z",
    },
    sha256: "7b70c6780c6e6942a38679b0489720864e311746ad6cdb7c25c1afd7ffebc743",
  },
    { sourceValue: "0.06", value: 60, extractor: /Pricing is \$(\d+\.\d+) per 1K prompt tokens/ },
    { sourceValue: "0.12", value: 120, extractor: /and \$(\d+\.\d+) per 1k completion tokens/ },
  ),
  ...prices("prix-hist-04", {
    sourceUrl: "https://openai.com/index/function-calling-and-other-api-updates/",
    publishedModel: "gpt-3.5-turbo (0613)",
    archive: {
      digest: "c8ab499be12d6f041f5e383ce44d83f6905a1262857217763fe81e48b79deb7a",
      capturedAt: "2027-01-02T11:40:09.087000Z",
    },
    sha256: "234635872697b35f5022f255da7087fe5513b2942975943c33efa7e442b2fd69",
  },
    { sourceValue: "0.0015", value: 1.5, extractor: /this model for just \$(\d+\.\d+) per 1K input tokens/ },
    { sourceValue: "0.002", value: 2, extractor: /and \$(\d+\.\d+) per 1K output tokens/ },
  ),
  ...prices("prix-hist-05", {
    sourceUrl: "https://openai.com/index/new-models-and-developer-products-announced-at-devday/",
    publishedModel: "gpt-4-turbo (1106)",
    archive: {
      digest: "6f230d3525303c309d47194dc7bbe5b2e1868be2ea2dde5f0cb0058a82245559",
      capturedAt: "2027-01-02T11:40:09.729000Z",
    },
    sha256: "0fce8dbedb169b48e2b37dc689383e27a387d0085680e2daf852dd0a6822d186",
  },
    { sourceValue: "0.01", value: 10, extractor: devDayRate(/GPT‑4 Turbo input tokens are 3x cheaper than GPT‑4 at \$(\d+\.\d+) and/) },
    { sourceValue: "0.03", value: 30, extractor: devDayRate(/GPT‑4 Turbo input tokens[^<]+and output tokens are 2x cheaper at \$(\d+\.\d+)\.<\/span>/) },
  ),
  ...prices("prix-hist-06", {
    sourceUrl: "https://openai.com/index/new-models-and-developer-products-announced-at-devday/",
    publishedModel: "gpt-3.5-turbo-1106",
    archive: {
      digest: "6f230d3525303c309d47194dc7bbe5b2e1868be2ea2dde5f0cb0058a82245559",
      capturedAt: "2027-01-02T11:40:09.729000Z",
    },
    sha256: "3f44b38d84b701e0dcd8a541351c7b078277653cb9cb578e10e723fb2e5d430b",
  },
    { sourceValue: "0.001", value: 1, extractor: devDayRate(/GPT‑3\.5 Turbo input tokens are 3x cheaper than the previous 16K model at \$(\d+\.\d+) and/) },
    { sourceValue: "0.002", value: 2, extractor: devDayRate(/GPT‑3\.5 Turbo input tokens[^<]+and output tokens are 2x cheaper at \$(\d+\.\d+)\. Developers previously using/) },
  ),
  ...prices("prix-hist-07", {
    sourceUrl: "https://openai.com/index/new-embedding-models-and-api-updates/",
    publishedModel: "gpt-3.5-turbo-0125",
    archive: {
      digest: "6102227feea36a136778203cd171f4562cec016e35ea2a447b4b49aafda76b92",
      capturedAt: "2027-01-02T11:40:10.330000Z",
    },
    sha256: "0e60ae03135680f2c0ca4d0920300091aae54f079313b98526b4da650b107d5e",
  },
    { sourceValue: "0.0005", value: 0.5, extractor: /Input prices for the new model are reduced by 50% to \$(\d+\.\d+) \/1K tokens/ },
    { sourceValue: "0.0015", value: 1.5, extractor: /output prices are reduced by 25% to \$(\d+\.\d+) \/1K tokens/ },
  ),
  ...prices("prix-hist-09", {
    sourceUrl: "https://openai.com/index/gpt-4o-mini-advancing-cost-efficient-intelligence/",
    publishedModel: "gpt-4o-mini",
    archive: {
      digest: "989c5dc2d3d43f4b6a4be09153aaaac1cdce16e8c2e42e3adbb4666183747e60",
      capturedAt: "2027-01-02T11:40:11.666000Z",
    },
    sha256: "7b1a90579567aced1e62cb2cbf76eee1db5a0749a8ba9f1df0a5fb158840964c",
  },
    { sourceValue: "15", value: 0.15, extractor: /Developers pay (\d+) cents per 1M input tokens/ },
    { sourceValue: "60", value: 0.6, extractor: /and (\d+) cents per 1M output tokens/ },
    "US cents / 1M tokens",
  ),
];
