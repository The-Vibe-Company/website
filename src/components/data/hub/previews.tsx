import type { CSSProperties, ReactNode } from "react";
import { apiPrice, isPareto } from "@/lib/data-viz";
import type { Reader } from "@/lib/data-reader";
import type { Stat } from "@/lib/data-hub";
import { frame, pack, project, shuffled, treemap } from "@/lib/data-scale";
import { announcements, parameters, spending, TESTS } from "../figures";

/** Size of every drawing. */
const [W, H] = [480, 260];
const f = (v: number) => v.toFixed(1);
/** Horizontal and vertical places of a percentage, inside a margin. */
const px = (p: number, pad = 8) => f(pad + (p / 100) * (W - 2 * pad));
const py = (p: number, pad = 10) => f(H - pad - (p / 100) * (H - 2 * pad));

/** Words over a drawing: outside of its scale, they keep the size of a legend. */
type Name = { x: number; y: number; text: string };
type Preview = { caption: string; art: ReactNode; names?: Name[] };

/** Each API model from what it reads to what it writes, dearest first. */
function pricing(r: Reader): Preview {
  const api = r.data.chapters
    .flatMap((c) => c.stats as Stat[])
    .filter(apiPrice)
    .sort((a, b) => b.valueOutput - a.valueOutput || b.valueInput - a.valueInput);
  const domain = frame(api.flatMap((m) => [m.valueInput, m.valueOutput]), true, 0.02);
  const step = H / api.length;
  return {
    caption: r.t(
      `${api.length} modèles, du prix lu au prix écrit, échelle log`,
      `${api.length} models, from the price read to the price written, log scale`,
    ),
    art: api.map((m, i) => {
      const [a, b] = [m.valueInput, m.valueOutput].map((v) => px(project(v, domain)));
      const y = f((i + 0.5) * step);
      return (
        <g key={m.id} data-tone={i ? undefined : "focus"}>
          <path d={`M${a} ${y}H${b}`} strokeWidth="1.5" />
          <circle cx={a} cy={y} r="2.4" data-hollow />
          <circle cx={b} cy={y} r="3.4" />
        </g>
      );
    }),
  };
}

/** Price against score, and the line nothing beats. */
function pareto(r: Reader): Preview {
  const models = r.data.chapters.flatMap((c) => c.stats as Stat[]).filter(isPareto);
  const xs = frame(models.map((m) => m.blendedPrice), true, 0.05);
  const ys = frame(models.map((m) => m.intelligenceIndex), false, 0.08);
  const place = (m: (typeof models)[number]) =>
    [px(project(m.blendedPrice, xs)), py(project(m.intelligenceIndex, ys))] as const;
  const best = models
    .filter((m) => m.paretoFrontierWeak)
    .sort((a, b) => a.blendedPrice - b.blendedPrice);
  return {
    caption: r.t(
      `${models.length} modèles, le prix en largeur, le score en hauteur`,
      `${models.length} models, price across, score upwards`,
    ),
    art: (
      <>
        <path d={`M8 4V${H - 6}H${W - 8}`} data-axis />
        <path
          data-tone="focus"
          fill="none"
          strokeWidth="2"
          d={"M" + best.map((m) => place(m).join(" ")).join("L")}
        />
        {models.map((m) => {
          const [cx, cy] = place(m);
          return (
            <circle
              key={m.id}
              cx={cx}
              cy={cy}
              r={m.paretoFrontierWeak ? 5.5 : 4}
              data-tone={m.paretoFrontierWeak ? "focus" : undefined}
            />
          );
        })}
      </>
    ),
  };
}

