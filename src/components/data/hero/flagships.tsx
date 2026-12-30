import type { ReactNode } from "react";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { frame, project, shuffled, type Domain } from "@/lib/data-scale";
import { apiPrice, monthlyUsd } from "@/lib/data-viz";
import {
  compared,
  inBillions,
  inEuros,
  iso,
  KPIS,
  short,
  spending,
  TESTS,
} from "../figures";
import type { Kpi } from "../parts";

/*
 * The first screen of each dataset: one drawing, nine subjects. Every line
 * stands for a row of the file, placed by its value; one of them is orange, and
 * the reading of the page hangs from it. All of it is plain SVG in the HTML: no
 * script draws it, delays it or is needed to see it.
 *
 * Stretched drawings live in a box of 1000 by 1000, whatever the screen. Their
 * strokes keep their width (`vector-effect`), and a dot is a line of no length
 * with round ends, so nothing is ever distorted.
 */

/** A name or a value beside a point of the drawing, in thousandths of it. */
type Tag = {
  x: number;
  y: number;
  text: ReactNode;
  /** The text ends at the point instead of being centred on it. */
  end?: boolean;
  /** The text stands over the point instead of being level with it. */
  over?: boolean;
  /** Left out on a narrow screen, where it would not stand clear. */
  wide?: boolean;
  tone?: "twin";
};

export type Flagship = {
  /** How the drawing meets its box: stretched to it, or whole inside it. */
  fit?: "whole" | "centre";
  art: ReactNode;
  /** The dominant reading, and the point it hangs from. */
  lead: Kpi;
  at: { x: number; y: number };
  /** Side of the orange line the reading stands on. */
  side?: "left" | "around" | "above";
  /** What the drawing shows, for those who do not see it. */
  label: string;
  /** How to read it. */
  caption: string;
  tags?: Tag[];
};

/** Baseline and height of the drawings: what is under holds the reading. */
const [TOP, BASE] = [60, 540];
const f = (v: number) => +v.toFixed(1);
/** Height of a value between the baseline and the top. */
const up = (v: number, domain: Domain) =>
  f(BASE - (project(v, domain) / 100) * (BASE - TOP));
/** From one height to another, without a corner. */
const bend = (from: number, y1: number, to: number, y2: number) =>
  `C${f((from + to) / 2)} ${y1} ${f((from + to) / 2)} ${y2} ${f(to)} ${y2}`;

const stats = (r: Reader) => r.data.chapters.flatMap((c) => c.stats as Stat[]);
const kpi = (r: Reader, key: string, id: string) =>
  KPIS[key](r).find((k) => k.id === id)!;

/** API prices: each model climbs from what it reads to what it writes. */
function pricing(r: Reader): Flagship {
  const models = stats(r)
    .filter(apiPrice)
    .sort(
      (a, b) => b.valueOutput - a.valueOutput || b.valueInput - a.valueInput,
    );
  const domain = frame(
    models.flatMap((m) => [m.valueInput, m.valueOutput]),
    true,
    0.01,
  );
  const lead = kpi(r, "prix-modeles-ia", "prix-01");
  const steps = [...new Set(models.map((m) => m.valueOutput))];
  const shown = steps.filter(
    (v, i) => !i || up(v, domain) - up(steps[i - 1], domain) > 34,
  );
  return {
    lead,
    at: { x: 575, y: up(models[0].valueOutput, domain) },
    label: r.t(
      "Prix API : une courbe par modèle, du prix lu au prix écrit",
      "API prices: one curve per model, from the price read to the price written",
    ),
    caption: r.t(
      "Une courbe par modèle : elle part du prix lu, arrive au prix écrit. Échelle log.",
      "One curve per model: from the price read to the price written. Log scale.",
    ),
    art: models
      .map((m, i) => ({ m, i }))
      .reverse()
      .map(({ m, i }) => {
        const [a, b] = [up(m.valueInput, domain), up(m.valueOutput, domain)];
        const [from, to] = [250 + 9 * i, 575 + 9 * i];
        return (
          <g
            key={m.id}
            data-row={m.id}
            data-tone={m.id === lead.id ? "focus" : undefined}
          >
            <path d={`M0 ${a}H${from}${bend(from, a, to, b)}H1000`} />
            <path data-dot d={`M${to} ${b}h0`} />
          </g>
        );
      }),
    tags: shown.map((v) => ({
      x: 955,
      y: up(v, domain),
      text: r.usd(v),
      end: true,
    })),
  };
}

