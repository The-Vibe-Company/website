"use client";
import { archiveKey, type Archive } from "@/lib/data-archive";
import { ArchiveLink } from "./ArchiveLink";

/**
 * Every source of a page, by its address. It is a client component for the weight
 * of the page: the browser gets the addresses, not a second copy of the list.
 */
export function Links({ urls, archives, fr }: {
  urls: string[];
  archives: Record<string, Archive[]>;
  fr: boolean;
}) {
  return (
    <ol>
      {urls.map((url) => {
        const { host, pathname, search } = new URL(url);
        return (
          <li key={url}>
            <a href={url}>
              <b>{host.replace(/^www\./, "")}</b>
              <span>{(pathname + search).replace(/\/$/, "")}</span>
            </a>
            {archives[url.replace(/\/$/, "")]?.map((proof) => (
              <ArchiveLink key={archiveKey(proof)} row={{ ...proof, source: host }} fr={fr} />
            ))}
          </li>
        );
      })}
    </ol>
  );
}
