import { expect, test } from "bun:test";
import type { Stat } from "../../src/lib/data-hub";
import { pick } from "../../src/lib/data-prose";
import { batchBytes, hash, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { figurePrices, verifyCitationRules } from "./citations";
import { openWeightRules } from "./citation-rules/modeles-open-weight";
import { archive, scan } from "./connector";
import { apiPrices } from "./market";
import { connectors } from "./models";

const locales = ["fr", "en"] as const;
const dataset = "modeles-open-weight";
const numbers = (text: string) => [...text.matchAll(/\d+(?:[.,]\d+)?/g)]
  .map(([value]) => Number(value.replace(",", ".")));
const rows = Object.fromEntries(await Promise.all(locales.map(async locale => {
  const file = await Bun.file(`content/data/${dataset}/${locale}.json`).json();
  return [locale, file.chapters.flatMap((chapter: { stats: Stat[] }) => chapter.stats)];
}))) as Record<typeof locales[number], Stat[]>;
const row = (locale: typeof locales[number], id: string) => rows[locale].find(item => item.id === id)!;
const rule = (key: string) => openWeightRules.find(item => item.key === key)!;
const value = (key: string) => rule(key).value;
function numeric(value: unknown) {
  if (typeof value !== "number") throw Error("Expected numeric replay value");
  return value;
}
const amount = (key: string) => numeric(value(key));
const first: Publication = JSON.parse(batchBytes(readRevisions(observationsDir)[0], observationsDir));
const existing = (metric: string) => scan(connectors.find(item => item.metric === "models." + metric)!, rows, first.proofs);
const ids = (first: number, last: number) => Array.from({ length: last - first + 1 },
  (_, index) => "ow-" + String(first + index).padStart(2, "0"));

test("the existing parameter pairs replay both bilingual figures", () => {
  const totals = existing("total_parameters");
  const actives = existing("active_parameters");
  expect(totals.facts.map(fact => fact.key)).toEqual(ids(1, 10));
  expect(actives.facts.map(fact => fact.key)).toEqual(ids(1, 10));
  for (const id of ids(1, 10)) {
    const total = numeric(totals.facts.find(fact => fact.key === id)?.value);
    const active = numeric(actives.facts.find(fact => fact.key === id)?.value);
    for (const locale of locales) {
      const item = row(locale, id);
      expect([item.valueInput, item.valueOutput]).toEqual([total, active]);
      const counts = [...item.figure.matchAll(/([\d.,]+)([BT])/g)]
        .map(([, number, scale]) => Number(number.replace(",", ".")) * (scale === "T" ? 1000 : 1));
      expect(counts).toEqual([total, active]);
    }
  }
});

test("all index scores and displayed task costs replay, with a separate hold for each speed", () => {
  const { facts, holds } = existing("open_index");
  const speeds = [37, 224, 224, 108, 322, 105, 97];
  expect(facts.map(fact => fact.key)).toEqual(ids(20, 26));
  expect(holds.map(hold => hold.key)).toEqual(ids(20, 26).map(id => id + ".speed"));
  for (const [index, { key, value: score }] of facts.entries()) {
    const evidence = rule(key + ".task-cost");
    const { body } = archive(evidence.sourceUrl, evidence.archive);
    const speed = [...body.matchAll(/>Output speed<\/span> (\d+) tok\/s</g)].map(match => Number(match[1]));
    expect(speed).toEqual([speeds[index]]);
    for (const locale of locales) {
      const item = row(locale, key);
      expect(numbers(item.figure)).toEqual([numeric(score)]);
      expect(item.valueInput).toBe(numeric(score));
      expect(numbers(item.label.match(/\([\d.]+ tok\/s\)/)![0])).toEqual([numeric(item.valueOutput)]);
      expect(item.valueOutput).not.toBe(speeds[index]);
      // Date placeholders contain row IDs, but none contain currency.
      expect(figurePrices(item.note, locale).some(price =>
        price.symbol === "$" && price.value === evidence.value)).toBeTrue();
    }
  }
});

test("the citation proofs identify both locales and any separately archived primary sources", () => {
  const supplementalSources: Record<string, string> = {
    "ow-12.v4-pro-license": "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/raw/main/README.md",
    "ow-12.r1-license": "https://huggingface.co/deepseek-ai/DeepSeek-R1/raw/main/README.md",
    "ow-16.large-4-license": "https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/raw/main/LICENSE",
    "ow-19.license": "https://dev.meta.ai/llama/llama4/license",
    "ow-19.million-mau": "https://dev.meta.ai/llama/llama4/license",
  };
  expect(verifyCitationRules(openWeightRules)).toBe(openWeightRules.length);
  for (const locale of locales) {
    expect(rows[locale].map(item => item.id).sort()).toEqual(ids(1, 35));
    for (const evidence of openWeightRules) {
      const [id] = evidence.figureIds;
      const item = row(locale, id);
      const glm = evidence.key.startsWith("ow-31.glm-") ? row(locale, "ow-23") : undefined;
      expect(evidence.sourceUrl).toBe(supplementalSources[evidence.key] ?? glm?.url ?? item.url);
      expect(evidence.archive_url).toBe(supplementalSources[evidence.key] && id !== "ow-19"
        ? undefined : (glm ?? item).archive_url);
    }
  }
});

test.each(locales)("parameter, licence, threshold and GPU figures match the %s evidence", locale => {
  const item = (id: string) => row(locale, id);
  const inputActive = amount("ow-05.active-input");
  expect(item("ow-05").label).toContain(locale === "fr" ? `${inputActive}B actifs en entrée` : `${inputActive}B active input`);
  const parameters = [amount("ow-11.dense"), amount("ow-11.moe"), amount("ow-11.active")];
  expect(pick(item("ow-11").figure, locale === "fr"
    ? "#B denses / #B MoE (#B actifs)" : "#B dense / #B MoE (#B active)", locale)).toEqual(parameters);
  expect(item("ow-11").valueInput).toBe(parameters[0]);
  expect(item("ow-11").valueOutput).toBe(parameters[2]);
  expect(item("ow-35").valueInput).toBe(amount("ow-35.total"));
  expect(item("ow-35").figure).toBe(
    `${value("ow-35.total")}B ${locale === "fr" ? "paramètres" : "parameters"} (${value("ow-35.license")})`,
  );

  for (const model of ["flash", "v4-pro", "r1"]) {
    expect(value(`ow-12.${model}-license`)).toBe("MIT License");
  }
  expect(item("ow-12").figure).toBe(locale === "fr" ? "Licence MIT" : value("ow-12.flash-license") as string);
  expect(item("ow-13").figure.toLowerCase().replace(" ", "-")).toBe(value("ow-13.license") as string);
  for (const id of ["ow-14", "ow-15"]) expect(item(id).figure).toBe(value(id + ".license") as string);
  const mistral = item("ow-16");
  expect(mistral.model.split(" / ")).toEqual(["Mistral 5 (Flash, Nano)", "Mistral Large 4"]);
  expect(mistral.figure.split(" / ")).toEqual([
    `${value("ow-16.flash-nano-license")} (${locale === "fr" ? "MIT modifiée" : value("ow-16.modified-mit")})`,
    String(value("ow-16.large-4-license")),
  ]);
  const large = rule("ow-16.large-4-license");
  expect(mistral.checkedAt).toBe(large.archive.capturedAt.slice(0, 10));
  expect(mistral.note).toContain(large.sourceUrl);
  expect(mistral.citationText).toContain(large.sourceUrl);
  expect(mistral.citationMarkdown).toContain(large.sourceUrl);
  const maas = amount("ow-17.maas-billion-usd");
  expect(item("ow-17").figure).toBe(`${value("ow-17.license")} (${locale === "fr"
    ? `seuil MaaS ${maas} Md $` : `$${maas}B MaaS threshold`})`);
  expect(item("ow-17").valueInput).toBe(maas * 1000);
  expect(pick(item("ow-17").label, locale === "fr"
    ? "dépassant # milliard $ sur 12 mois" : "exceeding $#B aggregate revenue over 12 months", locale)).toEqual([maas]);
  const kimiUsers = amount("ow-18.million-mau");
  const kimiRevenue = amount("ow-18.million-usd");
  expect(item("ow-18").figure).toBe(`${value("ow-18.license")} (${kimiUsers}M MAU / ${
    locale === "fr" ? `${kimiRevenue}M $` : `$${kimiRevenue}M`
  })`);
  expect([item("ow-18").valueInput, item("ow-18").valueOutput]).toEqual([kimiUsers, kimiRevenue]);
  expect(pick(item("ow-18").label, locale === "fr"
    ? "au-delà de #M MAU ou #M $ mensuels" : "above #M MAU or $#M monthly revenue", locale)).toEqual([kimiUsers, kimiRevenue]);
  const kimiMaas = amount("ow-18.maas-million-usd");
  expect(item("ow-18").label).toContain(locale === "fr" ? `seuil de ${kimiMaas}M $ pour les offres MaaS` : `$${kimiMaas}M threshold for MaaS`);
  const llamaUsers = amount("ow-19.million-mau");
  expect(item("ow-19").figure).toBe(`${value("ow-19.license")} (${llamaUsers}M MAU)`);
  expect(item("ow-19").valueInput).toBe(llamaUsers);
  expect(pick(item("ow-19").label, locale === "fr"
    ? "au-delà de # millions d'utilisateurs" : "above # million monthly active users", locale)).toEqual([llamaUsers]);

  for (const [id, hardware] of [["ow-32", "Hopper"], ["ow-34", "H100"]]) {
    expect(value(id + ".gpu")).toBe(`single NVIDIA ${hardware} GPU`);
    expect(item(id).figure).toBe(locale === "fr" ? `1 GPU NVIDIA ${hardware}` : `1 NVIDIA ${hardware} GPU`);
    expect(item(id).valueInput).toBe(1);
  }
  const memory = [amount("ow-33.120b"), amount("ow-33.20b")];
  const unit = locale === "fr" ? "Go" : "GB";
  expect(item("ow-33").figure).toBe(`${memory[0]} ${unit} (120b) / ${memory[1]} ${unit} (20b)`);
  expect([item("ow-33").valueInput, item("ow-33").valueOutput]).toEqual(memory);
});

test.each(locales)("every API price, including the extra tariff pair, matches the %s figure", locale => {
  const fields = {
    "ow-27": ["input", "output"],
    "ow-28": ["input", "output"],
    "ow-29": ["off-peak-input", "off-peak-output", "peak-input", "peak-output"],
    "ow-30": ["input", "output"],
    "ow-31": ["kimi-input", "kimi-output", "glm-input", "glm-output"],
  };
  for (const [id, keys] of Object.entries(fields)) {
    const item = row(locale, id);
    const values = keys.map(key => amount(`${id}.${key}`));
    expect(figurePrices(item.figure, locale)).toEqual(values.map(value => ({ value, symbol: "$" })));
    expect(item.unit).toBe(locale === "fr" ? "$ / 1M tokens (entrée / sortie)" : "$ / 1M tokens (input / output)");
    if (id === "ow-27" || id === "ow-28" || id === "ow-30") {
      expect(item.figure.endsWith(locale === "fr" ? " par 1M tokens" : " per 1M tokens")).toBeTrue();
    }
    expect([item.valueInput, item.valueOutput]).toEqual(values.slice(0, 2));
    if (id === "ow-29") {
      const bounds = locale === "fr" ? ["(creuses)", "(pleines)"] : ["(off-peak)", "(peak)"];
      expect([...(item.figure.match(/\([^)]+\)/g) ?? [])]).toEqual(bounds);
    }
    if (id === "ow-31") expect([...(item.figure.match(/\([^)]+\)/g) ?? [])]).toEqual(["(Kimi)", "(GLM)"]);
  }
  for (const [id, key] of [["ow-28", "cached-input"], ["ow-29", "cached-off-peak"], ["ow-30", "cached-input"]]) {
    expect(figurePrices(row(locale, id).label, locale)).toContainEqual({
      value: amount(`${id}.${key}`),
      symbol: "$",
    });
  }
  expect(value("ow-29.off-peak-discount")).toBe("half");
  expect(row(locale, "ow-29").label).toContain(locale === "fr" ? "remise de 50 %" : "50% off-peak discount");
  const version = rule("ow-29.off-peak-input");
  const rates = apiPrices(version.sourceUrl.replace(/\/$/, ""), archive(version.sourceUrl, version.archive).body);
  expect(rates.get("DeepSeek V4.1 Flash")).toEqual([
    amount("ow-29.off-peak-input"), amount("ow-29.off-peak-output"),
  ]);
  expect(value("ow-31.kimi-provider")).toBe("Kimi");
  expect(value("ow-31.glm-provider")).toBe("Z.ai");
});

test("replay rejects an incorrect secondary value, ambiguous extractor, detached extract or wrong pin", () => {
  const peak = rule("ow-29.peak-input");
  expect(() => verifyCitationRules([{ ...peak, value: value("ow-29.off-peak-input") }])).toThrow("extracted value mismatch");
  expect(() => verifyCitationRules([{ ...peak, extractor: /<td>\$([\d.]+)<\/td>/ }])).toThrow("extracted value mismatch");
  const gemma = rule("ow-11.moe");
  const qwen = rule("ow-13.license");
  expect(() => verifyCitationRules([{ ...gemma, sha256: qwen.sha256, fixturePath: qwen.fixturePath }]))
    .toThrow("extract absent from archive");
  expect(() => verifyCitationRules([{ ...gemma, sha256: hash("modified fixture") }])).toThrow("fixture checksum");
  expect(() => verifyCitationRules([{ ...gemma, archive: qwen.archive }])).toThrow("INVALID_CAPTURE");
});
