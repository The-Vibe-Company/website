import { ArrowUpRight, Download, Plus } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import { TopNav } from "@/components/TopNav";
import { Footer } from "@/components/Footer";
import { FinalCTA } from "@/components/home/FinalCTA";
import { JsonLd } from "@/components/JsonLd";
import { dataSchemas, downloadUrl, highlights, type Hub, type Dataset } from "@/lib/data-hub";
import { Explorer, Figure } from "./Explorer";

const rail = "mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16";
const mono = "font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground";
const heading = "text-4xl font-bold tracking-[-.045em] leading-none md:text-6xl";
const link = "underline decoration-border-strong underline-offset-4 hover:decoration-brand";

function Shell({ page, children }: { page: Hub | Dataset; children: React.ReactNode }) {
  return (
    <div data-variant="hybrid" className="flex min-h-screen flex-col bg-background text-foreground">
      {dataSchemas(page).map((schema, i) => (
        <JsonLd key={i} data={schema} />
      ))}
      <TopNav />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  );
}

function Hero({ page }: { page: Hub | Dataset }) {
  const detail = "chapters" in page;
  return (
    <header className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-72 -right-48 h-[900px] w-[1100px]"
        style={{ background: "radial-gradient(closest-side, rgb(242 115 19 / .2), transparent)" }}
      />
      <div className={rail + " relative py-16 md:py-24"}>
        <div className={mono}>
          <BrandSquare />
          {detail ? (
            <a className="hover:text-foreground" href={page.hub}>
              Data ↗
            </a>
          ) : (
            "The Vibe Company / Data"
          )}
        </div>
        <h1
          className={
            "mt-7 text-balance font-bold leading-[.95] tracking-[-.055em] " +
            (detail ? "max-w-[21ch] text-[clamp(2.4rem,6.6vw,6.5rem)]" : "text-[clamp(3.5rem,10vw,10rem)]")
          }
        >
          {page.title}
        </h1>
        <p className="mt-8 max-w-[72ch] text-lg leading-relaxed text-soft-foreground md:text-xl">
          {detail ? page.intro : page.seoDescription}
        </p>
        {detail && (
          <div className="mt-9 flex flex-wrap items-center gap-5 text-sm">
            <span className="border border-border-strong bg-card px-4 py-3 font-mono text-xs">
              <BrandSquare />
              {page.verifiedBadge}
            </span>
            {page.signature}
          </div>
        )}
      </div>
    </header>
  );
}

