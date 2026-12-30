import type { ReactNode } from "react";
import { inWords } from "@/lib/data-format";
import type { Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { frame, project, shuffled, type Domain } from "@/lib/data-scale";
import { apiPrice, monthly } from "@/lib/data-viz";
import {
  compared,
  inBillions,
  inMillions,
  iso,
  KPIS,
  short,
  spending,
  TESTS,
} from "../figures";
import { isSplit, type Kpi, type Split } from "../parts";

/*
 * The first screen of each dataset: one drawing, nine subjects. Every line
 * stands for a row of the file, placed by its value; one of them is orange, and
 * the reading of the page hangs from it. All of it is plain SVG in the HTML: no
 * script draws it, delays it or is needed to see it.
 *
 * Drawings live in a box of 1000 by 1000 stretched to the room they are given,
 * beside the title or under it, and hold in it whole: nothing of them runs
 * behind a text or out of the screen. Their strokes keep their width
 * (`vector-effect`), and a dot is a line of no length with round ends, so
 * nothing is ever distorted.
 */

/** A name or a value beside a point of the drawing, in thousandths of it. */
type Tag = {
  x: number;
  y: number;
  text: ReactNode;
  /** The text starts or ends at the point instead of being centred on it. */
  align?: "start" | "end";
  /** The text stands over the point instead of being level with it. */
  over?: boolean;
  /** On a narrow drawing the text steps up a line, clear of its neighbours. */
  step?: boolean;
  /** A low drawing has no room for the text between its neighbours. */
  minor?: boolean;
  tone?: "twin";
};

type Lead = Omit<Kpi, "value"> & { value: Split };
export type Flagship = {
  art: ReactNode;
  /** Its lines run from one edge of the room to the other, past the margins. */
  bleed?: boolean;
  /** The dominant reading, and the point it hangs from. */
  lead: Lead;
  at: { x: number; y: number };
  /** The point is far right: the reading stands on the left of its line. */
  left?: boolean;
  /** What the drawing shows, for those who do not see it. */
  label: string;
  /** How to read it. */
  caption: string;
  tags?: Tag[];
};

/** Foot of the drawing: the reading is under it. */
const BASE = 1000;
const f = (v: number) => +v.toFixed(1);
/** Height of a value, from the foot of the drawing up to its top. */
const up = (v: number, domain: Domain, base = BASE) =>
  f(base * (1 - project(v, domain) / 100));
/** From one height to another, without a corner. */
const bend = (from: number, y1: number, to: number, y2: number) =>
  `C${f((from + to) / 2)} ${y1} ${f((from + to) / 2)} ${y2} ${f(to)} ${y2}`;

/** Of points sorted from the top, those a name can stand beside without a clash. */
function apart<T>(points: T[], y: (point: T) => number) {
  const clear = (from: T[], gap: number) =>
    from.reduce<T[]>((kept, point) => {
      const last = kept[kept.length - 1];
      return !kept.length || y(point) - y(last) > gap ? [...kept, point] : kept;
    }, []);
  const named = clear(points, 110);
  const major = clear(named, 140);
  return named.map((point) => ({
    point,
    y: y(point),
    minor: !major.includes(point),
  }));
}

const stats = (r: Reader) => r.data.chapters.flatMap((c) => c.stats as Stat[]);
/** The key figure that hangs from the drawing: a number, sized to its room. */
const leadOf = (r: Reader, id = KPIS[r.key](r)[0].id) => {
  const lead = KPIS[r.key](r).find((kpi) => kpi.id === id);
  if (!lead || !isSplit(lead.value)) throw new Error(`No figure to hang: ${id}`);
  return lead as Lead;
};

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
    0,
  );
  const lead = leadOf(r, "prix-01");
  const steps = [...new Set(models.map((m) => m.valueOutput))];
  const [from, to] = [40, 690];
  return {
    bleed: true,
    lead,
    left: true,
    at: { x: to, y: up(models[0].valueOutput, domain) },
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
        const [start, end] = [from + 13 * i, to + 9 * i];
        return (
          <g
            key={m.id}
            data-row={m.id}
            data-tone={m.id === lead.id ? "focus" : undefined}
          >
            <path d={`M0 ${a}H${start}${bend(start, a, end, b)}H1000`} />
            <path data-dot d={`M${end} ${b}h0`} />
          </g>
        );
      }),
    tags: apart(steps, (v) => up(v, domain)).map(({ point, y, minor }) => ({
      x: 975,
      y,
      text: r.price(point, r.money(lead.id)),
      align: "end",
      minor,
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
    x: f(30 + 8.6 * project(m.blendedPrice, xs)),
    y: up(m.intelligenceIndex, ys),
  });
  const best = frontier[frontier.length - 1];
  const edge = frontier.map(place);
  return {
    bleed: true,
    lead: leadOf(r, best.id),
    left: true,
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
    // From the best down: the cheapest are too close to the edge for a name.
    tags: apart([...frontier].reverse(), (m) => place(m).y)
      .slice(0, 3)
      .map(({ point, y, minor }) => ({
        x: place(point).x - 8,
        y,
        text: point.model,
        align: "end",
        over: true,
        minor,
      })),
  };
}

