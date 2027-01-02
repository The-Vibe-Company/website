import type { CitationRule } from "../citations";

const dataset = "prix-modeles-ia";
const gemini = {
  sourceUrl: "https://aistudio.google.com/docs/pricing",
  publishedPriceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  archive: {
    digest: "d32484b7d377da65b9e0af5b4d0bdd81650368e39b040d4b42a3503df6567465",
    capturedAt: "2027-01-02T11:40:26.390000Z",
  },
};
const grok = {
  sourceUrl: "https://docs.grok.com/developers/models",
  publishedPriceUrl: "https://docs.x.ai/docs/models",
  archive: {
    digest: "25712998b3017bb34de8375dfe7e8cd86c426b638cbcbc202250e93f73ee3dfb",
    capturedAt: "2027-01-02T11:40:43.234000Z",
  },
};

const standardGemini = [
  ["prix-05", "carbon", "bff62de31f569d466c2517c224d7efde32bd553c76e7768a7a6665ab0539a404", 4, 20],
  ["prix-06", "neon", "e112548ece2c94b021d8151c1a56db991a7843263156190981adb59cf73dafb1", 3, 15],
  ["prix-13", "helium", "cbb14e02e67ff65ca065afde9ff6aaf0358791d14ec75b6c4660fb30b143eea0", 1.5, 7.5],
  ["prix-14", "hydrogen", "cbb14e02e67ff65ca065afde9ff6aaf0358791d14ec75b6c4660fb30b143eea0", 1.5, 7.5],
] as const;

const shortGrok = {
  ...grok, dataset, publishedModel: "Grok 4.7", key: "grok-4.7", figureIds: ["prix-07"],
  fixturePath: "grok-4.7.md",
  sha256: "630c4fcc5bbb315cc61abe42b954be0be4eac81b09e711002dfda6fd50e38480",
};

export const frenchCaptureRules: CitationRule[] = [
  ...standardGemini.flatMap(([id, model, sha256, input, output]) => {
    const key = model === "helium" ? "gemini-helium" : "gemini-4-" + model;
    const name = model[0].toUpperCase() + model.slice(1);
    const publishedModel = model === "helium" ? "Gemini Helium" : "Gemini 4 " + name;
    const archiveSection = `## Gemini ${name} {#${key}}`;
    const common = {
      ...gemini, dataset, key, figureIds: [id], fixturePath: `gemini-${model}.md`, sha256, archiveSection, publishedModel,
    };
    return [
      { ...common, id: id + "-input", metric: "pricing.input_usd", value: input,
        extractor: /Input price\s*<\/th>\s*<th>\s*(?:Not available|Free of charge)\s*<\/th>\s*<th>\s*\$(\d+\.\d{2})\s*<\/th>/ },
      { ...common, id: id + "-output", metric: "pricing.output_usd", value: output,
        extractor: /Output price \(including thinking tokens\)\s*<\/td>\s*<td>\s*(?:Not available|Free of charge)\s*<\/td>\s*<td>\s*\$(\d+\.\d{2})\s*<\/td>/ },
    ];
  }),
  { ...shortGrok, id: "prix-07-input", metric: "pricing.input_usd", value: 2,
    extractor: /\| grok-4\.7 \(< 200k prompt tokens\) \| 500k \| \$(\d+\.\d{2}) \|/ },
  { ...shortGrok, id: "prix-07-output", metric: "pricing.output_usd", value: 6,
    extractor: /\| grok-4\.7 \(< 200k prompt tokens\) \| 500k \| \$\d+\.\d{2} \| \$\d+\.\d{2} \| \$(\d+\.\d{2}) \|/ },
  {
    dataset, id: "prix-hist-31-input", metric: "pricing.input_usd",
    key: "prix-hist-31", publishedModel: "Gemini 2.0 Flash", figureIds: ["prix-hist-31"],
    sourceUrl: "https://developers.googleblog.com/start-building-with-the-gemini-2-0-flash-family/",
    publishedPriceUrl: "https://developers.googleblog.com/start-building-with-the-gemini-2-0-flash-family/",
    archive: {
      digest: "3a1671e89aafbd3cf70c6e6a1f04a0aa799b4dc7605b834603c2bad958124971",
      capturedAt: "2027-01-02T11:40:12.848000Z",
    },
    fixturePath: "gemini-2.0-flash-input.txt",
    sha256: "f11a759e01a273eb289159c47817c3aec56879773c40e1241450b63b9180aeab",
    extractor: /Gemini 2\.0 Flash of \$(\d+\.\d{2}) per 1 million input tokens/,
    value: 0.1,
  },
  {
    dataset, id: "prix-hist-44-input", metric: "pricing.input_usd",
    key: "prix-hist-44", publishedModel: "DeepSeek-V2", figureIds: ["prix-hist-44"],
    sourceUrl: "https://api-docs.deepseek.com/news/news0802/",
    publishedPriceUrl: "https://api-docs.deepseek.com/news/news0802/",
    archive: {
      digest: "84a4e801903179c08c8bfe490ec220c03f548ed06c001904b4f8c7beb6a6fd4c",
      capturedAt: "2027-01-02T11:40:13.066000Z",
    },
    fixturePath: "deepseek-v2-input.html",
    sha256: "2c04e049e42ca563f7a59a65a1a4db2151a4795175272abf1b51f90528949b04",
    extractor: /prompt_cache_miss_tokens: Number of tokens from the input that were not served from the cache \(\$(\d+\.\d{2}) per million tokens\)/,
    value: 0.14,
  },
];
