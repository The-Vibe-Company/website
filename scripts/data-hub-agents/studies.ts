import type { Connector, Context, Fact } from "./connector";
import { pick } from "../../src/lib/data-prose";

/** Offline study tables. The vocabulary and denominators are part of each source contract. */
const insee = "https://www.insee.fr/fr/statistiques/9025878";
const commission = "https://digital-strategy.ec.europa.eu/en/policies/ai-factories";
const gartner =
  "https://www.gartner.com/en/newsroom/press-releases/2026-11-12-gartner-forecasts-artificial-intelligence-infrastructure-spending-to-represent-59-percent-of-total-global-artificial-intelligence-spending-in-2027";

function assertSource(ok: unknown, detail: string): asserts ok {
  if (!ok) throw Error("Unexpected study source: " + detail);
}

function clean(text: string) {
  return text.replaceAll("&nbsp;", " ").replace(/\s+/g, " ").trim();
}

/** Match actual HTML elements, never markup quoted in a script, comment or metadata. */
function table(html: string, selector = "table", spans: Record<string, string> = {}) {
  const rows: string[][] = [];
  let count = 0;
  let caption = "";
  let active = false;
  const cell: HTMLRewriterTypes.HTMLRewriterElementContentHandlers = {
    element(el) {
      assertSource(!active && rows.length, "invalid table cell");
      active = true;
      const row = rows.at(-1)!;
      row.push("");
      const span = ["rowspan", "colspan"]
        .filter((attr) => el.hasAttribute(attr))
        .map((attr) => attr + "=" + el.getAttribute(attr))
        .join(" ");
      el.onEndTag(() => {
        const value = clean(row.at(-1)!);
        if (span) {
          assertSource(spans[value] === span, "merged cells");
          delete spans[value];
        }
        row[row.length - 1] = value;
        active = false;
      });
    },
    text(chunk) {
      const row = rows.at(-1)!;
      row[row.length - 1] += chunk.text;
    },
  };
  new HTMLRewriter()
    .on(selector, {
      element() {
        count++;
      },
    })
    .on(selector + " caption", {
      text(chunk) {
        caption += chunk.text;
      },
    })
    .on(selector + " tr", {
      element() {
        rows.push([]);
      },
    })
    .on(selector + " tr th", cell)
    .on(selector + " tr td", cell)
    .transform(html);
  assertSource(count === 1 && rows.length && !active && !Object.keys(spans).length, selector);
  return { rows, caption: clean(caption) };
}

function lines(html: string, selector: string) {
  const result: string[] = [];
  new HTMLRewriter()
    .on(selector, {
      element() {
        result.push("");
      },
      text(chunk) {
        result[result.length - 1] += chunk.text;
      },
    })
    .transform(html);
  return result.map(clean);
}

/** One unique row for every known category. A dash, missing cell or footnote is never zero. */
function numericRows(rows: string[][], labels: string[], width: number, unit: "%" | "USD bn") {
  const values = new Map<string, number[]>();
  for (const [label, ...cells] of rows) {
    assertSource(labels.includes(label) && !values.has(label) && cells.length === width, label);
    values.set(
      label,
      cells.map((cell) => {
        const format = unit === "%" ? /^(?:100|0|[1-9]\d?)$/ : /^(?:0|[1-9]\d{0,2}(?:,\d{3})*)$/;
        assertSource(format.test(cell), label + " " + unit);
        const value = Number(cell.replaceAll(",", ""));
        assertSource(Number.isSafeInteger(value), label);
        return value;
      }),
    );
  }
  assertSource(values.size === labels.length, "missing categories");
  return values;
}

const markets = [
  ["Total AI Spending", "Dépenses totales en IA", "total", "cout-01"],
  ["AI Infrastructure", "Infrastructure IA", "infrastructure", "cout-09"],
  ["AI Services", "Services IA", "services", "cout-10"],
  ["AI Software", "Logiciels IA", "software", "cout-11"],
  ["AI Agents and Assistants", "Agents et assistants IA", "agents", "cout-12"],
  ["Generative AI Models", "Modèles d’IA générative", "generative", "cout-13"],
  ["AI Cybersecurity", "Cybersécurité IA", "cybersecurity", "cout-14"],
  [
    "AI Platforms for Data Science and Machine Learning",
    "Plateformes de science des données et d’apprentissage automatique",
    "ml",
  ],
  ["AI Application Development Platforms", "Plateformes de développement d’applications IA", "development"],
  ["AI Data", "Données pour l’IA", "data"],
] as const;

