import type { ParetoStat, PublicDataset, Stat } from "./data-hub";
import { barFraction, isDated, isPareto } from "./data-viz";

const FIELDS = [
  "id",
  "provider",
  "model",
  "kind",
  "figure",
  "label",
  "note",
  "source",
  "url",
  "checkedAt",
  "unit",
  "valueInput",
  "valueOutput",
  "citationText",
  "citationMarkdown",
] as const;
const PARETO_FIELDS = [
  "blendedPrice",
  "intelligenceIndex",
  "hleDiamond",
  "terminalBench41",
  "arcAgi2",
] as const;

export type ExplorerRow = Pick<Stat, (typeof FIELDS)[number]> &
  Partial<Pick<ParetoStat, (typeof PARETO_FIELDS)[number]>> & {
    chapter: string;
    /** Share of the largest comparable value; none for a date or a lone unit. */
    share: number | null;
    dated: boolean;
  };
export type ExplorerProps = {
  fr: boolean;
  chapters: { id: string; name: string; question: string }[];
  rows: ExplorerRow[];
};

/** Only what the table shows crosses to the browser. */
export function explorerProps(
  data: PublicDataset,
  names: Record<string, string> = {},
): ExplorerProps {
  return {
    fr: data.locale === "fr",
    chapters: data.chapters.map(({ id, question }) => ({
      id,
      question,
      name: names[id] ?? question,
    })),
    rows: data.chapters.flatMap((chapter) =>
      (chapter.stats as Stat[]).map((stat, _, stats) => {
        const fields = [...FIELDS, ...(isPareto(stat) ? PARETO_FIELDS : [])];
        const dated = isDated(stat);
        const comparable =
          stat.unit.startsWith("%") ||
          stats.filter((peer) => peer.unit === stat.unit).length > 1;
        return {
          ...Object.fromEntries(
            fields.map((key) => [key, stat[key as keyof Stat]]),
          ),
          chapter: chapter.id,
          dated,
          share:
            dated || !comparable ? null : +barFraction(stat, stats).toFixed(3),
        } as ExplorerRow;
      }),
    ),
  };
}