/** Benchmarks: every model threads its way through the tests it sat. */
function benchmarks(r: Reader): Flagship {
  const tests = [
    { name: r.t("Indice AA", "AA index"), ids: TESTS.index, x: 90 },
    { name: "HLE-Diamond", ids: TESTS.hle, x: 285 },
    { name: "Terminal-Bench 4.1", ids: TESTS.terminal, x: 510 },
    { name: "ARC-AGI-2", ids: TESTS.arc2, x: 725 },
    { name: "ARC-AGI-3", ids: TESTS.arc3, x: 900 },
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
    bleed: true,
    lead: leadOf(r, leader.id),
    at: { x: tests[0].x, y: up(leader.valueInput!, tests[0].domain) },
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
          <path key={x} data-axis d={`M${x} 0V${BASE}`} />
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
    tags: tests.map(({ name, x }, i) => ({
      x,
      y: 0,
      text: name,
      over: true,
      step: i % 2 === 1,
    })),
  };
}

/** Coding agents: a branch per plan in one currency, as long as its starting price is high. */
function codingAgents(r: Reader): Flagship {
  const lead = leadOf(r);
  // One axis, one currency: the plans sold in that of the lead.
  const { currency } = r.money(lead.id);
  const named = inWords(currency, r.fr);
  const plans = stats(r)
    .filter((s) => monthly(s, currency))
    .sort((a, b) => a.valueInput - b.valueInput);
  const domain = frame(
    plans.map((s) => s.valueInput),
    true,
    0,
  );
  // The branches leave the foot of the drawing, the cheapest first.
  const step = 890 / (plans.length - 1);
  const lane = (i: number) => f(890 - i * step);
  const end = (v: number) => f(350 + 6.1 * project(v, domain));
  const at = plans.findIndex((s) => s.id === lead.id);
  return {
    lead,
    at: { x: end(plans[at].valueInput), y: lane(at) },
    label: r.t(
      `Formules des coding agents : une branche par formule ${named}, à son prix de départ, du moins cher au plus cher`,
      `Coding agent plans: one branch per plan ${named}, at its starting price, from the cheapest to the dearest`,
    ),
    caption: r.t(
      `Une branche par formule ${named}, à son prix de départ : plus elle va loin, plus le mois coûte cher. Échelle log.`,
      `One branch per plan ${named}, at its starting price: the further it runs, the dearer the month. Log scale.`,
    ),
    art: plans
      .map((s, i) => ({ s, i }))
      .reverse()
      .map(({ s, i }) => {
        const [from, y, x] = [10 + 11 * i, lane(i), end(s.valueInput)];
        return (
          <g
            key={s.id}
            data-row={s.id}
            data-tone={s.id === lead.id ? "focus" : undefined}
          >
            <path
              d={`M0 ${BASE}H${from}${bend(from, BASE, from + 280, y)}H${x}`}
            />
            <path data-dot d={`M${x} ${y}h0`} />
          </g>
        );
      }),
    tags: [plans[plans.length - 1]].map((s) => ({
      x: end(s.valueInput) - 25,
      y: lane(plans.indexOf(s)),
      text: s.model,
      align: "end",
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
  const x = (s: Stat) => f(20 + 9.4 * project(day(s), span));
  const waits = [...new Set(all.map((s) => s.provider))].flatMap((lab) => {
    const own = all
      .filter((s) => s.provider === lab)
      .sort((a, b) => day(a) - day(b));
    return own.slice(1).map((s, i) => [own[i], s] as const);
  });
  const widest = Math.max(...waits.map(([a, b]) => x(b) - x(a)));
  const lead = leadOf(r, "rel-28");
  const months = Array.from({ length: 25 }, (_, i) =>
    f(20 + 9.4 * project(Date.UTC(2025, i, 1), span)),
  );
  const [from, to] = [r.row("rel-16"), r.row("rel-17")];
  // The line of time, its months and its years stand over the reading.
  const line = 870;
  const arc = (a: number, b: number, k = 1) => {
    const [rx, ry] = [(b - a) / 2, ((b - a) / widest) * line * k];
    return `M${a} ${line}A${f(rx)} ${f(ry)} 0 0 1 ${b} ${line}`;
  };
  return {
    lead,
    left: true,
    at: {
      x: f((x(from) + x(to)) / 2),
      y: f(line * (1 - (x(to) - x(from)) / widest)),
    },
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
        <path data-axis d={`M0 ${line}H1000`} />
        <path
          data-axis
          d={months.map((m, i) => `M${m} ${line}v${i % 12 ? 28 : 110}`).join("")}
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
            d={`M${x(s)} ${line}h0`}
          />
        ))}
      </>
    ),
    tags: [2025, 2026].map((year, i) => ({
      x: f((months[12 * i] + months[12 * i + 12]) / 2),
      y: 950,
      text: year,
    })),
  };
}

