"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Search } from "lucide-react";
import type { Chapter, Stat } from "@/lib/data-hub";
import { BrandSquare } from "@/components/BrandSquare";

const rail = "mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16";
const mono = "font-mono text-xs uppercase tracking-[.12em] text-muted-foreground";
const amount = /(\$?\d+(?:[.,]\d+)?(?: \$)?)/g;

// Roll the original digits into place, without ever displaying an intermediate price.
export function Figure({ figure }: { figure: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      node.querySelectorAll("span").forEach((digit, i) =>
        digit.animate(
          [
            { transform: "translateY(.35em)", opacity: 0.2 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 360, delay: i * 40, easing: "ease-out" },
        ),
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <p ref={ref} className="mt-7 text-base leading-loose text-soft-foreground">
      {figure.split(amount).map((part, i) =>
        i % 2 ? (
          <span
            key={i}
            className="inline-block whitespace-nowrap text-4xl font-semibold leading-tight tracking-[-.055em] text-foreground lg:text-5xl"
          >
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function Citation({ stat, fr }: { stat: Stat; fr: boolean }) {
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy(format: "citationText" | "citationMarkdown") {
    setManual("");
    try {
      await navigator.clipboard.writeText(stat[format]);
      setStatus(format);
    } catch {
      setStatus("");
      setManual(stat[format]);
    }
  }
  return (
    <div>
      <div aria-live="polite" className="flex flex-wrap items-center gap-2 text-sm">
        {(["citationText", "citationMarkdown"] as const).map((format) => {
          const label =
            format === "citationText" ? (fr ? "Copier la citation" : "Copy citation") : "Markdown";
          return (
            <button
              type="button"
              key={format}
              onClick={() => copy(format)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-border bg-card px-3 hover:border-foreground"
            >
              <Copy size={14} />
              {status === format ? (fr ? "Copié" : "Copied") : label}
            </button>
          );
        })}
      </div>
      {manual && (
        <label className="mt-4 block text-sm">
          {fr ? "Copiez la citation manuellement" : "Copy the citation manually"}
          <textarea
            readOnly
            value={manual}
            onFocus={(e) => e.target.select()}
            className="mt-2 block w-full border p-2"
          />
        </label>
      )}
    </div>
  );
}

export function Chart({ stats, fr }: { stats: Stat[]; fr: boolean }) {
  const api = stats
    .filter((s) => s.kind === "api")
    .sort((a, b) => Number(b.valueOutput) - Number(a.valueOutput));
  if (!api.length) return null;
  const max = Math.max(...api.flatMap((s) => [Number(s.valueInput), Number(s.valueOutput)]));
  return (
    <figure className="border-b border-border py-14">
      <figcaption className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <h2 className="text-3xl font-bold tracking-[-.045em] md:text-5xl">
          {fr ? "API par million de tokens" : "API per million tokens"}
        </h2>
        <div className={mono}>
          <span className="mr-2 inline-block h-2 w-4 bg-foreground" />
          {fr ? "Entrée" : "Input"}
          <span className="ml-6 mr-2 inline-block h-2 w-4 bg-brand" />
          {fr ? "Sortie" : "Output"}
        </div>
      </figcaption>
      {api.map((s) => (
        <div
          key={s.id}
          className="grid items-center gap-2 border-t border-border py-4 md:grid-cols-[12rem_1fr] xl:grid-cols-[13rem_1fr_26rem] xl:gap-6"
        >
          <a className="font-medium hover:underline" href={"#" + s.id}>
            {s.model}
          </a>
          <svg role="img" className="h-6 w-full" aria-labelledby={s.id + "-title " + s.id + "-desc"}>
            <title id={s.id + "-title"}>{s.model}</title>
            <desc id={s.id + "-desc"}>{s.figure}</desc>
            <rect width={(100 * Number(s.valueInput)) / max + "%"} height="9" fill="currentColor" />
            <rect y="13" width={(100 * Number(s.valueOutput)) / max + "%"} height="9" fill="var(--brand)" />
          </svg>
          <div className="text-sm tabular-nums md:col-span-2 xl:col-span-1 xl:text-right">
            <p>{s.figure}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.label}</p>
          </div>
        </div>
      ))}
    </figure>
  );
}

export function Explorer({ chapters, locale }: { chapters: Chapter[]; locale: string }) {
  const fr = locale === "fr";
  const panel = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState("");
  const [provider, setProvider] = useState("");
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const providers = Array.from(new Set(chapters.flatMap((c) => c.stats.map((s) => s.provider)))).sort();
  const kinds: Record<string, string> = {
    api: "API",
    subscription: fr ? "Abonnement" : "Subscription",
    business: fr ? "Entreprise" : "Business",
    coding: "Coding",
    batch: "Batch",
    discount: fr ? "Remise" : "Discount",
  };
  const results = chapters
    .filter((c) => !chapter || c.id === chapter)
    .map((c) => ({
      ...c,
      stats: c.stats.filter(
        (s) =>
          (!provider || s.provider === provider) &&
          (!kind || s.kind === kind) &&
          [s.model, s.provider, s.label].some((field) =>
            field.toLowerCase().includes(query.trim().toLowerCase()),
          ),
      ),
    }))
    .filter((c) => c.stats.length);
  const field = "h-11 min-w-0 w-full border border-border bg-card px-2 text-base truncate";
  return (
    <div
      ref={panel}
      data-surface="paper"
      className="scroll-mt-16 bg-background text-foreground [color-scheme:light] lg:scroll-mt-[84px]"
    >
      <div
        onChangeCapture={() => panel.current?.scrollIntoView({ behavior: "instant" })}
        className="sticky top-16 z-20 border-y border-border bg-background lg:top-[84px]"
      >
        <div className={rail + " grid grid-cols-2 gap-2 py-3 lg:grid-cols-4"}>
          <label className="relative">
            <Search className="absolute left-3 top-3" size={18} />
            <input
              className={field + " pl-10"}
              type="search"
              aria-label={fr ? "Rechercher" : "Search"}
              placeholder={fr ? "Rechercher" : "Search"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            className={field}
            value={chapter}
            aria-label={fr ? "Chapitre" : "Chapter"}
            onChange={(e) => setChapter(e.target.value)}
          >
            <option value="">{fr ? "Chapitres" : "Chapters"}</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.question}
              </option>
            ))}
          </select>
          <select
            className={field}
            value={provider}
            aria-label={fr ? "Fournisseur" : "Provider"}
            onChange={(e) => setProvider(e.target.value)}
          >
            <option value="">{fr ? "Fournisseurs" : "Providers"}</option>
            {providers.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select className={field} value={kind} aria-label="Type" onChange={(e) => setKind(e.target.value)}>
            <option value="">Types</option>
            {Object.entries(kinds).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={rail + " pb-20"}>
        {!results.length && (
          <div role="status" className="pt-20">
            {fr ? "Aucun résultat." : "No results."}{" "}
            <button
              className="cursor-pointer underline"
              onClick={() => {
                setQuery("");
                setChapter("");
                setKind("");
                setProvider("");
              }}
            >
              {fr ? "Effacer les filtres" : "Clear filters"}
            </button>
          </div>
        )}
        <Chart stats={results.flatMap((c) => c.stats)} fr={fr} />
        {results.map((c) => (
          <section key={c.id} className="pt-20 md:pt-28">
            <h2 className="max-w-[25ch] text-balance text-4xl font-bold leading-none tracking-[-.045em] md:text-6xl">
              {c.question}
            </h2>
            <p className="mt-5 mb-10 max-w-[65ch] text-lg text-muted-foreground">{c.description}</p>
            {c.stats.map((s) => (
              <article
                key={s.id}
                id={s.id}
                className="grid scroll-mt-52 gap-5 border-t border-border py-9 md:grid-cols-[1fr_2fr] lg:grid-cols-[1fr_1.3fr_1.5fr] lg:gap-10"
              >
                <div>
                  <div className={mono}>
                    <BrandSquare />
                    {s.provider} · {kinds[s.kind]}
                  </div>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight">{s.model}</h3>
                </div>
                <div>
                  <p className="text-2xl leading-tight tracking-tight tabular-nums">{s.figure}</p>
                  <p className="mt-4 text-sm text-muted-foreground">
                    <a href={s.url} className="underline underline-offset-4">
                      Source · {s.source} ↗
                    </a>{" "}
                    · {fr ? "Vérifié le" : "Checked"} <time>{s.checkedAt}</time>
                  </p>
                </div>
                <div className="md:col-start-2 lg:col-start-auto">
                  <p>{s.label}</p>
                  <p className="mb-5 mt-2 text-sm leading-relaxed text-muted-foreground">{s.note}</p>
                  <Citation stat={s} fr={fr} />
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
