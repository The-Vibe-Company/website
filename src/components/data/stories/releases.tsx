import { fromZero, logAndLinear } from "@/lib/data-axis";
import { project } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import type { Stat } from "@/lib/data-hub";
import { iso, short, tokens } from "../figures";
import type { TipData } from "../kit/core";
import type { Lane } from "../kit/Lanes";
import type { Row } from "../kit/Rows";
import { Areas, Calendar, Lanes, Rows } from "../live";
import { ChapterHead, Fig, Head, N, Reads, type Section } from "../parts";

/** Released with open weights in 2025; in 2026 they have their own chapter. */
const OPEN_2025 = ["rel-01", "rel-03", "rel-04", "rel-07"];

const DAY = 86_400_000;
const day = (date: string) => Date.parse(date) / DAY;

export function releases(r: Reader): Section[] {
  const { t } = r;
  const open2026 = r.rows("open-weight-2026");
  const all = [
    ...r.rows("vague-2025"),
    ...r.rows("frontiere-2026"),
    ...open2026,
  ];
  const isOpen = (s: Stat) => OPEN_2025.includes(s.id) || open2026.includes(s);
  const OPEN = t("Poids ouverts", "Open weights");
  const CLOSED = t("Propriétaire", "Proprietary");
  const date = (s: Stat) => r.date(iso(s));
  const tip = (s: Stat): TipData => ({
    title: s.model,
    group: s.provider,
    rows: [
      [t("Sortie", "Released"), date(s)],
      [t("Accès", "Access"), isOpen(s) ? OPEN : CLOSED],
    ],
    note: s.label,
  });

  const labs = [...new Set(all.map((s) => s.provider))]
    .map((name) => ({ name, stats: all.filter((s) => s.provider === name) }))
    .sort((a, b) => b.stats.length - a.stats.length);
  const lanes: Lane[] = labs.map(({ name, stats }) => ({
    key: name,
    name: short(name),
    marks: stats.map((s) => ({
      id: s.id,
      x: day(iso(s)),
      text: short(s.model),
      group: isOpen(s) ? "open" : "closed",
      shape: isOpen(s) ? "ring" : "circle",
      tip: tip(s),
    })),
  }));
  const domain = { min: day("2025-01-01"), max: day("2027-01-01") };
  const quarters = [2025, 2026].flatMap((year) =>
    [0, 3, 6, 9].map((month) => {
      const time = Date.UTC(year, month, 1);
      return {
        at: project(time / DAY, domain),
        text: new Date(time).toLocaleDateString(r.data.locale, {
          month: "short",
          ...(month === 0 && { year: "numeric" }),
          timeZone: "UTC",
        }),
      };
    }),
  );
  const stops = [...new Set(all.map(iso))]
    .sort()
    .map((date) => ({ x: day(date), text: r.date(date) }));

  /** The releases of a chapter on the calendar of their year, then in words. */
  const year = (
    chapter: string,
    of: number,
    plate: string,
    title: React.ReactNode,
    lede?: React.ReactNode,
  ) => {
    const stats = r.rows(chapter);
    return (
      <Fig
        r={r}
        plate={plate}
        rows={stats.map((s) => s.id)}
        title={title}
        lede={lede}
      >
        <Calendar
          fr={r.fr}
          label={t(`Sorties de ${of}, jour par jour`, `Releases of ${of}, day by day`)}
          year={of}
          days={stats.map((s) => ({
            id: s.id,
            date: iso(s),
            name: short(s.model),
            tone: isOpen(s) ? "twin" : "focus",
            tip: tip(s),
          }))}
        />
        <p className="dh-key">
          {stats.some((s) => !isOpen(s)) && <span data-tone="focus">{CLOSED}</span>}
          {stats.some(isOpen) && <span data-tone="twin">{OPEN}</span>}
        </p>
        <ol className="dh-log">
          {stats.map((s) => (
            <li key={s.id}>
              <time dateTime={iso(s)}>{date(s)}</time>
              <div>
                <b>{s.model}</b>
                <p>{s.label}</p>
              </div>
            </li>
          ))}
        </ol>
      </Fig>
    );
  };

  const days = (v: number) => t(`${r.n(v)} jours`, `${r.n(v)} days`);
  const gap = (id: string, short: number, long?: number): Row => ({
    id,
    name: r.row(id).provider.replace(/ \(.*\)$/, ""),
    sub: r.row(id).model,
    v: short,
    text: days(short),
    ...(long !== undefined && { w: long, wText: r.n(long) }),
    tip: {
      title: r.row(id).model,
      group: r.row(id).provider,
      rows: [
        ...(long !== undefined
          ? ([[t("Écart le plus long", "Longest gap"), days(long)]] as [string, string][])
          : []),
        [
          long === undefined ? t("Écart", "Gap") : t("Écart le plus court", "Shortest gap"),
          days(short),
        ],
      ],
      note: r.row(id).label,
    },
  });
  const [grok] = r.read("rel-14", "label", "# jours après Grok 4.6");
  const gaps = [
    gap("rel-29", r.value("rel-29"), r.value("rel-29", "valueOutput")),
    gap("rel-28", r.value("rel-28", "valueOutput"), r.value("rel-28")),
    gap("rel-27", r.value("rel-27"), r.value("rel-27", "valueOutput")),
    gap("rel-30", r.value("rel-30")),
    gap("rel-14", grok),
  ];

  // Parameters in billions, as each announcement words them.
  const billions = (v: number) => (v >= 1000 ? r.n(v / 1000) + "T" : r.n(v) + "B");
  const [v4, v4On, v4Flash, v4FlashOn] = r.read(
    "rel-21",
    "label",
    "(#T / #B actifs) et V4-Flash (#B / #B actifs)",
  );
  const [large, largeOn] = r.read("rel-23", "label", "(#T paramètres, #B actifs)");
  const [kimi, kimiOn] = r.read("rel-24", "label", "de #T paramètres (#B actifs)");
  const [glm, glmOn] = r.read("rel-25", "label", "(#B / #B actifs)");
  const [nano, nanoOn, flash, flashOn] = r.read(
    "rel-26",
    "label",
    "Nano (#B / #B actifs) et Mistral 5 Flash (#B / #B actifs)",
  );
  const weights = (
    [
      ["rel-24", "Kimi K3.1 Pro", kimi * 1000, kimiOn],
      ["rel-21", "DeepSeek-V4-Pro", v4 * 1000, v4On],
      ["rel-23", "Mistral Large 4", large * 1000, largeOn],
      ["rel-25", "GLM-5.4", glm, glmOn],
      ["rel-26", "Mistral 5 Flash", flash, flashOn],
      ["rel-21", "DeepSeek-V4-Flash", v4Flash, v4FlashOn],
      ["rel-26", "Mistral 5 Nano", nano, nanoOn],
    ] as [string, string, number, number][]
  ).map(([id, name, total, on]): Row => ({
    id: name,
    name,
    shape: r.shape(r.row(id).provider),
    w: on,
    wText: billions(on),
    v: total,
    text: billions(total),
    tone: "twin",
    tip: {
      title: name,
      group: r.row(id).provider,
      rows: [
        [t("Paramètres actifs", "Active parameters"), billions(on)],
        [t("Paramètres au total", "Total parameters"), billions(total)],
      ],
      note: r.row(id).label,
    },
  }));

  const windows = [
    {
      id: "rel-31",
      v: r.value("rel-31"),
      name: r.row("rel-31").model,
      sub: t("annoncée par Meta en 2025", "announced by Meta in 2025"),
    },
    {
      id: "rel-32",
      v: r.value("rel-32"),
      name: r.row("rel-32").model,
      sub: r.row("rel-32").provider.replaceAll(" / ", ", "),
      tone: "focus" as const,
    },
    {
      id: "rel-33",
      v: r.value("rel-33"),
      name: r.row("rel-33").model,
      sub: t("modèles compacts", "compact models"),
    },
    {
      id: "rel-33-small",
      v: r.value("rel-33", "valueOutput"),
      name: "Gemma 4 (E2B, E4B)",
      sub: t("comme DeepSeek-R1 et gpt-oss en 2025", "like DeepSeek-R1 and gpt-oss in 2025"),
    },
  ].map((w) => ({
    ...w,
    text: tokens(r, w.v),
    tip: {
      title: w.name,
      rows: [[t("Fenêtre de contexte", "Context window"), t(`${r.n(w.v)} tokens`, `${r.n(w.v)} tokens`)]] as [
        string,
        string,
      ][],
      note: r.row(w.id.slice(0, 6)).note,
    },
  }));
  return [
    {
      id: "studio",
      nav: t("La frise", "The timeline"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Deux ans de sorties, jour par jour", "Two years of releases, day by day")}
            lede={t(
              "Une ligne par laboratoire. Faites glisser le curseur : le dernier modèle de chacun s’allume, ceux qui ne sont pas encore sortis s’effacent.",
              "One lane per lab. Drag the cursor: each lab’s latest model lights up, and those not yet released fade out.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={all.map((s) => s.id)}
            title={t(
              "Dix laboratoires sur la même ligne de temps",
              "Ten labs on the same time axis",
            )}
            note={t(
              "Un cercle plein : modèle propriétaire. Un anneau : poids ouverts.",
              "A solid circle: proprietary model. A ring: open weights.",
            )}
          >
            <Lanes
              fr={r.fr}
              label={t("Sorties par laboratoire", "Releases by lab")}
              axis={t("Date de sortie", "Release date")}
              lanes={lanes}
              scales={[{ domain, ticks: quarters }]}
              filters={[
                {
                  key: "closed",
                  label: CLOSED,
                  shape: "circle",
                  count: all.filter((s) => !isOpen(s)).length,
                },
                {
                  key: "open",
                  label: OPEN,
                  shape: "ring",
                  count: all.filter(isOpen).length,
                },
              ]}
              scrub={{
                label: t("Date affichée", "Date shown"),
                lead: t("Le dernier modèle de chacun, au", "Each lab’s latest model, on"),
                none: t("rien encore", "nothing yet"),
                stops,
                start: stops.length - 1,
              }}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Le premier trait", "The first mark"),
                t(
                  <>
                    Tout commence ici le <N>{date(r.row("rel-01"))}</N>, avec
                    DeepSeek-R1 et ses poids ouverts.
                  </>,
                  <>
                    It starts here on <N>{date(r.row("rel-01"))}</N>, with
                    DeepSeek-R1 and its open weights.
                  </>,
                ),
              ],
              [
                t("Deux jours d’écart", "Two days apart"),
                t(
                  <>
                    OpenAI publie gpt-oss le <N>{date(r.row("rel-07"))}</N>, puis GPT-5
                    le <N>{date(r.row("rel-08"))}</N>.
                  </>,
                  <>
                    OpenAI ships gpt-oss on <N>{date(r.row("rel-07"))}</N>, then GPT-5
                    on <N>{date(r.row("rel-08"))}</N>.
                  </>,
                ),
              ],
              [
                t("Un an jour pour jour", "A year to the day"),
                t(
                  <>
                    Gemini 3 sort le <N>{date(r.row("rel-09"))}</N>, Gemini 4 Neon le{" "}
                    <N>{date(r.row("rel-17"))}</N>.
                  </>,
                  <>
                    Gemini 3 comes out on <N>{date(r.row("rel-09"))}</N>, Gemini 4 Neon
                    on <N>{date(r.row("rel-17"))}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "vague-2025",
      nav: t("L’année 2025", "The year 2025"),
      surface: "paper",
      body: (
        <>
          <ChapterHead r={r} id="vague-2025" kicker="2025" />
          {year(
            "vague-2025",
            2025,
            "B",
            t("Un carré par jour, un drapeau par sortie", "One square per day, one flag per release"),
          )}
        </>
      ),
    },
    {
      id: "frontiere-2026",
      nav: t("Les modèles fermés", "Closed models"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="frontiere-2026"
            kicker={t("2026, propriétaires", "2026, proprietary")}
          />
          {year(
            "frontiere-2026",
            2026,
            "C",
            t("De juin à décembre, dix lancements", "From June to December, ten launches"),
            t(
              <>
                La première sortie retenue date du <N>{date(r.row("rel-10"))}</N>, la
                dernière du <N>{date(r.row("rel-19"))}</N>.
              </>,
              <>
                The first release listed dates from <N>{date(r.row("rel-10"))}</N>, the
                last from <N>{date(r.row("rel-19"))}</N>.
              </>,
            ),
          )}
        </>
      ),
    },
    {
      id: "open-weight-2026",
      nav: t("Les poids ouverts", "Open weights"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="open-weight-2026"
            kicker={t("2026, poids ouverts", "2026, open weights")}
          />
          {year(
            "open-weight-2026",
            2026,
            "D",
            t("Deux sorties au printemps, cinq à partir de septembre", "Two in spring, five from September on"),
          )}
          <Fig
            r={r}
            plate="E"
            rows={["rel-21", "rel-23", "rel-24", "rel-25", "rel-26"]}
            title={t(
              "Ce que le modèle contient, ce qu’il allume",
              "What the model holds, what it lights up",
            )}
            lede={t(
              "Un modèle MoE ne fait travailler qu’une partie de ses paramètres à chaque token. Le rond marque les actifs, le carré le total.",
              "A MoE model puts only part of its parameters to work on each token. The circle marks the active ones, the square the total.",
            )}
            note={t(
              "B : milliards de paramètres. T : milliers de milliards.",
              "B: billions of parameters. T: trillions.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Paramètres actifs et au total", "Active and total parameters")}
              views={[
                {
                  key: "weights",
                  label: t("Paramètres", "Parameters"),
                  axis: t("Paramètres", "Parameters"),
                  mark: "dot",
                  rows: weights,
                  scales: logAndLinear(
                    weights.flatMap((row) => [row.v, row.w!]),
                    billions,
                    8,
                  ),
                  legend: [
                    { tone: "peer", label: t("Actifs", "Active") },
                    { tone: "twin", label: t("Au total", "Total") },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "cadence-generations",
      nav: t("La cadence", "The pace"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="cadence-generations"
            kicker={t("Jours entre deux versions", "Days between two versions")}
          />
          <Fig
            r={r}
            plate="F"
            rows={gaps.map((row) => row.id)}
            title={t("Les écarts se resserrent", "The gaps are tightening")}
            lede={t(
              <>
                <N>{days(r.value("rel-29", "valueOutput"))}</N> séparent Claude 4 de
                Claude Opus 5. Il en faut <N>{r.n(r.value("rel-29"))}</N> pour arriver à
                Opus 5.6.
              </>,
              <>
                <N>{days(r.value("rel-29", "valueOutput"))}</N> separate Claude 4 from
                Claude Opus 5. It takes <N>{r.n(r.value("rel-29"))}</N> to get to Opus
                5.6.
              </>,
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Jours entre deux versions", "Days between two versions")}
              views={[
                {
                  key: "gaps",
                  label: t("Cadence", "Pace"),
                  axis: t("Jours", "Days"),
                  mark: "dot",
                  rows: gaps,
                  scales: [
                    fromZero(
                      gaps.flatMap((row) => [row.v, row.w ?? row.v]),
                      (v) => r.n(v),
                      undefined,
                      7,
                    ),
                  ],
                  legend: [
                    { tone: "peer", label: t("Écart le plus long", "Longest gap") },
                    { tone: "focus", label: t("Écart le plus court", "Shortest gap") },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "fenetres-contexte",
      nav: t("La fenêtre de contexte", "The context window"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="fenetres-contexte"
            kicker={t("Tokens lus d’un coup", "Tokens read at once")}
          />
          <Fig
            r={r}
            plate="G"
            rows={["rel-31", "rel-32", "rel-33"]}
            title={t("Quatre fenêtres, à la même échelle", "Four windows, to the same scale")}
            lede={t(
              "La surface de chaque carré est proportionnelle au nombre de tokens.",
              "The area of each square is proportional to the number of tokens.",
            )}
          >
            <Areas
              label={t("Fenêtres de contexte", "Context windows")}
              items={windows}
            />
          </Fig>
        </>
      ),
    },
  ];
}