const sectors = [
  ["Industrie manufacturière", "Manufacturing", "manufacturing"],
  [
    "Production et distribution d'énergie, d'eau, gestion des déchets, dépollution",
    "Energy, water, waste and remediation",
    "utilities",
  ],
  ["Construction", "Construction", "construction"],
  ["Commerce", "Trade", "trade"],
  ["Transports et entreposage", "Transport and storage", "transport"],
  ["Hébergement-restauration", "Accommodation and food services", "hospitality"],
  ["Information-communication", "Information and communication", "information"],
  ["Activités immobilières", "Real estate", "real-estate"],
  [
    "Activités spécialisées, scientifiques et techniques",
    "Professional, scientific and technical activities",
    "professional",
  ],
  ["Activités de services administratifs et de soutien", "Administrative and support services", "administration"],
] as const;

const sizes = [
  ["De 10 à 49 salariés", "10 to 49 employees", "10-49"],
  ["De 50 à 249 salariés", "50 to 249 employees", "50-249"],
  ["250 salariés ou plus", "250 or more employees", "250-plus"],
  ["Ensemble", "All enterprises", "total"],
] as const;

const barriers = [
  ["Pas d’utilité pour l’entreprise", "No business use", "utility"],
  ["Manque d’expertise", "Lack of expertise", "expertise"],
  ["Incompatibilité avec les équipements", "Incompatible equipment", "equipment"],
  ["Inquiétudes sur la protection des données", "Data protection concerns", "privacy"],
  ["Manque de clarté juridique", "Lack of legal clarity", "legal"],
  ["Coûts trop élevés", "Excessive costs", "costs"],
  ["Difficultés liées aux données nécessaires", "Difficulty with required data", "data"],
  ["Considérations éthiques", "Ethical concerns", "ethics"],
] as const;

type Reference = [id: string, field: "valueInput" | "valueOutput" | { fr: string; en: string }];

// Two ancillary figures in the market table have a localized label but no numeric field.
const marketLabels: Record<string, Reference> = {
  ml: ["cout-14", { fr: "# Md$ en plateformes ML", en: "$#B in DS/ML platforms" }],
  development: ["cout-14", { fr: "# Md$ en plateformes dev IA", en: "$#B in AI app dev platforms" }],
};

function referenceValue(label: string, template: string, locale: "fr" | "en") {
  try {
    return pick(label, template, locale)[0];
  } catch {
    return undefined;
  }
}

/** Check each localized counterpart independently. A failed check blocks just this cell. */
function publish(ctx: Context, facts: Fact[], fact: Fact, ref?: Reference) {
  if (ref) {
    const [id, field] = ref;
    const url = fact.sources[0];
    const forecast = url === gartner;
    const units = forecast
      ? { fr: "milliards USD", en: "billion USD" }
      : id === "adopt-21" || id === "adopt-22"
        ? { fr: "% de non-utilisatrices", en: "% of non-adopters" }
        : { fr: "% d'entreprises", en: "% of enterprises" };
    for (const locale of ["fr", "en"] as const) {
      const rows = ctx.rows[locale].filter((r) => r.id === id);
      const row = rows[0];
      const value = typeof field === "string" ? row?.[field] : referenceValue(row?.label, field[locale], locale);
      if (
        rows.length !== 1 ||
        row.url !== url ||
        row.unit !== units[locale] ||
        Boolean(row.forecast) !== forecast ||
        row.year !== String(forecast ? 2026 : fact.year) ||
        value !== fact.value
      ) {
        ctx.hold(fact.key, "EDITORIAL_MISMATCH_" + id + "_" + locale);
        return;
      }
    }
    fact.related = [id];
  }
  facts.push(fact);
}

