import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { hash } from "../../src/lib/enterprise-series-store";
import { eurostat, technologies } from "../../src/lib/enterprise-series";
import type { Fact, Measure, Proof } from "../../src/lib/observations";
import { verifyCitationRules, type CitationRule } from "./citations";
import { scan } from "./connector";
import { evidence } from "./eurostat";
import { connectors } from "./studies";
import { extracts } from "./citation-rules/adoption-ia-entreprise/extracts";
import fr from "../../content/data/adoption-ia-entreprise/fr.json";
import en from "../../content/data/adoption-ia-entreprise/en.json";

const dataset = "adoption-ia-entreprise";
export const locales = ["fr", "en"] as const;
type Locale = typeof locales[number];
export const rows = {
  fr: fr.chapters.flatMap(chapter => chapter.stats),
  en: en.chapters.flatMap(chapter => chapter.stats),
};
type Row = { id: string; unit: string; url: string; figure: string; note: string; label: string; valueInput: number; valueOutput?: number | null; year: string };
const release = "https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2";
const releaseProof = {
  digest: "8474e0cc21ce3998970f8ffcfdb1b4935252f2b1f72121b6614e00703f6e6483",
  capturedAt: "2027-01-01T12:47:16.653725Z",
};
const browser = "https://ec.europa.eu/eurostat/databrowser/view/isoc_e_aits/default/table?lang=en";
const insee = "https://www.insee.fr/fr/statistiques/9025878";
const source = "b810a06c864778a21249cf210d272bfe42393ce919aca86f4a527ca768441ed9";
const control = "b592d51168884ad26061d87f324253cdcd6e6251cb205b15c91a562cb7f88aae";
const apiUrls = [eurostat + "?format=JSON&lang=EN", eurostat + "?format=JSON&lang=FR&unit=PC_ENT"];

const eurostatMeasure: Measure = {
  dataset, metric: "eurostat.ai_use", precision: 1, unit: ["%", "%"],
  label: ["Adoption de l’IA par les entreprises", "Enterprise AI adoption"],
  description: [
    "ISOC_E_AITS, fréquence annuelle, secteur C10-T951_X_L, pourcentage des entreprises par taille et technologie.",
    "ISOC_E_AITS, annual frequency, sector C10-T951_X_L, percentage of enterprises by size and technology.",
  ],
};

type Binding = { value: number; targets: string; sourceUrl: string };
const units: Record<string, [string, string]> = {
  "07": ["% du champ marchand", "% of market-sector total"],
  "17": ["% d'organisations", "% of organizations"],
  "18": ["% d'organisations", "% of organizations"],
  "19": ["multiplicateur annuel", "annual multiplier"],
  "21": ["% de non-utilisatrices", "% of non-adopters"],
  "22": ["% de non-utilisatrices", "% of non-adopters"],
  "26": ["% de gain mesuré", "% measured gain"],
  "27": ["minutes / jour actif", "minutes / active day"],
  "28": ["% de réduction de durée", "% time reduction"],
  "29": ["multiplicateur d'usage", "usage multiplier"],
  "30": ["% au-dessus de la moyenne", "% above average"],
  "31": ["% des tokens de sortie en entreprise", "% of enterprise output tokens"],
  "32": ["% des répondants (métiers plus exposés à l'IA)", "% of respondents (more AI-exposed jobs)"],
};

