import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Stat } from "../../src/lib/data-hub";
import { hash, revisionPattern } from "../../src/lib/enterprise-series-store";
import { isMoney, keyPattern, validValue, type Fact, type Measure, type Proof } from "../../src/lib/observations";
export type { Duo, Fact } from "../../src/lib/observations";

export type Rows = Record<"fr" | "en", Stat[]>;
export type Context = {
  rows: Rows;
  read: (url: string, market?: "FR") => string;
  hold: (key: string, reason: string) => void;
};
export type Connector = Measure & { extract: (ctx: Context) => Fact[] };

// Only freeze inputs used to identify a row or check a value. A later edit to an
// article, translation or citation must not change the replay of an old observation.
const fields = [
  "id",
  "kind",
  "model",
  "url",
  "label",
  "valueInput",
  "valueOutput",
  "unit",
  "year",
  "forecast",
  "priceUrl",
  "intelligenceUrl",
  "intelligenceIndex",
  "intelligenceConfig",
  "intelligenceIndexName",
  "blendedFormula",
  "blendedPrice",
];
const codingFigures = new Set(["coding-04", "coding-05", "coding-15", "coding-40", "coding-41"]);

export function editorial(dataset: string): Rows {
  if (!keyPattern.test(dataset)) throw Error("Invalid dataset");
  function rows(locale: string) {
    const file = JSON.parse(readFileSync(join("content/data", dataset, locale + ".json"), "utf8"));
    return file.chapters.flatMap((c: { stats: Record<string, unknown>[] }) =>
      c.stats.map((row) => ({
        ...Object.fromEntries(fields.filter((k) => Object.hasOwn(row, k)).map((k) => [k, row[k]])),
        // Freeze tax markers, secondary prices and discounts absent from numeric columns.
        ...((dataset === "prix-modeles-ia" && row.kind === "discount") ||
          (dataset === "coding-agents" && codingFigures.has(String(row.id))) ? { figure: row.figure } : {}),
      })),
    );
  }
  return { fr: rows("fr"), en: rows("en") };
}

type Capture = {
  capture_ip_country?: string;
  displayed_currency?: string;
  original_url: string;
  final_url: string;
  http_status: number;
  content_sha256: string;
  captured_at: string;
  file: string;
};
const bpifranceAdoptionRelease = "https://presse.bpifrance.fr/bpifrance-dresse-le-bilan-sur-le-deploiement-de-ses-dispositifs-visant-a-developper-lecosysteme-ia-et-soutenir-lappropriation-de-lintelligence-artificielle-par-les-entreprises-francaises";
const trimSlash = (s: string) => s.replace(/\/$/, "");
export function archive(url: string, pinned?: Proof) {
  const dir = join("data-archive/sources", hash(url));
  const meta: Capture & { history: Capture[] } = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const c = pinned
    ? [meta, ...meta.history].find(
        (item) => item.content_sha256 === pinned.digest && item.captured_at === pinned.capturedAt,
      )
    : meta;
  if (
    !c ||
    !url.startsWith("https://") ||
    c.original_url !== url ||
    c.http_status !== 200 ||
    !revisionPattern.test(c.content_sha256) ||
    !Number.isFinite(Date.parse(c.captured_at)) ||
    !/^\d{4}-\d\d-\d\d(?:-\d{3,})?\.(html|txt)\.gz$/.test(c.file)
  )
    throw Error("INVALID_CAPTURE");
  if (c.file.endsWith(".txt.gz")) throw Error("STRUCTURED_CAPTURE_REQUIRED");
  const target = c.final_url;
  const replay = target.match(/^https:\/\/web\.archive\.org\/web\/\d{14}\/(https:\/\/.+)$/)?.[1];
  if (
    trimSlash(replay ?? target) !== trimSlash(url) &&
    !(url === "https://docs.x.ai/x-subscription/pricing" &&
      target === "https://docs.grok.com/x-subscription/pricing") &&
    !(
      url === "https://platform.moonshot.ai/docs/pricing/chat" &&
      target === "https://platform.kimi.ai/docs/pricing/chat"
    ) &&
    // Only the pinned Grok 4.6 announcement may follow this cross-domain move.
    !(
      url === "https://x.ai/news/grok-4-6" &&
      target === "https://spacexsi.com/news/grok-4-6" &&
      pinned?.digest === "d228eb516810594ca9d30161fe3f3b3b40905b876b9ba7538382982d42681ef2"
    ) &&
    !(
      url === bpifranceAdoptionRelease &&
      target === bpifranceAdoptionRelease + "/?lang=fra" &&
      pinned?.digest === "79993546b08f7c2489b893f835a1a053987723f57e311ff770a0ad7babf237e4" &&
      pinned.capturedAt === "2027-01-01T12:47:30.447505Z"
    ) &&
    !(
      url === "https://www.deloitte.com/global/en/issues/generative-ai/ai-roi-the-paradox-of-rising-investment-and-elusive-returns.html" &&
      target === "https://www.deloitte.com/global/en/what-we-do/capabilities/ai/research/ai-roi-the-paradox-of-rising-investment-and-elusive-returns.html" &&
      pinned?.digest === "5575f57593f839aad3ad2acecab4033d08e02eaf063e2137bc56b4ba237e9161" &&
      pinned.capturedAt === "2027-01-01T12:47:30.918986Z"
    )
  )
    throw Error("UNEXPECTED_REDIRECT");
  const bytes = gunzipSync(readFileSync(join(dir, c.file)), { maxOutputLength: 32 * 1024 * 1024 });
  if (hash(bytes) !== c.content_sha256) throw Error("ARCHIVE_CHECKSUM");
  const proof: Proof = {
    digest: c.content_sha256,
    capturedAt: c.captured_at,
    ...(replay ? { replay: target } : {}),
  };
  return { body: bytes.toString("utf8"), proof, frenchEuro: c.capture_ip_country === "FR" && c.displayed_currency === "EUR" };
}

