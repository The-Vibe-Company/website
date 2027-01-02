"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import {
  fragment,
  observationUrl,
  type View,
  type Option,
  type Query,
  type Language,
} from "@/lib/observations";
import { Copy } from "./CopyButton";

// These published measures remain available through edition permalinks.
const permalinkMeasures = new Set([
  "benchmarks.hle_diamond_scale_full_high",
  "benchmarks.terminal_bench_anthropic",
  "benchmarks.frontier_code_anthropic_xhigh",
  "benchmarks.terminal_bench_openai",
  "benchmarks.vals_code_migration_openai",
  "benchmarks.hle_diamond_google",
  "coding.swebench_pct",
  "coding.subscription",
  "coding.subscription_usd",
  "coding.seat_usd",
]);

export function SeriesExplorer({
  initial,
  options,
  pages,
  locale,
}: {
  initial: View;
  options: Option[];
  pages: Record<string, string>;
  locale: Language;
}) {
  const fr = locale === "fr";
  const t = (a: string, b: string) => (fr ? a : b);
  const [view, setView] = useState(initial);
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");
  const [active, setActive] = useState(initial.rows[0]?.key);
  const [search, setSearch] = useState("");
  useEffect(() => {
    let controller: AbortController | undefined;
    function show(data: View) {
      setView(data);
      setStatus("ready");
      setActive(data.rows[0]?.key);
      setSearch(data.q ?? "");
    }
    const restore = async () => {
      controller?.abort();
      const prefix = "#observations?";
      if (!location.hash.startsWith(prefix)) {
        show(initial);
        return;
      }
      const p = new URLSearchParams(location.hash.slice(prefix.length));
      const dataset = p.get("dataset") ?? "",
        metric = p.get("metric") ?? "";
      const edition = p.get("edition") ?? "";
      if (!options.some((o) => o.dataset === dataset && o.metric === metric) || !edition) {
        setStatus("error");
        return;
      }
      const query = {
        dataset,
        metric,
        edition,
        q: p.get("q") ?? undefined,
        key: p.get("key") ?? undefined,
        page: Number(p.get("page") ?? 1),
      };
      if (fragment(query) !== location.hash) {
        setStatus("error");
        return;
      }
      const { signal } = (controller = new AbortController());
      setStatus("loading");
      try {
        const response = await fetch(observationUrl(locale, query), { signal });
        if (!response.ok) throw Error();
        const data: View = await response.json();
        if (!signal.aborted) show(data);
      } catch {
        if (!signal.aborted) setStatus("error");
      }
    };
    void restore();
    addEventListener("hashchange", restore);
    return () => {
      controller?.abort();
      removeEventListener("hashchange", restore);
    };
  }, [initial, locale, options]);
  const choose = (query: Query) => {
    location.hash = fragment(query);
  };
  const { dataset, metric, edition } = view;
  const base = { dataset, metric, edition };
  const datasets = [...new Map(options.map((o) => [o.dataset, o.title])).entries()];
  const measures = options.filter((o) => o.dataset === dataset && !permalinkMeasures.has(o.metric));
  const row = view.rows.find((r) => r.key === active);
  const link = (key: string) => pages[dataset] + fragment({ ...base, key });
  const label = (r: View["rows"][number]) => r.name + (r.year ? " · " + r.year : "");
  const prices =
    metric.startsWith("pricing.") || metric === "coding.monthly_usd" || metric === "models.blended_usd";
  const citation = row
    ? [
        label(row),
        view.label,
        row.display,
        view.description,
        ...row.sources.map(
          (p) =>
            new URL(p.url).hostname +
            " (" +
            p.capturedAt.slice(0, 10) +
            ") " +
            p.url +
            (p.replay ? " · Archive " + p.replay : ""),
        ),
        "The Vibe Company · CC BY 4.0 " + link(row.key),
      ].join(" · ")
    : "";
  if (status === "error")
    return (
      <div className="dh-obs" role="alert">
        <p>{t("Cette sélection est indisponible.", "This selection is unavailable.")}</p>
        <a className="dh-link" href="#observations">
          {t("Revenir à la dernière version", "Return to the latest edition")}
        </a>
      </div>
    );
  return (
    <div className="dh-obs" aria-busy={status === "loading"}>
      <div className="dh-obs-tools">
        {datasets.length > 1 && (
          <label>
            {t("Jeu de données", "Dataset")}
            <select
              value={dataset}
              onChange={(e) => {
                const next = options.find((o) => o.dataset === e.target.value && !permalinkMeasures.has(o.metric))!;
                choose({ dataset: next.dataset, metric: next.metric, edition: initial.edition });
              }}
            >
              {datasets.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        )}
        {measures.length > 1 && (
          <label>
            {t("Indicateur", "Measure")}
            <select
              value={metric}
              onChange={(e) => choose({ dataset, metric: e.target.value, edition: initial.edition })}
            >
              {permalinkMeasures.has(metric) && (
                <option value={metric} disabled>
                  {view.label}
                </option>
              )}
              {measures.map((o) => (
                <option key={o.metric} value={o.metric}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            choose({ ...base, q: search.trim() });
          }}
        >
          <label>
            {t("Rechercher dans la série", "Search this series")}
            <input
              type="search"
              value={search}
              maxLength={96}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Nom, année, identifiant", "Name, year, ID")}
            />
          </label>
          <button type="submit" aria-label={t("Rechercher", "Search")}>
            <Search size={18} />
          </button>
        </form>
      </div>
      <div className="dh-obs-caption">
        <h3>{view.label}</h3>
        <span role="status">
          {status === "loading"
            ? t("Chargement…", "Loading…")
            : view.total + " " + (view.total === 1 ? t("résultat", "result") : t("résultats", "results"))}
        </span>
      </div>
      <p className="dh-obs-note">
        {view.description}{" "}
        {prices &&
          t(
            "Tarifs à la date du relevé. Les offres peuvent avoir changé ou pris fin.",
            "Prices as recorded on the dates shown. Offers may have changed or ended.",
          )}
      </p>
      {(view.key || view.q || edition !== initial.edition) && (
        <a className="dh-link" href={fragment({ ...base, edition: initial.edition })}>
          {t("Voir la dernière édition complète", "View the latest full series")}
        </a>
      )}
      <div className="dh-obs-split" inert={status === "loading"}>
        <div>
          <ul className="dh-obs-chart">
            {view.rows.map((r) => (
              <li key={r.key}>
                <button
                  type="button"
                  aria-pressed={active === r.key}
                  aria-controls="observation-source"
                  onClick={() => {
                    setActive(r.key);
                    if (matchMedia("(max-width: 850px)").matches)
                      requestAnimationFrame(() =>
                        document.getElementById("observation-source")?.scrollIntoView({ block: "nearest" }),
                      );
                  }}
                >
                  {r.width !== undefined && <i aria-hidden style={{ width: r.width + "%" }} />}
                  <span>
                    {label(r)}
                    {prices && <small>{r.sources[0].capturedAt.slice(0, 10)}</small>}
                  </span>
                  <strong>{r.display}</strong>
                </button>
              </li>
            ))}
          </ul>
          {view.pages > 1 && (
            <div className="dh-obs-nav">
              <button
                type="button"
                aria-label={t("Page précédente", "Previous page")}
                disabled={view.page === 1}
                onClick={() => choose({ ...view, page: view.page - 1 })}
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                {view.page} / {view.pages}
              </span>
              <button
                type="button"
                aria-label={t("Page suivante", "Next page")}
                disabled={view.page === view.pages}
                onClick={() => choose({ ...view, page: view.page + 1 })}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
        {row && (
          <div id="observation-source" className="dh-obs-evidence" aria-live="polite">
            <p>{label(row)}</p>
            <strong>{row.display}</strong>
            <div className="dh-obs-sources">
              {row.sources.map((p) => (
                <div key={p.url}>
                  <a href={p.url} className="dh-link">
                    {new URL(p.url).hostname.replace(/^www\./, "")} <ArrowUpRight size={14} />
                  </a>
                  <small>
                    {t("Capture du ", "Captured ")}
                    {p.capturedAt.slice(0, 10)}{" "}
                    {p.replay && (
                      <a className="dh-link" href={p.replay}>
                        Archive
                      </a>
                    )}
                  </small>
                </div>
              ))}
            </div>
            <Copy
              small
              fr={fr}
              label={t("Copier la citation", "Copy citation")}
              value={citation}
              key={citation}
            />
            <a className="dh-link" href={link(row.key)}>
              {t("Lien permanent", "Permanent link")} <ArrowUpRight size={14} />
            </a>
            {row.related.map((id) => (
              <small key={id}>
                {t("Fiche d’origine ", "Original record ")}
                {id}
              </small>
            ))}
          </div>
        )}
      </div>
      <div className="dh-obs-foot" inert={status === "loading"}>
        <span>
          <ArrowDown size={16} /> {t("Exporter cette sélection", "Export this selection")}
        </span>
        {["csv", "json", "md"].map((format) => (
          <a
            key={format}
            className="dh-link"
            href={observationUrl(locale, view, format)}
            download={metric + "." + format}
          >
            {format.toUpperCase()}
          </a>
        ))}
        <Copy
          small
          fr={fr}
          value={pages[dataset] + fragment(view)}
          label={t("Copier le lien", "Copy link")}
        />
      </div>
      {dataset === "adoption-ia-entreprise" && (
        <a className="dh-link" href={pages[dataset] + "#enterprise-ai"}>
          {t("Comparer les pays avec Eurostat", "Compare countries with Eurostat")} <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  );
}
