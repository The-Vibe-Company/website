import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import { TopNav } from "@/components/TopNav";
import { Footer } from "@/components/Footer";
import { FinalCTA } from "@/components/home/FinalCTA";
import { JsonLd } from "@/components/JsonLd";
import {
  DATA_LICENSE,
  extensions,
  datasetToMarkdown,
  toPublicDataset,
  type PublicDataset,
  dataSchemas,
  downloadUrl,
  incomingDataLinks,
  type Hub,
  dataFor,
  publicDataFor,
} from "@/lib/data-hub";
import { absoluteUrl } from "@/lib/site";
import {
  isPareto,
  money,
  providerStyle,
  previewStats,
  metric,
  barFraction,
  topicFractions,
} from "@/lib/data-viz";
import { CopyButton } from "./Controls";
import "./data.css";
import { ParetoPlot } from "./Pareto";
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

function Hero({
  page,
  children,
}: {
  page: Hub | PublicDataset;
  children?: React.ReactNode;
}) {
  const detail = "chapters" in page;
  const fr = page.locale === "fr";
  const { hub, datasets } = publicDataFor(page.locale);
  const entry = hub.pages.find((p) => p.url === page.slug);
  const fractions = topicFractions(datasets);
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
      <div
        className={
          rail +
          " relative grid items-center gap-8 py-10 lg:grid-cols-[1.25fr_1fr] lg:gap-12 lg:py-14"
        }
      >
        <div className="min-w-0">
          <div className="font-mono text-[clamp(9px,2.55vw,12px)] whitespace-nowrap uppercase text-soft-foreground">
            <BrandSquare />
            {detail ? (
              <>
                <a className="hover:text-foreground" href={page.hub}>
                  Data
                </a>
                {fr ? " · Vérifié le " : " · Verified "}
                {new Date(page.version).toLocaleDateString(page.locale, {
                  dateStyle: "medium",
                  timeZone: "UTC",
                })}
                {" · "}
                {page.sourcesCount} sources
              </>
            ) : (
              "The Vibe Company / Data"
            )}
          </div>
          <h1 className="mt-5 text-balance font-bold leading-[.98] tracking-[-.055em] text-[clamp(2.5rem,5.3vw,5rem)]">
            {entry?.title ?? page.title}
          </h1>
          <p className="mt-5 text-soft-foreground md:text-lg">
            {entry?.description ?? page.seoDescription}
          </p>
          {detail && (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                {page.signature}
              </p>
              <LlmExportBar data={page} />
            </>
          )}
          {children}
        </div>
        {detail ? (
          <a
            href="#studio"
            className="block min-w-0 border border-border-strong bg-card p-5 md:p-7 hover:border-brand"
          >
            <Preview data={page} ink />
          </a>
        ) : (
          <div className="border border-border-strong bg-card p-5 md:p-7">
            <p className={mono}>{fr ? "Données par thème" : "Data by topic"}</p>
            {datasets.map((d, i) => (
              <a key={d.slug} href={d.slug} className="block pt-3 text-sm">
                <div className="flex flex-col items-baseline justify-between gap-x-2 gap-y-1 mb-2 sm:flex-row">
                  <span>
                    {hub.pages.find((p) => p.url === d.slug)?.title} ↗
                  </span>
                  <span className="whitespace-nowrap text-xs text-soft-foreground">
                    <span className="font-mono text-sm text-foreground">
                      {d.statsCount}
                    </span>{" "}
                    {fr ? "chiffres sourcés" : "sourced figures"}
                  </span>
                </div>
                <Meter fraction={fractions[i]} />
              </a>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

function Meter({
  fraction,
  color = "var(--brand)",
}: {
  fraction: number;
  color?: string;
}) {
  return (
    <svg aria-hidden width="100%" height="6" className="bg-border">
      <rect width={100 * fraction + "%"} height="6" fill={color} />
    </svg>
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
          {ext.toUpperCase()}
        </a>
      ))}
    </>
  );
}
function LlmExportBar({ data }: { data: PublicDataset }) {
  const fr = data.locale === "fr";
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 [&_.dh-button]:py-[.8rem]">
      <a href="#studio" className="dh-primary">
        {fr ? "Explorer les graphes" : "Explore charts"} ↓
      </a>
      <CopyButton
        fr={fr}
        value={datasetToMarkdown(data)}
        label={
          fr ? "Copier pour un LLM (Markdown)" : "Copy for an LLM (Markdown)"
        }
        success={
          fr
            ? `Copié (${data.statsCount} données)`
            : `Copied (${data.statsCount} data points)`
        }
      />
      <div className="flex flex-nowrap shrink-0 gap-3">
        <ExportLinks data={data} />
      </div>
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

function Preview({
  data,
  ink = false,
}: {
  data: PublicDataset;
  ink?: boolean;
}) {
  const all = data.chapters.flatMap((c) => c.stats);
  const fr = data.locale === "fr";
  if (all.every(isPareto)) {
    // Only pass coordinates and labels across the client boundary for previews.
    const points = all.map(
      ({ id, model, blendedPrice, intelligenceIndex, paretoFrontierWeak }) => ({
        id,
        model,
        blendedPrice,
        intelligenceIndex,
        paretoFrontierWeak,
      }),
    );
    return <ParetoPlot stats={points} fr={fr} />;
  }
  const stats = previewStats(all);
  if (!stats.length) return null;
  const api = stats[0].kind === "api";
  return (
    <>
      <div className={mono + " flex justify-between gap-2"}>
        {api
          ? fr
            ? "Sortie API · $ / 1M tokens"
            : "API output · $ / 1M tokens"
          : metric(stats[0])}
        {ink && <span>↓</span>}
      </div>
      {stats.map((s) => (
        <div key={s.id} className="mt-4">
          <div className="mb-1.5 flex justify-between gap-2 text-xs sm:text-sm">
            <span className="text-xs truncate sm:text-sm" title={s.model}>
              {s.model}
            </span>
            <span className="font-mono whitespace-nowrap">
              {api
                ? money(s.valueOutput, fr)
                : s.valueInput?.toLocaleString(data.locale)}
            </span>
          </div>
          <Meter
            fraction={barFraction(s, stats)}
            color={
              s.provider === "Terminal-Bench"
                ? "var(--brand)"
                : providerStyle(s.provider)[ink ? "ink" : "paper"]
            }
          />
        </div>
      ))}
    </>
  );
}
export function DataHub({ locale }: { locale: string }) {
  const { hub, datasets: live } = publicDataFor(locale);
  const fr = hub.locale === "fr";
  const topics = [
    { id: "models", label: fr ? "Modèles & agents IA" : "AI models & agents" },
    {
      id: "enterprise",
      label: fr ? "IA en entreprise & B2B" : "Enterprise & B2B AI",
    },
  ];
  const latest = live
    .map((d) => d.version)
    .sort()
    .at(-1)!;
  const counters = [
    [
      live.reduce((n, d) => n + d.statsCount, 0),
      fr ? "Données vérifiées" : "Verified data points",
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
      <Hero page={hub}>
        <dl className="grid gap-4 sm:grid-cols-3 mt-7">
          {counters.map(([v, label]) => (
            <div key={label} className="border-t border-border pt-4">
              <dt className="font-mono uppercase text-xs text-muted-foreground">
                {label}
              </dt>
              <dd className="mt-2 text-2xl tracking-tight">{v}</dd>
            </div>
          ))}
        </dl>
      </Hero>
      {topics.map((topic) => {
        const entries = hub.pages.filter((p) => p.topic === topic.id);
        return (
          <section
            key={topic.id}
            data-surface="paper"
            className="bg-background text-foreground"
          >
            <div className={rail + " grid gap-5 py-10"}>
              <h2 className={heading}>
                {topic.label} <span className={mono}>[{entries.length}]</span>
              </h2>
              {entries.map((entry) => {
                const d = live.find((d) => d.slug === entry.url)!;
                return (
                  <article
                    key={d.slug}
                    className="grid min-w-0 md:grid-cols-2 items-center border border-border bg-card p-5 md:p-9 gap-8"
                  >
                    <div>
                      <p className={mono}>
                        <BrandSquare />
                        {fr ? "En ligne" : "Live"} · {d.version}
                      </p>
                      <h3 className="my-5 text-3xl font-semibold tracking-tight md:text-4xl">
                        <a href={d.slug}>{entry.title} ↗</a>
                      </h3>
                      <p>{entry.description}</p>
                      <div className="mt-6 flex gap-4 items-center flex-wrap">
                        <a className="dh-primary" href={d.slug}>
                          {fr ? "Explorer" : "Explore"} ↗
                        </a>
                        <ExportLinks data={d} />
                      </div>
                    </div>
                    <figure className="min-w-0">
                      <Preview data={d} />
                    </figure>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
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
          {(slug === "/fr/data/cout-projet-ia" || slug === "/en/data/ai-project-cost") && (
            <p className="mb-6">
              {fr ? (
                <>Le guide du <Link className={link} href="/fr/resources/articles/cout-projet-ia">coût d’un projet IA</Link> détaille les budgets par étape.</>
              ) : (
                <>The <Link className={link} href="/en/resources/articles/ai-project-cost">AI project cost guide</Link> breaks down budgets by stage.</>
              )}
            </p>
          )}
          <DeveloperAccess detail data={data} />
          <p className="mt-4 text-sm text-soft-foreground">
            {fr ? "Données sous licence " : "Data licensed under "}
            <a className={link} href={DATA_LICENSE}>CC BY 4.0</a>
            {fr
              ? " : réutilisation libre et gratuite avec citation de la source (The Vibe Company)"
              : ": free reuse with attribution to the source (The Vibe Company)"}
          </p>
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
            {Array.from(
              new Map(
                [
                  ...source.internalLinks.fromThisPage,
                  ...incomingDataLinks(locale, slug),
                ].map((link) => [link.url, link]),
              ).values(),
            ).map(({ url, anchor }) => (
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
