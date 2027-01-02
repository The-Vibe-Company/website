import type { CitationRule } from "../../citations";

const dataset = "prix-modeles-ia";
const gpt4o = {
  dataset,
  key: "prix-hist-08",
  figureIds: ["prix-hist-08"],
  publishedModel: "gpt-4o (2024-05-13)",
  publishedPriceUrl: "https://openai.com/index/introducing-structured-outputs-in-the-api/",
  sourceUrl: "https://arquivo.pt/wayback/20240911215642id_/https://help.openai.com/en/articles/7102672-how-can-i-access-gpt-4-gpt-4-turbo-gpt-4o-and-gpt-4o-mini",
  archive: {
    digest: "738fb0f523025b7b7b5fca94f37c77ff264dfa7f6ef66eb2196404d83bd72c51",
    capturedAt: "2024-09-11T21:56:42Z",
  },
  fixturePath: "prix-history/prix-hist-08.html",
  sha256: "729261c331270901885474dd8ea9c4a06eeb6125a3b371f867dd651ba1378341",
};

export const alternativeHistoryRules: CitationRule[] = [
  {
    ...gpt4o,
    id: "prix-hist-08-input",
    metric: "pricing.input_usd",
    extractor: /Pricing: GPT-4o is 50% cheaper than GPT-4 Turbo, coming in at \$(\d+)\/M input/,
    value: 5,
  },
  {
    ...gpt4o,
    id: "prix-hist-08-output",
    metric: "pricing.output_usd",
    extractor: /\/M input and \$(\d+)\/M output tokens/,
    value: 15,
  },
  {
    dataset,
    id: "prix-hist-31-output",
    metric: "pricing.output_usd",
    key: "prix-hist-31",
    figureIds: ["prix-hist-31"],
    publishedModel: "Gemini 2.0 Flash",
    publishedPriceUrl: "https://developers.googleblog.com/start-building-with-the-gemini-2-0-flash-family/",
    sourceUrl: "https://arquivo.pt/wayback/20250918001842id_/https://ai.google.dev/gemini-api/docs/pricing",
    archive: {
      digest: "184287101a1a19339179f68b89f495f46cc5425fa3f1f7c8c602174bccf50cf2",
      capturedAt: "2025-09-18T00:18:42Z",
    },
    fixturePath: "prix-history/prix-hist-31.html",
    sha256: "5750901fc192deb69a137adf605c2b85c7c447d5720dcfb880bf8906d6b6799c",
    extractor: /id="gemini-2\.0-flash"[^]*?>Standard<\/h3>[^]*?Paid Tier, per 1M tokens in USD[^]*?<td>Output price<\/td>\s*<td>Free of charge<\/td>\s*<td>\$(\d+\.\d{2})<\/td>/,
    value: 0.4,
  },
  {
    dataset,
    id: "prix-hist-44-output",
    metric: "pricing.output_usd",
    key: "prix-hist-44",
    figureIds: ["prix-hist-44"],
    publishedModel: "DeepSeek-V2",
    publishedPriceUrl: "https://api-docs.deepseek.com/news/news0802/",
    sourceUrl: "https://arquivo.pt/wayback/20240828184728id_/https://deepseek.com/",
    archive: {
      digest: "a48fef80c098186b8ad571bfa5f1ec06ae25a9ba456bcd2f1a7d1c92cc30fb72",
      capturedAt: "2024-08-28T18:47:28Z",
    },
    fixturePath: "prix-history/prix-hist-44.html",
    sha256: "b8aff0ee00ab807f8ebc1cc7f139f20a205654debd62bb344706533efb74000c",
    extractor: /Per <span class="text-branding">Million<\/span> Output Tokens<\/div><div class="[^"]+"><span class="text-7xl mr-2">(\d+\.\d{2})<\/span><span class="text-7xl mr-4">\$<\/span>/,
    value: 0.28,
  },
];
