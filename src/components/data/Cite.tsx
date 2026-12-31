import { CopyButton } from "./CopyButton";
import { License } from "./Shell";

/**
 * The license of the data and the line that credits it, ready to copy. The hub keeps
 * that line behind its button, a dataset writes it out.
 */
export function Cite({
  fr,
  line,
  shown,
}: {
  fr: boolean;
  line: string;
  shown?: boolean;
}) {
  const copy = (
    <CopyButton
      small
      fr={fr}
      value={line}
      label={fr ? "Copier la citation" : "Copy the citation"}
    />
  );
  return (
    <div className="dh-cc">
      <p aria-hidden>CC BY 4.0</p>
      <License fr={fr} />
      {shown ? (
        <div className="dh-credit">
          <p>{line}</p>
          {copy}
        </div>
      ) : (
        copy
      )}
    </div>
  );
}
