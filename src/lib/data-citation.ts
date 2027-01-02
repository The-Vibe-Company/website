import { longDate } from "./data-format";
import type { Stat } from "./data-hub";

type Quoted = Pick<
  Stat,
  "id" | "label" | "model" | "figure" | "source" | "url" | "checkedAt" | "effectiveDate" | "archive_url" | "archived_at"
>;

/** What a citation repeats of its row, by the name it crosses to the browser under. */
const repeated = (row: Quoted, fr: boolean) =>
  Object.entries({
    anchor: `#${row.id}`,
    archive: row.archive_url,
    archived: row.archived_at,
    label: row.label,
    model: row.model,
    figure: row.figure,
    source: row.source,
    url: row.url,
    since: row.effectiveDate,
    day: row.effectiveDate && longDate(row.effectiveDate, fr),
    read: longDate(row.checkedAt, fr),
  }).filter((part): part is [string, string] => Boolean(part[1]));

/**
 * A citation repeats the row it quotes. It crosses to the browser with the names
 * of the parts in place of their text, all but the same for a whole dataset.
 */
export const packCitation = (text: string, row: Quoted, fr: boolean) =>
  repeated(row, fr).reduce((out, [name, said]) => out.replace(said, () => `{${name}}`), text);

/** The citation as published: the last part packed is the first one given back. */
export const citation = (packed: string, row: Quoted, fr: boolean) =>
  repeated(row, fr).reduceRight((out, [name, said]) => out.replace(`{${name}}`, () => said), packed);
