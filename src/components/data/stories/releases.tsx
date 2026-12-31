import { dayOf, fromZero, logAndLinear, yearly } from "@/lib/data-axis";
import { project } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import type { Stat } from "@/lib/data-hub";
import { labName, labTone, lastRead } from "@/lib/data-viz";
import { ChapterHead } from "../chapter";
import { iso, short, tokens } from "../figures";
import type { TipData } from "../kit/core";
import type { Lane } from "../kit/Lanes";
import type { Row } from "../kit/Rows";
import { Areas, Calendar, Lanes, Rows } from "../live";
import { Fig, Head, N, type Section } from "../parts";
import { Timeline } from "../timeline/Timeline";

/**
 * Released with open weights in 2025; in 2026 they have their own chapter. The
 * rows of earlier years say it themselves, in `openWeights`.
 */
const OPEN_2025 = ["rel-01", "rel-03", "rel-04", "rel-07"];

const yearOf = (s: Stat) => iso(s).slice(0, 4);
/** Every year some rows cover, in order. */
const yearsOf = (stats: Stat[]) => [...new Set(stats.map(yearOf))].sort();

export function releases(r: Reader): Section[] {
  const { t } = r;
  const past = [...r.rows("pionniers-2019-2022"), ...r.rows("expansion-2023-2024")];
  const open2026 = r.rows("open-weight-2026");
  const recent = [
    ...r.rows("vague-2025"),
    ...r.rows("frontiere-2026"),
    ...open2026,
  ];
  const all = [...past, ...recent];
  const isOpen = (s: Stat) =>
    s.openWeights ?? (OPEN_2025.includes(s.id) || open2026.includes(s));
  const OPEN = t("Poids ouverts", "Open weights");
  const CLOSED = t("Propriétaire", "Proprietary");
  const date = (s: Stat) => r.date(iso(s));
  const tip = (s: Stat): TipData => ({
    row: r.sent.get(s.id)!,
    says: "label",
    rows: [
      [t("Sortie", "Released"), date(s)],
      [t("Accès", "Access"), isOpen(s) ? OPEN : CLOSED],
    ],
  });

  const labs = [...new Set(all.map((s) => labName(s.provider)))]
    .map((name) => ({ name, stats: all.filter((s) => labName(s.provider) === name) }))
    .sort((a, b) => b.stats.length - a.stats.length);
  const lanes: Lane[] = labs.map(({ name, stats }) => ({
    key: name,
    name,
    tone: labTone(name),
    shape: r.shape(name),
    marks: stats.map((s) => ({
      id: s.id,
      x: dayOf(iso(s)),
      text: short(s.model),
      group: isOpen(s) ? "open" : "closed",
      shape: isOpen(s) ? "ring" : "circle",
      tip: tip(s),
    })),
  }));
  // Whole years, from the first release to the last: they follow the file.
  const spans = [all, past, recent].map((stats) => {
    const years = yearsOf(stats);
    const [first, last] = [years[0], years[years.length - 1]];
    const domain = { min: dayOf(`${first}-01-01`), max: dayOf(`${Number(last) + 1}-01-01`) };
    return { years, name: `${first}-${last}`, domain };
  });
  const [, , { years: recentYears }] = spans;
  /** A graduation per year, or per quarter when the period is short. */
  const scales = spans.map(({ years, domain }) => ({
    domain,
    ticks:
      years.length > 2
        ? yearly(domain)
        : years.flatMap((year) =>
            ["01", "04", "07", "10"].map((month) => {
              const start = `${year}-${month}-01`;
              return {
                at: project(dayOf(start), domain),
                text: new Date(start).toLocaleDateString(r.data.locale, {
                  month: "short",
                  ...(month === "01" && { year: "numeric" }),
                  timeZone: "UTC",
                }),
              };
            }),
          ),
  }));
  const stops = [...new Set(all.map(iso))]
    .sort()
    .map((date) => ({ x: dayOf(date), text: r.date(date) }));

  const inYear = (chapter: string, year: string) =>
    r.rows(chapter).filter((s) => yearOf(s) === year);
  /** The earlier years were read after the rest: a plate that holds some says when. */
  const readOn = (stats: Stat[]) =>
    stats.some((s) => past.includes(s)) ? lastRead(stats) : undefined;
  /** Some releases on the calendar of their year, or of each one, then in words. */
  const calendar = (
    stats: Stat[],
    plate: string,
    title: React.ReactNode,
    lede?: React.ReactNode,
  ) => {
    const years = yearsOf(stats);
    return (
      <Fig
        r={r}
        plate={plate}
        rows={stats.map((s) => s.id)}
        read={readOn(stats)}
        title={title}
        lede={lede}
      >
        {years.map((year) => (
          <div key={year} className="dh-year-of">
            {years.length > 1 && (
              <h4>
                {year}
                {/* A phone has no room for the flags. */}
                <small>
                  {stats
                    .filter((s) => yearOf(s) === year)
                    .map((s) => short(s.model))
                    .join(", ")}
                </small>
              </h4>
            )}
            <Calendar
              fr={r.fr}
              label={t(`Sorties de ${year}, jour par jour`, `Releases of ${year}, day by day`)}
              year={Number(year)}
              days={stats
                .filter((s) => yearOf(s) === year)
                .map((s) => ({
                  id: s.id,
                  date: iso(s),
                  name: short(s.model),
                  tone: isOpen(s) ? "twin" : "focus",
                  tip: tip(s),
                }))}
            />
          </div>
        ))}
        <p className="dh-key">
          {stats.some((s) => !isOpen(s)) && <span data-tone="focus">{CLOSED}</span>}
          {stats.some(isOpen) && <span data-tone="twin">{OPEN}</span>}
        </p>
      </Fig>
    );
  };

  const days = (v: number) => t(`${r.n(v)} jours`, `${r.n(v)} days`);
  // A row gives one gap or two. Other rows hold shorter ones: no superlative here.
  const GAP = t("Écart publié", "Published gap");
  const LONGER = t("Autre écart publié, plus long", "Other published gap, longer");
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
          ? ([[LONGER, days(long)]] as [string, string][])
          : []),
        [GAP, days(short)],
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
        <Head
          stage
          id="studio"
          kicker={t("Pièce maîtresse", "Centerpiece")}
          title={t(
            <>
              De <span className="dh-whole">GPT-2</span> à aujourd’hui, jour par jour
            </>,
            <>
              From <span className="dh-whole">GPT-2</span> to today, day by day
            </>,
          )}
          lede={t(
            `Chaque point est une sortie, posée à sa date. Sa couleur et son signe désignent le laboratoire ; il est plein pour un modèle propriétaire, creux pour des poids ouverts. Les années avant ${recentYears[0]} sont dessinées plus serrées.`,
            `Every dot is a release, set at its date. Its color and its sign stand for the lab; it is solid for a proprietary model, hollow for open weights. The years before ${recentYears[0]} are drawn tighter.`,
          )}
        />
      ),
      wide: (
        <Timeline
          r={r}
          releases={all}
          isOpen={isOpen}
          recent={recentYears[0]}
          periods={(["all", "past", "recent"] as const).map((key, i) => ({
            key,
            label: spans[i].name,
          }))}
          next={r.anchor("pionniers-2019-2022")}
          asides={[
            {
              at: "rel-37",
              title: t("Le premier trait", "The first mark"),
              text: t(
                <>
                  Tout commence ici le <N>{date(r.row("rel-37"))}</N>, avec{" "}
                  <span className="dh-whole">GPT-2</span> et ses poids ouverts.
                </>,
                <>
                  It starts here on <N>{date(r.row("rel-37"))}</N>, with{" "}
                  <span className="dh-whole">GPT-2</span> and its open weights.
                </>,
              ),
            },
            {
              at: "rel-45",
              title: t("Le même jour", "The same day"),
              text: t(
                <>
                  GPT-4 et Claude arrivent ensemble, le <N>{date(r.row("rel-46"))}</N>.
                </>,
                <>
                  GPT-4 and Claude arrive together, on <N>{date(r.row("rel-46"))}</N>.
                </>,
              ),
            },
            {
              at: "rel-07",
              after: 22,
              title: t("Deux jours d’écart", "Two days apart"),
              text: t(
                <>
                  OpenAI publie gpt-oss le <N>{date(r.row("rel-07"))}</N>, puis GPT-5 le{" "}
                  <N>{date(r.row("rel-08"))}</N>.
                </>,
                <>
                  OpenAI ships gpt-oss on <N>{date(r.row("rel-07"))}</N>, then GPT-5 on{" "}
                  <N>{date(r.row("rel-08"))}</N>.
                </>,
              ),
            },
            {
              at: "rel-09",
              title: t("Un an jour pour jour", "A year to the day"),
              text: t(
                <>
                  Gemini 3 sort le <N>{date(r.row("rel-09"))}</N>, Gemini 4 Neon le{" "}
                  <N>{date(r.row("rel-17"))}</N>.
                </>,
                <>
                  Gemini 3 comes out on <N>{date(r.row("rel-09"))}</N>, Gemini 4 Neon on{" "}
                  <N>{date(r.row("rel-17"))}</N>.
                </>,
              ),
            },
          ]}
        />
      ),
    },
    {
      id: "pionniers-2019-2022",
      nav: t("Les pionniers", "The pioneers"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="pionniers-2019-2022"
            kicker={t("De 2019 à 2022", "From 2019 to 2022")}
          />
          {calendar(
            r.rows("pionniers-2019-2022"),
            "A",
            t("Des mois de silence, puis ChatGPT", "Months of silence, then ChatGPT"),
            t(
              <>
                Un carré par jour. GPT-2 sort le <N>{date(r.row("rel-37"))}</N>. ChatGPT, qui
                ferme la période, le <N>{date(r.row("rel-42"))}</N>.
              </>,
              <>
                One square per day. GPT-2 comes out on <N>{date(r.row("rel-37"))}</N>.
                ChatGPT, which closes the period, on <N>{date(r.row("rel-42"))}</N>.
              </>,
            ),
          )}
        </>
      ),
    },
    {
      id: "expansion-2023-2024",
      nav: t("2023 et 2024", "2023 and 2024"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="expansion-2023-2024"
            kicker={t("2023 et 2024", "2023 and 2024")}
          />
          {calendar(
            inYear("expansion-2023-2024", "2023"),
            "B",
            t("GPT-4 et Claude, le même jour", "GPT-4 and Claude, on the same day"),
            t(
              <>
                Le <N>{date(r.row("rel-45"))}</N>, OpenAI sort GPT-4 et Anthropic ouvre
                Claude au public. Meta a publié LLaMA le <N>{date(r.row("rel-43"))}</N>.
              </>,
              <>
                On <N>{date(r.row("rel-45"))}</N>, OpenAI releases GPT-4 and Anthropic opens
                Claude to the public. Meta had published LLaMA on{" "}
                <N>{date(r.row("rel-43"))}</N>.
              </>,
            ),
          )}
          {calendar(
            inYear("expansion-2023-2024", "2024"),
            "C",
            t(
              "Llama 3.1 et Mistral Large 2, à un jour d’écart",
              "Llama 3.1 and Mistral Large 2, one day apart",
            ),
            t(
              <>
                Meta publie son modèle le <N>{date(r.row("rel-65"))}</N>, Mistral AI le sien
                le <N>{date(r.row("rel-66"))}</N>. Les deux ont des poids ouverts.
              </>,
              <>
                Meta releases its model on <N>{date(r.row("rel-65"))}</N>, Mistral AI on{" "}
                <N>{date(r.row("rel-66"))}</N>. Both come with open weights.
              </>,
            ),
          )}
        </>
      ),
    },
    {
      id: "vague-2025",
      nav: t("L’année 2025", "The year 2025"),
      body: (
        <>
          <ChapterHead r={r} id="vague-2025" kicker="2025" />
          {calendar(
            r.rows("vague-2025"),
            "D",
            t("Un carré par jour, un drapeau par sortie", "One square per day, one flag per release"),
          )}
        </>
      ),
    },
    {
      id: "frontiere-2026",
      nav: t("Les modèles fermés", "Closed models"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="frontiere-2026"
            kicker={t("2026, propriétaires", "2026, proprietary")}
          />
          {calendar(
            r.rows("frontiere-2026"),
            "E",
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
      body: (
        <>
          <ChapterHead
            r={r}
            id="open-weight-2026"
            kicker={t("2026, poids ouverts", "2026, open weights")}
          />
          {calendar(
            r.rows("open-weight-2026"),
            "F",
            t("Deux sorties au printemps, huit à partir de septembre", "Two in spring, eight from September on"),
          )}
          <Fig
            r={r}
            plate="G"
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
            plate="H"
            rows={all.map((s) => s.id)}
            read={readOn(all)}
            title={t(
              `${lanes.length} laboratoires sur la même ligne de temps`,
              `${lanes.length} labs on the same time axis`,
            )}
            note={t(
              "Un cercle plein : modèle propriétaire. Un anneau : poids ouverts. En gras et cerclé, le dernier modèle de chaque laboratoire à la date affichée.",
              "A solid circle: proprietary model. A ring: open weights. In bold with a halo, the latest model of each lab on the date shown.",
            )}
          >
            <Lanes
              fr={r.fr}
              label={t("Sorties par laboratoire", "Releases by lab")}
              axis={t("Date de sortie", "Release date")}
              lanes={lanes}
              scales={scales}
              periods={spans.map(({ name }) => name)}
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
          <Fig
            r={r}
            plate="I"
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
                    { tone: "peer", label: LONGER },
                    { tone: "focus", label: GAP },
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
      body: (
        <>
          <ChapterHead
            r={r}
            id="fenetres-contexte"
            kicker={t("Tokens lus d’un coup", "Tokens read at once")}
          />
          <Fig
            r={r}
            plate="J"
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
