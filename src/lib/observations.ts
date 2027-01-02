export type Duo = [string, string];
export type LocalizedMoney = {
  fr: { value: number; currency: "EUR"; tax: "ttc" | "ht" };
  en: { value: number; currency: "USD"; tax?: "excl" | "incl" };
};
export type FactValue = number | string | Duo | LocalizedMoney;
export type Fact = {
  key: string;
  name: Duo;
  value: FactValue;
  year?: number;
  related?: string[];
  sources: string[];
};
export type Measure = {
  dataset: string;
  metric: string;
  label: Duo;
  unit: Duo;
  precision: number;
  description: Duo;
  valueType?: "number" | "text" | "localized_money";
  format?: "date";
};
export type Proof = { digest: string; capturedAt: string; replay?: string };
export type Publication = {
  v: 2;
  parent: string | null;
  proofs: Record<string, Proof>;
  context: Record<string, unknown>;
  changes: (Measure & { facts: Fact[] })[];
};
export type Query = {
  dataset: string;
  metric: string;
  edition: string;
  page?: number;
  q?: string;
  key?: string;
};
export type Language = "fr" | "en";
export type Option = Pick<Measure, "dataset" | "metric"> & { title: string; label: string; count: number };
export type View = Query & {
  valueType?: Measure["valueType"];
  label: string;
  unit: string;
  description: string;
  total: number;
  pages: number;
  page: number;
  rows: {
    key: string;
    name: string;
    year?: number;
    value: number | string;
    currency?: "EUR" | "USD";
    tax?: "ttc" | "ht" | "excl" | "incl";
    display: string;
    width?: number;
    batch: string;
    sources: (Proof & { url: string })[];
    related: string[];
  }[];
};
export const endpoint = "/api/data-series/observations";
export const keyPattern = /^[a-z0-9][a-z0-9._-]{0,95}$/;
export function queryOf({ dataset, metric, edition, q, page, key }: Query) {
  const params = new URLSearchParams({ dataset, metric, edition });
  if (key) params.set("key", key);
  else {
    if (q) params.set("q", q);
    if (page && page > 1) params.set("page", String(page));
  }
  return params.toString();
}
export const fragment = (query: Query) => "#observations?" + queryOf(query);
export function observationUrl(locale: Language, query: Query, format = "json") {
  return endpoint + "?" + queryOf(query) + "&locale=" + locale + "&format=" + format;
}

export function isMoney(value: FactValue): value is LocalizedMoney {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const nonblank = (value: unknown) => typeof value === "string" && value.trim().length > 0;

// Validate both extractor output and decoded receipts. Never materialize a
// default valueType in serialized measures, whose bytes identify the batch.
export function validValue({ valueType = "number", format }: Measure, value: FactValue) {
  if (valueType === "number") return Number.isFinite(value);
  if (format === "date") return false;
  if (valueType === "text")
    return nonblank(value) || (Array.isArray(value) && value.length === 2 && nonblank(value[0]) && nonblank(value[1]));
  if (valueType !== "localized_money" || !isMoney(value)) return false;
  const { fr, en } = value;
  return Object.keys(value).length === 2 &&
    fr?.currency === "EUR" && Number.isFinite(fr.value) && (fr.tax === "ttc" || fr.tax === "ht") &&
    Object.keys(fr).length === 3 &&
    en?.currency === "USD" && Number.isFinite(en.value) &&
    (en.tax === undefined || en.tax === "excl" || en.tax === "incl") &&
    Object.keys(en).every((key) => ["value", "currency", "tax"].includes(key));
}