/** Price and score: what each model outdoes, and the edge nothing beats. */
function priceIntelligence(r: Reader): Flagship {
  const { models, frontier } = compared(r);
  const xs = frame(
    models.map((m) => m.blendedPrice),
    true,
    0,
  );
  const ys = frame(
    models.map((m) => m.intelligenceIndex),
    false,
    0.02,
  );
  const place = (m: (typeof models)[number]) => ({
    x: f(330 + 4.6 * project(m.blendedPrice, xs)),
    y: up(m.intelligenceIndex, ys),
  });
  const best = frontier[frontier.length - 1];
  const edge = frontier.map(place);
  return {
    lead: kpi(r, "prix-intelligence-ia", best.id),
    at: place(best),
    label: r.t(
      "Prix et score des modèles : la frontière de Pareto en orange",
      "Price and score of the models: the Pareto frontier in orange",
    ),
    caption: r.t(
      "Chaque angle est un modèle, avec tout ce qu’il surpasse à sa droite et sous lui. En orange, la frontière.",
      "Each corner is a model, with all it outdoes to its right and below. In orange, the frontier.",
    ),
    art: (
      <>
        <path data-axis d={`M0 ${BASE}H1000`} />
        {models.map((m) => {
          const { x, y } = place(m);
          return (
            <g
              key={m.id}
              data-row={m.id}
              data-tone={m.paretoFrontierWeak ? "focus" : undefined}
            >
              <path data-thin d={`M${x} ${BASE}V${y}H1000`} />
              <path data-dot d={`M${x} ${y}h0`} />
            </g>
          );
        })}
        <path
          data-tone="focus"
          data-line
          d={`M${edge[0].x} ${BASE}V${edge.map(({ x, y }, i) => (i ? `H${x}V${y}` : y)).join("")}H1000`}
        />
      </>
    ),
    tags: frontier.slice(-3).map((m) => {
      const { x, y } = place(m);
      return { x: x - 6, y, text: m.model, end: true, over: true };
    }),
  };
}

/** Benchmarks: every model threads its way through the tests it sat. */
function benchmarks(r: Reader): Flagship {
  const tests = [
    { name: "HLE-Diamond", ids: TESTS.hle, x: 400 },
    { name: "Terminal-Bench 4.1", ids: TESTS.terminal, x: 545 },
    { name: r.t("Indice AA", "AA index"), ids: TESTS.index, x: 690 },
    { name: "ARC-AGI-2", ids: TESTS.arc2, x: 818 },
    { name: "ARC-AGI-3", ids: TESTS.arc3, x: 945 },
  ].map((test) => {
    const rows = test.ids.map(r.row);
    return {
      ...test,
      rows,
      domain: frame(
        rows.map((s) => s.valueInput!),
        false,
        0.03,
      ),
    };
  });
  const leader = r.row("bench-01");
  const names = [
    ...new Set(tests.flatMap((test) => test.rows.map((s) => s.model))),
  ]
    // The leader last, over the others.
    .sort((a, b) => Number(a === leader.model) - Number(b === leader.model));
  return {
    lead: kpi(r, "benchmarks-modeles-ia", leader.id),
    at: { x: tests[2].x, y: up(leader.valueInput!, tests[2].domain) },
    label: r.t(
      `Scores par test : un fil par modèle, ${leader.model} en orange`,
      `Scores by test: one thread per model, ${leader.model} in orange`,
    ),
    caption: r.t(
      `Un fil par modèle, un montant par test, le meilleur score en haut. En orange, ${leader.model}.`,
      `One thread per model, one upright per test, the best score on top. In orange, ${leader.model}.`,
    ),
    art: (
      <>
        {tests.map(({ x }) => (
          <path key={x} data-axis d={`M${x} ${TOP - 20}V${BASE}`} />
        ))}
        {names.map((name) => {
          const points = tests.flatMap(({ rows, domain, x }) => {
            const s = rows.find((row) => row.model === name);
            return s ? [{ id: s.id, x, y: up(s.valueInput!, domain) }] : [];
          });
          const [first, last] = [points[0], points[points.length - 1]];
          const alone = points.length === 1;
          return (
            <g
              key={name}
              data-tone={name === leader.model ? "focus" : undefined}
            >
              <path
                data-row={points.map(({ id }) => id).join(" ")}
                d={
                  `M${alone ? first.x - 16 : 0} ${first.y}H${first.x}` +
                  points
                    .slice(1)
                    .map(({ x, y }, i) => bend(points[i].x, points[i].y, x, y))
                    .join("") +
                  `H${alone ? last.x + 16 : 1000}`
                }
              />
              <path
                data-dot
                d={points.map(({ x, y }) => `M${x} ${y}h0`).join("")}
              />
            </g>
          );
        })}
      </>
    ),
    tags: tests.map(({ name, x }) => ({ x, y: 26, text: name, wide: true })),
  };
}

