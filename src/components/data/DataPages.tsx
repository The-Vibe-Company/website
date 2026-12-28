import { ArrowUpRight, Plus } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import { TopNav } from "@/components/TopNav";
import { Footer } from "@/components/Footer";
import { FinalCTA } from "@/components/home/FinalCTA";
import { JsonLd } from "@/components/JsonLd";
import {
  extensions,
  datasetToMarkdown,
  toPublicDataset,
  type PublicDataset,
  dataSchemas,
  downloadUrl,
  highlights,
  type Hub,
  dataFor,
} from "@/lib/data-hub";
import { absoluteUrl } from "@/lib/site";
import { money, providerStyle } from "@/lib/data-viz";
import { CopyButton } from "./Controls";
import "./data.css";
import { Explorer } from "./Explorer";

const rail = "mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16";
const mono =
  "font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground";
const heading =
  "text-4xl font-bold tracking-[-.045em] leading-none md:text-6xl";
const link =
  "underline decoration-border-strong underline-offset-4 hover:decoration-brand";

function Shell({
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
      <Footer />
    </div>
  );
}

function Hero({ page }: { page: Hub | PublicDataset }) {
  const detail = "chapters" in page;
  return (
    <header className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-72 -right-48 h-[900px] w-[1100px]"
        style={{
          background:
            "radial-gradient(closest-side, rgb(242 115 19 / .2), transparent)",
        }}
      />
      <div className={rail + " relative py-10 md:py-9"}>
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
            (detail
              ? "max-w-[21ch] text-[clamp(2.4rem,5.6vw,5.25rem)]"
              : "text-[clamp(3.5rem,10vw,10rem)]")
          }
        >
          {page.title}
        </h1>
        <p className="mt-6 max-w-[92ch] leading-relaxed text-soft-foreground md:text-lg">
          {detail ? page.intro : page.seoDescription}
        </p>
        {detail && <LlmExportBar data={page} />}
        {detail && (
          <div className="mt-5 flex flex-wrap items-center gap-5 text-sm">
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

function ExportLinks({ data }: { data: PublicDataset }) {
  return (
    <>
      {extensions.map((ext) => (
        <a
          key={ext}
          className={link + " font-mono text-sm"}
          href={downloadUrl(data, ext)}
        >
          {ext === "md" ? "Markdown (.md)" : ext.toUpperCase()}
        </a>
      ))}
    </>
  );
}
function LlmExportBar({ data }: { data: PublicDataset }) {
  const fr = data.locale === "fr";
  return (
    <div className="mt-6 flex flex-wrap items-center gap-5">
      <CopyButton
        primary
        fr={fr}
        value={datasetToMarkdown(data)}
        label={fr ? "Copier pour un LLM (Markdown)" : "Copy for LLM (Markdown)"}
        success={
          fr
            ? `Copié (${data.statsCount} tarifs)`
            : `Copied (${data.statsCount} prices)`
        }
      />
      <ExportLinks data={data} />
    </div>
  );
}
function DeveloperAccess({
  data,
  detail = false,
}: {
  data: PublicDataset;
  detail?: boolean;
}) {
  const fr = data.locale === "fr";
  const command = "curl -fsSL " + absoluteUrl(downloadUrl(data, "md"));
  return (
    <div className="min-w-0">
      <h3 className={mono + " mb-4"}>
        <BrandSquare />
        {detail
          ? "Exports LLM"
          : fr
            ? "Accès développeurs & LLMs"
            : "Developer & LLM access"}
      </h3>
      {detail &&
        extensions.map((ext) => {
          const url = absoluteUrl(downloadUrl(data, ext));
          return (
            <div className="dh-row" key={ext}>
              <a className="break-all text-xs font-mono" href={url}>
                {url}
              </a>
              <CopyButton fr={fr} value={url} label={ext.toUpperCase()} />
            </div>
          );
        })}
      <div className="dh-row bg-card border border-border p-3">
        <code className="break-all">{command}</code>
        <CopyButton fr={fr} value={command} label={fr ? "Copier" : "Copy"} />
      </div>
      <a className={link} href="/llms.txt">
        /llms.txt ↗
      </a>
    </div>
  );
}

function Preview({ data }: { data: PublicDataset }) {
  const stats = highlights(data);
  const fr = data.locale === "fr";
  const max = Math.max(...stats.map((s) => s.valueInput ?? 0));
  return (
    <table
      aria-label={fr ? "Chiffres clés" : "Key figures"}
      className="font-mono"
    >
      <tbody>
        {stats.map((s) => (
          <tr key={s.id}>
            <th scope="row" style={{ paddingBlock: ".65rem" }}>
              {s.model}
            </th>
            <td className="w-1/3">
              <svg aria-hidden viewBox="0 0 100 10" className="w-full">
                <rect
                  width={max ? (100 * (s.valueInput ?? 0)) / max : 0}
                  height="10"
                  fill={providerStyle(s.provider).paper}
                />
              </svg>
            </td>
            <td style={{ textAlign: "right" }}>
              {money(s.valueInput, fr)}
              {s.kind === "api" ? " / 1M" : fr ? " / mois" : " / mo"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function DataHub({ locale }: { locale: string }) {
  const { hub, datasets } = dataFor(locale);
  const fr = hub.locale === "fr";
  const live = datasets.map(toPublicDataset);
  const upcoming = hub.pages.filter(
    (p) =>
      !live.some(
        (d) => d.slug.endsWith("/" + p.id) || d.alternate.endsWith("/" + p.id),
      ),
  );
  const latest = live
    .map((d) => d.version)
    .sort()
    .at(-1)!;
  const counters = [
    [
      live.reduce((n, d) => n + d.statsCount, 0),
      fr ? "Tarifs vérifiés" : "Verified prices",
    ],
    [
      new Set(live.flatMap((d) => d.methodology.sources)).size,
      fr ? "Sources primaires" : "Primary sources",
    ],
    [
      new Date(latest).toLocaleDateString(hub.locale, {
        dateStyle: "medium",
        timeZone: "UTC",
      }),
      fr ? "Dernière vérification" : "Last checked",
    ],
  ];
  return (
    <Shell page={hub}>
      <Hero page={hub} />
      <dl className={rail + " grid gap-4 sm:grid-cols-3 pb-12"}>
        {counters.map(([v, label]) => (
          <div key={label} className="border-t border-border pt-4">
            <dt className={mono}>{label}</dt>
            <dd className="mt-2 text-3xl md:text-4xl tracking-tight">{v}</dd>
          </div>
        ))}
      </dl>
      <section data-surface="paper" className="bg-background text-foreground">
        <div className={rail + " grid md:grid-cols-2 gap-5 py-14"}>
          {live.map((d) => {
            const entry = hub.pages.find((p) => p.url === d.slug);
            return (
              <article
                key={d.slug}
                className="md:col-span-2 grid md:grid-cols-2 items-center border border-border bg-card p-5 md:p-9 gap-8"
              >
                <div>
                  <p className={mono}>
                    <BrandSquare />
                    {fr ? "En ligne" : "Live"} · {d.version}
                  </p>
                  <h2 className={heading + " my-5"}>
                    <a href={d.slug}>{entry?.title ?? d.title} ↗</a>
                  </h2>
                  <p>{entry?.description ?? d.seoDescription}</p>
                  <div className="mt-6 flex gap-4 items-center flex-wrap">
                    <a className="dh-primary" href={d.slug}>
                      {fr ? "Explorer" : "Explore"} ↗
                    </a>
                    <ExportLinks data={d} />
                  </div>
                </div>
                <figure>
                  <figcaption className={mono + " mb-3"}>
                    {fr
                      ? "Entrée API ou abonnement mensuel"
                      : "API input or monthly plan"}
                  </figcaption>
                  <Preview data={d} />
                </figure>
              </article>
            );
          })}
          <h2 className={mono + " md:col-span-2 mt-8"}>
            <BrandSquare />
            {fr ? "Prochaines publications" : "Coming soon"}
          </h2>
          {upcoming.slice(0, 2).map((p) => (
            <article key={p.id} className="border border-border p-6">
              <h3 className="text-2xl tracking-tight font-medium">{p.title}</h3>
              <p className="my-3">{p.description}</p>
              <p className="font-mono text-xs uppercase text-muted-foreground">
                {p.id === "coding-agents"
                  ? fr
                    ? "Prix · licences · intégrations"
                    : "Pricing · licenses · integrations"
                  : fr
                    ? "Scores de raisonnement · tests de code"
                    : "Reasoning scores · coding tests"}
              </p>
            </article>
          ))}
          <div className="md:col-span-2">
            {upcoming.slice(2).map((p) => (
              <div
                key={p.id}
                className="grid gap-2 md:grid-cols-2 border-t border-border py-4"
              >
                <h3>{p.title}</h3>
                <p className="text-muted-foreground">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className={rail + " py-16"}>
        <DeveloperAccess data={live[0]} />
      </div>
    </Shell>
  );
}
export function DataPage({ locale, slug }: { locale: string; slug: string }) {
  const source = dataFor(locale).datasets.find((d) => d.slug === slug)!;
  const data = toPublicDataset(source);
  const fr = data.locale === "fr";
  const { methodology: m } = data;
  return (
    <Shell page={data}>
      <Hero page={data} />
      <Explorer data={data} />
      <section className={rail + " grid gap-14 py-9 lg:grid-cols-2"}>
        <div>
          <h2 className={heading}>{m.title}</h2>
          <ul className="my-6 space-y-3 text-soft-foreground">
            {m.points.map((p) => (
              <li className="flex items-baseline" key={p}>
                <BrandSquare />
                {p}
              </li>
            ))}
          </ul>
          <DeveloperAccess detail data={data} />
        </div>
        <div className="min-w-0">
          <h3 className={mono}>Sources</h3>
          <ul className="my-7">
            {m.sources.map((url) => (
              <li key={url}>
                <a
                  className="flex items-center justify-between gap-2 border-b border-border py-2 font-mono text-xs [overflow-wrap:anywhere] hover:text-brand"
                  href={url}
                >
                  {url.replace("https://", "")}
                  <ArrowUpRight className="shrink-0" size={16} />
                </a>
              </li>
            ))}
          </ul>
          <h3 className={mono}>
            {fr ? "Journal des modifications" : "Changelog"}
          </h3>
          {m.changelog.map(({ date, change }) => (
            <p className="mt-4" key={date + change}>
              <time className="mr-4 font-mono text-sm text-muted-foreground">
                {date}
              </time>
              {change}
            </p>
          ))}
        </div>
      </section>
      <div className="border-t border-border">
        <div className={rail + " grid gap-8 py-9 lg:grid-cols-[1fr_2fr]"}>
          <h2 className={heading}>FAQ</h2>
          <div>
            {data.faq.map(({ q, a }) => (
              <details
                key={q}
                className="group border-t border-border last:border-b"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-3 text-lg font-medium tracking-tight">
                  {q}
                  <Plus className="shrink-0 group-open:rotate-45" />
                </summary>
                <p className="max-w-[65ch] pb-7 text-lg leading-relaxed text-muted-foreground">
                  {a}
                </p>
              </details>
            ))}
          </div>
          <h2 className={mono}>
            <BrandSquare />
            {fr ? "À lire aussi" : "Further reading"}
          </h2>
          <div className="flex flex-wrap gap-x-6 gap-y-4">
            {source.internalLinks.fromThisPage.map(({ url, anchor }) => (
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
