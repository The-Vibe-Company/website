"use client";
import { ArchiveLink } from "../ArchiveLink";
import { Plus } from "lucide-react";
import type { ExplorerRow } from "@/lib/data-explorer";
import { dayWords } from "@/lib/data-format";

const digits = (text: string): string[] => text.match(/\d[\d.,]*/g) ?? [];

/** A figure the dataset gives in a sentence, without a row of its own. */
export type Quoted = { label: string; figure: string; source: string };

/** The plate without its drawing: the rows it is made of, as published. */
export function Table({
  fr,
  rows,
  quoted = [],
  dated,
}: {
  fr: boolean;
  rows: ExplorerRow[];
  quoted?: Quoted[];
  /** The drawing sets each price on its day: a current one, whose label has none, says it. */
  dated?: boolean;
}) {
  return (
    <details className="dh-data">
      <summary>
        {fr ? "Lire la planche en tableau" : "Read this plate as a table"}
        <Plus size={16} aria-hidden />
      </summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{fr ? "Mesure" : "Measure"}</th>
            <th scope="col">{fr ? "Chiffre publié" : "Published figure"}</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { id, label, figure, note, source } = row;
            const day = dated && row.kind === "api" && dayWords(row, fr);
            return (
              <tr key={id}>
                <th scope="row">
                  <a href={"#" + id}>{label}</a>
                  {day && <small>{day}</small>}
                  {row.archive_url && (
                    <small className="dh-mobile-source">
                      {source}<ArchiveLink row={row} fr={fr} />
                    </small>
                  )}
                  {/* Some charts draw figures only the note gives. */}
                  {digits(note).some(
                    (n) => !digits(label + " " + figure).includes(n),
                  ) && <small>{note}</small>}
                </th>
                <td>{figure}</td>
                <td>{source}<ArchiveLink row={row} fr={fr} /></td>
              </tr>
            );
          })}
          {quoted.map(({ label, figure, source }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{figure}</td>
              <td>{source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