/** Coding agents: a branch per plan in dollars, as long as its starting price is high. */
function codingAgents(r: Reader): Flagship {
  const plans = stats(r)
    .filter(monthlyUsd)
    .sort((a, b) => a.valueInput - b.valueInput);
  const domain = frame(
    plans.map((s) => s.valueInput),
    true,
    0,
  );
  const lead = kpi(r, "coding-agents", "coding-06");
  const step = (BASE - TOP) / (plans.length - 1);
  const lane = (i: number) => f(BASE - i * step);
  const end = (v: number) => f(705 + 2.6 * project(v, domain));
  const trunk = 905;
  const at = plans.findIndex((s) => s.id === lead.id);
  return {
    lead,
    at: { x: end(plans[at].valueInput), y: lane(at) },
    label: r.t(
      "Formules des coding agents : une branche par formule en dollars, à son prix de départ, du moins cher au plus cher",
      "Coding agent plans: one branch per plan in dollars, at its starting price, from the cheapest to the dearest",
    ),
    caption: r.t(
      "Une branche par formule en dollars, à son prix de départ : plus elle va loin, plus le mois coûte cher. Échelle log.",
      "One branch per plan in dollars, at its starting price: the further it runs, the dearer the month. Log scale.",
    ),
    art: plans
      .map((s, i) => ({ s, i }))
      .reverse()
      .map(({ s, i }) => {
        const [from, y] = [250 + 11 * i, lane(i)];
        const x = end(s.valueInput);
        return (
          <g
            key={s.id}
            data-row={s.id}
            data-tone={s.id === lead.id ? "focus" : undefined}
          >
            <path
              d={`M0 ${trunk}H${from}${bend(from, trunk, from + 250, y)}H${x}`}
            />
            <path data-dot d={`M${x} ${y}h0`} />
          </g>
        );
      }),
    tags: [plans[plans.length - 1]].map((s) => ({
      x: end(s.valueInput) - 12,
      y: lane(plans.indexOf(s)),
      text: s.model,
      end: true,
    })),
  };
}

