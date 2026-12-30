"use client";
import type { CSSProperties, ReactNode } from "react";
import { Themes } from "./Search";
import { useHub } from "./state";

/** Columns of twelve each card takes, by number of cards on show. */
const SPANS: Record<number, number[]> = {
  1: [12],
  2: [7, 5],
  3: [7, 5, 12],
  4: [7, 5, 5, 7],
  5: [7, 5, 4, 4, 4],
  6: [7, 5, 5, 7, 7, 5],
};

/** The datasets, by theme. The search of the hero narrows them as well. */
export function Catalogue({
  title,
  groups,
}: {
  title: ReactNode;
  groups: { id: string; label: string; cards: { set: number; node: ReactNode }[] }[];
}) {
  const { fr, shown, query, setQuery, setTopic, narrowed } = useHub();
  const open = groups.map((group) => group.cards.filter(({ set }) => shown[set]));
  return (
    <div className="dh-sets">
      <header>
        {title}
        <div>
          <Themes />
          {query && (
            <button
              type="button"
              className="dh-chip dh-chip-reset"
              onClick={() => setQuery("")}
            >
              {fr ? `« ${query} »` : `“${query}”`} ×
            </button>
          )}
        </div>
      </header>
      {groups.map((group, i) => (
        <section
          key={group.id}
          hidden={!open[i].length}
          aria-labelledby={"topic-" + group.id}
        >
          <h2 id={"topic-" + group.id}>
            {group.label} <small>{open[i].length}</small>
          </h2>
          <ul>
            {group.cards.map(({ set, node }) => {
              const place = open[i].findIndex((card) => card.set === set);
              return (
                <li
                  key={set}
                  hidden={place < 0}
                  style={
                    { "--span": SPANS[open[i].length]?.[place] ?? 12 } as CSSProperties
                  }
                >
                  {node}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {narrowed && open.every((cards) => !cards.length) && (
        <div className="dh-empty">
          <p>
            {fr
              ? "Aucun jeu de données ne correspond à votre recherche."
              : "No dataset matches your search."}
          </p>
          <button
            type="button"
            className="dh-btn"
            onClick={() => {
              setQuery("");
              setTopic("");
            }}
          >
            {fr ? "Tout afficher" : "Show all"}
          </button>
        </div>
      )}
    </div>
  );
}
