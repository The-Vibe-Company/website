/** Lines of a file the export console shows. */
const LINES = 13;

/** First lines of an export, laid out so that JSON can be read. */
export function excerpt(text: string, format: string) {
  const body =
    format === "json" ? JSON.stringify(JSON.parse(text), null, 2) : text;
  return body.split(/\r?\n/).slice(0, LINES).join("\n");
}
