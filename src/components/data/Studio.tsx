"use client";
import { useState } from "react";
import type { Stat } from "@/lib/data-hub";
import { apiPrice, positive, type ApiPrice } from "@/lib/data-viz";
import { Marker, Segments } from "./Controls";
import { ApiScatterPlot } from "./ApiScatterPlot";
import { ApiBarComparison } from "./ApiBarComparison";
import { ApiCostSimulator } from "./ApiCostSimulator";
export function Studio({ stats, fr }: { stats: Stat[]; fr: boolean }) {
  const [tab, setTab] = useState(0),
    [filter, setFilter] = useState(""),
    [highlight, setHighlight] = useState("");
  const api = stats.filter(apiPrice);
  const matches = (s: Stat) => !filter || s.provider === filter;
  const filtered = api.filter(matches);
  const batch = stats.find(
    (s): s is ApiPrice =>
      matches(s) &&
      s.id === "prix-18" &&
      s.kind === "batch" &&
      positive(s.valueInput) &&
      positive(s.valueOutput),
  );
  if (!api.length) return null;
  return (
    <section className="dh-panel">
      <h2>{fr ? "Studio Marché API" : "API market studio"}</h2>
      <Segments
        labels={
          fr
            ? [
                "Carte entrée vs sortie",
                "Simulateur de facture",
                "Classement API",
              ]
            : ["Input vs output map", "Bill simulator", "API ranking"]
        }
        index={tab}
        change={setTab}
      />
      <div className="flex flex-wrap gap-1 border-y border-border py-3 my-4">
        {["", ...new Set(api.map((s) => s.provider))].map((provider) => (
          <button
            key={provider}
            className="dh-button"
            aria-pressed={filter === provider}
            onMouseEnter={() => setHighlight(provider)}
            onMouseLeave={() => setHighlight("")}
            onFocus={() => setHighlight(provider)}
            onBlur={() => setHighlight("")}
            onClick={() => setFilter(provider)}
          >
            {provider && (
              <svg width="16" height="16" viewBox="-8 -8 16 16">
                <Marker provider={provider} />
              </svg>
            )}
            {provider || (fr ? "Tous" : "All")}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <ApiScatterPlot
          stats={filtered}
          batch={batch}
          fr={fr}
          highlight={highlight}
        />
      ) : tab === 1 ? (
        <ApiCostSimulator stats={filtered} fr={fr} />
      ) : (
        <ApiBarComparison stats={filtered} fr={fr} />
      )}
    </section>
  );
}
