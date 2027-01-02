"use client";
import { useEffect, useRef, useState } from "react";
import {
  api,
  EU,
  contrast,
  gap,
  sector,
  selectionParams,
  seriesId,
  sizes,
  sourceLink,
  technologies,
  type Slice,
} from "@/lib/enterprise-series";
import { Copy } from "./CopyButton";

export function EnterpriseSeries({
  initial,
  countries,
  years,
  fr,
  page,
}: {
  initial: Slice;
  countries: Record<string, string>;
  years: number[];
  fr: boolean;
  page: string;
}) {
  const [data, setData] = useState(initial);
  // Keep the requested filters separate from the last fully loaded comparison.
  const [choice, setChoice] = useState(initial);
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");
  const pending = useRef<AbortController | null>(null);
  const t = (a: string, b: string) => (fr ? a : b);
  const fmt = (n: number) => n.toFixed(1).replace(".", fr ? "," : ".");
  const pct = (n: number) => fmt(n) + t(" %", "%");
  const link = (s: Slice) => "#" + seriesId + "?" + selectionParams(s);

  useEffect(() => {
    const restore = async () => {
      pending.current?.abort();
      const prefix = "#" + seriesId + "?";
      if (!location.hash.startsWith(prefix)) {
        setChoice(initial);
        setData(initial);
        setStatus("ready");
        return;
      }
      const params = new URLSearchParams(location.hash.slice(prefix.length));
      const abort = new AbortController();
      pending.current = abort;
      setStatus("loading");
      try {
        const geo = params.get("geo") ?? "";
        if (
          !Object.hasOwn(countries, geo) ||
          geo === EU ||
          !params.get("edition") ||
          !years.includes(Number(params.get("year"))) ||
          !Object.hasOwn(technologies, params.get("tech") ?? "")
        )
          throw Error("Unavailable selection");
        const query = new URLSearchParams();
        for (const key of ["geo", "year", "tech", "edition"]) query.set(key, params.get(key)!);
        setChoice({
          geo,
          year: Number(params.get("year")),
          tech: params.get("tech") as Slice["tech"],
          edition: params.get("edition")!,
          rows: [],
        });
        const res = await fetch(api + "?" + query, { signal: abort.signal });
        if (!res.ok) throw Error("Series unavailable");
        const next: Slice = await res.json();
        if (!abort.signal.aborted) {
          setData(next);
          setStatus("ready");
        }
      } catch {
        if (!abort.signal.aborted) setStatus("error");
      }
    };
    void restore();
    addEventListener("hashchange", restore);
    return () => {
      pending.current?.abort();
      removeEventListener("hashchange", restore);
    };
  }, [countries, initial, years]);

  const { geo, year, tech, rows } = data;
  const topic = technologies[tech][fr ? 0 : 1];
  const delta = gap(rows, geo),
    benchmark = gap(rows, EU);
  const difference = contrast(rows, geo);
  const name = countries[geo];
  const points = (v: number) => fmt(v) + " points";
  const summary =
    delta == null
      ? t("Écart indisponible pour cette sélection.", "Gap unavailable for this selection.")
      : t(
          `Écart entre les entreprises de 250 salariés ou plus et celles de 10 à 49 salariés en ${year}`,
          `Gap between companies with 250 or more employees and those with 10 to 49 employees in ${year}`,
        ) +
        ` · ${name} ${points(delta)}` +
        (benchmark == null ? "" : ` · ${countries[EU]} ${points(benchmark)}`);
  const comparison = difference === null ? "" : `${difference > 0 ? "+" : ""}${fmt(difference)}`;
  const relative = t("Écart par rapport à l’UE", "Difference from EU gap");
  const note = [
    year === 2025 ? t("Estimations Eurostat pour 2025.", "Eurostat estimates for 2025.") : "",
    rows.some((r) => r.flag === "b") ? t("* Rupture de série.", "* Break in time series.") : "",
  ]
    .filter(Boolean)
    .join(" ");
  const url = page + link(data);
  const citation = [
    topic,
    summary,
    comparison && relative + " " + comparison + " points",
    note,
    t("Calcul The Vibe Company d’après Eurostat", "The Vibe Company calculation from Eurostat"),
    `ISOC_E_AITS (PC_ENT, ${sector})`,
    "CC BY 4.0",
    url,
    sourceLink(data),
  ]
    .filter(Boolean)
    .join(" · ");
  const select = (patch: Partial<Pick<Slice, "geo" | "year" | "tech">>) => {
    const requested = { ...choice, ...patch };
    if (location.hash === link(requested)) return;
    pending.current?.abort();
    setStatus("loading");
    setChoice(requested);
    location.hash = link(requested);
  };
  return (
    <section className="dh-fig dh-frame dh-enterprise" id={seriesId} aria-labelledby="enterprise-title">
      <div className="dh-fig-head">
        <p className="dh-kick">Eurostat · ISOC_E_AITS</p>
        <h3 id="enterprise-title">
          {t("Comparez un territoire à l’Union européenne", "Compare a territory with the European Union")}
        </h3>
      </div>
      <div className="dh-fig-body">
        <div className="dh-series-pick">
          <label>
            {t("Territoire", "Territory")}
            <select value={choice.geo} onChange={(e) => select({ geo: e.target.value })}>
              {Object.entries(countries)
                .filter(([id]) => id !== EU)
                .map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {t("Année", "Year")}
            <select value={choice.year} onChange={(e) => select({ year: Number(e.target.value) })}>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <label>
            {t("Usage de l’IA", "AI use")}
            <select value={choice.tech} onChange={(e) => select({ tech: e.target.value as Slice["tech"] })}>
              {Object.entries(technologies).map(([code, names]) => (
                <option key={code} value={code}>
                  {names[fr ? 0 : 1]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p role="status">
          {status === "loading"
            ? t("Chargement…", "Loading…")
            : status === "error"
              ? t(
                  "Sélection indisponible. Essayez une autre combinaison.",
                  "Selection unavailable. Try another combination.",
                )
              : summary}
        </p>
        {status === "ready" ? (
          <>
            {difference !== null && (
              <p className="dh-series-diff">
                {relative} <strong>{comparison} points</strong>
              </p>
            )}
            <table>
              <caption>
                {t(
                  "Part des entreprises des secteurs couverts, par taille",
                  "Share of enterprises in covered sectors, by size",
                )}{" "}
                · {year}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t("Salariés", "Employees")}</th>
                  <th scope="col">{name}</th>
                  <th scope="col">{countries[EU]}</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((size) => (
                  <tr key={size}>
                    <th scope="row">
                      {size.replace("GE", "")}
                      {size.startsWith("GE") ? "+" : ""}
                    </th>
                    {[geo, EU].map((area) => {
                      const row = rows.find((r) => r.size === size && r.geo === area);
                      return (
                        <td key={area}>
                          {row ? (
                            <>
                              {pct(row.value)}
                              {row.flag ? "*" : ""}
                              <i aria-hidden style={{ width: row.value + "%" }} />
                            </>
                          ) : (
                            t("n.d.", "N/A")
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="dh-series-note">
              {note}{" "}
              {t(
                "Les tranches se recoupent. Le calcul exclut les secteurs agricole, forestier, halieutique, extractif et financier.",
                "Size groups overlap. The calculation excludes agriculture, forestry, fishing, mining, quarrying and finance.",
              )}{" "}
              <a className="dh-link" href={sourceLink(data)}>
                Eurostat · PC_ENT · {sector}
              </a>
            </p>
            <div className="dh-tool-bar">
              {delta !== null && <Copy fr={fr} label={t("Citer l’écart", "Cite the gap")} value={citation} />}
              <Copy fr={fr} label={t("Copier le lien", "Copy link")} value={url} />
              {["json", "csv", "md"].map((format) => (
                <a
                  key={format}
                  className="dh-link"
                  download={`eurostat-${geo}-${year}-${tech}.${format}`}
                  href={api + "?" + selectionParams(data) + "&format=" + format}
                >
                  {format.toUpperCase()}
                </a>
              ))}
            </div>
          </>
        ) : (
          <a className="dh-link" href={"#" + seriesId}>
            {t("Revenir à la sélection initiale", "Restore initial selection")}
          </a>
        )}
      </div>
    </section>
  );
}
