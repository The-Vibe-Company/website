"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { excerpt } from "@/lib/data-excerpt";
import { CopyButton } from "../CopyButton";
import { Segments } from "../kit/core";

type Format = "json" | "csv" | "md";
export type Export = { title: string; files: Record<Format, string> };

/** Pick a dataset and a format: the address, the command, and the real file. */
export function Console({
  fr,
  origin,
  sets,
  sample,
}: {
  fr: boolean;
  origin: string;
  sets: Export[];
  /** Excerpt of the first file, in Markdown, so the screen is never empty. */
  sample: string;
}) {
  const [pick, setPick] = useState(0);
  const [format, setFormat] = useState<Format>("md");
  const [body, setBody] = useState<{ path: string; text: string }>({
    path: sets[0].files.md,
    text: sample,
  });
  const path = sets[pick].files[format];
  const command = `curl -fsSL ${origin}${path}`;
  useEffect(() => {
    if (body.path === path) return;
    const stop = new AbortController();
    fetch(path, { signal: stop.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.text();
      })
      .then((text) => setBody({ path, text: excerpt(text, format) }))
      .catch((error) => {
        if (error.name !== "AbortError")
          setBody({
            path,
            text: fr
              ? "Aperçu indisponible. Le lien et la commande restent valables."
              : "No preview right now. The link and the command still work.",
          });
      });
    return () => stop.abort();
  }, [path, format, body.path, fr]);

  return (
    <div className="dh-console" data-variant="hybrid">
      <div className="dh-console-bar">
        <label>
          <span>{fr ? "Jeu de données" : "Dataset"}</span>
          <select value={pick} onChange={(e) => setPick(Number(e.target.value))}>
            {sets.map((set, i) => (
              <option key={set.files.json} value={i}>
                {set.title}
              </option>
            ))}
          </select>
        </label>
        <Segments
          label="Format"
          options={[
            { key: "json", label: "JSON" },
            { key: "csv", label: "CSV" },
            { key: "md", label: "Markdown" },
          ]}
          value={format}
          onChange={setFormat}
        />
      </div>
      <div className="dh-console-command">
        <code>
          <span aria-hidden>$ </span>
          {command}
        </code>
        <CopyButton small fr={fr} value={command} label={fr ? "Copier" : "Copy"} />
      </div>
      <pre
        role="region"
        tabIndex={0}
        aria-label={fr ? "Aperçu du fichier" : "File preview"}
        data-loading={body.path !== path || undefined}
      >
        {body.text}
      </pre>
      <p>
        <a className="dh-link" href={path}>
          {fr ? "Ouvrir le fichier" : "Open the file"}
          <ArrowUpRight size={14} aria-hidden />
        </a>
        <CopyButton
          small
          fr={fr}
          url={path}
          label={fr ? "Copier tout le contenu" : "Copy the full content"}
        />
      </p>
    </div>
  );
}
