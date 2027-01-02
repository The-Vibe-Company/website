export type Duo = [string, string];
export type Fact = {
  key: string;
  name: Duo;
  value: number;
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
    value: number;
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
