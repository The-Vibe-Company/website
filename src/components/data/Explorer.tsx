"use client";
import { Fragment, useRef, useState } from "react";
import type { PublicDataset, Stat } from "@/lib/data-hub";
import { formatUnit, markdownRow } from "@/lib/data-format";
import {
  isPareto,
  barFraction,
  comparableHighlights,
  metric,
  compareNullable,
  money,
  monthlyUsd,
  positive,
  providerStyle,
} from "@/lib/data-viz";
import { ChapterStudio } from "./ChapterStudio";
import { CopyButton, Marker, Pin, Selection } from "./Controls";
import { ParetoStudio } from "./Pareto";
import { Studio } from "./Studio";
import { SubscriptionTierMatrix } from "./SubscriptionTierMatrix";

function amount(stat: Stat, value: number | null, fr: boolean) {
  if (value === null) return "-";
  return stat.unit.startsWith("USD")
    ? money(value, fr)
    : value.toLocaleString(fr ? "fr" : "en");
}

function kindLabel(kind: string, fr: boolean) {
  const labels: Record<string, string> = {
    abonnement: fr ? "Abonnement" : "Subscription",
    entreprise: fr ? "Entreprise" : "Business",
    index: fr ? "Indice" : "Index",
    lab: fr ? "Laboratoire" : "Lab",
    benchmark: "Benchmark",
    api: "API",
    batch: "Batch",
    coding: "Coding",
    business: fr ? "Entreprise" : "Business",
    subscription: fr ? "Abonnement" : "Subscription",
    discount: fr ? "Remise" : "Discount",
  };
  return labels[kind] ?? kind;
}
function Comparison({
  pricing,
  selected,
  clear,
  fr,
}: {
  selected: Stat[];
  pricing: boolean;
  clear: () => void;
  fr: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  if (!selected.length) return null;
  const labels = !pricing
    ? fr
      ? ["Fournisseur", "Indicateur", "Chiffre", "Note", "Source vérifiée"]
      : ["Provider", "Metric", "Figure", "Note", "Verified source"]
    : fr
      ? [
          "Fournisseur",
          "Type",
          "Tarif exact",
          "Entrée",
          "Sortie",
          "Sortie / entrée",
          "Note officielle",
          "Source vérifiée",
        ]
      : [
          "Provider",
          "Type",
          "Exact price",
          "Input",
          "Output",
          "Output / input",
          "Official note",
          "Verified source",
        ];
  const columns = selected.map((s) =>
    !pricing
      ? [s.provider, s.label, s.figure, s.note, s.source + " · " + s.checkedAt]
      : [
          s.provider,
          kindLabel(s.kind, fr),
          s.figure,
          amount(s, s.valueInput, fr),
          amount(s, s.valueOutput, fr),
          positive(s.valueInput) && positive(s.valueOutput)
            ? +(s.valueOutput / s.valueInput).toFixed(2) + "x"
            : "-",
          s.note,
          s.source + " · " + s.checkedAt,
        ],
  );
  const header = [fr ? "Modèle" : "Model", ...selected.map((s) => s.model)];
  const rows = labels.map((l, i) => [l, ...columns.map((c) => c[i])]);
  const markdown = [
    header,
    header.map(() => "---"),
    ...rows.map((row, i) =>
      i === labels.length - 1
        ? row.map((v, j) => (j ? `[${v}](${selected[j - 1].url})` : v))
        : row,
    ),
  ]
    .map(markdownRow)
    .join("\n");
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-[80] flex flex-wrap justify-center items-center gap-3 border-t border-border bg-card p-3 text-sm">
        <span aria-live="polite">
          {selected.length}/4 {fr ? "sélectionnés" : "selected"}
        </span>
        <button
          className="dh-primary"
          disabled={selected.length < 2}
          onClick={() => dialog.current?.showModal()}
        >
          {fr ? "Comparer" : "Compare"}
        </button>
        <button className="dh-button" onClick={clear}>
          {fr ? "Vider" : "Clear"}
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={fr ? "Comparateur" : "Comparison"}
        className="m-auto w-[94vw] max-w-6xl bg-card text-foreground p-4 backdrop:bg-black/75"
      >
        <div className="dh-row">
          <button className="dh-button" onClick={() => dialog.current?.close()}>
            {fr ? "Fermer" : "Close"} ×
          </button>
          <CopyButton
            value={markdown}
            fr={fr}
            label={
              fr
                ? "Copier le comparatif (Markdown)"
                : "Copy comparison (Markdown)"
            }
          />
        </div>
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {header.map((h, i) => (
                  <th scope="col" className="min-w-40" key={i}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) =>
                    j ? (
                      <td key={j}>
                        {i === labels.length - 1 ? (
                          <a href={selected[j - 1].url}>{v} ↗</a>
                        ) : (
                          v
                        )}
                      </td>
                    ) : (
                      <th scope="row" key={j}>
                        {v}
                      </th>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </dialog>
    </>
  );
}

type Key = "model" | "kind" | "valueInput" | "valueOutput" | "unit" | "source";
function Reference({
  data,
  stats,
  fr,
}: {
  data: PublicDataset;
  stats: Stat[];
  fr: boolean;
}) {
  const [chapter, setChapter] = useState(""),
    [provider, setProvider] = useState(""),
    [kind, setKind] = useState(""),
    [query, setQuery] = useState("");
  const [sort, setSort] = useState<Key>(),
    [desc, setDesc] = useState(false),
    [expanded, expand] = useState("");
  const [view, setView] = useState("auto");
  const locale = fr ? "fr" : "en";
  const pricing = stats.some((s) => s.kind === "api");
  const results = data.chapters
    .filter((c) => !chapter || chapter === c.id)
    .flatMap<Stat>((c) => c.stats)
    .filter(
      (s) =>
        (!provider || s.provider === provider) &&
        (!kind || s.kind === kind) &&
        [s.model, s.provider, s.label].some((v) =>
          v.toLowerCase().includes(query.trim().toLowerCase()),
        ),
    );
  if (sort)
    results.sort((a, b) => {
      if (sort === "valueInput" || sort === "valueOutput")
        return compareNullable(
          isPareto(a) ? a.blendedPrice : a[sort],
          isPareto(b) ? b.blendedPrice : b[sort],
          desc,
        );
      return a[sort].localeCompare(b[sort], locale) * (desc ? -1 : 1);
    });
  const columns: Partial<Record<Key, string>> = {
    model: fr ? "Modèle & fournisseur" : "Model & provider",
    kind: "Type",
    valueInput: !pricing
      ? fr
        ? "Valeur"
        : "Value"
      : fr
        ? "Entrée / Mensuel"
        : "Input / Monthly",
    ...(pricing && { valueOutput: fr ? "Sortie" : "Output" }),
    unit: fr ? "Unité" : "Unit",
    source: "Source",
  };
  function details(s: Stat) {
    return (
      <div className="space-y-2 py-2">
        <p>
          {s.figure} · {formatUnit(s.unit, locale)}
        </p>
        <p>{s.label}</p>
        <p>{s.note}</p>
        <a href={s.url} className="underline">
          {s.source} ↗ · {s.checkedAt}
        </a>
        <div className="flex flex-wrap gap-2">
          <CopyButton
            fr={fr}
            value={s.citationText}
            label={fr ? "Copier citation" : "Copy citation"}
          />
          <CopyButton
            fr={fr}
            value={s.citationMarkdown}
            label={fr ? "Copier Markdown" : "Copy Markdown"}
          />
        </div>
      </div>
    );
  }
  return (
    <section
      data-surface="paper"
      className="bg-background text-foreground py-10 [color-scheme:light]"
      data-view={view}
    >
      <h2 className="dh-rail">
        {fr ? "Explorateur de référence" : "Data explorer"}
      </h2>
      <div className="sticky z-20 top-16 lg:top-[84px] bg-background border-y border-border">
        <div className="dh-rail">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-3">
            <input
              type="search"
              value={query}
              placeholder={fr ? "Rechercher" : "Search"}
              aria-label={fr ? "Rechercher" : "Search"}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label={fr ? "Chapitre" : "Chapter"}
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
            >
              <option value="">{fr ? "Chapitres" : "Chapters"}</option>
              {data.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.question}
                </option>
              ))}
            </select>
            <select
              aria-label={fr ? "Fournisseur" : "Provider"}
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            >
              <option value="">{fr ? "Fournisseurs" : "Providers"}</option>
              {[...new Set(stats.map((s) => s.provider))].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label="Type"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="">Types</option>
              {[...new Set(stats.map((s) => s.kind))].map((k) => (
                <option key={k} value={k}>
                  {kindLabel(k, fr)}
                </option>
              ))}
            </select>
          </div>
          <div className="dh-row">
            <span role="status">
              {results.length}
              {fr ? " sur " : " of "}
              {stats.length}
              {fr ? " résultats affichés" : " results shown"}
            </span>
            {(chapter || provider || kind || query) && (
              <button
                className="underline"
                onClick={() => {
                  setChapter("");
                  setKind("");
                  setProvider("");
                  setQuery("");
                }}
              >
                {fr ? "Réinitialiser" : "Reset"}
              </button>
            )}
            <div>
              {["table", "cards"].map((v, i) => (
                <button
                  key={v}
                  data-mode={v}
                  className="dh-button"
                  onClick={() => setView(v)}
                >
                  {(fr ? ["Tableau", "Cartes"] : ["Table", "Cards"])[i]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="dh-rail">
        <div className="dh-table overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th scope="col">{fr ? "Épingler" : "Pin"}</th>
                {(Object.keys(columns) as Key[]).map((k) => (
                  <th
                    scope="col"
                    key={k}
                    aria-sort={
                      sort === k ? (desc ? "descending" : "ascending") : "none"
                    }
                  >
                    <button
                      onClick={() => {
                        setSort(k);
                        setDesc(sort === k && !desc);
                      }}
                    >
                      {columns[k]} {sort === k ? (desc ? "↓" : "↑") : "↕"}
                    </button>
                  </th>
                ))}
                <th scope="col">{fr ? "Citer" : "Cite"}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((s) => (
                <Fragment key={s.id}>
                  <tr id={s.id} className="scroll-mt-60 hover:bg-card">
                    <td>
                      <Pin stat={s} />
                    </td>
                    <td>
                      <button
                        className="text-left"
                        aria-expanded={expanded === s.id}
                        onClick={() => expand(expanded === s.id ? "" : s.id)}
                      >
                        {expanded === s.id ? "⌄" : "›"} {s.model}{" "}
                        <span
                          style={{ color: providerStyle(s.provider).paper }}
                        >
                          · {s.provider}
                        </span>
                      </button>
                      {(s.valueInput === null || !pricing) && (
                        <div className="text-muted-foreground">
                          {!pricing && metric(s) !== s.unit
                            ? metric(s)
                            : s.figure}
                        </div>
                      )}
                    </td>
                    <td>{kindLabel(s.kind, fr)}</td>
                    <td>
                      {isPareto(s)
                        ? s.blendedPrice.toLocaleString(locale, {
                            maximumFractionDigits: 6,
                          }) +
                          " / " +
                          s.intelligenceIndex
                        : s.kind === "release"
                          ? s.figure
                          : amount(s, s.valueInput, fr)}
                    </td>
                    {pricing && <td>{amount(s, s.valueOutput, fr)}</td>}
                    <td>{formatUnit(s.unit, locale)}</td>
                    <td>
                      <a href={s.url}>{s.source} ↗</a>
                    </td>
                    <td>
                      <CopyButton
                        label={fr ? "Citer" : "Cite"}
                        value={s.citationText}
                        fr={fr}
                      />
                    </td>
                  </tr>
                  {expanded === s.id && (
                    <tr>
                      <td colSpan={pricing ? 8 : 7}>{details(s)}</td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="dh-cards grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {results.map((s) => (
            <article
              key={s.id}
              className="bg-card border border-border p-4 text-sm"
            >
              <div className="dh-row">
                <span style={{ color: providerStyle(s.provider).paper }}>
                  {s.provider} · {kindLabel(s.kind, fr)}
                </span>
                <Pin stat={s} />
              </div>
              <h3 className="text-xl">{s.model}</h3>
              {details(s)}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Explorer({ data }: { data: PublicDataset }) {
  const fr = data.locale === "fr";
  const stats = data.chapters.flatMap<Stat>((c) => c.stats);
  const cards = data.top6.map((id) => stats.find((s) => s.id === id)!);
  const series = comparableHighlights(cards);
  const [selected, set] = useState<Stat[]>([]);
  function toggle(s: Stat) {
    set((prev) =>
      prev.some((item) => item.id === s.id)
        ? prev.filter((item) => item.id !== s.id)
        : prev.length < 4
          ? [...prev, s]
          : prev,
    );
  }
  return (
    <Selection.Provider value={{ ids: selected.map((s) => s.id), toggle, fr }}>
      <div className="dh-rail">
        <h2 className="dh-caption">{fr ? "Chiffres clés" : "Key figures"}</h2>
        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((s) => {
            const comparable = series.includes(s);
            return (
              <article
                className="flex flex-col gap-2 border border-border bg-card p-5"
                key={s.id}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="flex items-center gap-2 font-mono text-xs"
                    style={{ color: providerStyle(s.provider).ink }}
                  >
                    <svg
                      aria-hidden
                      width="16"
                      height="16"
                      viewBox="-8 -8 16 16"
                    >
                      <Marker provider={s.provider} />
                    </svg>
                    {s.provider}
                  </span>
                  <Pin stat={s} />
                </div>
                {!comparable && (
                  <span className="self-start border border-border-strong px-2 py-1 text-xs text-soft-foreground">
                    {formatUnit(metric(s), fr ? "fr" : "en")}
                    {s.id === "coding-01" && (fr ? " · annuel" : " · annual")}
                  </span>
                )}
                <h3 className="text-lg font-medium">{s.model}</h3>
                <div className="mt-auto flex flex-wrap items-baseline gap-x-3 tabular-nums">
                  <span className="text-2xl font-semibold tracking-tight">
                    {s.kind === "api"
                      ? money(s.valueOutput, fr)
                      : monthlyUsd(s)
                        ? money(s.valueInput, fr).replace(/[.,]00/, "")
                        : s.figure}
                  </span>
                  {s.kind === "api" && (
                    <span className="text-sm text-soft-foreground">
                      {fr ? "sortie" : "output"} · {money(s.valueInput, fr)}{" "}
                      {fr ? "entrée" : "input"}
                    </span>
                  )}
                </div>
                <div className="flex justify-between gap-2 text-xs text-soft-foreground">
                  {comparable && (
                    <span>
                      {formatUnit(
                        s.kind === "api" ? s.unit.slice(4) : metric(s),
                        fr ? "fr" : "en",
                      )}
                    </span>
                  )}
                  <a className="ml-auto" href={s.url}>
                    Source ↗
                  </a>
                </div>
                {comparable && (
                  <svg
                    aria-hidden
                    className="mt-2 bg-border"
                    width="100%"
                    height="3"
                  >
                    <rect
                      height="3"
                      width={100 * barFraction(s, series) + "%"}
                      fill={providerStyle(s.provider).ink}
                    />
                  </svg>
                )}
              </article>
            );
          })}
        </div>
        <div id="studio" className="scroll-mt-28">
          {stats.every(isPareto) ? (
            <ParetoStudio stats={stats} fr={fr} />
          ) : stats.some((s) => s.kind === "api") ? (
            <>
              <Studio stats={stats} fr={fr} />
              <SubscriptionTierMatrix stats={stats} fr={fr} />
            </>
          ) : (
            <ChapterStudio data={data} />
          )}
        </div>
      </div>
      <Reference stats={stats} data={data} fr={fr} />
      <Comparison
        pricing={stats.some((s) => s.kind === "api")}
        selected={selected}
        clear={() => set([])}
        fr={fr}
      />
    </Selection.Provider>
  );
}
