import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { TopNav } from "@/components/TopNav";
import {
  DATA_LICENSE,
  dataSchemas,
  type Hub,
  type PublicDataset,
} from "@/lib/data-hub";
import { Entrances } from "./Entrances";

/** Frame of every Data page: structured data, site header, main, footer. */
export function Shell({
  page,
  children,
}: {
  page: Hub | PublicDataset;
  children: React.ReactNode;
}) {
  return (
    <div
      data-variant="hybrid"
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      {dataSchemas(page).map((schema, i) => (
        <JsonLd key={i} data={schema} />
      ))}
      <TopNav />
      <main className="dh" id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer favoritesOnView />
      <Entrances />
    </div>
  );
}

/** The way down, in the page margin. A shortcut for the mouse only. */
export function Cue({ fr, href }: { fr: boolean; href: string }) {
  return (
    <a className="dh-cue" href={href} tabIndex={-1} aria-hidden>
      <span>{fr ? "Défiler" : "Scroll"}</span>
      <i />
    </a>
  );
}

export function License({ fr }: { fr: boolean }) {
  return (
    <p className="dh-license">
      <a href={DATA_LICENSE} rel="license">
        CC BY 4.0
      </a>
      <span>
        {fr ? "Données sous licence " : "Data licensed under "}
        <a className="dh-link" href={DATA_LICENSE}>
          CC BY 4.0
        </a>
        {fr
          ? " : réutilisation libre et gratuite avec citation de la source (The Vibe Company)"
          : ": free reuse with attribution to the source (The Vibe Company)"}
      </span>
    </p>
  );
}
