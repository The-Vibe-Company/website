import { archiveLabel, type Archive } from "@/lib/data-archive";

export function ArchiveLink({ row, fr }: {
  row: Archive & { source: string };
  fr: boolean;
}) {
  if (!row.archive_url) return null;
  const label = archiveLabel(row, fr);
  return (
    <span className="dh-archive">
      {" ·\u00a0"}
      <a
        href={row.archive_url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={fr
          ? `${label} · ${row.source} (nouvel onglet)`
          : `${label} for ${row.source} (opens in a new tab)`}
        title={row.archived_at}
      >
        {label}
      </a>
    </span>
  );
}