/** Open weights: a point per billion parameters, lit when a token uses it. */
function openWeight(r: Reader): Flagship {
  const kimi = r.row("ow-01");
  const [total, on] = [r.value("ow-01"), r.value("ow-01", "valueOutput")];
  const side = 20;
  const sheets = Math.ceil(total / side ** 2);
  // Half a sheet seen from the side, in width and in height, then the gap that
  // leaves the stack as high as the drawing.
  const [w, h] = [500, 235];
  const gap = (BASE - 2 * h) / Math.max(1, sheets - 1);
  const [ax, ay] = [w / side, h / side];
  const top = (sheet: number) => (sheets - 1 - sheet) * gap;
  const spot = (n: number) => {
    const [i, j] = [n % side, Math.floor(n / side) % side];
    return [
      f(w + (i - j) * ax),
      f(top(Math.floor(n / side ** 2)) + (i + j + 1) * ay),
    ];
  };
  const rank = shuffled(total);
  const lit = Array.from({ length: total }, (_, n) => n).filter(
    (n) => rank[n] < on,
  );
  return {
    lead: {
      id: kimi.id,
      value: { number: inBillions(r, on) },
      label: r.t(
        `paramètres actifs par token dans ${kimi.model}, sur ${inBillions(r, total)} au total`,
        `active parameters per token in ${kimi.model}, out of ${inBillions(r, total)} in all`,
      ),
    },
    // The left corner of the lowest sheet.
    at: { x: 0, y: BASE - h },
    label: r.t(
      `${kimi.model} en couches de points : en orange, la part active pour un token`,
      `${kimi.model} as layers of dots: in orange, the part active for one token`,
    ),
    caption: r.t(
      "Un point par milliard de paramètres. En orange, ceux qu’un seul token fait travailler.",
      "One dot per billion parameters. In orange, the ones a single token puts to work.",
    ),
    art: (
      <>
        <pattern
          id="dh-params"
          width="1"
          height="1"
          patternUnits="userSpaceOnUse"
          patternTransform={`matrix(${ax} ${ay} ${-ax} ${ay} ${w} 0)`}
        >
          <circle cx="0.5" cy="0.5" r="0.08" />
        </pattern>
        {Array.from({ length: sheets }, (_, s) => (
          <path
            key={s}
            data-sheet
            transform={`translate(0 ${f(top(s))})`}
            d={`M${w} 0l${w} ${h}l${-w} ${h}l${-w} ${-h}z`}
          />
        ))}
        <path
          data-dot="lit"
          data-row={kimi.id}
          data-tone="focus"
          d={lit.map((n) => `M${spot(n).join(" ")}h0`).join("")}
        />
      </>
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
  const step = 985 / columns.length;
  const x = (i: number) => f((i + 0.5) * step + (i > 1 ? 15 : 0));
  // Percentages keep their own scale: the full height would be everyone.
  const y = (share: number) => f(BASE - share * 10);
  return {
    lead: leadOf(r, "adopt-01"),
    at: { x: x(0), y: BASE },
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
        d={`M${x(i)} ${BASE}V${y(share)}`}
      />
    )),
    tags: [
      {
        x: x(1) - step / 2,
        y: y(v("adopt-02")),
        text: "France",
        align: "start",
        over: true,
      },
      {
        x: 1000,
        y: y(highest[1]),
        text: r.pct(highest[1]),
        align: "end",
        over: true,
      },
    ],
  };
}

