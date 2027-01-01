/** Shared by the publication tool, the server and the interactive chart. */
export const license = "https://creativecommons.org/licenses/by/4.0/";
export const metric = "enterprise.ai_use";
export const sizes = ["10-49", "50-249", "GE250", "GE10", "10-249"] as const;
export const technologies = {
  ANY: ["Au moins une technologie d’IA", "At least one AI technology"],
  TM: ["Analyse de textes", "Text mining"],
  ASR: ["Reconnaissance vocale", "Speech recognition"],
  NLG: ["Génération de langage", "Language generation"],
  PVSG: ["Génération d’images, vidéos ou sons", "Image, video or audio generation"],
  IR: ["Reconnaissance d’images", "Image recognition"],
  ML: ["Apprentissage automatique", "Machine learning"],
  RPA: ["Automatisation ou aide à la décision", "Automation or decision support"],
  AR: ["Robots et véhicules autonomes", "Autonomous robots and vehicles"],
  GE2: ["Au moins deux technologies d’IA", "At least two AI technologies"],
  GE3: ["Au moins trois technologies d’IA", "At least three AI technologies"],
};
export const EU = "EU27_2020";
export const api = "/api/data-series/enterprise-ai";
export const eurostat = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_e_aits";
export const seriesId = "enterprise-ai";
export const sector = "C10-T951_X_L";
export type Selection = { geo: string; year: number; tech: keyof typeof technologies };
export type Coordinate = Selection & { size: (typeof sizes)[number] };
export type Cell = [value: number, flag: "" | "b"];
export type Batch = {
  v: 1;
  parent: string | null;
  source: string;
  control: string;
  updated: string;
  capturedAt: string;
  cells: Record<string, Cell>;
};
export type Observation = Coordinate & {
  value: number;
  flag: Cell[1];
  batch: string;
  checkedAt: string;
  updated: string;
};
export type Slice = Selection & { edition: string; rows: Observation[] };

/** Plate D compares the same cohort in both countries and all three size classes. */
export function comparisonYear(...years: (string | null | undefined)[]) {
  if (years.length !== 3 || new Set(years).size !== 1 || !/^\d{4}$/.test(years[0] ?? ""))
    throw Error("Inconsistent adoption comparison years");
  return Number(years[0]);
}

export function cellKey({ geo, year, tech, size }: Coordinate) {
  return [geo, year, tech, size].join(".");
}

export function asCoordinate(key: string): Coordinate {
  const [geo, year, tech, size] = key.split(".");
  if (
    !/^(?:[A-Z]{2}|EU27_2020)$/.test(geo) ||
    !/^\d{4}$/.test(year) ||
    !Object.hasOwn(technologies, tech) ||
    !sizes.some((s) => s === size) ||
    key.split(".").length !== 4
  )
    throw Error("Invalid enterprise observation key");
  return { geo, year: Number(year), tech, size } as Coordinate;
}

export function sourceLink(s: Selection) {
  return (
    eurostat +
    "?unit=PC_ENT&ai_tech=" +
    s.tech +
    "&geo=" +
    s.geo +
    (s.geo === EU ? "" : "&geo=" + EU) +
    "&time=" +
    s.year
  );
}

export function selectionParams({ geo, year, tech, edition }: Slice) {
  return new URLSearchParams({ geo, year: String(year), tech, edition }).toString();
}

export function contrast(rows: Observation[], geo: string) {
  const local = gap(rows, geo),
    eu = gap(rows, EU);
  if (local == null || eu == null) return null;
  return (Math.round(local * 10) - Math.round(eu * 10)) / 10;
}

/** Percentage points at Eurostat's precision, without floating point tails. */
export function gap(rows: Observation[], geo: string) {
  const value = (size: string) => rows.find((r) => r.geo === geo && r.size === size)?.value;
  const small = value("10-49"),
    large = value("GE250");
  return small == null || large == null ? null : (Math.round(large * 10) - Math.round(small * 10)) / 10;
}
