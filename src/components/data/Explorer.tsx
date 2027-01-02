"use client";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ArchiveLink } from "./ArchiveLink";
import { markdownArchive } from "@/lib/data-archive";
import { citation } from "@/lib/data-citation";
import type { ExplorerProps, ExplorerRow as Row } from "@/lib/data-explorer";
import {
  dayWords,
  formatUnit,
  markdownRow,
  moneyOf,
  num,
  percent,
  price,
} from "@/lib/data-format";
import { fold, matcher } from "@/lib/data-search";
import { compareNullable } from "@/lib/data-viz";
import { Copy, CopyButton } from "./CopyButton";
import { Chips } from "./kit/core";
import { togglePin } from "./kit/Compare";

type Column = {
  key: string;
  label: string;
  value: (row: Row) => string | number | null;
  text?: (row: Row) => string;
  /** Fraction of the inline bar, when the column draws one. */
  bar?: (row: Row) => number | null;
};

const still = () => () => {};

/**
 * Buttons that do nothing before the script runs. The page as served leaves them
 * out, three for each row, and the stylesheet keeps their place.
 */
function Scripted({ children }: { children: ReactNode }) {
  return useSyncExternalStore(still, () => true, () => false) && children;
}

function day(value: number) {
  return String(value).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
}

function columnsOf(rows: Row[], fr: boolean): Column[] {
  /** A value of a row: in the currency its unit names, or a plain number. */
  const written = (row: Row, v: number | null | undefined, min: number) => {
    if (v == null) return "-";
    const money = moneyOf(row.unit);
    return money ? price(v, fr, { ...money, min, max: 4 }) : num(v, fr, min, 4);
  };
  const max = (pick: (row: Row) => number | null | undefined) =>
    rows.reduce((top, row) => Math.max(top, pick(row) ?? 0), 0);
  const ratio =
    (pick: (row: Row) => number | null | undefined, top: number) =>
    (row: Row) => {
      const v = pick(row);
      return v == null || !top ? null : v / top;
    };
  if (rows[0].blendedPrice !== undefined) {
    const score = (
      key: "hleDiamond" | "terminalBench41" | "arcAgi2",
      label: string,
    ): Column => ({
      key,
      label,
      value: (row) => row[key] ?? null,
      text: (row) => (row[key] == null ? "-" : percent(row[key]!, fr, 1)),
      bar: ratio((row) => row[key], 100),
    });
    return [
      {
        key: "blendedPrice",
        label: fr ? "Blendé" : "Blended",
        value: (row) => row.blendedPrice!,
        text: (row) => written(row, row.blendedPrice, 2),
        bar: ratio((row) => row.blendedPrice, max((row) => row.blendedPrice)),
      },
      {
        key: "intelligenceIndex",
        label: fr ? "Indice" : "Index",
        value: (row) => row.intelligenceIndex!,
        text: (row) => String(row.intelligenceIndex),
        bar: ratio((row) => row.intelligenceIndex, max((row) => row.intelligenceIndex)),
      },
      score("hleDiamond", "HLE"),
      score("terminalBench41", "Terminal"),
      score("arcAgi2", "ARC-2"),
    ];
  }
  if (rows.some((row) => row.kind === "api")) {
    // Past prices do not set the scale for today's prices. Keep both
    // denominators by unit, independent of the current search and sort.
    const current = new Map<string, { valueInput: number; valueOutput: number }>();
    const history = new Map<string, { valueInput: number; valueOutput: number }>();
    const group = (row: Row) => row.kind === "api-history" ? history : current;
    for (const row of rows) {
      const peers = group(row);
      const top = peers.get(row.unit);
      peers.set(row.unit, {
        valueInput: Math.max(top?.valueInput ?? 0, row.valueInput ?? 0),
        valueOutput: Math.max(top?.valueOutput ?? 0, row.valueOutput ?? 0),
      });
    }
    return (["valueInput", "valueOutput"] as const).map((key) => ({
      key,
      label:
        key === "valueInput"
          ? fr
            ? "Entrée ou mois"
            : "Input or month"
          : fr
            ? "Sortie"
            : "Output",
      value: (row) => row[key],
      text: (row) => written(row, row[key], 2),
      bar: (row) => {
        const top = group(row).get(row.unit)![key];
        return row[key] === null || !top ? null : row[key]! / top;
      },
    }));
  }
  return [
    {
      key: "valueInput",
      label: fr ? "Valeur" : "Value",
      value: (row) => row.valueInput,
      text: (row) =>
        row.dated && row.valueInput !== null
          ? day(row.valueInput)
          : written(row, row.valueInput, 0),
      bar: (row) => (row.valueInput === null ? null : row.share),
    },
  ];
}

