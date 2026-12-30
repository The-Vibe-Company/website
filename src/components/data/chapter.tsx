import type { CSSProperties, ReactNode } from "react";
import { BrandSquare } from "@/components/BrandSquare";
import type { Reader } from "@/lib/data-reader";
import { MOMENTS } from "./moments";
import { Parts } from "./parts";
import { spectrum } from "./spectra";

/** The spectrum of the first screen, with the lines of one chapter lit. */
function Comb({ r, ids }: { r: Reader; ids: Set<string> }) {
  const { lines } = spectrum(r.data);
  const path = (lit: boolean) =>
    lines
      .map(({ id, h }, i) =>
        ids.has(id) === lit ? `M${i + 0.5} 100V${100 - h}` : "",
      )
      .join("");
  return (
    <svg
      aria-hidden
      className="dh-comb"
      viewBox={`0 0 ${lines.length} 100`}
      preserveAspectRatio="none"
    >
      <path d={path(false)} />
      <path data-lit d={path(true)} />
    </svg>
  );
}

/**
 * How a chapter opens: its question, then the figure that answers it as large
 * as the page allows, with the words of its row. The rule above the figure is
 * the whole; a share fills its part of it.
 */
export function ChapterHead({
  r,
  id,
  kicker,
}: {
  r: Reader;
  /** French id of the chapter. */
  id: string;
  kicker: ReactNode;
}) {
  const chapter = r.chapter(id);
  const moment = MOMENTS[r.key](r)[id];
  const { before = "", number, after = "" } = moment;
  const { figure, label, source, checkedAt } = r.row(moment.id);
  const bare = (text: string) => text.replace(/\s/g, "");
  return (
    <header className="dh-head dh-open">
      <div>
        <p className="dh-kick">
          <BrandSquare />
          {kicker}
        </p>
        <h2 id={chapter.id + "-title"}>{chapter.question}</h2>
      </div>
      <p className="dh-head-lede">{chapter.description}</p>
      <div
        className="dh-moment"
        style={
          {
            // Units are set at about a third of the figure.
            "--len": +(number.length + (before + after).length / 2.6).toFixed(2),
            "--share": moment.share ?? 0,
          } as CSSProperties
        }
      >
        <b>
          <Parts {...moment} />
        </b>
        <div>
          {bare(figure) !== bare(before + number + after) && (
            <p className="dh-moment-said">{figure}</p>
          )}
          <p>{label}</p>
          <a href={"#" + moment.id}>
            {source.replaceAll(" ; ", ", ")}{" "}
            <time dateTime={checkedAt}>{checkedAt}</time>
          </a>
        </div>
      </div>
      <Comb r={r} ids={new Set(chapter.stats.map((s) => s.id))} />
    </header>
  );
}
