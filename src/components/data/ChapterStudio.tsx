"use client";

import { useState } from "react";
import type { PublicDataset, Stat } from "@/lib/data-hub";
import { formatUnit } from "@/lib/data-format";
import { barFraction, metric, monthlyUsd } from "@/lib/data-viz";
import { Bars, Pin, ScaleSwitch } from "./Controls";

function Filter({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">{label}</option>
      {[...new Set(options)].map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}

function Measure({
  stat,
  peers,
  axis,
  log = false,
}: {
  stat: Stat;
  peers: Stat[];
  axis: boolean;
  log?: boolean;
}) {
  const dated = stat.kind === "benchmark" && stat.id.startsWith("coding-");
  return (
    <div className="grid items-center gap-2 border-t border-border py-3 md:grid-cols-[11rem_1fr_minmax(10rem,28%)_auto]">
      <details>
        <summary className="cursor-pointer">{stat.model}</summary>
        <p className="my-2 text-soft-foreground">{stat.label}</p>
        {!dated && <p>{stat.note}</p>}
      </details>
      {axis ? (
        <Bars s={stat} values={[barFraction(stat, peers, log)]} />
      ) : (
        <span>{stat.provider}</span>
      )}
      <div>
        {stat.figure}
        <a className="block text-xs text-muted-foreground" href={stat.url}>
          {stat.source} ↗ · {stat.checkedAt}
        </a>
        {dated && <p className="text-xs mt-1">{stat.note}</p>}
      </div>
      <Pin stat={stat} />
    </div>
  );
}

export function ChapterStudio({ data }: { data: PublicDataset }) {
  const fr = data.locale === "fr";
  const [log, setLog] = useState(true);
  const [chapter, setChapter] = useState("");
  const [provider, setProvider] = useState("");
  const [source, setSource] = useState("");
  const chapters = data.chapters.filter(
    (c) => !chapter || c.question === chapter,
  );
  const stats = chapters.flatMap<Stat>((c) => c.stats);
  const matches = (s: Stat) =>
    (!provider || s.provider === provider) && (!source || s.source === source);
  return (
    <section className="dh-panel">
      <h2>Studio Data-Viz</h2>
      <div className="grid gap-2 lg:grid-cols-3">
        <Filter
          label={fr ? "Tous les chapitres" : "All chapters"}
          options={data.chapters.map((c) => c.question)}
          value={chapter}
          change={(v) => {
            setChapter(v);
            setProvider("");
            setSource("");
          }}
        />
        <Filter
          label={fr ? "Tous les fournisseurs" : "All providers"}
          options={stats.map((s) => s.provider)}
          value={provider}
          change={(v) => {
            setProvider(v);
            setSource("");
          }}
        />
        <Filter
          label={
            fr
              ? "Toutes les sources et évaluateurs"
              : "All sources and evaluators"
          }
          options={stats
            .filter((s) => !provider || s.provider === provider)
            .map((s) => s.source)}
          value={source}
          change={setSource}
        />
      </div>
      {chapters.map((c) => {
        const rows = c.stats.filter(matches);
        if (!rows.length) return null;
        const plans = c.id.startsWith("prix-");
        const groups = new Map<string, Stat[]>();
        const separate: Stat[] = [];
        for (const s of rows) {
          if (plans && !monthlyUsd(s)) {
            separate.push(s);
            continue;
          }
          const unit = formatUnit(metric(s), fr ? "fr" : "en");
          const key = plans ? unit : unit + " · " + s.source;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(s);
        }
        return (
          <section key={c.id} className="mt-10">
            <h3 className="text-2xl font-medium tracking-tight">
              {c.question}
            </h3>
            <p className="mt-2 max-w-3xl text-soft-foreground">
              {c.description}
            </p>
            {plans && groups.size > 0 && (
              <div className="mt-4">
                <ScaleSwitch fr={fr} log={log} set={setLog} />
              </div>
            )}
            {[...groups].map(([key, group]) => (
              <div key={key}>
                <h4 className="dh-caption">{key}</h4>
                {group
                  .sort(
                    (a, b) =>
                      ((a.valueInput ?? 0) - (b.valueInput ?? 0)) *
                      (plans ? 1 : -1),
                  )
                  .map((s) => (
                    <Measure
                      key={s.id}
                      stat={s}
                      peers={c.stats}
                      axis
                      log={plans && log}
                    />
                  ))}
              </div>
            ))}
            {!!separate.length && (
              <div className="bg-background p-4 mt-3">
                <h4 className="dh-caption">
                  {fr
                    ? "Hors échelle · sans conversion"
                    : "Off scale · no conversion"}
                </h4>
                {separate.map((s) => (
                  <Measure key={s.id} stat={s} peers={[]} axis={false} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </section>
  );
}