function forecast(ctx: Context, html: string) {
  const { rows } = table(html);
  const paragraphs = lines(html, "p");
  assertSource(
    paragraphs.includes("Table 1: Worldwide AI Spending by Market, 2026-2027 (Billions of U.S. Dollars)") &&
      paragraphs.includes("Source: Gartner (November 2026)") &&
      rows.shift()?.join("|") === "Market|2026|2027",
    "Gartner unit, edition or years",
  );
  const values = numericRows(
    rows,
    markets.map(([name]) => name),
    2,
    "USD bn",
  );
  const facts: Fact[] = [];
  for (const [en, fr, category, id] of markets) {
    for (const [i, value] of values.get(en)!.entries()) {
      const year = 2026 + i;
      publish(
        ctx,
        facts,
        {
          key: category + "." + year,
          name: [fr, en],
          year,
          value,
          sources: [gartner],
        },
        id ? [id, i === 0 ? "valueInput" : "valueOutput"] : i === 0 ? marketLabels[category] : undefined,
      );
    }
  }
  return facts;
}

const scope =
  "Champ : France, entreprises de 10 salariés ou plus des secteurs principalement marchands hors secteurs agricole, financier et d'assurance";
const adoptionRefs: Record<string, Reference> = {
  information: ["adopt-13", "valueInput"],
  transport: ["adopt-14", "valueInput"],
  construction: ["adopt-14", "valueOutput"],
};
const barrierRefs: Record<string, Reference> = {
  "utility.total": ["adopt-21", "valueInput"],
  "expertise.total": ["adopt-22", "valueInput"],
  "expertise.250-plus": ["adopt-22", "valueOutput"],
  "privacy.total": ["adopt-23", "valueOutput"],
  "legal.total": ["adopt-24", "valueOutput"],
  "data.total": ["adopt-25", "valueOutput"],
};

function adoption(ctx: Context, html: string) {
  const { rows, caption } = table(html, "table#produit-tableau-figure1", {
    Caractéristiques: "rowspan=2",
    France: "colspan=3",
    "Union européenne": "colspan=3",
  });
  const notes = lines(html, "#figcaption-tableau-figure1 li");
  assertSource(
    caption.includes("Part des entreprises qui déclarent utiliser au moins une technologie d’IA (en %)") &&
      notes.includes(scope + ".") &&
      notes.includes("Sources : Eurostat ; Insee, enquêtes TIC entreprises 2023, 2024 et 2025.") &&
      rows.shift()?.join("|") === "Caractéristiques|France|Union européenne" &&
      rows.shift()?.join("|") === "2023|2024|2025|2023|2024|2025",
    "Insee Figure 1 scope or columns",
  );

  // Both geographies are printed in the table. Use only France from this survey.
  // European aggregates are subject to the separate Eurostat conflict policy.
  const groups = [...sizes, ...sectors];
  assertSource(
    rows[0]?.join("|") === "Taille de l’entreprise||||||" && rows[4]?.join("|") === "Secteur d'activité||||||",
    "Insee Figure 1 grouping",
  );
  const values = numericRows(
    [...rows.slice(1, 4), ...rows.slice(5)],
    groups.map(([name]) => name),
    6,
    "%",
  );
  const facts: Fact[] = [];
  for (const [fr, en, key] of groups) {
    for (const [i, value] of values.get(fr)!.slice(0, 3).entries()) {
      const year = 2023 + i;
      publish(
        ctx,
        facts,
        {
          key: key + "." + year,
          name: [fr, en],
          year,
          value,
          sources: [insee],
        },
        year === 2025 ? adoptionRefs[key] : undefined,
      );
    }
  }
  return facts;
}

