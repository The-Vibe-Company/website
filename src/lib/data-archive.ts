/** The original URL and its reading date never change when a replay takes over. */
export type Archive = {
  archive_url?: string;
  archived_at?: string;
  archived_source?: boolean;
};

export function archiveFields(row: Archive, kind: string): Archive {
  const { archive_url, archived_at, archived_source } = row;
  if (!archive_url && !archived_at && !archived_source) return {};
  if (
    !archive_url ||
    !/^https:\/\/(?:web\.archive\.org\/web\/\d{14}\/https?:\/\/|arquivo\.pt\/wayback\/\d{14}\/https?:\/\/|archive\.ph\/)[^\s<>]+$/.test(archive_url) ||
    !archived_at ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(archived_at) ||
    !Number.isFinite(Date.parse(archived_at)) ||
    new Date(archived_at).toISOString().slice(0, 19) !== archived_at.slice(0, 19) ||
    (archived_source !== undefined && typeof archived_source !== "boolean") ||
    (archived_source && !["api-history", "release", "timeline"].includes(kind))
  ) throw new Error("Invalid Data Hub archive metadata");
  return { archive_url, archived_at, ...(archived_source && { archived_source }) };
}

/** A replay can back a live source and replace a historical one. */
export const archiveKey = (row: Archive) =>
  JSON.stringify([row.archive_url, row.archived_at, !!row.archived_source]);

export const archiveLabel = (row: Archive, fr: boolean) =>
  row.archived_source ? (fr ? "source archivée" : "archived source") : "archive";

export function markdownArchive(row: Archive, fr: boolean) {
  return row.archive_url
    ? ` · [${archiveLabel(row, fr)}](${row.archive_url}) (${row.archived_at})`
    : "";
}
