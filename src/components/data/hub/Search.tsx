"use client";
import { ArrowUpRight, Search as Lens, X } from "lucide-react";
import { firsts } from "@/lib/data-search";
import { useHub } from "./state";

const SHOWN = 4;

export function Themes() {
  const { fr, sets, topics, topic, setTopic } = useHub();
  const options = [
    { id: "", label: fr ? "Tout" : "All" },
    ...topics,
  ];
  return (
    <div className="dh-chips" role="group" aria-label={fr ? "Thème" : "Theme"}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className="dh-chip"
          aria-pressed={topic === option.id}
          onClick={() => setTopic(option.id)}
        >
          {option.label}
          <small>
            {sets.filter((set) => !option.id || set.topic === option.id).length}
          </small>
        </button>
      ))}
    </div>
  );
}

/** Looks through every figure of every dataset; the dial lights up the finds. */
export function Search() {
  const { fr, rays, sets, query, setQuery, lit, shown, hits, narrowed } = useHub();
  const figures = lit.filter(Boolean).length;
  const open = shown.filter(Boolean).length;
  return (
    <div className="dh-find" role="search">
      <div className="dh-find-box">
        <Lens size={18} aria-hidden />
        <input
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
          }}
          aria-label={fr ? "Chercher un chiffre" : "Search for a figure"}
          placeholder={
            fr ? "Un modèle, un pays, une entreprise" : "A model, a country, a company"
          }
        />
        {query && (
          <>
            <small aria-hidden>
              {figures} / {rays.length}
            </small>
            <button
              type="button"
              aria-label={fr ? "Effacer" : "Clear"}
              onClick={() => setQuery("")}
            >
              <X size={18} aria-hidden />
            </button>
          </>
        )}
        {hits.length > 0 && (
          <ol className="dh-find-hits">
            {firsts(hits, (i) => rays[i].set, SHOWN).map((i) => (
              <li key={sets[rays[i].set].url + rays[i].id}>
                <a href={`${sets[rays[i].set].url}#${rays[i].id}`}>
                  <b>{rays[i].figure}</b>
                  <span>{rays[i].label}</span>
                  <small>{sets[rays[i].set].title}</small>
                  <ArrowUpRight size={14} aria-hidden />
                </a>
              </li>
            ))}
            {hits.length > SHOWN && (
              <li>
                <a href="#datasets">
                  <span>
                    {fr
                      ? "Voir tous les jeux de données concernés"
                      : "See every matching dataset"}
                  </span>
                </a>
              </li>
            )}
          </ol>
        )}
      </div>
      <Themes />
      <p className="dh-find-count" aria-live="polite">
        {!narrowed
          ? fr
            ? "Le cadran s’allume selon votre recherche."
            : "The dial lights up as you search."
          : open === 0
            ? fr
              ? "Aucun chiffre ne correspond. Essayez un autre mot."
              : "No figure matches. Try another word."
            : fr
              ? `${figures} ${figures > 1 ? "chiffres" : "chiffre"} sur ${rays.length} · ${open} ${open > 1 ? "jeux" : "jeu"} de données`
              : `${figures} of ${rays.length} figures · ${open} ${open > 1 ? "datasets" : "dataset"}`}
      </p>
    </div>
  );
}