const temporalAnchors: Record<string, [RegExp, RegExp]> = {
  "adopt-01": [/20,0 % en 2025 et 13,5 % en 2024/, /20\.0% in 2025 and 13\.5% in 2024/],
  "adopt-07": [/En 2025, 18 %.*x3 depuis 2023/, /In 2025, 18%.*tripled since 2023/],
  "adopt-15": [/par rapport à 2025/, /compared with 2025/],
  "adopt-16": [/vs 2025/, /vs 2025/],
  "adopt-17": [/à un chiffre dans presque toutes/, /single digits across nearly all/],
  "adopt-18": [/la moitié.*un tiers/, /half.*one-third/],
  "adopt-19": [/plus d'un million.*sur un an/, /over 1 million.*year-over-year/],
  "adopt-31": [/Six mois plus tôt.*un an plus tôt.*15 décembre 2026/,
    /Six months earlier.*a year earlier.*December 15, 2026/],
  "adopt-32": [/environ 650.*en avril et en octobre 2026.*15 décembre 2026/,
    /about 650.*in both April and October 2026.*December 15, 2026/],
};

export function verifyEditorial(id: string, row: Row, locale: Locale, bindings: Binding[]) {
  const expectedUnit = (units[id.slice(-2)] ??
    ["% d'entreprises", ["adopt-11", "adopt-12", "adopt-20"].includes(id) ? "% of businesses" : "% of enterprises"]
  )[locales.indexOf(locale)];
  if (row.id !== id || row.unit !== expectedUnit) throw Error(id + ": editorial identity or unit");
  const tokens = (text: string, signed = false) => [...text.matchAll(/([+\-\u2212]?)(\d+(?:[, .\u00a0\u202f]\d{3}(?!\d)|[.,]\d+)?)/g)].map(([, sign, raw]) =>
    (signed && /^[-\u2212]$/.test(sign) ? -1 : 1) * Number(raw.replace(/[ \u00a0\u202f]/g, "").replace(locale === "fr" ? "," : /,/g, locale === "fr" ? "." : "")));
  // Positions count dates and size thresholds as well as figures. A slash selects FR/EN positions.
  const fields = { f: tokens(row.figure), n: tokens(row.note, id === "adopt-04" || id === "adopt-15"), l: tokens(row.label) };
  const covered = new Set<string>();
  for (const { targets, value, sourceUrl } of bindings) {
    if (row.url !== sourceUrl) throw Error(id + ": editorial source URL");
    for (const target of targets.split(" ")) {
      const [frTarget, enTarget = frTarget] = target.split("/");
      const ref = locale === "fr" ? frTarget : enTarget;
      if (ref === "-") continue;
      covered.add(ref);
      const field = (/^[fnl]/.test(ref) ? ref[0] : target[0]) as keyof typeof fields;
      const actual = ref === "i" ? row.valueInput : ref === "o" ? row.valueOutput :
        fields[field][Number(ref.replace(/^[fnl]/, ""))];
      if (actual !== value) throw Error(id + ": editorial value " + target);
    }
  }
  if (!covered.has("i") || (row.valueOutput != null && !covered.has("o")) ||
      fields.f.some((value, i) => !covered.has("f" + i) && !(id === "adopt-22" && i === 2 && value === 250))) throw Error(id + ": unbound figure");
  const time = temporalAnchors[id]?.[locales.indexOf(locale)];
  if (time && !time.test(row.note)) throw Error(id + ": editorial time or qualifier");
  if (id === "adopt-30" && locale === "en" && !row.figure.startsWith("nearly "))
    throw Error(id + ": missing approximate qualifier");
}

export const adoptionCitations = extracts.flatMap(([id, sourceUrl, archive, fixturePath, sha256, groups]) =>
  groups.map(([start, end, value, numeric, targets], i) => {
    const key = fixturePath.replace(".html", "") + "-" + (i + 1);
    const rule: CitationRule = {
      id: key, dataset, metric: "adoption.citation", key, figureIds: [id], sourceUrl, archive, fixturePath, sha256,
      extractor: new RegExp(`^[\\s\\S]{${start}}([\\s\\S]{${end - start}})`),
      value,
    };
    return { id, rule, binding: numeric == null ? undefined : { value: numeric, targets, sourceUrl } };
  }));

const releaseFacts = {
  "adopt-01-1.html": ["eu.ai-use.2025", 2025, "Utilisation de l’IA dans l’UE", "AI use in the EU"],
  "adopt-04-1.html": ["nl.ai-use-change.2026", 2026, "Hausse aux Pays-Bas depuis 2025", "Increase in the Netherlands since 2025"],
  "adopt-15-1.html": ["eu.written-language.2026", 2026, "Analyse du langage écrit dans l’UE", "Written-language analysis in the EU"],
  "adopt-15-2.html": ["eu.written-language-change.2026", 2026, "Hausse de l’analyse du langage écrit depuis 2025", "Increase in written-language analysis since 2025"],
} as const;

function stagePressRelease(citations: typeof adoptionCitations) {
  const facts = Object.entries(releaseFacts).map(([fixture, [key, year, fr, en]]): Fact => {
    const matches = citations.filter(({ rule }) => rule.fixturePath === fixture);
    if (matches.length !== 1) throw Error(fixture + ": expected one press release citation");
    const [{ id, rule, binding }] = matches;
    const value = Number(rule.value);
    if (rule.sourceUrl !== release ||
        rule.archive.digest !== releaseProof.digest || rule.archive.capturedAt !== releaseProof.capturedAt ||
        !Number.isFinite(value) || value !== binding?.value)
      throw Error(fixture + ": invalid press release observation");
    return { key, year, name: [fr, en], value, sources: [release], related: [id] };
  });
  const measure: Measure = {
    dataset, metric: "eurostat.press_release_share", precision: 1, unit: ["%", "%"],
    label: ["Parts publiées par Eurostat", "Shares reported by Eurostat"],
    description: ["Communiqué Eurostat du 15 décembre 2026.", "Eurostat news release of 15 December 2026."],
  };
  const change: Measure = {
    ...measure, metric: "eurostat.press_release_change", unit: ["points de pourcentage", "percentage points"],
    label: ["Hausses annuelles publiées par Eurostat", "Annual increases reported by Eurostat"],
  };
  return {
    proofs: { [release]: releaseProof },
    changes: [
      { ...measure, facts: facts.filter(fact => !fact.key.includes("-change.")) },
      { ...change, facts: facts.filter(fact => fact.key.includes("-change.")) },
    ],
  };
}

// Coordinates only. Values and quality flags always come from the two pinned JSON-stat tables.
const eu = "EU27_2020";
const euroRows = {
  "01": [[eu, 2026, "ANY", "GE10", "i f0"], [eu, 2024, "ANY", "GE10", "n2"], [eu, 2025, "ANY", "GE10", "-"]],
  "02": [["FR", 2026, "ANY", "GE10", "i f0"], [eu, 2026, "ANY", "GE10", "n3/2"]],
  "03": [["DE", 2026, "ANY", "GE10", "i f0"]],
  "04": [["DK", 2026, "ANY", "GE10", "i f0"], ["NL", 2026, "ANY", "GE10", "i f0"],
    ["FI", 2026, "ANY", "GE10", "n0"], ["BE", 2026, "ANY", "GE10", "n1"], ["NL", 2025, "ANY", "GE10", "-"]],
  "05": [["RO", 2026, "ANY", "GE10", "i f0"], ["BG", 2026, "ANY", "GE10", "n0"],
    ["PL", 2026, "ANY", "GE10", "n1"], ["HU", 2026, "ANY", "GE10", "n1"]],
  "08": [[eu, 2026, "ANY", "GE250", "i f0"], [eu, 2026, "ANY", "50-249", "n0"], [eu, 2026, "ANY", "10-49", "n3"]],
  "09": [["FR", 2026, "ANY", "GE250", "i f0"], [eu, 2026, "ANY", "GE250", "n1"], ["DE", 2026, "ANY", "GE250", "n2"]],
  "10": [["FR", 2026, "ANY", "10-49", "i f0"], ["FR", 2026, "ANY", "GE250", "n1"], ["FR", 2026, "ANY", "50-249", "n4"]],
  "15": [[eu, 2026, "TM", "GE10", "-"], [eu, 2025, "TM", "GE10", "-"]],
  "16": [[eu, 2026, "PVSG", "GE10", "i f0 l0"], [eu, 2026, "NLG", "GE10", "o f1 l1"],
    [eu, 2026, "ASR", "GE10", "n2"], [eu, 2025, "PVSG", "GE10", "-"]],
} as const;

const inseeRows = {
  "13": [["information", "i f0"], ["professional", "n0"], ["real-estate", "n1"]],
  "14": [["transport", "i f0 l1"], ["construction", "o f1 l2"], ["hospitality", "n0"], ["trade", "n1"], ["manufacturing", "n2"]],
  "21": [["utility.total", "i f0"], ["utility.10-49", "n0"], ["utility.50-249", "n3"], ["utility.250-plus", "n6"]],
  "22": [["expertise.total", "i f0"], ["expertise.250-plus", "o f1 l1"]],
  "23": [["privacy.total", "o f1"], ["privacy.250-plus", "n0"]],
  "24": [["legal.total", "o f1"], ["legal.250-plus", "n0"], ["equipment.total", "n2"]],
  "25": [["data.total", "o f1 l1"], ["data.250-plus", "n1"]],
} as const;

const redirects = new Map([
  ["adopt-12", (url: string) => url + "/?lang=fra"],
  ["adopt-18", (url: string) => url.replace("/issues/generative-ai/", "/what-we-do/capabilities/ai/research/")],
]);

// Preserve the shared verifier's redirect hold. Check the archived evidence of the
// held rules separately because the shared verifier rejects before opening the body.
function verifyRedirectEvidence(rule: CitationRule, finalUrl: string) {
  const folder = join("data-archive/sources", hash(rule.sourceUrl));
  const meta = JSON.parse(readFileSync(join(folder, "meta.json"), "utf8"));
  const capture = [meta, ...meta.history].find(item =>
    item.content_sha256 === rule.archive.digest && item.captured_at === rule.archive.capturedAt);
  if (!capture || capture.http_status !== 200 || capture.original_url !== rule.sourceUrl ||
      capture.final_url !== finalUrl || !/^\d{4}-\d\d-\d\d(?:-\d{3,})?\.html\.gz$/.test(capture.file))
    throw Error(rule.id + ": redirect evidence metadata");
  const body = gunzipSync(readFileSync(join(folder, capture.file)), { maxOutputLength: 32 * 1024 * 1024 });
  const extract = readFileSync(join(import.meta.dir, "citation-rules", rule.fixturePath));
  if (hash(body) !== rule.archive.digest || hash(extract) !== rule.sha256 || !body.includes(extract) ||
      rule.extractor.exec(extract.toString("utf8"))?.[1] !== String(rule.value))
    throw Error(rule.id + ": redirect evidence checksum or extract");
}
const blocked: Record<string, [string, string]> = {
  "adopt-12": ["Le communiqué archivé confirme les valeurs mais redirige vers la variante ?lang=fra.", "Capture 200 à l’URL éditoriale ou autorisation d’épingler la redirection Bpifrance dans le vérificateur."],
  "adopt-20": ["Le taux de 24 % couvre aussi les outils de recherche d’informations.", "Ventilation France Num isolant les chatbots et assistants ou validation éditoriale du périmètre publié."],
  "adopt-18": ["Les valeurs sont dans la capture Deloitte, dont l’URL finale a changé de chemin.", "Capture 200 à l’URL éditoriale ou autorisation d’épingler la redirection Deloitte dans le vérificateur."],
};
const qualifiedFr = ["La source projette « nearly 80% ». La figure française indique +80 % sans approximation.", "Validation éditoriale du qualificatif français."] as const;

export function replayAdoption() {
  const citations = adoptionCitations.filter(({ id }) => !redirects.has(id));
  verifyCitationRules(citations.map(({ rule }) => rule));
  const stagedPressRelease = stagePressRelease(citations);
  for (const [id, finalUrl] of redirects) {
    const rules = adoptionCitations.filter(item => item.id === id).map(item => item.rule);
    for (const rule of rules) {
      verifyRedirectEvidence(rule, finalUrl(rule.sourceUrl));
      try {
        verifyCitationRules([rule]);
      } catch (error) {
        if (error instanceof Error && error.message === "UNEXPECTED_REDIRECT") continue;
        throw error;
      }
      throw Error(id + ": redirect resolved, reassess the hold");
    }
  }

  const euro = evidence(source, control);
  const apiValue = (geo: string, year: number, tech = "ANY", size = "GE10") => {
    const key = [geo, year, tech, size].join(".");
    const cell = euro.cells.get(key);
    if (!cell || euro.holds.has(key)) throw Error("Missing Eurostat cell: " + key);
    return cell[0];
  };
  const eurostatCells = Object.entries(euroRows).flatMap(([n, coordinates]) =>
    coordinates.map(([geo, year, tech, size, targets]) => {
      const key = [geo, year, tech, size].join(".");
      return {
        coordinate: key, key: key.toLowerCase(), year, value: apiValue(geo, year, tech, size),
        name: technologies[tech].map(label => `${label} · ${geo} · ${size} · ${year}`) as Fact["name"],
        sources: apiUrls, flag: euro.cells.get(key)![1], related: ["adopt-" + n],
        targets, status: (n === "01" && year === 2025) || (n === "04" && year === 2025) || n === "15" ? "blocked" : "staged",
        sourceUrl: ["02", "03", "08", "09", "10"].includes(n) ? browser : release,
      };
    }));
  const facts = new Map<string, Fact>();
  const flags: Record<string, string> = {};
  const heldEurostat = eurostatCells.filter(cell => cell.status === "blocked");
  for (const cell of eurostatCells) {
    if (cell.status === "blocked") continue;
    const { key, name, year, value, sources, related, flag } = cell;
    const previous = facts.get(key);
    if (previous) previous.related!.push(...related);
    else facts.set(key, { key, name, year, value, sources, related: [...related] });
    if (flag) flags[key] = flag;
  }
  const proofs: Record<string, Proof> = {
    [apiUrls[0]]: { digest: euro.proof.source, capturedAt: euro.proof.capturedAt },
    [apiUrls[1]]: { digest: euro.proof.control, capturedAt: "2027-01-01T19:52:53.466550Z" },
  };
  const stagedEurostat = {
    proofs, flags, updated: euro.proof.updated,
    measure: { ...eurostatMeasure, facts: [...facts.values()] },
  };
  if (apiValue(eu, 2025) !== 19.9 || apiValue(eu, 2026, "TM") !== 20.7 ||
      apiValue(eu, 2025, "TM") !== 11.8 || apiValue("NL", 2025) !== 33.2 ||
      euro.cells.get("NL.2025.ANY.GE10")?.[1] !== "b")
    throw Error("Eurostat conflict evidence changed");

  const inseeProof = { digest: "0ebe32fda3eb45cc0b179352ecae156cac3d9879f09a6c0b8b680c76a6c82ded",
    capturedAt: "2027-01-01T12:47:29.116511Z" };
  const inseeFacts = connectors.filter(c => c.dataset === dataset).flatMap(connector => {
    const { facts, holds } = scan(connector, undefined, { [insee]: inseeProof });
    if (holds.length || connector.unit.join() !== "%,%") throw Error("Insee replay hold: " + JSON.stringify(holds));
    return facts;
  });
  const anchoredInsee = [
    "information.2025", "construction.2025", "transport.2025", "utility.total.2025",
    "expertise.total.2025", "expertise.250-plus.2025", "privacy.total.2025", "legal.total.2025", "data.total.2025",
  ];
  if (inseeFacts.filter(fact => fact.related).map(fact => fact.key).sort().join() !== anchoredInsee.sort().join())
    throw Error("Insee editorial observation anchors changed");
  const difference = (a: number, b: number) => (Math.round(a * 10) - Math.round(b * 10)) / 10;
  const derived: Record<string, [number, string]> = {
    "02": [difference(apiValue(eu, 2026), apiValue("FR", 2026)), "n1"],
    "03": [difference(apiValue("DE", 2026), apiValue(eu, 2026)), "n0"],
    "10": [difference(apiValue("FR", 2026, "ANY", "GE250"), apiValue("FR", 2026, "ANY", "10-49")), "n0"],
    "16": [difference(apiValue(eu, 2026, "PVSG"), apiValue(eu, 2025, "PVSG")), "n0"],
  };

  const coverage = rows.en.map(row => {
    const id = row.id;
    const n = id.slice(-2);
    const bindings: Binding[] = citations.filter(item => item.id === id && item.binding).map(item => item.binding!);
    bindings.push(...eurostatCells.filter(item => item.status === "staged" && item.related.includes(id) && item.targets !== "-"));
    for (const [key, targets] of inseeRows[n as keyof typeof inseeRows] ?? []) {
      const fact = inseeFacts.find(fact => fact.key === key + ".2025");
      if (fact?.year !== 2025 || typeof fact.value !== "number" || fact.sources.join() !== insee)
        throw Error(id + ": missing Insee fact " + key);
      bindings.push({ value: fact.value, targets, sourceUrl: insee });
    }
    if (derived[n]) {
      const [value, targets] = derived[n];
      bindings.push({ value, targets, sourceUrl: n === "16" ? release : browser });
    }
    if (n === "03") bindings.push({
      value: difference(apiValue("DE", 2026), apiValue("FR", 2026)), targets: "n2", sourceUrl: browser,
    });
    // Redirect rules have unverified provenance in the shared verifier. Check the bilingual
    // editorial anchors separately, while keeping the overall status blocked.
    const editorialBindings = redirects.has(id)
      ? adoptionCitations.filter(item => item.id === id && item.binding).map(item => item.binding!)
      : bindings;
    const local = locales.map(locale => {
      const [localized, duplicate] = rows[locale].filter(item => item.id === id);
      if (!localized || duplicate) throw Error(id + ": editorial row count");
      const expectedYear = /^adopt-(06|07|13|14|18|19|21|22|23|24|25|27|28|29)$/.test(id) ? "2025" : "2026";
      if (localized.year !== expectedYear) throw Error(id + ": editorial year");
      verifyEditorial(id, localized, locale, editorialBindings);
      const hold = blocked[id] ?? (id === "adopt-30" && locale === "fr" ? qualifiedFr : undefined);
      return { locale, status: hold ? "blocked" : "replayed", figure: localized.figure, url: localized.url,
        unit: localized.unit, reason: hold?.[0], unblock: hold?.[1] };
    });
    return { id, locales: local };
  });
  if (coverage.length !== 32 || rows.fr.length !== 32) throw Error("Unexpected adoption inventory");
  return { coverage, stagedEurostat, stagedPressRelease, heldEurostat };
}

if (import.meta.main) {
  const report = replayAdoption();
  if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    console.log("| Ligne | FR | EN | Source | Blocage | Pour débloquer |");
    console.log("| --- | --- | --- | --- | --- | --- |");
    for (const { id, locales: [fr, en] } of report.coverage) {
      const hold = fr.reason ? fr : en;
      console.log(`| ${id} | ${fr.figure} (${fr.status}) | ${en.figure} (${en.status}) | [source](${en.url}) | ${hold.reason ?? ""} | ${hold.unblock ?? ""} |`);
    }
  }
}
