import { lastRelease } from "@/lib/data-live";
import type { Reader } from "@/lib/data-reader";
import { inBillions, iso, tokens } from "./figures";
import { split, type Split } from "./parts";

/*
 * Each chapter asks a question; this is the figure that answers it, set as large
 * as the page allows. The number comes from a row, and so do the words beside
 * it: nothing here is written twice.
 */
export type Moment = Split & {
  /** Row it comes from. */
  id: string;
  /** Percent of a whole, when the figure is one. */
  share?: number;
};

type Unit = Partial<Omit<Parameters<typeof split>[1], "v">>;

const kit = (r: Reader) => {
  const amount = (id: string, unit: Unit = {}): Moment => ({
    id,
    ...split(r, { v: r.value(id), ...unit }),
  });
  return {
    amount,
    percent: (id: string): Moment => ({
      ...amount(id, { unit: "%", max: 1 }),
      share: r.value(id),
    }),
    price: (id: string, min = 2) => amount(id, { ...r.money(id), min }),
    /** A figure the row only gives in its sentence. */
    said: (id: string, template: string, unit: Unit): Moment => {
      const [v] = r.read(id, "figure", template);
      return {
        id,
        ...split(r, { v, ...unit }),
        share: unit.unit === "%" ? v : undefined,
      };
    },
    /** The day, large, and its year. */
    day: (id: string): Moment => {
      const date = r.date(iso(r.row(id)));
      return {
        id,
        number: date.slice(0, -4).replace(/[, ]+$/, ""),
        after: date.slice(-4),
      };
    },
  };
};

/** By dataset, then by chapter, both under their French name. */
export const MOMENTS: Record<string, (r: Reader) => Record<string, Moment>> = {
  "prix-modeles-ia": (r) => {
    const { price, said } = kit(r);
    return {
      "api-frontieres": price("prix-04"),
      "api-economiques": price("prix-10"),
      remises: said("prix-19", "# % de remise", { unit: "%" }),
      abonnements: price("prix-22", 0),
      entreprise: price("prix-34"),
      coding: price("prix-36", 0),
      "historique-prix-api": price("prix-hist-02"),
    };
  },
  "prix-intelligence-ia": (r) => {
    const blended = (id: string) =>
      kit(r).said(id, "# $ blendé 3:1", { ...r.money(id), min: 2 });
    return {
      "frontiere-pareto": blended("pareto-01"),
      "hors-frontiere-haut-indice": blended("pareto-02"),
      "hors-frontiere-economiques": blended("pareto-18"),
    };
  },
  "benchmarks-modeles-ia": (r) => {
    const { amount, percent } = kit(r);
    return {
      "indice-general": amount("bench-01", { unit: "points" }),
      "raisonnement-connaissances": percent("bench-11"),
      "code-agentique": percent("bench-19"),
      "raisonnement-abstrait": percent("bench-28"),
      "scores-laboratoires": percent("bench-39"),
    };
  },
  "coding-agents": (r) => {
    const { amount, percent, price, said } = kit(r);
    return {
      "prix-individuels": price("coding-04", 0),
      "prix-equipes": price("coding-16", 0),
      "open-source": amount("coding-19"),
      benchmarks: said("coding-23", "# % ± # %", { unit: "%" }),
      adoption: percent("coding-31"),
    };
  },
  "sorties-modeles-ia": (r) => {
    const { amount, day } = kit(r);
    return {
      "pionniers-2019-2022": day("rel-42"),
      "expansion-2023-2024": day("rel-45"),
      "vague-2025": day("rel-09"),
      "frontiere-2026": day(lastRelease({ chapters: [r.chapter("frontiere-2026")] }, r.fr).id),
      "open-weight-2026": day("rel-24"),
      "cadence-generations": amount("rel-27", { unit: r.t("jours", "days") }),
      "fenetres-contexte": {
        id: "rel-32",
        number: tokens(r, r.value("rel-32")),
        after: "tokens",
      },
    };
  },
  "modeles-open-weight": (r) => {
    const { amount, price } = kit(r);
    return {
      "parametres-architecture": {
        id: "ow-01",
        number: inBillions(r, r.value("ow-01")),
      },
      "licences-officielles": { id: "ow-13", number: r.row("ow-13").figure },
      "intelligence-benchmarks": amount("ow-20", { unit: "points" }),
      "couts-api-serverless": price("ow-27"),
      "materiel-vram": amount("ow-32", { unit: "GPU" }),
    };
  },
  "adoption-ia-entreprise": (r) => {
    const { percent } = kit(r);
    return {
      "adoption-europe-france": percent("adopt-02"),
      "taille-secteurs": percent("adopt-10"),
      "usages-agents-production": percent("adopt-15"),
      "freins-adoption": percent("adopt-21"),
      "productivite-ecarts": percent("adopt-28"),
    };
  },
  "ia-souveraine": (r) => {
    const { amount, price } = kit(r);
    return {
      "supercalculateurs-calcul": amount("souv-04"),
      "investissements-publics-prives": price("souv-11", 0),
      "ai-act-calendrier-sanctions": price("souv-22", 0),
      "cloud-secnumcloud-cnil": amount("souv-25"),
    };
  },
  "cout-projet-ia": (r) => {
    const { percent, said } = kit(r);
    return {
      "budgets-investissements-ia": percent("cout-02"),
      "repartition-postes-cout": said("cout-09", "# % du total", { unit: "%" }),
      "delais-deploiement-roi": percent("cout-18"),
      "valeur-economique-productivite": percent("cout-27"),
    };
  },
};
