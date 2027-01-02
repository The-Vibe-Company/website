import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { hash } from "../../src/lib/enterprise-series-store";
import { pick } from "../../src/lib/data-prose";
import {
  asCoordinate,
  cellKey,
  comparisonYear,
  eurostat,
  sector,
  EU,
  type Coordinate,
  type Cell,
} from "../../src/lib/enterprise-series";

const urls = [eurostat + "?format=JSON&lang=EN", eurostat + "?format=JSON&lang=FR&unit=PC_ENT"];
const dimensions = ["freq", "sizeclas", "nace_r2_1", "ai_tech", "unit", "geo", "time"];
type Snapshot = {
  source: string;
  updated: string;
  extension: { id: string; lang: string; annotation: { type: string; title: string }[] };
  id: string[];
  size: number[];
  dimension: Record<string, { category: { index: Record<string, number> } }>;
  value: Record<string, number>;
  status?: Record<string, string>;
};
type Capture = {
  content_sha256: string;
  original_url: string;
  final_url: string;
  http_status: number;
  captured_at: string;
  file: string;
};

function load(url: string, digest?: string) {
  const folder = join("data-archive/sources", hash(url));
  const meta: Capture & { history: Capture[] } = JSON.parse(readFileSync(join(folder, "meta.json"), "utf8"));
  const item = !digest ? meta : [meta, ...meta.history].find((c) => c.content_sha256 === digest);
  if (
    !item ||
    item.original_url !== url ||
    item.final_url !== url ||
    item.http_status !== 200 ||
    !/^\d{4}-\d\d-\d\d(-\d+)?\.(html|txt)\.gz$/.test(item.file) ||
    !Number.isFinite(Date.parse(item.captured_at)) ||
    !item.captured_at.endsWith("Z")
  )
    throw Error("Missing or invalid primary source capture");
  const body = gunzipSync(readFileSync(join(folder, item.file)), { maxOutputLength: 5_000_000 });
  if (hash(body) !== item.content_sha256) throw Error("Source checksum mismatch");
  return { cube: JSON.parse(body.toString()) as Snapshot, item };
}

function layout(cube: Snapshot, lang: string) {
  if (
    cube.source !== "ESTAT" ||
    cube.extension.id !== "ISOC_E_AITS" ||
    cube.extension.lang !== lang ||
    !Number.isFinite(Date.parse(cube.updated)) ||
    JSON.stringify(cube.id) !== JSON.stringify(dimensions) ||
    cube.size.length !== dimensions.length ||
    !Object.keys(cube.value).length
  )
    throw Error("Unexpected Eurostat dataset or schema");
  const axes = dimensions.map((id, i) => {
    const entries = Object.entries(cube.dimension[id].category.index).sort((a, b) => a[1] - b[1]);
    if (entries.length !== cube.size[i] || entries.some(([, p], j) => j !== p))
      throw Error("Invalid dimension index");
    return entries.map(([code]) => code);
  });
  if (axes[0].join() !== "A" || axes[2].join() !== sector || !axes[4].includes("PC_ENT"))
    throw Error("Frequency, sector or denominator changed");
  return axes;
}

/** Decode the bulk response by position. Independently address the second table by dimension codes. */
export function compareTables(primary: Snapshot, control: Snapshot) {
  const axes = layout(primary, "EN");
  layout(control, "FR");
  if (primary.updated !== control.updated) throw Error("Different Eurostat editions");
  const cells = new Map<string, Cell>();
  const holds = new Map<string, string>();
  for (const pos of new Set([...Object.keys(primary.value), ...Object.keys(primary.status ?? {})])) {
    let n = Number(pos);
    if (!Number.isSafeInteger(n) || n < 0 || String(n) !== pos) throw Error("Invalid cell offset");
    const coords: string[] = [];
    for (let i = axes.length - 1; i >= 0; i--) {
      coords[i] = axes[i][n % axes[i].length];
      n = Math.floor(n / axes[i].length);
    }
    if (n) throw Error("Cell outside table");
    const [, size, , tech, unit, geo, year] = coords;
    if (unit !== "PC_ENT") continue;
    const key = [geo, year, tech, size].join(".");
    // Unknown categories require a separate schema change.
    asCoordinate(key);
    const index = dimensions.reduce(
      (offset, id, i) => offset * control.size[i] + control.dimension[id].category.index[coords[i]],
      0,
    );
    const value = primary.value[pos];
    const flag = primary.status?.[pos] ?? "";
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 100 ||
      !Number.isInteger(value * 10) ||
      (flag !== "" && flag !== "b")
    )
      holds.set(key, "QUALITY_OR_MISSING");
    else if (control.value[index] !== value || (control.status?.[index] ?? "") !== flag)
      holds.set(key, "SOURCE_MISMATCH");
    else cells.set(key, [value, flag]);
  }
  return { cells, holds };
}

