import type { ParetoStat, Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import type { Area } from "./kit/Areas";
import type { Size } from "./kit/Sizes";
import { BigDay, split, type Kpi } from "./parts";

/*
 * What the hub shares with the stories: the key figures of each dataset, and
 * the rows drawn on both sides. No chart is imported here, so the hub does not
 * make its readers download the charts of the nine other pages.
 */

/** Rows of each test, as measured by the same evaluator. */
export const TESTS = {
  index: ["bench-01", "bench-02", "bench-03", "bench-04", "bench-05", "bench-06", "bench-07", "bench-08", "bench-09", "bench-10"],
  hle: ["bench-11", "bench-12", "bench-13", "bench-14", "bench-15", "bench-16"],
  terminal: ["bench-19", "bench-20", "bench-21", "bench-22", "bench-23", "bench-24"],
  frontier: ["bench-25", "bench-26", "bench-27"],
  arc2: ["bench-28", "bench-29", "bench-30", "bench-31"],
  arc3: ["bench-32", "bench-33", "bench-34"],
};

/** Models of the comparison, and those no other beats on price and score. */
export function compared(r: Reader) {
  const models = r.data.chapters.flatMap((c) => c.stats) as ParetoStat[];
  const frontier = models
    .filter((m) => m.paretoFrontierWeak)
    .sort((a, b) => a.blendedPrice - b.blendedPrice);
  return { models, frontier };
}

/** A name without its parentheses. */
export const short = (name: string) => name.replace(/ \(.*\)$/, "");

export const inBillions = (r: Reader, v: number) =>
  v >= 1000 ? r.n(v / 1000) + "T" : r.n(v, 0, 1) + "B";

/** Total and active parameters. The Gemma row holds two different models. */
export function parameters(r: Reader): Size[] {
  const { t, row } = r;
  const billions = (v: number) => inBillions(r, v);
  const [dense, moe, moeOn] = r.read("ow-11", "figure", "#B denses / #B MoE (#B actifs)");
  // A row may give the total alone: no active part is drawn then, and the text says why.
  const size = (id: string, name: string, total: number, part: number | null, text?: string): Size => ({
    id,
    name,
    total,
    part: part ?? 0,
    text:
      text ??
      (part === null
        ? t(`${billions(total)}, actifs non renseignés`, `${billions(total)}, active count not listed`)
        : `${billions(total)} / ${billions(part)}`),
    tip: {
      title: name,
      group: row(id.slice(0, 5)).provider,
      rows: [
        [t("Au total", "Total"), billions(total)],
        [
          t("Actifs par token", "Active per token"),
          part === null ? t("non renseignés", "not listed") : billions(part),
        ],
      ],
      note: row(id.slice(0, 5)).note,
    },
  });
  return [
    ...r
      .rows("parametres-architecture")
      .filter((s) => s.id !== "ow-11")
      .map((s) => size(s.id, short(s.model), s.valueInput!, s.valueOutput)),
    size(
      "ow-11",
      "Gemma 4 31B",
      dense,
      dense,
      t(`${billions(dense)}, tous actifs`, `${billions(dense)}, all active`),
    ),
    size("ow-11-moe", "Gemma 4 26B-A4B", moe, moeOn),
  ];
}

type Line = {
  id: string;
  name: string;
  short?: string;
  sub?: string;
  tone?: "focus";
};

/** Worldwide spending according to Gartner, item by item, in 2026 and 2027. */
export function spending(r: Reader) {
  const { t } = r;
  const total = [r.value("cout-01"), r.value("cout-01", "valueOutput")];
  const named: Line[] = [
    { id: "cout-09", name: "Infrastructure", sub: t("serveurs, réseau, capacité", "servers, network, capacity") },
    { id: "cout-10", name: "Services", sub: t("données, intégration, déploiement", "data, integration, deployment") },
    { id: "cout-11", name: t("Logiciels", "Software"), sub: t("applications et gouvernance", "applications and governance") },
    { id: "cout-14", name: t("Cybersécurité IA", "AI cybersecurity"), short: t("Cybersécurité", "Cybersecurity") },
    { id: "cout-12", name: t("Agents et assistants", "Agents and assistants"), short: t("Agents IA", "AI agents") },
    {
      id: "cout-13",
      name: t("Modèles d’IA générative", "Generative AI models"),
      short: t("Modèles IA", "AI models"),
      sub: t("API et licences", "API and licensing"),
      tone: "focus",
    },
  ];
  const lines = named.map((line) => ({
    ...line,
    years: [r.value(line.id), r.value(line.id, "valueOutput")],
  }));
  const dataLine = {
    id: "data",
    name: t("Données pour l’IA", "AI data"),
    short: t("Données", "Data"),
    years: r.read("cout-14", "note", "de # Md$ en 2026 à # Md$ en 2027"),
  };
  return {
    total,
    lines,
    dataLine,
    /** ML then development platforms, detailed for 2026 only. */
    platforms: r.read(
      "cout-14",
      "label",
      "# Md$ en plateformes ML et # Md$ en plateformes dev IA",
    ),
    /** What the other lines leave of the 2027 total: an area, never a figure. */
    rest: [...lines, dataLine].reduce((left, line) => left - line.years[1], total[1]),
  };
}

/** Amounts held in millions, whatever the row counts in, and in one currency. */
export const inMillions = (r: Reader) => {
  const currency = r.currency();
  return (millions: number) =>
    millions >= 1000
      ? r.price(millions / 1000, { currency, scale: "B" }, 0, 1)
      : r.price(millions, { currency, scale: "M" }, 0, 1);
};

export const amountOf =
  (r: Reader) =>
  (
    id: string,
    millions: number,
    name: string,
    sub: string,
    tone?: Area["tone"],
    key = id,
  ): Area => {
    const text = inMillions(r)(millions);
    return {
      id: key,
      name,
      sub,
      v: millions,
      text,
      tone,
      tip: {
        title: name,
        group: r.row(id).provider,
        rows: [[r.t("Montant", "Amount"), text]],
        note: r.row(id).label,
      },
    };
  };

/** From the European plan to the budget of a single machine. */
export function announcements(r: Reader): Area[] {
  const { t } = r;
  const amount = amountOf(r);
  const billions = (id: string, field?: "valueOutput") => r.value(id, field) * 1000;
  return [
    amount("souv-09", billions("souv-09"), "InvestAI", t("visés, Union européenne", "target, European Union"), "focus"),
    amount("souv-11", billions("souv-11"), t("Sommet IA de Paris", "Paris AI Summit"), t("investissements privés annoncés en France", "private investment announced in France"), "twin"),
    amount("souv-15", billions("souv-15"), "Choose France 2025", t("quatre projets IA et data centers", "four AI and data center projects")),
    amount("souv-10", billions("souv-10"), t("Fonds AI Gigafactories", "AI Gigafactories fund"), t("fonds européen, dans InvestAI", "European fund, inside InvestAI")),
    amount("souv-14", billions("souv-14", "valueOutput"), t("Plan Bpifrance", "Bpifrance plan"), t("visés d’ici 2030", "target by 2030"), undefined, "souv-14-plan"),
    amount("souv-14", billions("souv-14"), "France 2030, Bpifrance", t("déployés à fin 2025", "deployed by the end of 2025")),
    amount("souv-13", r.value("souv-13"), "IA Clusters", t("budget France 2030", "France 2030 budget")),
    amount("souv-02", r.value("souv-02"), "Alice Recoque", t("supercalculateur, budget complet", "supercomputer, full budget")),
  ];
}

/** Day of a release, held as a number: 20260129. */
export const iso = (s: Stat) =>
  String(s.valueInput).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");

/** The key figure a file puts first: of the rows its `top6` lists, the first it holds. */
const firstKey = (r: Reader) =>
  r.data.chapters
    .flatMap((c) => c.stats as Stat[])
    .find((s) => r.data.top6.includes(s.id))!;

/** A context window: 272K, 1M. */
export const tokens = (r: Reader, v: number) =>
  v >= 1_000_000 ? r.n(v / 1_000_000) + "M" : r.n(v / 1000) + "K";

/** Key figures of each dataset, keyed by its French slug as in DATASETS. */
export const KPIS: Record<string, (r: Reader) => Kpi[]> = {
  "prix-modeles-ia": (r) => {
    const { t } = r;
    const [astra, luna] = [r.row("prix-01"), r.row("prix-10")];
    const [claudeOff] = r.read("prix-19", "figure", "# % de remise");
    return [
      {
        id: astra.id,
        value: split(r, { v: astra.valueOutput!, ...r.money(astra.id), min: 2 }),
        label: t(
          `Le million de tokens écrits par ${astra.model}`,
          `A million tokens written by ${astra.model}`,
        ),
      },
      {
        id: luna.id,
        value: split(r, { v: luna.valueOutput!, ...r.money(luna.id), min: 2 }),
        label: t(
          `Le même million chez ${luna.model}`,
          `The same million from ${luna.model}`,
        ),
      },
      {
        id: "prix-22",
        value: split(r, { v: r.value("prix-22"), ...r.money("prix-22") }),
        label: t("ChatGPT Plus, par mois", "ChatGPT Plus, per month"),
      },
      {
        id: "prix-19",
        value: split(r, { v: claudeOff, unit: "%" }),
        label: t(
          "de remise chez Anthropic quand le traitement peut attendre",
          "off at Anthropic when the work can wait",
        ),
      },
    ];
  },

  "prix-intelligence-ia": (r) => {
    const { t } = r;
    const { models, frontier } = compared(r);
    const top = frontier[frontier.length - 1];
    const floor = frontier[0];
    const astra = models.find((m) => m.model === "GPT-6.3 Astra")!;
    return [
      {
        id: top.id,
        value: split(r, { v: top.intelligenceIndex, unit: "pts" }),
        label: t(
          `Le score le plus haut de l’indice : ${top.model}`,
          `The highest index score: ${top.model}`,
        ),
      },
      {
        id: astra.id,
        value: split(r, { v: astra.blendedPrice, ...r.money(astra.id), min: 2 }),
        label: t(
          `Le prix blendé de ${astra.model}, pour ${astra.intelligenceIndex} points`,
          `The blended price of ${astra.model}, for ${astra.intelligenceIndex} points`,
        ),
      },
      {
        id: floor.id,
        value: split(r, { v: floor.blendedPrice, ...r.money(floor.id), min: 2 }),
        label: t(
          `Le prix le plus bas de la frontière : ${floor.model}, ${floor.intelligenceIndex} points`,
          `The lowest price on the frontier: ${floor.model}, ${floor.intelligenceIndex} points`,
        ),
      },
      {
        id: frontier[1].id,
        value: split(r, { v: frontier.length, unit: `/ ${models.length}` }),
        label: t(
          "modèles comparés que nul autre ne bat à la fois sur le prix et sur le score",
          "compared models that no other beats on both price and score",
        ),
      },
    ];
  },

  "benchmarks-modeles-ia": (r) => {
    const { t } = r;
    return [
      {
        id: "bench-01",
        value: split(r, { v: r.value("bench-01") }),
        label: t(
          "points pour Claude Opus 5.6, en tête de l’indice général",
          "points for Claude Opus 5.6, first on the general index",
        ),
      },
      {
        id: "bench-11",
        value: split(r, { v: r.value("bench-11"), unit: "%", min: 1 }),
        label: t(
          "pour Claude Fable 5.2 sur les questions de HLE-Diamond",
          "for Claude Fable 5.2 on the HLE-Diamond questions",
        ),
      },
      {
        id: "bench-19",
        value: split(r, { v: r.value("bench-19"), unit: "%", min: 1 }),
        label: t(
          "pour Claude Opus 5.6 sur Terminal-Bench 4.1",
          "for Claude Opus 5.6 on Terminal-Bench 4.1",
        ),
      },
      {
        id: "bench-28",
        value: split(r, { v: r.value("bench-28"), unit: "%", min: 1 }),
        label: t(
          "pour GPT-6.3 Astra sur ARC-AGI-2",
          "for GPT-6.3 Astra on ARC-AGI-2",
        ),
      },
    ];
  },

  "coding-agents": (r) => {
    const { t } = r;
    const lead = firstKey(r);
    const [, monthly] = r.read(lead.id, "figure", "# $ par mois en annuel, # $ en mensuel");
    const other = r.paid(lead.id, monthly);
    const [first] = r.read("coding-23", "figure", "# % ± # %");
    return [
      {
        id: lead.id,
        value: split(r, { v: r.value(lead.id), ...r.money(lead.id) }),
        label: t(
          `par mois en annuel pour ${lead.model}, ${other} en mensuel`,
          `per month for ${lead.model} billed annually, ${other} billed monthly`,
        ),
      },
      {
        id: "coding-23",
        value: split(r, { v: first, unit: "%", min: 1 }),
        label: t(
          "des tâches de Terminal-Bench 4.1 résolues par le premier du classement",
          "of Terminal-Bench 4.1 tasks resolved by the top entry",
        ),
      },
      {
        id: "coding-29",
        value: split(r, { v: r.value("coding-29"), unit: "%" }),
        label: t(
          "des répondants de Stack Overflow utilisent Claude Code",
          "of Stack Overflow respondents use Claude Code",
        ),
      },
      {
        id: "coding-32",
        value: { ...split(r, { v: r.value("coding-32"), unit: "%" }), before: ">" },
        label: t(
          "des pull requests démarrées par un agent sur GitHub",
          "of pull requests on GitHub started by an agent",
        ),
      },
    ];
  },

  "sorties-modeles-ia": (r) => {
    const { t } = r;
    return [
      {
        id: "rel-19",
        value: <BigDay iso={iso(r.row("rel-19"))} fr={r.fr} />,
        label: t(
          "Claude Opus 5.6 et Sonnet 5.6, la sortie la plus récente",
          "Claude Opus 5.6 and Sonnet 5.6, the most recent release",
        ),
      },
      {
        id: "rel-27",
        value: split(r, { v: r.value("rel-27"), unit: t("jours", "days") }),
        label: t("de GPT-6.2 à GPT-6.3 chez OpenAI", "from GPT-6.2 to GPT-6.3 at OpenAI"),
      },
      {
        id: "rel-28",
        value: split(r, { v: r.value("rel-28", "valueOutput"), unit: t("jours", "days") }),
        label: t(
          "de Gemini 4 Carbon à Gemini 4 Neon chez Google",
          "from Gemini 4 Carbon to Gemini 4 Neon at Google",
        ),
      },
      {
        id: "rel-32",
        value: { number: tokens(r, r.value("rel-32")), after: "tokens" },
        label: t(
          "de contexte sur les grandes sorties ouvertes de fin 2026",
          "of context on the big open releases of late 2026",
        ),
      },
    ];
  },

  "modeles-open-weight": (r) => {
    const { t } = r;
    return [
      {
        id: "ow-20",
        value: split(r, { v: r.value("ow-20"), unit: "points" }),
        label: t(
          "pour Kimi K3.1 Pro, le meilleur indice à poids ouverts",
          "for Kimi K3.1 Pro, the best open-weight index",
        ),
      },
      {
        id: "ow-28",
        value: split(r, { v: r.value("ow-28", "valueOutput"), ...r.money("ow-28"), min: 2 }),
        label: t(
          "le million de tokens écrits par Mistral 5 Nano",
          "per million tokens written by Mistral 5 Nano",
        ),
      },
      {
        id: "ow-12",
        value: "MIT",
        label: t(
          "la licence de DeepSeek-V4.1-Flash, V4-Pro et R1",
          "the license of DeepSeek-V4.1-Flash, V4-Pro and R1",
        ),
      },
      {
        id: "ow-32",
        value: split(r, { v: r.value("ow-32"), unit: "GPU" }),
        label: t(
          "suffit pour héberger Mistral 5 Nano, selon Mistral AI",
          "is enough to host Mistral 5 Nano, says Mistral AI",
        ),
      },
    ];
  },

  "adoption-ia-entreprise": (r) => {
    const { t } = r;
    return [
      {
        id: "adopt-01",
        value: split(r, { v: r.value("adopt-01"), unit: "%", min: 1 }),
        label: t(
          "des entreprises de l’Union européenne utilisent l’IA",
          "of companies in the European Union use AI",
        ),
      },
      {
        id: "adopt-02",
        value: split(r, { v: r.value("adopt-02"), unit: "%", min: 1 }),
        label: t("en France, la même année", "in France, the same year"),
      },
      {
        id: "adopt-09",
        value: split(r, { v: r.value("adopt-09"), unit: "%" }),
        label: t(
          "chez les grandes entreprises françaises",
          "among large French companies",
        ),
      },
      {
        id: "adopt-18",
        value: split(r, { v: r.value("adopt-18"), unit: "%" }),
        label: t(
          "des organisations interrogées par Deloitte utilisent l’IA agentique",
          "of organizations surveyed by Deloitte use agentic AI",
        ),
      },
    ];
  },

  "ia-souveraine": (r) => {
    const { t } = r;
    return [
      {
        id: "souv-09",
        value: split(r, { v: r.value("souv-09"), ...r.money("souv-09") }),
        label: t(
          "visés par l’initiative européenne InvestAI",
          "targeted by the European InvestAI initiative",
        ),
      },
      {
        id: "souv-11",
        value: split(r, { v: r.value("souv-11"), ...r.money("souv-11") }),
        label: t(
          "d’investissements privés annoncés en France",
          "of private investment announced in France",
        ),
      },
      {
        id: "souv-25",
        value: split(r, { v: r.value("souv-25") }),
        label: t(
          "services cloud qualifiés SecNumCloud",
          "cloud services with the SecNumCloud qualification",
        ),
      },
      {
        id: "souv-22",
        value: split(r, { v: r.value("souv-22", "valueOutput"), unit: "%" }),
        label: t(
          "du chiffre d’affaires mondial, l’amende maximale de l’AI Act",
          "of worldwide turnover, the maximum AI Act fine",
        ),
      },
    ];
  },

  "cout-projet-ia": (r) => {
    const { t } = r;
    const [before, now] = [r.value("cout-15"), r.value("cout-15", "valueOutput")];
    return [
      {
        id: "cout-01",
        value: split(r, { v: r.value("cout-01"), ...r.money("cout-01") }),
        label: t(
          "de dépenses mondiales en IA en 2026",
          "of worldwide AI spending in 2026",
        ),
      },
      {
        id: "cout-17",
        value: (
          <>
            {r.value("cout-17")}
            <small data-mid>{t("\u00a0à\u00a0", "\u00a0to\u00a0")}</small>
            {r.value("cout-17", "valueOutput")}
            <small>{t("\u00a0ans", "\u00a0years")}</small>
          </>
        ),
        label: t(
          "pour un retour satisfaisant sur un cas d’usage type",
          "to a satisfactory return on a typical use case",
        ),
      },
      {
        id: "cout-15",
        value: split(r, { v: now, ...r.money("cout-15"), min: 2 }),
        label: t(
          `par million de tokens à performance égale, contre ${r.paid("cout-15", before)} auparavant`,
          `per million tokens at equal performance, down from ${r.paid("cout-15", before)}`,
        ),
      },
      {
        id: "cout-25",
        value: split(r, { v: r.value("cout-25"), ...r.money("cout-25") }),
        label: t(
          "de travail humain dans une tâche moyenne confiée à Claude",
          "of human work in an average task given to Claude",
        ),
      },
    ];
  },
};
