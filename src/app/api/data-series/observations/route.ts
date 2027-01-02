import { license } from "@/lib/enterprise-series";
import { batchBytes, readRevisions, revisionPattern } from "@/lib/enterprise-series-store";
import { fragment, keyPattern, observationUrl, type View, type Language } from "@/lib/observations";
import { observationsDir, optionsFor, readObservations, selectView } from "@/lib/observation-store";
import { absoluteUrl, DATA_HUBS } from "@/lib/site";

function respond(body: string, type = "application/json", immutable = false) {
  return new Response(body, {
    headers: {
      "Content-Type": type + "; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Link",
      "X-Robots-Tag": "noindex, follow",
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=60",
    },
  });
}
const failure = (status = 400) =>
  Response.json(
    { error: status === 404 ? "Unknown observation or edition" : "Invalid selection" },
    { status, headers: { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } },
  );
function pageLink(locale: Language, view: View, key?: string) {
  const page = DATA_HUBS[locale].pages.find((p) => p.id === view.dataset)!;
  return absoluteUrl(page.url) + fragment({ ...view, key: key ?? view.key });
}

function render(view: View, locale: Language, format: string, immutable: boolean) {
  const link = pageLink(locale, view);
  const next =
    view.page < view.pages ? observationUrl(locale, { ...view, page: view.page + 1 }, format) : null;
  if (format === "json")
    return respond(
      JSON.stringify({
        ...view,
        locale,
        link,
        license,
        next,
        rows: view.rows.map((row) => ({ ...row, link: pageLink(locale, view, row.key) })),
      }),
      "application/json",
      immutable,
    );
  const csv = format === "csv";
  const money = view.valueType === "localized_money";
  const table = [
    [
      "dataset",
      "metric",
      "key",
      "name",
      "year",
      "value",
      ...(money ? ["currency", "tax"] : []),
      "unit",
      "description",
      "sources",
      "archive_urls",
      "captured_at",
      "sha256",
      "batch",
      "edition",
      "license",
      "link",
    ],
    ...view.rows.map((row) => [
      view.dataset,
      view.metric,
      row.key,
      row.name,
      row.year ?? "",
      row.value,
      ...(money ? [row.currency, row.tax ?? ""] : []),
      view.unit,
      view.description,
      row.sources.map((p) => p.url).join(" "),
      row.sources.map((p) => p.replay ?? "").join(" "),
      row.sources.map((p) => p.capturedAt).join(" "),
      row.sources.map((p) => p.digest).join(" "),
      row.batch,
      view.edition,
      license,
      pageLink(locale, view, row.key),
    ]),
  ];
  if (!csv)
    table.splice(
      1,
      0,
      table[0].map(() => "---"),
    );
  const text =
    table
      .map((line) =>
        line
          .map((v) => {
            const value = String(v);
            if (!csv) return value.replaceAll("|", "\\|").replace(/[\r\n]/g, " ");
            const safe = typeof v === "string" && /^\s*[=+@-]/.test(value) ? "'" + value : value;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(csv ? "," : " | "),
      )
      .join("\n") + "\n";
  const response = respond(text, csv ? "text/csv" : "text/markdown", immutable);
  if (next) response.headers.set("Link", "<" + absoluteUrl(next) + '>; rel="next"');
  return response;
}
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const keys = [...params.keys()];
  if (new Set(keys).size !== keys.length) return failure();
  const receipt = params.get("receipt");
  if (receipt !== null) {
    if (keys.length !== 1 || !revisionPattern.test(receipt)) return failure();
    if (!readRevisions(observationsDir).includes(receipt)) return failure(404);
    return respond(batchBytes(receipt, observationsDir), "application/json", true);
  }
  const {
    locale = "fr",
    edition,
    dataset,
    metric,
    key,
    q,
    page,
    format = "json",
  } = Object.fromEntries(params);
  if (
    keys.some((k) => !["locale", "edition", "dataset", "metric", "key", "q", "page", "format"].includes(k)) ||
    (locale !== "fr" && locale !== "en") ||
    !["csv", "json", "md"].includes(format) ||
    (edition !== undefined && !revisionPattern.test(edition)) ||
    [dataset, metric, key].some((s) => s !== undefined && !keyPattern.test(s)) ||
    (page !== undefined && !/^[1-9]\d{0,7}$/.test(page)) ||
    (q !== undefined && q.length > 96) ||
    (key && (params.has("page") || params.has("q")))
  )
    return failure();
  const collection = readObservations(edition);
  if (!collection) return failure(404);
  if (!metric) {
    if (format !== "json" || key || page || params.has("q")) return failure();
    const measures = optionsFor(collection.groups, locale)
      .filter((o) => !dataset || o.dataset === dataset)
      .map((o) => ({
        ...o,
        url: observationUrl(locale, { ...o, edition: collection.edition }),
      }));
    if (!measures.length) return failure(404);
    return respond(JSON.stringify({ locale, edition: collection.edition, license, measures }));
  }
  if (!dataset) return failure();
  const view = selectView(collection, locale, {
    dataset,
    metric,
    edition: collection.edition,
    key,
    q,
    page: Number(page ?? 1),
  });
  return view ? render(view, locale, format, !!edition) : failure(404);
}