export function evidence(source?: string, control?: string) {
  const a = load(urls[0], source),
    b = load(urls[1], control);
  const { cells, holds } = compareTables(a.cube, b.cube);
  return {
    proof: {
      source: a.item.content_sha256,
      control: b.item.content_sha256,
      updated: a.cube.updated,
      capturedAt: a.item.captured_at,
    },
    cells,
    holds,
  };
}

// A press release and a table can differ, even at the same publisher. These two
// cells conflict with the cited communiqué. Hold them until reconciled by evidence.
export function editorialChecks() {
  const held = new Map<string, string>([
    ["EU27_2020.2025.ANY.GE10", "CONFLICT_adopt-01"],
    ["EU27_2020.2026.TM.GE10", "CONFLICT_adopt-15"],
  ]);
  const values = new Map<string, number>();
  let referenceYear: number | undefined;
  // These are also displayed in the editorial story. Guard figures embedded
  // in notes in both languages until those rows have a structured producer.
  type Row = {
    id: string;
    source: string;
    year: string;
    valueInput: number;
    valueOutput?: number;
    note: string;
  };
  for (const locale of ["fr", "en"] as const) {
    const data: { chapters: { stats: Row[] }[] } = JSON.parse(
      readFileSync("content/data/adoption-ia-entreprise/" + locale + ".json", "utf8"),
    );
    const rows = new Map(data.chapters.flatMap((c) => c.stats).map((row) => [row.id, row]));
    const row = (id: string) => {
      const match = rows.get("adopt-" + id);
      if (!match || match.source !== "Eurostat" || !/^\d{4}$/.test(match.year))
        throw Error("Invalid editorial reference " + id);
      return match;
    };
    const year = comparisonYear(row("08").year, row("09").year, row("10").year);
    if (referenceYear !== undefined && referenceYear !== year) throw Error("Editorial locale year mismatch");
    referenceYear = year;
    const register = (
      id: string,
      geo: string,
      size: Coordinate["size"],
      value = row(id).valueInput,
      tech: Coordinate["tech"] = "ANY",
      year = Number(row(id).year),
    ) => {
      const key = cellKey({ geo, year, size, tech });
      if (!Number.isFinite(value) || (values.has(key) && values.get(key) !== value))
        throw Error("Editorial locale mismatch " + key);
      values.set(key, value);
    };
    const note = (id: string, fr: string, en: string) =>
      pick(row(id).note, locale === "fr" ? fr : en, locale);
    register("01", EU, "GE10");
    const [valueA, yearA, valueB, yearB] = note("01", "à # % en # et # % en #", "from #% in # and #% in #");
    register("01", EU, "GE10", valueA, "ANY", yearA);
    register("01", EU, "GE10", valueB, "ANY", yearB);
    register("02", "FR", "GE10");
    register("03", "DE", "GE10");
    register("04", "DK", "GE10");
    register("04", "NL", "GE10");
    const [fi, be] = note("04", "Finlande (# %) et de la Belgique (# %)", "Finland (#%) and Belgium (#%)");
    register("04", "FI", "GE10", fi);
    register("04", "BE", "GE10", be);
    register("05", "RO", "GE10");
    const [bg, pl] = note(
      "05",
      "Bulgarie (# %), la Pologne et la Hongrie (# % chacune)",
      "Bulgaria (#%), Poland and Hungary (both #%)",
    );
    register("05", "BG", "GE10", bg);
    register("05", "PL", "GE10", pl);
    register("05", "HU", "GE10", pl);
    register("08", EU, "GE250");
    const [mid, small] = note(
      "08",
      "Contre # % chez les entreprises de 50 à 249 salariés et # % chez",
      "Compared with #% among medium enterprises (50-249 employees) and #% among small",
    );
    register("08", EU, "50-249", mid);
    register("08", EU, "10-49", small);
    register("09", "FR", "GE250");
    register("09", "DE", "GE250", note("09", "Allemagne (# %)", "Germany (#%)")[0]);
    register("10", "FR", "10-49");
    register(
      "10",
      "FR",
      "50-249",
      note("10", "les 50-249 salariés atteignent # %", "50-249 employees reach #%")[0],
    );
    register("15", EU, "GE10", row("15").valueInput, "TM");
    register("16", EU, "GE10", row("16").valueInput, "PVSG");
    const output = row("16").valueOutput;
    if (output == null) throw Error("Missing editorial generation figure");
    register("16", EU, "GE10", output, "NLG");
    register(
      "16",
      EU,
      "GE10",
      note("16", "la reconnaissance vocale atteint # %", "speech recognition reached #%")[0],
      "ASR",
    );
  }
  return { held, values };
}
