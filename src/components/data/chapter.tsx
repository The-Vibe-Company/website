import type { CSSProperties, ReactNode } from "react";
import { BrandSquare } from "@/components/BrandSquare";
import type { PublicDataset } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { MOMENTS } from "./moments";
import { Parts, room } from "./parts";
import { spectrum } from "./spectra";
import type { Line } from "./Spectrum";

/** The spectrum of a dataset in two strokes, some of its lines lit. */
export function Comb({
  data,
  lit,
}: {
  data: PublicDataset;
  lit: (line: Line) => boolean;
}) {
  const { lines } = spectrum(data);
  const path = (on: boolean) =>
    lines
      .map((line, i) =>
        lit(line) === on ? `M${i + 0.5} 100V${100 - line.h}` : "",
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

const COMB = "dh-comb";

/** The spectrum of the page, drawn once: every chapter shows it again below. */
export function CombSource({ data }: { data: PublicDataset }) {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <path
        id={COMB}
        vectorEffect="non-scaling-stroke"
        d={spectrum(data)
          .lines.map((line, i) => `M${i + 0.5} 100V${100 - line.h}`)
          .join("")}
      />
    </svg>
  );
}

/** That spectrum, lit where the lines of a chapter stand: they follow each other. */
function ChapterComb({ data, id }: { data: PublicDataset; id: string }) {
  const at = data.chapters.findIndex((chapter) => chapter.id === id);
  const count = (chapters: PublicDataset["chapters"]) =>
    chapters.reduce((sum, { stats }) => sum + stats.length, 0);
  const [from, own] = [count(data.chapters.slice(0, at)), count([data.chapters[at]])];
  return (
    <svg
      aria-hidden
      className="dh-comb"
      viewBox={`0 0 ${count(data.chapters)} 100`}
      preserveAspectRatio="none"
    >
      <use href={"#" + COMB} />
      <svg
        x={from}
        width={own}
        height="100"
        viewBox={`${from} 0 ${own} 100`}
        preserveAspectRatio="none"
      >
        <use data-lit href={"#" + COMB} />
      </svg>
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
            "--len": room(moment),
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
      <ChapterComb data={r.data} id={chapter.id} />
    </header>
  );
}