function reasons(ctx: Context, html: string) {
  const { rows, caption } = table(html, "table#produit-tableau-figure4");
  const notes = lines(html, "#figcaption-tableau-figure4 li");
  assertSource(
    caption.includes(
      "Raisons évoquées par les entreprises pour ne pas utiliser l’intelligence artificielle en 2025 (en %)",
    ) &&
      notes.includes(scope + ", et n’utilisant aucune technologie d’intelligence artificielle.") &&
      notes.includes("Source : Insee, enquête TIC entreprises 2025.") &&
      rows.shift()?.join("|") === ["Raisons évoquées", ...sizes.map(([name]) => name)].join("|"),
    "Insee Figure 4 scope or columns",
  );
  const values = numericRows(
    rows,
    barriers.map(([name]) => name),
    4,
    "%",
  );
  const facts: Fact[] = [];
  for (const [fr, en, reason] of barriers) {
    for (const [i, value] of values.get(fr)!.entries()) {
      const [sizeFr, sizeEn, size] = sizes[i];
      const key = reason + "." + size;
      publish(
        ctx,
        facts,
        {
          key: key + ".2025",
          name: [fr + " · " + sizeFr, en + " · " + sizeEn],
          year: 2025,
          value,
          sources: [insee],
        },
        barrierRefs[key],
      );
    }
  }
  return facts;
}

// English names are the Commission's own, including partner countries outside the EU.
const countries = new Map([
  ["Austria", "Autriche"],
  ["Germany", "Allemagne"],
  ["Luxembourg", "Luxembourg"],
  ["Spain", "Espagne"],
  ["Bulgaria", "Bulgarie"],
  ["Poland", "Pologne"],
  ["Czechia", "Tchéquie"],
  ["Greece", "Grèce"],
  ["Slovenia", "Slovénie"],
  ["Finland", "Finlande"],
  ["Italy", "Italie"],
  ["The Netherlands", "Pays-Bas"],
  ["Sweden", "Suède"],
  ["France", "France"],
  ["Lithuania", "Lituanie"],
  ["Romania", "Roumanie"],
  ["Belgium", "Belgique"],
  ["Ireland", "Irlande"],
  ["North Macedonia", "Macédoine du Nord"],
  ["UK", "Royaume-Uni"],
  ["Cyprus", "Chypre"],
  ["Latvia", "Lettonie"],
  ["Serbia", "Serbie"],
  ["Hungary", "Hongrie"],
  ["Malta", "Malte"],
  ["Slovakia", "Slovaquie"],
  ["Iceland", "Islande"],
  ["Moldova", "Moldavie"],
  ["Switzerland", "Suisse"],
]);

function sites(ctx: Context, html: string) {
  const { rows } = table(html, "table", { "AI Factories": "colspan=4", "AI Factory Antennas": "colspan=4" });
  const updated = lines(html, ".cnt-last-update-block p");
  const date = updated[0]?.match(/^\d{1,2} [A-Z][a-z]+ (\d{4})$/);
  const counts = lines(html, "p")
    .join(" ")
    .matchAll(
      /Currently, (\d+) AI Factories and (\d+) Antennas \(associated to AI-optimised supercomputers in existing AI Factories\) are being set up\./g,
    );
  const [totals, duplicate] = counts;
  assertSource(
    updated.length === 1 && date && Number.isFinite(Date.parse(updated[0])) && totals && !duplicate,
    "Commission update or status",
  );
  const year = Number(date[1]);
  const names = new Set<string>();
  const facts: Fact[] = [];
  for (const [i, title] of ["AI Factories", "AI Factory Antennas"].entries()) {
    assertSource(rows.shift()?.join("|") === title, title);
    const groups = new Map<string, string[]>();
    const before = names.size;
    while (rows.length && rows[0].length === 4) {
      for (const cell of rows.shift()!) {
        if (!cell) continue;
        const match = /^([a-zA-Z0-9:+ -]+) \(([a-zA-Z ]+)\)$/.exec(cell);
        assertSource(match && countries.has(match[2]) && !names.has(match[1]), "site or country");
        const [, name, country] = match;
        names.add(name);
        const group = groups.get(country) ?? [];
        group.push(name);
        groups.set(country, group);
      }
    }
    const count = names.size - before;
    assertSource(count > 0 && count === Number(totals[i + 1]), "Commission list and headline disagree");
    const id = "souv-05";
    const field = i === 0 ? "valueInput" : "valueOutput";
    const ref = i === 0 ? "factory" : "antenna";
    const agreed = (["fr", "en"] as const).every((locale) => {
      const [row, duplicate] = ctx.rows[locale].filter((r) => r.id === id);
      const unit = locale === "fr" ? "pôles européens" : "European hubs";
      return (
        !duplicate &&
        row?.url === commission &&
        row.unit === unit &&
        !row.forecast &&
        row.year === String(year) &&
        row[field] === count &&
        (i > 0 || !row.label.includes("AI2F") || groups.get("France")?.includes("AI2F"))
      );
    });
    for (const [country, group] of groups) {
      const key = [ref, country.toLowerCase().replaceAll(" ", "-"), year].join(".");
      if (!agreed) {
        ctx.hold(key, "EDITORIAL_MISMATCH_" + id);
        continue;
      }
      const suffix = " (" + group.sort().join(", ") + ")";
      facts.push({
        key,
        name: [
          countries.get(country) + (i === 0 ? " · AI Factory" : " · Antenne") + suffix,
          country + (i === 0 ? " · AI Factory" : " · Antenna") + suffix,
        ],
        year,
        value: group.length,
        sources: [commission],
        related: [id],
      });
    }
  }
  assertSource(!rows.length, "extra Commission categories");
  return facts;
}

