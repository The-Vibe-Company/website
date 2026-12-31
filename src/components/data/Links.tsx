"use client";
import { ArrowUpRight } from "lucide-react";

/**
 * Every source of a page, by its address. It is a client component for the weight
 * of the page: the browser gets the addresses, not a second copy of the list.
 */
export function Links({ urls }: { urls: string[] }) {
  return (
    <ol>
      {urls.map((url) => {
        const { host, pathname, search } = new URL(url);
        return (
          <li key={url}>
            <a href={url}>
              <b>{host.replace(/^www\./, "")}</b>
              <span>{(pathname + search).replace(/\/$/, "")}</span>
              <ArrowUpRight size={14} aria-hidden />
            </a>
          </li>
        );
      })}
    </ol>
  );
}
