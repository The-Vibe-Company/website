import {
  asCoordinate,
  contrast,
  EU,
  gap,
  license,
  metric,
  sector,
  selectionParams,
  seriesId,
  sizes,
  sourceLink,
  technologies,
  type Slice,
} from "@/lib/enterprise-series";
import { batchBytes, readRevisions, readSeries, sliceOf } from "@/lib/enterprise-series-store";
import { absoluteUrl, DATA_HUBS } from "@/lib/site";

function response(body: string, type: string, immutable: boolean) {
  return new Response(body, {
    headers: {
      "Content-Type": type + "; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex, follow",
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=60",
    },
  });
}

function exportRows(data: Slice, format: string, immutable: boolean) {
  const links = (["fr", "en"] as const).map((locale) => {
    const page = DATA_HUBS[locale].pages.find((p) => p.id === "adoption-ia-entreprise")!;
    return absoluteUrl(page.url) + "#" + seriesId + "?" + selectionParams(data);
  });
  const source = sourceLink(data);
  const gaps = {
    territory: gap(data.rows, data.geo),
    union: gap(data.rows, EU),
    difference: contrast(data.rows, data.geo),
    unit: "percentage points",
    formula: "GE250 - (10-49)",
  };
  if (format === "json") {
    return response(
      JSON.stringify({ ...data, metric, unit: "PC_ENT", sector, source, license, links, gaps }),
      "application/json",
      immutable,
    );
  }
  const csv = format === "csv";
  const rows = [
    [
      "geo",
      "year",
      "tech",
      "size",
      "value",
      "flag",
      "unit",
      "sector",
      "updated",
      "checked_at",
      "batch",
      "source",
      "license",
      "link_fr",
      "link_en",
    ],
    ...data.rows.map((r) => [
      r.geo,
      r.year,
      r.tech,
      r.size,
      r.value,
      r.flag,
      "PC_ENT",
      sector,
      r.updated,
      r.checkedAt,
      r.batch,
      source,
      license,
      ...links,
    ]),
  ];
  if (!csv)
    rows.splice(
      1,
      0,
      rows[0].map(() => "---"),
    );
  const text = rows.map((row) => row.join(csv ? "," : " | ")).join(csv ? "\r\n" : "\n");
  return response(text + (csv ? "\r\n" : "\n"), csv ? "text/csv" : "text/markdown", immutable);
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const error = (status: number) => new Response(null, { status, headers: { "X-Robots-Tag": "noindex" } });
  const receipt = params.get("receipt");
  if (receipt !== null) {
    if (params.size !== 1) return error(400);
    if (!readRevisions().includes(receipt)) return error(404);
    return response(batchBytes(receipt), "application/json", true);
  }
  const edition = params.get("edition") ?? undefined;
  const series = readSeries(edition);
  if (!series) return error(404);
  if (!params.size || (params.size === 1 && edition))
    return response(
      JSON.stringify({
        metric,
        edition: series.edition,
        count: series.rows.size,
        unit: "PC_ENT",
        sector,
        license,
        source: "Eurostat ISOC_E_AITS",
        dimensions: {
          geo: [...series.geos].filter((g) => g !== EU).sort(),
          year: series.years,
          tech: Object.keys(technologies),
          size: sizes,
        },
        benchmark: EU,
        formats: ["json", "csv", "md"],
      }),
      "application/json",
      !!edition,
    );
  for (const key of params.keys()) {
    if (!["geo", "year", "tech", "edition", "format"].includes(key) || params.getAll(key).length !== 1)
      return error(400);
  }
  const geo = params.get("geo");
  const format = params.get("format") ?? "json";
  const tech = params.get("tech") ?? "ANY";
  const year = params.get("year");
  if (!geo || geo === EU || !year || !["json", "csv", "md"].includes(format)) return error(400);
  let selection;
  try {
    const s = asCoordinate([geo, year, tech, "GE10"].join("."));
    selection = { geo, year: s.year, tech: s.tech };
  } catch {
    return error(400);
  }
  if (!series.geos.has(geo) || !series.years.includes(selection.year)) return error(404);
  // A valid but empty slice is useful: keep the filters, render unavailable
  // cells as missing and never turn a gap in coverage into zero.
  return exportRows(sliceOf(series, selection), format, !!edition);
}