/** Releases: an arc joins two launches of a lab, as wide as the wait. */
function releases(r: Reader): Flagship {
  const all = ["vague-2025", "frontiere-2026", "open-weight-2026"].flatMap(
    (id) => r.rows(id),
  );
  const day = (s: Stat) => Date.parse(iso(s));
  const span = { min: Date.UTC(2025, 0, 1), max: Date.UTC(2027, 0, 1) };
  const x = (s: Stat) => f(40 + 9.1 * project(day(s), span));
  const waits = [...new Set(all.map((s) => s.provider))].flatMap((lab) => {
    const own = all
      .filter((s) => s.provider === lab)
      .sort((a, b) => day(a) - day(b));
    return own.slice(1).map((s, i) => [own[i], s] as const);
  });
  const widest = Math.max(...waits.map(([a, b]) => x(b) - x(a)));
  const lead = kpi(r, "sorties-modeles-ia", "rel-28");
  const months = Array.from({ length: 25 }, (_, i) =>
    f(40 + 9.1 * project(Date.UTC(2025, i, 1), span)),
  );
  const [from, to] = [r.row("rel-16"), r.row("rel-17")];
  const arc = (a: number, b: number, k = 1) => {
    const [rx, ry] = [(b - a) / 2, ((b - a) / widest) * (BASE - TOP) * k];
    return `M${a} ${BASE}A${f(rx)} ${f(ry)} 0 0 1 ${b} ${BASE}`;
  };
  return {
    lead,
    side: "left",
    at: { x: f((x(from) + x(to)) / 2), y: BASE - 26 },
    label: r.t(
      "Sorties de 2025 et 2026 : un arc entre deux sorties d’un même laboratoire",
      "Releases of 2025 and 2026: an arc between two releases of the same lab",
    ),
    caption: r.t(
      "Chaque arc relie deux sorties d’un même laboratoire. Fin 2026, ils se resserrent.",
      "Each arc joins two releases of the same lab. By the end of 2026 they tighten.",
    ),
    art: (
      <>
        <path data-axis d={`M0 ${BASE}H1000`} />
        <path
          data-axis
          d={months.map((m, i) => `M${m} ${BASE}v${i % 12 ? 10 : 26}`).join("")}
        />
        {waits.map(([a, b]) => {
          const lit = a === from && b === to;
          return (
            <g
              key={a.id}
              data-row={`${a.id} ${b.id}`}
              data-tone={lit ? "focus" : undefined}
            >
              {/* The same wait drawn thrice: only the outer arc is to scale. */}
              {!lit &&
                [0.94, 0.88].map((k) => (
                  <path key={k} data-soft d={arc(x(a), x(b), k)} />
                ))}
              <path d={arc(x(a), x(b))} />
            </g>
          );
        })}
        {all.map((s) => (
          <path
            key={s.id}
            data-dot
            data-row={s.id}
            data-tone={s === from || s === to ? "focus" : undefined}
            d={`M${x(s)} ${BASE}h0`}
          />
        ))}
      </>
    ),
    tags: [
      {
        x: f((months[23] + months[24]) / 2),
        y: BASE + 60,
        text: r.t("déc. 2026", "Dec 2026"),
        wide: true,
      },
    ],
  };
}

/** Open weights: a point per billion parameters, lit when a token uses it. */
function openWeight(r: Reader): Flagship {
  const kimi = r.row("ow-01");
  const [total, on] = [r.value("ow-01"), r.value("ow-01", "valueOutput")];
  const side = 10;
  const sheets = total / side ** 2;
  // Two axes of a sheet seen from above, and the gap between two sheets.
  const [ax, ay, gap] = [27, 7.4, 14.4];
  const spot = (n: number) => {
    const [i, j] = [n % side, Math.floor(n / side) % side];
    const sheet = Math.floor(n / side ** 2);
    return [
      f(280 + (i - j) * ax),
      f(6 + (i + j + 1) * ay + (sheets - 1 - sheet) * gap),
    ];
  };
  const rank = shuffled(total);
  const lit = Array.from({ length: total }, (_, n) => n).filter(
    (n) => rank[n] < on,
  );
  const [w, h] = [side * ax, side * ay];
  return {
    fit: "whole",
    lead: {
      id: kimi.id,
      value: inBillions(r, on),
      label: r.t(
        `paramètres actifs par token dans ${kimi.model}, sur ${inBillions(r, total)} au total`,
        `active parameters per token in ${kimi.model}, out of ${inBillions(r, total)} in all`,
      ),
    },
    at: { x: 556, y: BASE },
    label: r.t(
      `${kimi.model} en couches de points : en orange, la part active pour un token`,
      `${kimi.model} as layers of dots: in orange, the part active for one token`,
    ),
    caption: r.t(
      "Un point par milliard de paramètres. En orange, ceux qu’un seul token fait travailler.",
      "One dot per billion parameters. In orange, the ones a single token puts to work.",
    ),
    art: (
      <svg viewBox="0 0 560 560" preserveAspectRatio="xMaxYMid meet">
        <pattern
          id="dh-params"
          width="1"
          height="1"
          patternUnits="userSpaceOnUse"
          patternTransform={`matrix(${ax} ${ay} ${-ax} ${ay} 280 6)`}
        >
          <circle cx="0.5" cy="0.5" r="0.07" />
        </pattern>
        {Array.from({ length: sheets }, (_, s) => (
          <path
            key={s}
            data-sheet
            transform={`translate(0 ${f((sheets - 1 - s) * gap)})`}
            d={`M280 6l${w} ${h}l${-w} ${h}l${-w} ${-h}z`}
          />
        ))}
        <path
          data-dot="lit"
          data-row={kimi.id}
          data-tone="focus"
          d={lit.map((n) => `M${spot(n).join(" ")}h0`).join("")}
        />
      </svg>
    ),
  };
}