function Bento({ data }: { data: Dataset }) {
  return (
    <section className={rail + " pb-20 md:pb-28"}>
      <h2 className={mono + " mb-5"}>
        <BrandSquare />
        {data.locale === "fr" ? "Chiffres clés" : "Key figures"}
      </h2>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {highlights(data).map((s) => (
          <article
            key={s.id}
            className="lamp-card relative overflow-hidden border border-border p-7 hover:border-border-strong md:p-9"
          >
            <div className="relative flex h-full flex-col">
              <span className={mono}>{s.provider}</span>
              <h3 className="mt-2 text-xl font-medium tracking-tight">{s.model}</h3>
              <Figure figure={s.figure} />
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{s.label}</p>
              <a
                className="mt-auto flex w-fit items-center gap-2 pt-7 text-sm text-muted-foreground hover:text-foreground"
                href={s.url}
              >
                Source · {s.source}
                <ArrowUpRight size={15} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function DataHub({ hub, pricing }: { hub: Hub; pricing: Dataset }) {
  const fr = hub.locale === "fr";
  return (
    <Shell page={hub}>
      <Hero page={hub} />
      <section data-surface="paper" className="bg-background text-foreground">
        <div className={rail + " grid gap-4 py-20 md:grid-cols-2 lg:grid-cols-3 lg:py-28"}>
          {hub.pages.map((p) => {
            const body = (
              <>
                <div className={mono + " flex items-center justify-between"}>
                  <span>
                    {p.status === "live" ? (
                      <>
                        <BrandSquare />
                        {fr ? "En ligne" : "Live"}
                      </>
                    ) : fr ? (
                      "Bientôt"
                    ) : (
                      "Coming soon"
                    )}
                  </span>
                  {p.url && <ArrowUpRight size={26} />}
                </div>
                <h2 className="mt-10 text-3xl font-bold leading-tight tracking-[-.04em]">{p.title}</h2>
                <p className="mt-3 max-w-[42ch] text-muted-foreground">{p.description}</p>
                {p.checkedAt && <p className="mt-6 font-mono text-xs">{pricing.verifiedBadge}</p>}
              </>
            );
            return p.url ? (
              <a
                key={p.id}
                href={p.url}
                className="border border-border bg-card p-7 hover:border-border-strong md:col-span-2 md:p-9"
              >
                {body}
              </a>
            ) : (
              <article key={p.id} className="border border-border p-7 md:p-9">
                {body}
              </article>
            );
          })}
        </div>
      </section>
      <div className="pt-20 md:pt-28">
        <Bento data={pricing} />
        <div className={rail + " pb-20"}>
          <a className={link} href={pricing.slug}>
            {pricing.title} ↗
          </a>
        </div>
      </div>
    </Shell>
  );
}

export function DataPage({ data }: { data: Dataset }) {
  const fr = data.locale === "fr";
  const { methodology: m } = data;
  return (
    <Shell page={data}>
      <Hero page={data} />
      <Bento data={data} />
      <Explorer chapters={data.chapters} locale={data.locale} />
      <section className={rail + " grid gap-14 py-20 md:py-28 lg:grid-cols-2"}>
        <div>
          <h2 className={heading}>{m.title}</h2>
          <ul className="my-10 space-y-5 text-lg text-soft-foreground">
            {m.points.map((p) => (
              <li className="flex items-baseline" key={p}>
                <BrandSquare />
                {p}
              </li>
            ))}
          </ul>
          <a
            href={downloadUrl(data)}
            download
            className="inline-flex items-center gap-3 rounded-[2px] bg-foreground px-6 py-4 font-medium text-background hover:bg-soft-foreground"
          >
            <Download size={18} />
            {fr ? "Télécharger le JSON brut" : "Download raw JSON"}
          </a>
        </div>
        <div className="min-w-0">
          <h3 className={mono}>Sources</h3>
          <ul className="my-7">
            {m.sources.map((url) => (
              <li key={url}>
                <a
                  className="flex items-center justify-between gap-2 border-b border-border py-3 font-mono text-sm [overflow-wrap:anywhere] hover:text-brand"
                  href={url}
                >
                  {url.replace("https://", "")}
                  <ArrowUpRight className="shrink-0" size={16} />
                </a>
              </li>
            ))}
          </ul>
          <h3 className={mono}>{fr ? "Journal des modifications" : "Changelog"}</h3>
          {m.changelog.map(({ date, change }) => (
            <p className="mt-4" key={date + change}>
              <time className="mr-4 font-mono text-sm text-muted-foreground">{date}</time>
              {change}
            </p>
          ))}
        </div>
      </section>
      <div data-surface="paper" className="bg-background text-foreground">
        <div className={rail + " grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_2fr]"}>
          <h2 className={heading}>FAQ</h2>
          <div>
            {data.faq.map(({ q, a }) => (
              <details key={q} className="group border-t border-border last:border-b">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-xl font-medium tracking-tight">
                  {q}
                  <Plus className="shrink-0 group-open:rotate-45" />
                </summary>
                <p className="max-w-[65ch] pb-7 text-lg leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
          <h2 className={mono}>
            <BrandSquare />
            {fr ? "À lire aussi" : "Further reading"}
          </h2>
          <div className="flex flex-wrap gap-x-6 gap-y-4">
            {data.internalLinks.fromThisPage.map(({ url, anchor }) => (
              <a key={url} className={link} href={url}>
                {anchor}
              </a>
            ))}
          </div>
        </div>
      </div>
      <FinalCTA action={data.cta} />
    </Shell>
  );
}
