import { project } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import { ChapterHead } from "../chapter";
import { amountOf, announcements, inMillions, short } from "../figures";
import type { TipData } from "../kit/core";
import type { Area } from "../kit/Areas";
import { Field } from "../kit/Field";
import type { Lane } from "../kit/Lanes";
import { Areas, Lanes, Scenario, Shares } from "../live";
import { Fig, Head, N, Reads, type Section } from "../parts";

const DAY = 86_400_000;
const day = (iso: string) => Date.parse(iso) / DAY;

export function sovereign(r: Reader): Section[] {
  const { t } = r;
  const one = (id: string, field: "figure" | "label" | "note", template: string) =>
    r.read(id, field, template)[0];
  const sum = inMillions(r);
  const alice = r.row("souv-02");
  const aliceName = "labelCitationUrl" in alice && typeof alice.labelCitationUrl === "string"
    ? <a href={alice.labelCitationUrl} className="underline">Alice Recoque</a>
    : "Alice Recoque";
  const amount = amountOf(r);
  const money = announcements(r);
  const [compute, storage] = [r.value("souv-03"), r.value("souv-03", "valueOutput")];
  const power: Area[] = [
    {
      id: "souv-01",
      name: "JUPITER",
      sub: t("Jülich, Allemagne", "Jülich, Germany"),
      v: r.value("souv-01") * 1000,
      text: `${r.n(r.value("souv-01"))} exaflop/s`,
      tone: "focus",
      tip: {
        title: r.row("souv-01").model,
        group: r.row("souv-01").provider,
        rows: [[t("Puissance", "Power"), `${r.n(r.value("souv-01"))} exaflop/s`]],
        note: r.row("souv-01").label,
      },
    },
    {
      id: "souv-03",
      name: "Jean Zay 4",
      sub: t("IDRIS, France", "IDRIS, France"),
      v: compute,
      text: t(`${r.n(compute)} pétaflop/s`, `${r.n(compute)} petaflop/s`),
      tip: {
        title: r.row("souv-03").model,
        group: r.row("souv-03").provider,
        rows: [
          [t("Puissance", "Power"), t(`${r.n(compute)} pétaflop/s`, `${r.n(compute)} petaflop/s`)],
          [t("Stockage", "Storage"), t(`${r.n(storage)} Po`, `${r.n(storage)} PB`)],
        ],
        note: r.row("souv-03").label,
      },
    },
  ];
  const centers = r.value("souv-08", "valueOutput");
  const fleet = [
    {
      id: "souv-04",
      n: r.value("souv-04"),
      state: "done",
      name: t("supercalculateurs", "supercomputers"),
      sub: t("acquis par EuroHPC", "acquired by EuroHPC"),
    },
    {
      id: "souv-05",
      n: r.value("souv-05"),
      state: "doing",
      name: "AI Factories",
      sub: t("en cours de déploiement", "being rolled out"),
    },
    {
      id: "souv-05",
      n: r.value("souv-05", "valueOutput"),
      state: "doing",
      name: t("antennes", "antennas"),
      sub: t("rattachées aux AI Factories", "attached to the AI Factories"),
    },
    {
      id: "souv-06",
      n: r.value("souv-06"),
      state: "planned",
      name: t("nouvelles machines IA", "new AI machines"),
      sub: t("au moins, à déployer", "at least, to be rolled out"),
    },
    {
      id: "souv-07",
      n: r.value("souv-07"),
      state: "planned",
      name: "AI Gigafactories",
      sub: t("au plus, appel d’offres en cours", "at most, call for tenders under way"),
    },
  ];

  const split = r
    .read(
      "souv-15",
      "note",
      "Brookfield # Md€ (Cambrai), MGX/Bpifrance/Mistral/NVIDIA # Md€ (Île-de-France), Prologis # Md€",
    )
    .concat(one("souv-15", "note", "Digital Realty # Md€"));
  const projects = [
    ["Brookfield", "Cambrai"],
    ["MGX, Bpifrance, Mistral, NVIDIA", "Île-de-France"],
    ["Prologis", t("site en mégawatts, voir la note", "site in megawatts, see the note")],
    ["Digital Realty", t("Marseille et Dugny", "Marseille and Dugny")],
  ].map(([name, place], i) => ({
    id: name,
    name: i === 2 ? name : `${name}, ${place}`,
    v: split[i],
    text: sum(split[i] * 1000),
    tip: {
      title: name,
      group: i === 2 ? undefined : place,
      rows: [[t("Montant annoncé", "Announced amount"), sum(split[i] * 1000)]] as [
        string,
        string,
      ][],
      note: r.row("souv-15").note,
    },
  }));
  const [equity, equityBefore] = r.read(
    "souv-14",
    "note",
    "investi # M€ en capital développement IA en 2025 (vs # M€ en 2024)",
  );

  const growth = [
    amount("souv-14", equity, "2025", t("investis en un an", "invested over one year"), "focus", "souv-14-2025"),
    amount("souv-14", equityBefore, "2024", t("l’année précédente", "the year before"), undefined, "souv-14-2024"),
  ];
  const clusters = one("souv-13", "figure", "# pôles");
  const lever = [
    amount("souv-16", r.value("souv-16", "valueOutput") * 1000, t("Privés, au minimum", "Private, at least"), t("à mobiliser", "to be raised"), undefined, "souv-16-private"),
    amount("souv-16", r.value("souv-16") * 1000, t("Publics, au maximum", "Public, at most"), t("Union européenne et États", "European Union and Member States"), "focus"),
  ];

  // AI Act: each obligation on its lane, at the month or day it applies.
  const month = (iso: string, long = false) =>
    new Date(iso).toLocaleDateString(r.data.locale, {
      month: long ? "long" : "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const step = (
    id: string,
    key: string,
    iso: string,
    text: string,
    note = r.row(id).label,
  ) => ({
    id: key,
    x: day(iso),
    text,
    tip: {
      title: short(r.row(id).model),
      rows: [[t("S’applique", "Applies"), text]],
      note,
    } as TipData,
  });
  const lanes: Lane[] = [
    {
      key: "ban",
      name: t("Pratiques interdites", "Prohibited practices"),
      marks: [
        step("souv-18", "souv-18", "2025-02-01", month("2025-02-01", true)),
        step(
          "souv-20",
          "souv-20-omnibus",
          "2026-12-02",
          r.date("2026-12-02"),
          r.row("souv-20").note,
        ),
      ],
    },
    {
      key: "gpai",
      name: t("Modèles à usage général", "General-purpose models"),
      marks: [step("souv-19", "souv-19", "2025-08-01", month("2025-08-01", true))],
    },
    {
      key: "transparency",
      name: t("Transparence", "Transparency"),
      marks: [step("souv-20", "souv-20", "2026-08-01", month("2026-08-01", true))],
    },
    {
      key: "high",
      name: t("Systèmes à haut risque", "High-risk systems"),
      marks: [step("souv-21", "souv-21", "2027-12-02", r.date("2027-12-02"))],
    },
  ];
  const domain = { min: day("2025-01-01"), max: day("2028-01-01") };
  const ticks = ["2025-01-01", "2025-07-01", "2026-01-01", "2026-07-01", "2027-01-01", "2027-07-01"].map(
    (iso) => ({ at: project(day(iso), domain), text: month(iso) }),
  );
  const today = r.data.version;
  const stops = [
    ...lanes.flatMap((lane) => lane.marks.map((m) => ({ x: m.x, text: m.text }))),
    { x: day(today), text: r.date(today) },
  ].sort((a, b) => a.x - b.x);

  const banned = one("souv-17", "note", "interdit # pratiques");
  const fines = [
    ["souv-22", t("Pratiques interdites", "Prohibited practices")],
    ["souv-23", t("Obligations des opérateurs", "Obligations of operators")],
    ["souv-24", t("Informations inexactes", "Inaccurate information")],
  ].map(([id, name]) => ({
    id,
    name,
    sub: r.row(id).figure,
    flat: r.value(id),
    rate: r.value(id, "valueOutput") / 100,
  }));

  /** Names a note lists, in the wording of the page's language. */
  const listed = (id: string, from: RegExp) =>
    r
      .row(id)
      .note.replace(from, "")
      .replace(/\.$/, "")
      .replace(/ (et|and) (?=[^,]*$)/, ", ")
      .replace(/,,/g, ",")
      .split(/, /)
      .filter(Boolean);
  const qualified = listed("souv-25", /^[^:]*: /);
  const pending = listed("souv-26", /^(Inclut|Includes) /);

  const [notices, reminders, warnings] = r.read(
    "souv-29",
    "note",
    "Inclut # mises en demeure, # rappels aux obligations légales et # avertissements",
  );
  const decisions = [
    ["sanctions", t("sanctions", "sanctions"), r.value("souv-29")],
    ["notices", t("mises en demeure", "formal notices"), notices],
    ["reminders", t("rappels aux obligations légales", "reminders of legal obligations"), reminders],
    ["warnings", t("avertissements", "warnings"), warnings],
  ].map(([id, name, v]) => ({
    id: id as string,
    name: name as string,
    v: v as number,
    text: r.n(v as number),
    tip: {
      title: name as string,
      rows: [
        [t("Mesures", "Measures"), r.n(v as number)],
        [t("Sur un total de", "Out of"), r.n(r.value("souv-29", "valueOutput"))],
      ] as [string, string][],
    },
  }));

  return [
    {
      id: "studio",
      nav: t("Les milliards", "The billions"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Ce que l’Europe met sur la table", "What Europe puts on the table")}
            lede={t(
              "La surface de chaque cercle est proportionnelle au montant. Du plan européen au budget d’une seule machine, tout tient dans la même image.",
              "The area of each circle is proportional to the amount. From the European plan to the budget of a single machine, it all fits in one picture.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={["souv-09", "souv-10", "souv-11", "souv-13", "souv-14", "souv-15", "souv-02"]}
            title={t("Huit montants, à la même échelle", "Eight amounts, to one scale")}
            note={t(
              "Montants visés, annoncés ou déployés, publics ou privés : ils ne s’additionnent pas.",
              "Amounts targeted, announced or deployed, public or private: they do not add up.",
            )}
          >
            <Areas
              round
              label={t("Montants annoncés", "Announced amounts")}
              items={money}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Bruxelles", "Brussels"),
                t(
                  <>
                    InvestAI vise <N>{sum(r.value("souv-09") * 1000)}</N>, dont un
                    fonds de <N>{sum(r.value("souv-10") * 1000)}</N> pour les AI
                    Gigafactories.
                  </>,
                  <>
                    InvestAI targets <N>{sum(r.value("souv-09") * 1000)}</N>, with a{" "}
                    <N>{sum(r.value("souv-10") * 1000)}</N> fund for AI Gigafactories.
                  </>,
                ),
              ],
              [
                "Paris",
                t(
                  <>
                    <N>{sum(r.value("souv-11") * 1000)}</N> d’investissements privés
                    annoncés avant le Sommet pour l’action sur l’IA.
                  </>,
                  <>
                    <N>{sum(r.value("souv-11") * 1000)}</N> of private investment
                    announced ahead of the AI Action Summit.
                  </>,
                ),
              ],
              [
                t("Une machine", "One machine"),
                t(
                  <>
                    {aliceName}, le futur supercalculateur exascale en France, coûte{" "}
                    <N>{sum(r.value("souv-02"))}</N>, maintenance comprise.
                  </>,
                  <>
                    {aliceName}, France’s future exascale supercomputer, costs{" "}
                    <N>{sum(r.value("souv-02"))}</N>, maintenance included.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "supercalculateurs-calcul",
      nav: t("Les machines", "The machines"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="supercalculateurs-calcul"
            kicker={t("Capacité de calcul", "Computing capacity")}
          />
          <Fig
            r={r}
            plate="B"
            rows={["souv-04", "souv-05", "souv-06", "souv-07"]}
            title={t("Un carré par site", "One square per site")}
            lede={t(
              "Plein : acquis. Hachuré : en cours de déploiement. Vide : prévu.",
              "Solid: acquired. Hatched: being rolled out. Empty: planned.",
            )}
          >
            <ul className="dh-tally">
              {fleet.map((item) => (
                <li key={item.name} data-state={item.state}>
                  <p>
                    <b>{r.n(item.n)}</b>
                    <span>
                      {item.name}
                      <small>{item.sub}</small>
                    </span>
                  </p>
                  <div aria-hidden>
                    {Array.from({ length: item.n }, (_, i) => (
                      <i key={i} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Fig>
          <div className="dh-pair">
            <Fig
              r={r}
              plate="C"
              rows={["souv-01", "souv-03"]}
              title={t("Deux machines, à la même échelle", "Two machines, to one scale")}
              lede={t(
                "La surface suit la puissance de calcul, ramenée à la même unité.",
                "The area follows the computing power, brought to the same unit.",
              )}
            >
              <Areas label={t("Puissance de calcul", "Computing power")} items={power} />
            </Fig>
            <Fig
              r={r}
              plate="D"
              rows={["souv-08"]}
              title={
                <>
                  <N>{r.n(centers)}</N> data centers
                </>
              }
              lede={t(
                "Un point par data center aux États-Unis.",
                "One dot per data center in the United States.",
              )}
            >
              <Field
                count={centers}
                cols={67}
                label={t(
                  `${r.n(centers)} data centers aux États-Unis`,
                  `${r.n(centers)} data centers in the United States`,
                )}
              />
            </Fig>
          </div>
          <Reads
            items={[
              [
                t("Le monde", "The world"),
                t(
                  <>
                    <N>{r.n(r.value("souv-08"))}</N> millions d’équivalents H100 : la
                    capacité mondiale de calcul IA.
                  </>,
                  <>
                    <N>{r.n(r.value("souv-08"))}</N> million H100-equivalents: the
                    world’s AI computing capacity.
                  </>,
                ),
              ],
              [
                t("Une gigafactory", "One gigafactory"),
                t(
                  <>
                    Chaque site européen doit réunir plus de{" "}
                    <N>{r.n(r.value("souv-07", "valueOutput"))}</N> puces IA.
                  </>,
                  <>
                    Each European site must hold more than{" "}
                    <N>{r.n(r.value("souv-07", "valueOutput"))}</N> AI chips.
                  </>,
                ),
              ],
              [
                t("Le terrain", "The land"),
                t(
                  <>
                    <N>{r.n(r.value("souv-12"))}</N> sites prêts à l’emploi identifiés en
                    France métropolitaine pour des centres de données IA.
                  </>,
                  <>
                    <N>{r.n(r.value("souv-12"))}</N> ready-to-use sites identified in
                    metropolitan France for AI data centers.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "investissements-publics-prives",
      nav: t("Qui investit", "Who invests"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="investissements-publics-prives"
            kicker={t("Public et privé", "Public and private")}
          />
          <Fig
            r={r}
            plate="E"
            rows={["souv-15"]}
            title={t(
              <>
                <N>{sum(r.value("souv-15") * 1000)}</N>, quatre projets
              </>,
              <>
                <N>{sum(r.value("souv-15") * 1000)}</N>, four projects
              </>,
            )}
            lede={t(
              "Les projets d’infrastructures IA annoncés à Choose France 2025.",
              "The AI infrastructure projects announced at Choose France 2025.",
            )}
          >
            <Shares
              label={t("Répartition entre projets", "Split between projects")}
              parts={projects}
            />
          </Fig>
          <div className="dh-pair">
            <Fig
              r={r}
              plate="F"
              rows={["souv-14"]}
              title={t(
                "Bpifrance change de vitesse",
                "Bpifrance shifts gear",
              )}
              lede={t(
                "Son capital développement investi dans l’IA.",
                "Its growth capital invested in AI.",
              )}
            >
              <Areas
                label={t("Capital développement IA de Bpifrance", "Bpifrance AI growth capital")}
                items={growth}
              />
            </Fig>
            <Fig
              r={r}
              plate="G"
              rows={["souv-16"]}
              title={t("De l’argent public pour débloquer le privé", "Public money to unlock private money")}
              lede={t(
                "Le montage prévu pour les AI Gigafactories européennes.",
                "The financing planned for Europe’s AI Gigafactories.",
              )}
            >
              <Areas label={t("Cofinancement", "Co-financing")} items={lever} />
            </Fig>
          </div>
          <Reads
            items={[
              [
                "France 2030",
                t(
                  <>
                    <N>{sum(r.value("souv-14") * 1000)}</N> déployés par Bpifrance dans
                    les projets IA à fin 2025.
                  </>,
                  <>
                    <N>{sum(r.value("souv-14") * 1000)}</N> deployed by Bpifrance in AI
                    projects by the end of 2025.
                  </>,
                ),
              ],
              [
                "IA Clusters",
                t(
                  <>
                    <N>{r.n(clusters)}</N> pôles d’excellence, pour former{" "}
                    <N>{r.n(r.value("souv-13", "valueOutput"))}</N> personnes d’ici 2030.
                  </>,
                  <>
                    <N>{r.n(clusters)}</N> centers of excellence, to train{" "}
                    <N>{r.n(r.value("souv-13", "valueOutput"))}</N> people by 2030.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "ai-act-calendrier-sanctions",
      nav: t("L’AI Act et vous", "The AI Act and you"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="ai-act-calendrier-sanctions"
            kicker="AI Act"
          />
          <Fig
            r={r}
            plate="H"
            rows={["souv-18", "souv-19", "souv-20", "souv-21"]}
            title={t("Ce qui s’applique, et quand", "What applies, and when")}
            lede={t(
              "Avancez dans le calendrier : chaque obligation s’allume le jour où elle entre en application.",
              "Move through the calendar: each obligation lights up the day it starts to apply.",
            )}
          >
            <Lanes
              fr={r.fr}
              label={t("Calendrier de l’AI Act", "AI Act calendar")}
              axis={t("Date d’application", "Date of application")}
              lanes={lanes}
              scales={[{ domain, ticks }]}
              scrub={{
                label: t("Date affichée", "Date shown"),
                lead: t("En application au", "In force on"),
                none: t("pas encore", "not yet"),
                stops,
                start: stops.findIndex((stop) => stop.x === day(today)),
              }}
            />
          </Fig>
          <Fig
            r={r}
            plate="I"
            rows={["souv-22", "souv-23", "souv-24"]}
            title={t("Votre plafond d’amende", "Your maximum fine")}
            lede={t(
              "L’article 99 retient le plus élevé des deux : un montant fixe, ou une part du chiffre d’affaires mondial. Pour une PME ou une startup, il retient le plus bas.",
              "Article 99 takes the higher of the two: a fixed amount, or a share of worldwide turnover. For an SME or a startup, it takes the lower.",
            )}
            note={t(
              "Plafonds simulés, à titre indicatif. Ce n’est pas un avis juridique.",
              "Simulated ceilings, for guidance only. This is not legal advice.",
            )}
          >
            <Scenario
              fr={r.fr}
              mode="max"
              lower={{
                label: t("Qui êtes-vous ?", "Who are you?"),
                options: [
                  t("Cas général", "General case"),
                  t("PME ou startup", "SME or startup"),
                ],
              }}
              unit={r.money("souv-22")}
              after={t("au maximum", "at most")}
              focus="souv-22"
              dial={{
                label: t("Chiffre d’affaires mondial annuel", "Annual worldwide turnover"),
                unit: "",
                min: 1,
                max: 100_000,
                start: 1000,
                log: true,
              }}
              items={fines}
              note={t(
                "Pour les PME et les startups, les États membres tiennent compte de la viabilité économique.",
                "For SMEs and startups, Member States take economic viability into account.",
              )}
            />
          </Fig>
          <Reads
            items={[
              [
                t("L’architecture", "The architecture"),
                t(
                  <>
                    <N>{r.n(r.value("souv-17"))}</N> niveaux de risque : inacceptable,
                    haut, transparence, minimal. La grande majorité des systèmes relèvent
                    du dernier.
                  </>,
                  <>
                    <N>{r.n(r.value("souv-17"))}</N> risk levels: unacceptable, high,
                    transparency, minimal. The vast majority of systems fall under the
                    last one.
                  </>,
                ),
              ],
              [
                t("Les interdits", "The bans"),
                t(
                  <>
                    <N>{r.n(banned)}</N> pratiques jugées inacceptables. La dernière est
                    interdite depuis le {r.date("2026-12-02")}.
                  </>,
                  <>
                    <N>{r.n(banned)}</N> practices deemed unacceptable. The latest has
                    been banned since {r.date("2026-12-02")}.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "cloud-secnumcloud-cnil",
      nav: t("Le cloud et la CNIL", "Cloud and the CNIL"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="cloud-secnumcloud-cnil"
            kicker={t("Hébergement et contrôle", "Hosting and oversight")}
          />
          <div className="dh-pair">
            <Fig
              r={r}
              plate="J"
              rows={["souv-25"]}
              title={t(
                <>
                  <N>{r.n(r.value("souv-25", "valueOutput"))}</N> prestataires qualifiés
                </>,
                <>
                  <N>{r.n(r.value("souv-25", "valueOutput"))}</N> qualified providers
                </>,
              )}
              lede={t(
                "Au catalogue SecNumCloud de l’ANSSI.",
                "In the ANSSI SecNumCloud catalogue.",
              )}
            >
              <ul className="dh-parts">
                {qualified.map((name) => (
                  <li key={name} data-on>
                    {name}
                  </li>
                ))}
              </ul>
            </Fig>
            <Fig
              r={r}
              plate="K"
              rows={["souv-26"]}
              title={t(
                <>
                  <N>{r.n(r.value("souv-26"))}</N> en cours de qualification
                </>,
                <>
                  <N>{r.n(r.value("souv-26"))}</N> on their way
                </>,
              )}
              lede={t(
                "Ceux qui ont rendu leur démarche publique.",
                "Those that made their application public.",
              )}
            >
              <ul className="dh-parts" data-pending>
                {pending.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </Fig>
          </div>
          <Fig
            r={r}
            plate="L"
            rows={["souv-29"]}
            title={t(
              <>
                <N>{r.n(r.value("souv-29", "valueOutput"))}</N> décisions de la CNIL en
                2025
              </>,
              <>
                <N>{r.n(r.value("souv-29", "valueOutput"))}</N> CNIL decisions in 2025
              </>,
            )}
          >
            <Shares
              label={t("Mesures de la CNIL", "CNIL measures")}
              parts={decisions}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Le montant", "The amount"),
                t(
                  <>
                    <N>{sum(r.value("souv-28"))}</N> d’amendes prononcées en 2025.
                  </>,
                  <>
                    <N>{sum(r.value("souv-28"))}</N> in fines issued in 2025.
                  </>,
                ),
              ],
              [
                t("Le rythme", "The pace"),
                t(
                  <>
                    <N>{r.n(r.value("souv-27"))}</N> qualifications SecNumCloud datées de
                    2026, dont Scaleway, Outscale, NumSpot et OVH.
                  </>,
                  <>
                    <N>{r.n(r.value("souv-27"))}</N> SecNumCloud qualifications dated
                    2026, including Scaleway, Outscale, NumSpot and OVH.
                  </>,
                ),
              ],
              [
                t("La prudence", "The caution"),
                t(
                  <>
                    <N>{r.pct(r.value("souv-30"))}</N> des entreprises utilisatrices
                    d’IA se disent freinées par la protection des données.
                  </>,
                  <>
                    <N>{r.pct(r.value("souv-30"))}</N> of companies using AI say data
                    protection holds them back.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
  ];
}