/** Adoption: a stack of dashes per population, as high as its share. */
function adoption(r: Reader): Flagship {
  const v = r.value;
  const [sme] = [v("adopt-11", "valueOutput")];
  // The two references first, then everyone else from the lowest share up.
  const others = [
    ...[
      "adopt-03",
      "adopt-04",
      "adopt-05",
      "adopt-06",
      "adopt-08",
      "adopt-09",
      "adopt-10",
      "adopt-11",
      "adopt-12",
      "adopt-13",
      "adopt-14",
      "adopt-15",
      "adopt-16",
      "adopt-17",
      "adopt-18",
      "adopt-20",
    ].map((id) => [id, v(id)] as const),
    ["adopt-11", sme] as const,
    ...["adopt-12", "adopt-14", "adopt-16", "adopt-17", "adopt-20"].map(
      (id) => [id, v(id, "valueOutput")] as const,
    ),
  ].sort((a, b) => a[1] - b[1]);
  const highest = others[others.length - 1];
  const columns = [
    ["adopt-01", v("adopt-01")],
    ["adopt-02", v("adopt-02")],
    ...others,
  ] as const;
  const step = 408 / columns.length;
  const x = (i: number) => f(592 + (i + 0.5) * step + (i > 1 ? 6 : 0));
  // Percentages keep their own scale: the full height would be everyone.
  const y = (share: number) => f(1000 - share * 9.4);
  return {
    lead: kpi(r, "adoption-ia-entreprise", "adopt-01"),
    side: "above",
    at: { x: x(0), y: y(v("adopt-01")) },
    label: r.t(
      "Part des entreprises qui utilisent l’IA, population par population, la moyenne de l’Union européenne en orange",
      "Share of companies using AI, population by population, the European Union average in orange",
    ),
    caption: r.t(
      "Une pile par population étudiée, aussi haute que sa part d’utilisateurs. En orange, l’Union européenne.",
      "One stack per population surveyed, as high as its share of users. In orange, the European Union.",
    ),
    art: columns.map(([id, share], i) => (
      <path
        key={id + i}
        data-row={id}
        data-dash
        data-tone={i ? undefined : "focus"}
        d={`M${x(i)} 1000V${y(share)}`}
      />
    )),
    tags: [
      { x: x(1), y: y(v("adopt-02")), text: "France", over: true, wide: true },
      {
        x: 990,
        y: y(highest[1]),
        text: r.pct(highest[1]),
        end: true,
        over: true,
      },
    ],
  };
}