function fromSource(url: string, extract: (ctx: Context, html: string) => Fact[]): Connector["extract"] {
  return (ctx) => {
    try {
      return extract(ctx, ctx.read(url));
    } catch (error) {
      ctx.hold("source", error instanceof Error ? error.message : "SOURCE_MISMATCH");
      return [];
    }
  };
}

export const connectors: Connector[] = [
  {
    dataset: "cout-projet-ia",
    metric: "gartner.ai_spending",
    label: ["Dépenses mondiales en IA prévues par Gartner", "Gartner worldwide AI spending forecast"],
    unit: ["Md USD", "USD bn"],
    precision: 0,
    description: [
      "Prévisions mondiales par marché, en milliards de dollars américains. Tableau 1 de novembre 2026. Le total inclut les neuf segments.",
      "Worldwide forecast by market in billions of dollars (USD). November 2026, Table 1. The total includes all nine segments.",
    ],
    extract: fromSource(gartner, forecast),
  },
  {
    dataset: "ia-souveraine",
    metric: "commission.ai_sites",
    label: ["Nombre d’AI Factories et d’antennes par pays", "AI Factory and antenna counts by country"],
    unit: ["", ""],
    precision: 0,
    description: [
      "Sites en cours de déploiement recensés par la Commission européenne. Chaque site nommé compte une fois, par pays et par type, y compris dans les pays partenaires.",
      "Sites being set up according to the European Commission. Each named site counts once by country and type, including partner countries.",
    ],
    extract: fromSource(commission, sites),
  },
  {
    dataset: "adoption-ia-entreprise",
    metric: "insee.ai_adoption",
    label: ["Usage de l’IA en France par secteur et par taille", "AI use in France by sector and company size"],
    unit: ["%", "%"],
    precision: 0,
    description: [
      "Entreprises déclarant utiliser au moins une technologie d’IA. Enquêtes TIC de l’Insee, figure 1. Secteurs principalement marchands hors agriculture, finance et assurance, à partir de 10 salariés.",
      "Enterprises reporting at least one AI technology. Insee ICT surveys, Figure 1. Mainly market sectors excluding agriculture, finance and insurance, 10 or more employees.",
    ],
    extract: fromSource(insee, adoption),
  },
  {
    dataset: "adoption-ia-entreprise",
    metric: "insee.ai_barriers",
    label: [
      "Freins cités en France par les entreprises sans IA",
      "Barriers reported by French enterprises without AI",
    ],
    unit: ["%", "%"],
    precision: 0,
    description: [
      "Part des entreprises sans IA citant chaque motif. Enquête TIC de l’Insee, figure 4. Secteurs principalement marchands hors agriculture, finance et assurance, à partir de 10 salariés.",
      "Share of enterprises without AI reporting each reason. Insee ICT survey, Figure 4. Mainly market sectors excluding agriculture, finance and insurance, 10 or more employees.",
    ],
    extract: fromSource(insee, reasons),
  },
];
