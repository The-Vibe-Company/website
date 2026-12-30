/** One dot per unit counted, laid out in full rows: a crowd seen from above. */
export function Field({
  count,
  cols,
  label,
}: {
  count: number;
  cols: number;
  label: string;
}) {
  const full = Math.floor(count / cols);
  const rest = count % cols;
  return (
    <svg
      className="dh-field"
      viewBox={`0 0 ${cols} ${full + (rest ? 1 : 0)}`}
      role="img"
      aria-label={label}
    >
      <pattern id="dh-dot" width="1" height="1" patternUnits="userSpaceOnUse">
        <circle cx="0.5" cy="0.5" r="0.31" />
      </pattern>
      <rect width={cols} height={full} fill="url(#dh-dot)" />
      {rest > 0 && (
        <rect y={full} width={rest} height="1" fill="url(#dh-dot)" />
      )}
    </svg>
  );
}