type Sort = { key: string; desc: boolean };

/**
 * The reference table: every figure of the dataset, searchable, filterable,
 * sortable on several columns at once and quotable. Each new sort keeps the
 * previous ones as tie-breakers, as a spreadsheet does.
 */
export function Explorer({ fr, canonical, chapters, rows }: ExplorerProps) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [provider, setProvider] = useState("");
  const [sorts, setSorts] = useState<Sort[]>([]);
  const [pins, setPins] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState("");
  const t = (french: string, english: string) => (fr ? french : english);
  const locale = fr ? "fr" : "en";
  const values = useMemo(() => columnsOf(rows, fr), [rows, fr]);
  const index = useMemo(() => {
    const counts = new Map<string, number>();
    const providers = new Set<string>();
    const labels = rows.map((row) => {
      counts.set(row.chapter, (counts.get(row.chapter) ?? 0) + 1);
      providers.add(row.provider);
      return fold([row.model, row.provider, row.figure, row.label, row.note, row.source].join(" "));
    });
    return { counts, labels, providers: [...providers].sort() };
  }, [rows]);
  // With several values per row, the wording moves to the note.
  const dense = values.length > 1;
  const columns: Column[] = [
    {
      key: "model",
      label: t("Sujet", "Subject"),
      value: (row) => row.model,
    },
    ...values,
    {
      key: "figure",
      label: t("Chiffre publié", "Published figure"),
      value: (row) => row.figure,
    },
    { key: "source", label: "Source", value: (row) => row.source },
  ];

  const found = matcher(query);
  const results = rows.filter(
    (row, i) =>
      (!picked.length || picked.includes(row.chapter)) &&
      (!provider || row.provider === provider) &&
      found(index.labels[i]),
  );
  if (sorts.length)
    results.sort((a, b) => {
      for (const { key, desc } of sorts) {
        const { value } = columns.find((column) => column.key === key)!;
        const [x, y] = [value(a), value(b)];
        const order =
          typeof x === "string" && typeof y === "string"
            ? x.localeCompare(y, locale, { numeric: true }) * (desc ? -1 : 1)
            : compareNullable(x as number | null, y as number | null, desc);
        if (order) return order;
      }
      return 0;
    });

  const filtered = Boolean(query || picked.length || provider);
  function reset() {
    setQuery("");
    setPicked([]);
    setProvider("");
  }
  function sortBy(key: string) {
    setSorts((now) => {
      const text = key === "model" || key === "figure" || key === "source";
      if (now[0]?.key === key)
        return [{ key, desc: !now[0].desc }, ...now.slice(1)];
      return [
        { key, desc: !text },
        ...now.filter((sort) => sort.key !== key),
      ].slice(0, 3);
    });
  }

  // A link to a row must land on it, whatever the filters hide.
  useEffect(() => {
    let frame: number;
    const land = () => {
      cancelAnimationFrame(frame);
      const id = location.hash.slice(1);
      setTarget(id);
      if (!rows.some((row) => row.id === id)) return;
      if (!document.getElementById(id)) reset();
      frame = requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    };
    // The browser may have used the estimated heights of the offscreen charts
    // before the table hydrated. Re-align the initial target as well.
    land();
    addEventListener("hashchange", land);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("hashchange", land);
    };
  }, [rows]);

  const compared = pins.map((id) => rows.find((row) => row.id === id)!);
  const measures = [
    ...values.map((column) => ({
      label: column.label,
      text: (row: Row) => column.text!(row),
    })),
    { label: t("Unité", "Unit"), text: (row: Row) => formatUnit(row.unit, locale) },
    { label: t("Chiffre publié", "Published figure"), text: (row: Row) => row.figure },
    { label: t("Ce qui est mesuré", "What is measured"), text: (row: Row) => row.label },
    { label: "Note", text: (row: Row) => row.note },
  ];
  const markdown = [
    [t("Sujet", "Subject"), ...compared.map((row) => row.model)],
    ["---", ...compared.map(() => "---")],
    [t("Fournisseur ou source", "Provider or publisher"), ...compared.map((row) => row.provider)],
    ...measures.map(({ label, text }) => [label, ...compared.map(text)]),
    ["Source", ...compared.map((row) => `[${row.source}](${row.url})${markdownArchive(row, fr)}`)],
    [t("Vérifié le", "Checked"), ...compared.map((row) => row.checkedAt)],
    ["The Vibe Company", ...compared.map((row) => `[${row.id}](${canonical}#${row.id})`)],
  ]
    .map(markdownRow)
    .join("\n");

  return (
    <div className="dh-explorer">
      <div className="dh-explorer-bar">
        <input
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={t(
            "Modèle, pays, source, mot d’une note",
            "Model, country, source, a word in a note",
          )}
          aria-label={t("Rechercher dans le tableau", "Search the table")}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label={t("Fournisseur ou source", "Provider or publisher")}
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
        >
          <option value="">
            {t("Tous les fournisseurs et sources", "All providers and publishers")}
          </option>
          {index.providers.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <Chips
        label={t("Chapitres", "Chapters")}
        items={chapters.map(({ id, name }) => ({
          key: id,
          label: name,
          count: index.counts.get(id) ?? 0,
        }))}
        value={picked}
        onChange={setPicked}
        reset={t("Tous", "All")}
      />
      <div className="dh-explorer-state">
        <p role="status">
          {results.length} {t("sur", "of")} {rows.length}{" "}
          {t("chiffres", "figures")}
        </p>
        {sorts.length > 0 && (
          <p>
            {t("Tri : ", "Sorted by: ")}
            {sorts.map(({ key, desc }, i) => {
              const { label } = columns.find((column) => column.key === key)!;
              return (
                <Fragment key={key}>
                  {i > 0 && t(", puis ", ", then ")}
                  <button
                    type="button"
                    className="dh-chip"
                    aria-label={
                      t("Retirer le tri par ", "Stop sorting by ") + label
                    }
                    onClick={() =>
                      setSorts((now) => now.filter((sort) => sort.key !== key))
                    }
                  >
                    {label} {desc ? "↓" : "↑"} ×
                  </button>
                </Fragment>
              );
            })}
          </p>
        )}
        {filtered && (
          <button type="button" className="dh-link" onClick={reset}>
            {t("Effacer les filtres", "Clear filters")}
          </button>
        )}
      </div>
      <div className="dh-frame">
        <div
          className="dh-scroll"
          tabIndex={0}
          role="region"
          aria-label={t("Tableau des chiffres", "Table of figures")}
        >
          <table className="dh-table" data-dense={dense || undefined}>
            <thead>
              <tr>
                {columns.map((column) => {
                  const rank = sorts.findIndex((sort) => sort.key === column.key);
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      data-number={column.bar ? true : undefined}
                      aria-sort={
                        rank === 0
                          ? sorts[0].desc
                            ? "descending"
                            : "ascending"
                          : undefined
                      }
                    >
                      <button type="button" onClick={() => sortBy(column.key)}>
                        {column.label}
                        <span aria-hidden data-on={rank >= 0 || undefined}>
                          {rank < 0 ? "↕" : sorts[rank].desc ? "↓" : "↑"}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th scope="col">{t("Garder", "Keep")}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row, i) => {
                const label = row.labelCitationUrl
                  ? <a className="underline" href={row.labelCitationUrl}>{row.label}</a>
                  : row.label;
                const opens = !sorts.length && row.chapter !== results[i - 1]?.chapter;
                return (
                  <Fragment key={row.id}>
                    {opens && (
                      <tr className="dh-table-group">
                        <th scope="rowgroup" colSpan={columns.length + 1}>
                          <span>
                            {chapters.find((c) => c.id === row.chapter)!.question}
                          </span>
                        </th>
                      </tr>
                    )}
                    <tr id={row.id} data-pinned={pins.includes(row.id) || undefined}>
                      <th scope="row">
                        {row.model}
                        <small>
                          {row.provider}
                          {row.effectiveDate !== undefined && ", "}
                          {row.effectiveDate ? (
                            <time dateTime={row.effectiveDate}>{dayWords(row, fr)}</time>
                          ) : (
                            dayWords(row, fr)
                          )}
                        </small>
                        {row.article && (
                          <small>
                            <a href={row.article.url}>{row.article.label}</a>
                          </small>
                        )}
                        {target === row.id && (
                          <span className="dh-target-citation">
                            <strong>{row.figure}</strong>
                            <Copy small fr={fr} label={t("Citer", "Cite")}
                              name={t("Citer ce chiffre", "Cite this figure")}
                              value={citation(row.quote, row, fr)} />
                          </span>
                        )}
                      </th>
                      {values.map((column) => {
                        const bar = column.bar!(row);
                        return (
                          <td key={column.key} data-number>
                            {column.text!(row)}
                            {bar !== null && (
                              <i aria-hidden style={{ "--w": bar } as CSSProperties} />
                            )}
                            {values.length === 1 && !row.dated && row.valueInput !== null && (
                              <small>{formatUnit(row.unit, locale)}</small>
                            )}
                          </td>
                        );
                      })}
                      <td className="dh-table-figure">
                        <p>{row.figure}</p>
                        {!dense && <small>{label}</small>}
                        <details>
                          <summary>Note</summary>
                          {dense && <p>{label}</p>}
                          <p>{row.note}</p>
                          <Scripted>
                            <Copy
                              small
                              fr={fr}
                              value={citation(row.quoteMarkdown, row, fr)}
                              label={t("Citer en Markdown", "Cite as Markdown")}
                            />
                          </Scripted>
                        </details>
                      </td>
                      <td>
                        <a href={row.url}>{row.source.replaceAll(" ; ", ", ")}</a>
                        <ArchiveLink row={row} fr={fr} />
                        <small>
                          <time dateTime={row.checkedAt}>{row.checkedAt}</time>
                        </small>
                      </td>
                      <td className="dh-table-keep">
                        <Scripted>
                          <button
                            type="button"
                            className="dh-btn"
                            data-small
                            aria-pressed={pins.includes(row.id)}
                            aria-label={t("Comparer ", "Compare ") + row.model}
                            onClick={() => setPins((now) => togglePin(now, row.id))}
                          >
                            {pins.includes(row.id)
                              ? t("Épinglé", "Pinned")
                              : t("Comparer", "Compare")}
                          </button>
                          <Copy
                            small
                            fr={fr}
                            value={citation(row.quote, row, fr)}
                            label={t("Citer", "Cite")}
                            name={t("Citer ", "Cite ") + row.model}
                          />
                        </Scripted>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {!results.length && (
            <p className="dh-table-none">
              {t(
                "Aucun chiffre ne correspond. Essayez un autre mot ou effacez les filtres.",
                "No figure matches. Try another word or clear the filters.",
              )}
            </p>
          )}
        </div>
      </div>
      {compared.length > 0 && (
        <div className="dh-tray" role="region" aria-label={t("Sélection", "Selection")}>
          <p aria-live="polite">
            {compared.map((row) => (
              <button
                key={row.id}
                type="button"
                className="dh-chip"
                aria-label={t("Retirer ", "Remove ") + row.model}
                onClick={() => setPins((now) => togglePin(now, row.id))}
              >
                {row.model} ×
              </button>
            ))}
          </p>
          <button
            type="button"
            className="dh-btn-main"
            data-small
            disabled={compared.length < 2}
            onClick={() => dialog.current?.showModal()}
          >
            {compared.length < 2
              ? t("Ajoutez un chiffre à comparer", "Add a figure to compare")
              : t("Comparer côte à côte", "Compare side by side")}
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="dh-dialog"
        aria-label={t("Comparaison", "Comparison")}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div>
          <header>
            <h3>{t("Côte à côte", "Side by side")}</h3>
            <CopyButton
              small
              fr={fr}
              value={markdown}
              label={t("Copier en Markdown", "Copy as Markdown")}
            />
            <button
              type="button"
              className="dh-btn"
              data-small
              onClick={() => dialog.current?.close()}
            >
              {t("Fermer", "Close")} ×
            </button>
          </header>
          <div className="dh-scroll">
            <table>
              <thead>
                <tr>
                  <td />
                  {compared.map((row) => (
                    <th key={row.id} scope="col">
                      {row.model}
                      <small>{row.provider}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {measures.map(({ label, text }) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {compared.map((row) => (
                      <td key={row.id}>{text(row)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row">Source</th>
                  {compared.map((row) => (
                    <td key={row.id}>
                      <a className="dh-link" href={row.url}>
                        {row.source}
                      </a>
                      <ArchiveLink row={row} fr={fr} />
                      , {row.checkedAt}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </div>
  );
}