/** Sovereign AI: half rings of equal area, so a billion always weighs the same. */
function sovereign(r: Reader): Flagship {
  const [europe, france] = [r.value("souv-09"), r.value("souv-11")];
  const every = 5;
  // The widest of them, and the middle they share.
  const [rx, ry, middle] = [500, BASE, 500];
  const ring = (billions: number) => {
    const k = Math.sqrt(billions / europe);
    const [a, b] = [f(rx * k), f(ry * k)];
    return `M${f(middle - a)} ${BASE}a${a} ${b} 0 0 1 ${f(2 * a)} 0`;
  };
  const amount = inMillions(r);
  return {
    lead: leadOf(r, "souv-09"),
    at: { x: middle - rx, y: BASE },
    label: r.t(
      `Investissements annoncés pour l’IA : des demi-anneaux de même surface, un pour ${amount(every * 1000)}`,
      `Investment announced for AI: half rings of equal area, one for every ${amount(every * 1000)}`,
    ),
    caption: r.t(
      `Un demi-anneau pour ${amount(every * 1000)}, tous de même surface. En orange le plan européen, en bleu l’annonce française.`,
      `Half a ring for every ${amount(every * 1000)}, all of equal area. The European plan in orange, the French announcement in blue.`,
    ),
    art: (
      <>
        <path data-axis d={`M0 ${BASE}H1000`} />
        <path
          data-row="souv-09"
          d={Array.from({ length: europe / every - 1 }, (_, i) =>
            ring((i + 1) * every),
          ).join("")}
        />
        <path data-row="souv-11" data-tone="twin" data-line d={ring(france)} />
        <path data-row="souv-09" data-tone="focus" data-line d={ring(europe)} />
      </>
    ),
    tags: [
      {
        x: middle,
        y: f(BASE - ry * Math.sqrt(france / europe)),
        text: r.t("France : ", "France: ") + amount(france * 1000),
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
  const [left, right] = [20, 700];
  const k = BASE / total[1];
  const tops = [BASE - total[0] * k, 0];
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
          return `M${left} ${a}${bend(left, a, right, b)}H1000`;
        }),
      },
    ];
  });
  return {
    bleed: true,
    lead: leadOf(r, "cout-01"),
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
        {/* One row of the file details two of the items: their names differ. */}
        {strands.map(({ id, name, tone, paths }) => (
          <path key={id + name} data-row={id} data-tone={tone} d={paths.join("")} />
        ))}
        <path data-gauge d={`M${right} 0V${BASE}`} />
      </>
    ),
    tags: [
      {
        x: right,
        y: 0,
        text: r.price(total[1], r.money("cout-01"), 0) + r.t(" en 2027", " in 2027"),
        over: true,
      },
      ...strands
        .filter(({ paths, name }) => paths.length > 4 && name)
        .map(
          ({ name, middle }): Tag => ({
            x: 985,
            y: middle,
            text: short(name),
            align: "end",
          }),
        ),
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