/** One upright per test, one line per model that sat at least two of them. */
function benchmarks(r: Reader): Preview {
  const tests = Object.values(TESTS).map((ids) => ids.map(r.row));
  const domains = tests.map((rows) =>
    frame(rows.map((s) => s.valueInput!), false, 0.04),
  );
  const names = [...new Set(tests.flat().map((s) => s.model))];
  const x = (i: number) => px((100 * i) / (tests.length - 1), 14);
  const lines = names
    .map((name) => ({
      name,
      points: tests.flatMap((rows, i) => {
        const s = rows.find((row) => row.model === name);
        return s ? [`${x(i)} ${py(project(s.valueInput!, domains[i]))}`] : [];
      }),
    }))
    .filter((line) => line.points.length > 1);
  const leader = r.row("bench-01").model;
  return {
    caption: r.t(
      `${tests.length} tests, une ligne par modèle, ${leader} en orange`,
      `${tests.length} tests, one line per model, ${leader} in orange`,
    ),
    art: (
      <>
        {tests.map((_, i) => (
          <path key={i} data-axis d={`M${x(i)} 4V${H - 4}`} />
        ))}
        {lines
          .sort((a, b) => Number(a.name === leader) - Number(b.name === leader))
          .map((line) => (
            <g key={line.name} data-tone={line.name === leader ? "focus" : undefined}>
              <path
                fill="none"
                strokeWidth={line.name === leader ? 2.5 : 1.2}
                d={"M" + line.points.join("L")}
              />
              {line.points.map((point) => {
                const [cx, cy] = point.split(" ");
                return <circle key={point} cx={cx} cy={cy} r={line.name === leader ? 4.5 : 2.6} />;
              })}
            </g>
          ))}
      </>
    ),
  };
}

/** A scoreboard, as a terminal would print it. */
function codingAgents(r: Reader): Preview {
  const rows = ["coding-23", "coding-24", "coding-25", "coding-26"].map((id) => ({
    id,
    name: r.row(id).model,
    v: r.value(id),
  }));
  const cells = 50;
  const [step, cell] = [H / rows.length, (W - 16) / cells];
  return {
    caption: r.t(
      "Part des tâches de Terminal-Bench 4.1 résolues",
      "Share of Terminal-Bench 4.1 tasks resolved",
    ),
    names: rows.map((row, i) => ({ x: 8, y: i * step + 24, text: row.name })),
    art: rows.map((row, i) => (
      <g key={row.id} data-tone={i ? undefined : "focus"}>
        {Array.from({ length: cells }, (_, k) => (
          <rect
            key={k}
            x={f(8 + k * cell)}
            y={f(i * step + 29)}
            width={f(cell - 2.4)}
            height="22"
            data-off={k * (100 / cells) >= row.v || undefined}
          />
        ))}
      </g>
    )),
  };
}

