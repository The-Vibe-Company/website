import { packCitation } from "./data-citation";
import { priceDays, type ParetoStat, type PublicDataset, type Stat } from "./data-hub";
import { barFraction, barScale, isDated, isPareto } from "./data-viz";
import { absoluteUrl } from "./site";

const FIELDS = [
  "id",
  "provider",
  "model",
  "kind",
  "figure",
  "label",
  "labelCitationUrl",
  "note",
  "source",
  "url",
  "archive_url",
  "archived_at",
  "archived_source",
  "checkedAt",
  "unit",
  "valueInput",
  "valueOutput",
] as const;
const PARETO_FIELDS = [
  "blendedPrice",
  "intelligenceIndex",
  "hleDiamond",
  "terminalBench41",
  "arcAgi2",
] as const;

export type ExplorerRow = Pick<Stat, (typeof FIELDS)[number] | "effectiveDate" | "dateIsCapture" | "article"> &
  Partial<Pick<ParetoStat, (typeof PARETO_FIELDS)[number]>> & {
    chapter: string;
    /** Both citations, packed: `citation` gives them back. */
    quote: string;
    quoteMarkdown: string;
    /** Share of the largest comparable value; none for a date or a lone unit. */
    share: number | null;
    dated: boolean;
  };
export type ExplorerProps = {
  fr: boolean;
  canonical: string;
  chapters: { id: string; name: string; question: string }[];
  rows: ExplorerRow[];
};

/**
 * The rows of a dataset, cut down to what the tables show. A current price takes its day
 * from the history, and whether it is only the one it was read.
 */
export function explorerRows(data: PublicDataset): ExplorerRow[] {
  const days = priceDays(data);
  return data.chapters.flatMap((chapter) => {
    const stats = chapter.stats as Stat[];
    const scale = barScale(stats);
    return stats.map((stat) => {
      const fields = [
        ...FIELDS,
        ...(isPareto(stat) ? PARETO_FIELDS : []),
        ...(stat.effectiveDate !== undefined ? ["effectiveDate"] : []),
        ...(stat.dateIsCapture ? ["dateIsCapture"] : []),
        ...(stat.article ? ["article"] : []),
      ];
      const dated = isDated(stat);
      const comparable =
        stat.unit.startsWith("%") ||
        (scale.counts.get(stat.unit) ?? 0) > 1;
      return {
        ...Object.fromEntries(
          fields.filter((key) => key in stat).map((key) => [key, stat[key as keyof Stat]]),
        ),
        ...(stat.kind === "api" && days.get(stat.id)),
        chapter: chapter.id,
        quote: packCitation(stat.citationText, stat, data.locale === "fr"),
        quoteMarkdown: packCitation(stat.citationMarkdown, stat, data.locale === "fr"),
        dated,
        share:
          dated || !comparable ? null : +barFraction(stat, scale).toFixed(3),
      } as ExplorerRow;
    });
  });
}

export function explorerProps(
  data: PublicDataset,
  names: Record<string, string> = {},
  rows = explorerRows(data),
): ExplorerProps {
  return {
    fr: data.locale === "fr",
    canonical: absoluteUrl(data.slug),
    chapters: data.chapters.map(({ id, question }) => ({
      id,
      question,
      name: names[id] ?? question,
    })),
    rows,
  };
}