// An extractor can explicitly set the optional tax to undefined. Match the
// omitted field in the JSON receipt when comparing subsequent extractions.
export function normalizeFact(fact: Fact): Fact {
  const { value } = fact;
  if (!isMoney(value) || !value.en || value.en.tax !== undefined || !Object.hasOwn(value.en, "tax"))
    return fact;
  const en = { ...value.en };
  delete en.tax;
  return { ...fact, value: { ...value, en } };
}

export function scan(
  connector: Connector,
  rows = editorial(connector.dataset),
  pinned?: Record<string, Proof>,
) {
  const holds: { key: string; reason: string }[] = [];
  const proofs: Record<string, Proof> = {};
  const cache = new Map<string, ReturnType<typeof archive>>();
  function read(url: string, market?: "FR") {
    if (pinned && !Object.hasOwn(pinned, url)) throw Error("NO_CAPTURE");
    if (!cache.has(url)) {
      cache.set(url, archive(url, pinned?.[url]));
    }
    const reading = cache.get(url)!;
    if (market === "FR" && !reading.frenchEuro) throw Error("EXPECTED_FR_EUR_CAPTURE");
    proofs[url] = reading.proof;
    return reading.body;
  }
  const facts = connector.extract({ rows, read, hold: (key, reason) => holds.push({ key, reason }) });
  const seen = new Set<string>();
  const paired = new Set(rows.en.map((r) => r.id));
  const ids = new Set(rows.fr.filter((r) => paired.has(r.id)).map((r) => r.id));
  for (const { key, name, value, year, sources, related } of facts) {
    if (
      !keyPattern.test(key) ||
      seen.has(key) ||
      name.length !== 2 ||
      name.some((n) => !n.trim()) ||
      !validValue(connector, value) ||
      (year !== undefined && !Number.isInteger(year)) ||
      !sources.length ||
      sources.some((url) => !Object.hasOwn(proofs, url)) ||
      related?.some((id) => !ids.has(id)) ||
      holds.some((h) => h.key === key)
    )
      throw Error("Invalid observation " + connector.metric + "/" + key);
    seen.add(key);
  }
  return { facts: facts.map(normalizeFact), proofs, holds };
}