/** Every release on its date, one line per lab. */
function releases(r: Reader): Preview {
  const all = ["vague-2025", "frontiere-2026", "open-weight-2026"].flatMap((id) => r.rows(id));
  const time = (s: Stat) =>
    Date.parse(String(s.valueInput).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"));
  const domain = { min: Date.UTC(2025, 0, 1), max: Date.UTC(2027, 0, 1) };
  const last = Math.max(...all.map(time));
  const labs = [...new Set(all.map((s) => s.provider))]
    .map((name) => all.filter((s) => s.provider === name))
    .sort((a, b) => b.length - a.length);
  const step = H / labs.length;
  return {
    caption: r.t(
      `${all.length} sorties sur 2025 et 2026, une ligne par laboratoire`,
      `${all.length} releases over 2025 and 2026, one line per lab`,
    ),
    art: labs.map((stats, i) => {
      const y = f((i + 0.5) * step);
      return (
        <g key={stats[0].provider}>
          <path data-axis d={`M8 ${y}H${W - 8}`} />
          {stats.map((s) => (
            <circle
              key={s.id}
              cx={px(project(time(s), domain))}
              cy={y}
              r={time(s) === last ? 6 : 4}
              data-tone={time(s) === last ? "focus" : undefined}
            />
          ))}
        </g>
      );
    }),
  };
}

/** Parameters of the four largest models, and the part that works per token. */
function openWeight(r: Reader): Preview {
  const sizes = parameters(r)
    .sort((a, b) => b.total - a.total)
    .slice(0, 4);
  const gap = 10;
  const sides = sizes.reduce((sum, s) => sum + Math.sqrt(s.total), 0);
  const scale = (W - 16 - gap * (sizes.length - 1)) / sides;
  let x = 8;
  return {
    caption: r.t(
      "Paramètres au total, et en orange ceux qu’un token fait travailler",
      "Total parameters, and in orange the ones a token puts to work",
    ),
    art: sizes.map((s) => {
      const [side, on] = [scale * Math.sqrt(s.total), scale * Math.sqrt(s.part)];
      const left = x;
      x += side + gap;
      return (
        <g key={s.id}>
          <rect x={f(left)} y={f(H - 10 - side)} width={f(side)} height={f(side)} data-hollow />
          <rect
            x={f(left)}
            y={f(H - 10 - on)}
            width={f(on)}
            height={f(on)}
            data-tone="focus"
          />
        </g>
      );
    }),
  };
}

/** A building of a hundred windows, one per company. */
function adoption(r: Reader): Preview {
  const cols = 20;
  const [w, h] = [(W - 16) / cols, H / (100 / cols)];
  const v = r.value("adopt-01");
  return {
    caption: r.t(
      "Cent entreprises de l’UE, allumées si elles utilisent l’IA",
      "A hundred EU companies, lit up when they use AI",
    ),
    art: shuffled(100).map((rank, i) => (
      <rect
        key={i}
        x={f(8 + (i % cols) * w + 2)}
        y={f(Math.floor(i / cols) * h + 4)}
        width={f(w - 4)}
        height={f(h - 8)}
        data-off={rank >= v || undefined}
        data-tone={rank < v ? "focus" : undefined}
        opacity={v - rank > 0 && v - rank < 1 ? f(v - rank) : undefined}
      />
    )),
  };
}

/** Announced amounts, as circles around the largest. */
function sovereign(r: Reader): Preview {
  const items = announcements(r).sort((a, b) => b.v - a.v);
  const discs = pack(items.map((item) => item.v));
  const top = Math.max(...discs.map((d) => d.y + d.r));
  const k = Math.min((W - 16) / 100, (H - 12) / top);
  const left = (W - 100 * k) / 2;
  return {
    caption: r.t(
      `${items.length} montants, d’InvestAI au supercalculateur Alice Recoque`,
      `${items.length} amounts, from InvestAI to the Alice Recoque supercomputer`,
    ),
    art: items.map((item, i) => (
      <circle
        key={item.id}
        cx={f(left + discs[i].x * k)}
        cy={f(H - 6 - discs[i].y * k)}
        r={f(discs[i].r * k)}
        data-tone={item.tone}
        data-soft
      />
    )),
  };
}

/** Worldwide AI spending in blocks, the models in orange. */
function projectCost(r: Reader): Preview {
  const { lines, dataLine, platforms } = spending(r);
  const tiles = treemap(
    [
      ...[...lines, dataLine].map((line) => ({ id: line.id, value: line.years[0] })),
      { id: "platforms", value: platforms[0] + platforms[1] },
    ],
    W / H,
  );
  /** Edges of a tile, in the units of the drawing. */
  const box = (tile: (typeof tiles)[number]) => ({
    x: (tile.x / 100) * W + 1,
    y: (tile.y / 100) * H + 1,
    w: Math.max(0.5, (tile.w / 100) * W - 2),
    h: Math.max(0.5, (tile.h / 100) * H - 2),
  });
  return {
    caption: r.t(
      "Dépenses mondiales en IA par poste, les modèles en orange",
      "Worldwide AI spending by line, the models in orange",
    ),
    // The largest tiles have room for their name.
    names: tiles
      .filter((tile) => tile.w > 25)
      .map((tile) => ({
        x: box(tile).x + 10,
        y: box(tile).y + 30,
        text: lines.find((line) => line.id === tile.id)!.name,
      })),
    art: tiles.map((tile) => {
      const { x, y, w, h } = box(tile);
      return (
        <rect
          key={tile.id}
          x={f(x)}
          y={f(y)}
          width={f(w)}
          height={f(h)}
          data-tone={tile.id === "cout-13" ? "focus" : undefined}
        />
      );
    }),
  };
}

const PREVIEWS: Record<string, (r: Reader) => Preview> = {
  "prix-modeles-ia": pricing,
  "prix-intelligence-ia": pareto,
  "benchmarks-modeles-ia": benchmarks,
  "coding-agents": codingAgents,
  "sorties-modeles-ia": releases,
  "modeles-open-weight": openWeight,
  "adoption-ia-entreprise": adoption,
  "ia-souveraine": sovereign,
  "cout-projet-ia": projectCost,
};

/** The flagship chart of a dataset in miniature, drawn from the same rows. */
export function Preview({ id, r }: { id: string; r: Reader }) {
  const { caption, art, names = [] } = PREVIEWS[id](r);
  return (
    <figure className="dh-pre">
      <div aria-hidden>
        <svg viewBox={`0 0 ${W} ${H}`}>{art}</svg>
        {names.map(({ x, y, text }) => (
          <span
            key={text}
            style={
              { "--x": f((100 * x) / W), "--y": f((100 * y) / H) } as CSSProperties
            }
          >
            {text}
          </span>
        ))}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
