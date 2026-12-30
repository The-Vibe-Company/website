"use client";
import { useState } from "react";
import type { Stat } from "@/lib/data-hub";
import { monthlyUsd, money, providerStyle, scale } from "@/lib/data-viz";
import { formatUnit } from "@/lib/data-format";
import { Bars, Pin, Segments } from "./Controls";

const kinds = ["subscription", "business", "coding"];
const ticks = [5, 10, 20, 40, 100, 200];
const position = (v: number) => 9 + 82 * scale(v, 5, 200, true);
function Plan({ s, fr }: { s: Stat; fr: boolean }) {
  const annual = ["prix-24", "prix-31", "prix-32", "prix-33"].includes(s.id);
  return (
    <div
      className="dh-plan"
      style={{ borderColor: providerStyle(s.provider).ink }}
    >
      <a href={s.url} title={s.figure} className="block min-h-6 hover:underline">
        {s.model.split(" (")[0]} ↗
      </a>
      <span style={{ color: providerStyle(s.provider).ink }}>
        {s.id === "prix-23" && (fr ? "Dès " : "From ")}
        {money(s.valueInput, fr)}
        {s.id === "prix-29" && "+"}
      </span>
      {annual && (fr ? " · annuel" : " · annual")}
      {s.id === "prix-39" &&
        (fr ? " · facturation annuelle" : " · billed annually")}
      {s.id === "prix-33" &&
        (fr ? " · min. 20 sièges" : " · min. 20 seats")}{" "}
      <Pin stat={s} />
    </div>
  );
}
export function SubscriptionTierMatrix({
  stats,
  fr,
}: {
  stats: Stat[];
  fr: boolean;
}) {
  const [tab, set] = useState(0);
  const labels = fr
    ? ["Individuel", "Équipes & Entreprise", "Coding", "Tout"]
    : ["Individual", "Teams & Enterprise", "Coding", "All"];
  const offers = stats.filter((s) => kinds.includes(s.kind));
  if (!offers.length) return null;
  const visible = offers.filter((s) => tab === 3 || s.kind === kinds[tab]);
  const prices = visible.filter(monthlyUsd);
  const extra = visible.filter((s) => !monthlyUsd(s));
  return (
    <section className="dh-panel">
      <h2>{fr ? "Abonnements & équipes" : "Subscriptions & teams"}</h2>
      <Segments
        labels={labels.map(
          (l, i) =>
            l +
            " (" +
            (i === 3 ? offers : offers.filter((s) => s.kind === kinds[i]))
              .length +
            ")",
        )}
        index={tab}
        change={set}
      />
      <p className="dh-caption">
        {fr
          ? "USD par mois · Équipes par siège ou utilisateur"
          : "USD per month · Teams per seat or user"}
      </p>
      <div className="hidden md:block">
        <div className="relative ml-28 h-7 font-mono text-xs">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute -translate-x-1/2"
              style={{ left: position(t) + "%" }}
            >
              {fr ? t + " $" : "$" + t}
            </span>
          ))}
        </div>
        {kinds.map((kind, i) => {
          const group = prices.filter((s) => s.kind === kind);
          if (!group.length) return null;
          return (
            <div key={kind}>
              {tab === 3 && <h3 className="dh-caption">{labels[i]}</h3>}
              {[...new Set(group.map((s) => s.provider))].map((provider) => {
                const lanes: number[] = [];
                return (
                  <div
                    key={provider}
                    className="flex border-t border-border items-center"
                  >
                    <span
                      className="w-28 shrink-0"
                      style={{ color: providerStyle(provider).ink }}
                    >
                      {provider}
                    </span>
                    <div className="relative flex-1 grid py-1">
                      {ticks.map((t) => (
                        <span
                          key={t}
                          className="absolute border-l border-border h-full"
                          style={{ left: position(t) + "%" }}
                        />
                      ))}
                      {group
                        .filter((s) => s.provider === provider)
                        .sort((a, b) => a.valueInput - b.valueInput)
                        .map((s) => {
                          const left = position(s.valueInput);
                          const free = lanes.findIndex(
                            (prev) => left - prev >= 22,
                          );
                          const lane = free < 0 ? lanes.length : free;
                          lanes[lane] = left;
                          return (
                            <div
                              key={s.id}
                              className="relative w-[22%] py-0.5"
                              style={{
                                gridArea: lane + 1 + " / 1",
                                left: left - 11 + "%",
                              }}
                            >
                              <Plan s={s} fr={fr} />
                            </div>
                          );
                        })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="md:hidden">
        {[
          [0, 15],
          [15, 26],
          [26, 101],
          [101, Infinity],
        ].map(([min, max], i) => {
          const group = prices.filter(
            (s) => s.valueInput >= min && s.valueInput < max,
          );
          return group.length ? (
            <div key={min}>
              <h3 className="dh-caption">
                {
                  (fr
                    ? ["< 15 $", "15 à 25 $", "39 à 100 $", "200 $"]
                    : ["< $15", "$15 to $25", "$39 to $100", "$200"])[i]
                }
              </h3>
              {group.map((s) => (
                <div key={s.id}>
                  <Plan s={s} fr={fr} />
                  <Bars s={s} values={[s.valueInput / 200]} />
                </div>
              ))}
            </div>
          ) : null;
        })}
      </div>
      {extra.map((s) => (
        <div className="dh-row" key={s.id}>
          <a href={s.url}>
            {s.model} · {s.figure} · {formatUnit(s.unit, fr ? "fr" : "en")}
          </a>
          <Pin stat={s} />
        </div>
      ))}
    </section>
  );
}