/** Sovereign AI: rings of equal area, so a billion always weighs the same. */
function sovereign(r: Reader): Flagship {
  const [europe, france] = [r.value("souv-09"), r.value("souv-11")];
  const R = 560;
  const every = 2;
  const ring = (billions: number) => {
    const q = f(R * Math.sqrt(billions / europe));
    return `M${-q} 0a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`;
  };
  const euros = inEuros(r);
  return {
    fit: "centre",
    side: "around",
    lead: kpi(r, "ia-souveraine", "souv-09"),
    at: { x: 735, y: 600 },
    label: r.t(
      "Investissements annoncés pour l’IA : des anneaux de même surface, un pour deux milliards d’euros",
      "Investment announced for AI: rings of equal area, one for every two billion euros",
    ),
    caption: r.t(
      "Un anneau pour deux milliards d’euros, tous de même surface. En orange le plan européen, en bleu l’annonce française.",
      "One ring for every two billion euros, all of equal area. The European plan in orange, the French announcement in blue.",
    ),
    art: (
      <svg x="73.5%" y="60%" overflow="visible">
        <g data-rings>
          <path
            data-row="souv-09"
            d={Array.from({ length: europe / every - 1 }, (_, i) =>
              ring((i + 1) * every),
            ).join("")}
          />
          <path
            data-row="souv-11"
            data-tone="twin"
            data-line
            d={ring(france)}
          />
          <path
            data-row="souv-09"
            data-tone="focus"
            data-line
            d={ring(europe)}
          />
        </g>
      </svg>
    ),
    tags: [
      {
        x: 975,
        y: 60,
        text: r.t("France : ", "France: ") + euros(france * 1000),
        end: true,
        tone: "twin",
      },
    ],
  };
}

/** Project costs: where the money goes this year, and where it goes next. */
function projectCost(r: Reader): Flagship {
  const { total, lines, dataLine, platforms, rest } = spending(r);
  const perLine = 50;
  const bands = [
    ...[...lines]
      .reverse()
      .map(({ id, name, years, tone }) => ({ id, name, years, tone })),
    {
      id: "cout-14",
      name: "",
      years: [
        platforms[0] + platforms[1] + dataLine.years[0],
        rest + dataLine.years[1],
      ],
      tone: undefined,
    },
  ].sort((a, b) => a.years[0] - b.years[0]);
  const [left, right] = [548, 860];
  const k = (BASE - TOP) / total[1];
  const tops = [BASE - total[0] * k, TOP];
  const strands = bands.flatMap((band) => {
    const n = Math.max(1, Math.round(band.years[0] / perLine));
    const from = [...tops];
    band.years.forEach((v, i) => (tops[i] += v * k));
    const middle = f(from[1] + (band.years[1] * k) / 2);
    return [
      {
        ...band,
        middle,
        paths: Array.from({ length: n }, (_, j) => {
          const [a, b] = band.years.map((v, i) =>
            f(from[i] + ((j + 0.5) / n) * v * k),
          );
          return `M0 ${a}H${left}${bend(left, a, right, b)}H1000`;
        }),
      },
    ];
  });
  return {
    lead: kpi(r, "cout-projet-ia", "cout-01"),
    at: { x: left, y: f(BASE - total[0] * k) },
    label: r.t(
      "Dépenses mondiales en IA, poste par poste, de 2026 à 2027 : les modèles en orange",
      "Worldwide AI spending, item by item, from 2026 to 2027: the models in orange",
    ),
    caption: r.t(
      "Chaque faisceau est un poste de dépense, à gauche en 2026, à droite en 2027. En orange, les modèles.",
      "Each beam is a spending item, 2026 on the left, 2027 on the right. In orange, the models.",
    ),
    art: (
      <>
        {strands.map(({ id, tone, paths }) => (
          <path key={id} data-row={id} data-tone={tone} d={paths.join("")} />
        ))}
        <path data-gauge d={`M${right} ${TOP}V${BASE}`} />
      </>
    ),
    tags: [
      {
        x: right,
        y: 26,
        text: r.sum(total[1], "$", "B") + r.t(" en 2027", " in 2027"),
      },
      ...strands
        .filter(({ paths, name }) => paths.length > 4 && name)
        .map(({ name, middle }) => ({
          x: 985,
          y: middle,
          text: short(name),
          end: true,
        })),
    ],
  };
}

export const FLAGSHIPS: Record<string, (r: Reader) => Flagship> = {
  "prix-modeles-ia": pricing,
  "prix-intelligence-ia": priceIntelligence,
  "benchmarks-modeles-ia": benchmarks,
  "coding-agents": codingAgents,
  "sorties-modeles-ia": releases,
  "modeles-open-weight": openWeight,
  "adoption-ia-entreprise": adoption,
  "ia-souveraine": sovereign,
  "cout-projet-ia": projectCost,
};
