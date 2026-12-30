import Link from "next/link";
import { ArrowDown, ArrowUpRight, Plus } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import { FinalCTA } from "@/components/home/FinalCTA";
import {
  dataFor,
  downloadUrl,
  extensions,
  incomingDataLinks,
  toPublicDataset,
} from "@/lib/data-hub";
import { explorerProps } from "@/lib/data-explorer";
import { reader, type Reader } from "@/lib/data-reader";
import { absoluteUrl } from "@/lib/site";
import { CopyButton } from "./CopyButton";
import { KPIS } from "./figures";
import { Explorer } from "./live";
import { Rail } from "./Rail";
import { Spectrum } from "./Spectrum";
import { spectrum } from "./spectra";
import { Band, Day, Head, Kpis, type Kpi, type Section } from "./parts";
import { Cue, License, Shell } from "./Shell";
import { STORIES } from "./stories";
import "./pages.css";

function Hero({ r, kpis }: { r: Reader; kpis: Kpi[] }) {
  const { data, fr, t } = r;
  const entry = dataFor(data.locale).hub.pages.find((p) => p.url === data.slug);
  const title = entry?.title ?? data.title;
  const { lines, scale } = spectrum(data);
  return (
    <header className="dh-hero dh-paper">
      <div
        aria-hidden
        className="dh-lamp"
        style={{ width: 1100, height: 900, right: -320, bottom: -420 }}
      />
      <Cue fr={fr} href="#studio" />
      <div className="dh-in">
        <p className="dh-kick">
          <BrandSquare />
          <a href={data.hub}>Data</a>
          {t(" · Vérifié le ", " · Verified ")}
          <Day iso={data.version} fr={fr} /> · {data.sourcesCount} sources
        </p>
        <h1 data-long={title.length > 24 || undefined}>{title}</h1>
        <div className="dh-hero-copy">
          <div>
            <p className="dh-hero-lede">
              {entry?.description ?? data.seoDescription}
            </p>
            <p className="dh-sign">{data.signature}</p>
          </div>
          <div className="dh-actions">
            <a href="#studio" className="dh-btn-main">
              {t("Explorer les graphes", "Explore charts")}
              <ArrowDown size={16} aria-hidden />
            </a>
            <CopyButton
              fr={fr}
              url={downloadUrl(data, "md")}
              label={t(
                "Copier pour un LLM (Markdown)",
                "Copy for an LLM (Markdown)",
              )}
            />
            <span className="dh-files">
              {extensions.map((ext) => (
                <a key={ext} className="dh-link" href={downloadUrl(data, ext)}>
                  {ext.toUpperCase()}
                </a>
              ))}
            </span>
          </div>
        </div>
        <Kpis
          items={kpis.map((kpi) => ({
            ...kpi,
            href: "#" + kpi.id,
            source: r.row(kpi.id).source.replaceAll(" ; ", ", "),
            date: r.row(kpi.id).checkedAt,
          }))}
        />
        <div className="dh-spectrum">
          <Spectrum
            label={t(
              "Spectre du jeu de données : une raie par chiffre, flèches pour parcourir",
              "Spectrum of the dataset: one line per figure, arrow keys to browse",
            )}
            lines={lines}
          />
          <p className="dh-spectrum-cap">
            <span>
              {t(
                "Une raie par chiffre vérifié, en orange les chiffres clés. ",
                "One line per verified figure, key figures in orange. ",
              )}
              {scale === "share"
                ? t(
                    "Hauteur : part du maximum de sa série.",
                    "Height: share of the largest in its series.",
                  )
                : t(
                    "Hauteur : ordre de grandeur du nombre.",
                    "Height: order of magnitude of the number.",
                  )}
            </span>
            <span>
              {data.statsCount} {t("raies", "lines")}
            </span>
          </p>
        </div>
      </div>
    </header>
  );
}

const ARTICLES: Record<string, React.ReactNode> = {
  "/fr/data/cout-projet-ia": (
    <>
      Le guide du{" "}
      <Link
        className="dh-link"
        href="/fr/resources/articles/cout-projet-ia"
      >
        coût d’un projet IA
      </Link>{" "}
      détaille les budgets par étape.
    </>
  ),
  "/en/data/ai-project-cost": (
    <>
      The{" "}
      <Link
        className="dh-link"
        href="/en/resources/articles/ai-project-cost"
      >
        AI project cost guide
      </Link>{" "}
      breaks down budgets by stage.
    </>
  ),
};

function Method({ r }: { r: Reader }) {
  const { t, data } = r;
  const { methodology: m } = data;
  return (
    <>
      <Head
        id="method"
        kicker={t("Méthode et sources", "Method and sources")}
        title={m.title}
      />
      <div className="dh-method">
        <div>
          <ul className="dh-points">
            {m.points.map((point) => (
              <li key={point}>
                <BrandSquare />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          {ARTICLES[data.slug] && (
            <p className="dh-article">{ARTICLES[data.slug]}</p>
          )}
          <h3 className="dh-kick">
            {t("Journal des modifications", "Changelog")}
          </h3>
          <ul className="dh-changes">
            {m.changelog.map(({ date, change }) => (
              <li key={date + change}>
                <time dateTime={date}>{date}</time>
                {change}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="dh-kick">Sources</h3>
          <ul className="dh-sources">
            {m.sources.map((url) => (
              <li key={url}>
                <a href={url}>
                  {url.replace("https://", "")}
                  <ArrowUpRight size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Exports r={r} />
    </>
  );
}

function Exports({ r }: { r: Reader }) {
  const { t, fr, data } = r;
  const command = "curl -fsSL " + absoluteUrl(downloadUrl(data, "md"));
  const about = {
    json: t("Toutes les lignes et leurs champs", "Every row and field"),
    csv: t("Pour un tableur", "For a spreadsheet"),
    md: t("Pour un LLM ou une note", "For an LLM or a note"),
  };
  return (
    <div className="dh-exports dh-frame">
      <div>
        <h3>{t("Repartez avec les données", "Take the data with you")}</h3>
        <ul>
          {extensions.map((ext) => {
            // Absolute, so that the page can be handed to an LLM as it is.
            const url = absoluteUrl(downloadUrl(data, ext));
            return (
              <li key={ext}>
                <a href={url}>
                  <span>{ext.toUpperCase()}</span>
                  <small>{about[ext]}</small>
                </a>
                <CopyButton
                  small
                  fr={fr}
                  value={url}
                  label={t("Copier le lien", "Copy link")}
                  name={t("Copier le lien ", "Copy link ") + ext.toUpperCase()}
                />
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h3 className="dh-kick">
          {t("Accès développeurs et LLM", "Developer and LLM access")}
        </h3>
        <div className="dh-code">
          <code>{command}</code>
          <CopyButton
            small
            fr={fr}
            value={command}
            label={t("Copier", "Copy")}
          />
        </div>
        <a className="dh-link" href="/llms.txt">
          /llms.txt
        </a>
        <License fr={fr} />
      </div>
    </div>
  );
}

function Faq({ r }: { r: Reader }) {
  return (
    <div className="dh-faq">
      <h2 id="faq-title">FAQ</h2>
      <div>
        {r.data.faq.map(({ q, a }) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={20} aria-hidden />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Related({ r, slug }: { r: Reader; slug: string }) {
  const { t, data } = r;
  const { hub, datasets } = dataFor(data.locale);
  const source = datasets.find((d) => d.slug === slug)!;
  const links = [
    ...new Map(
      [
        ...source.internalLinks.fromThisPage,
        ...incomingDataLinks(data.locale, slug),
      ].map((link) => [link.url, link]),
    ).values(),
  ];
  const at = datasets.indexOf(source);
  // Start from the next dataset, so following the first link tours them all.
  const others = datasets.map((_, i) => datasets[(at + 1 + i) % datasets.length]).slice(0, -1);
  return (
    <>
      <Head
        id="related"
        kicker={t("À lire aussi", "Further reading")}
        title={t("Les autres spectres", "The other spectra")}
        lede={
          <>
            {links.map(({ url, anchor }, i) => (
              <span key={url}>
                {i > 0 && ", "}
                <a className="dh-link" href={url}>
                  {anchor}
                </a>
              </span>
            ))}
          </>
        }
      />
      <ul className="dh-others">
        {others.map((d) => {
          const page = hub.pages.find((p) => p.url === d.slug)!;
          return (
            <li key={d.slug}>
              <a href={d.slug}>
                <span>{page.title}</span>
                <i aria-hidden>
                  {spectrum(toPublicDataset(d)).lines.map((line) => (
                    <s
                      key={line.id}
                      data-top={line.top || undefined}
                      style={{ "--h": line.h } as React.CSSProperties}
                    />
                  ))}
                </i>
                <small>
                  {d.statsCount} {t("chiffres sourcés", "sourced figures")}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function DataPage({ locale, slug }: { locale: string; slug: string }) {
  const { hub, datasets } = dataFor(locale);
  const data = toPublicDataset(datasets.find((d) => d.slug === slug)!);
  const r = reader(data);
  const { t } = r;
  const key = hub.pages.find((p) => p.url === slug)!.id;
  const sections = STORIES[key](r).map((s) => ({ ...s, id: r.anchor(s.id) }));
  const names = Object.fromEntries(sections.map((s) => [s.id, s.nav]));
  const bands: Section[] = [
    ...sections,
    {
      id: "explorer",
      nav: t("Tous les chiffres", "All the figures"),
      surface: "paper",
      body: (
        <>
          <Head
            id="explorer"
            kicker={t("Explorateur de données", "Data explorer")}
            title={t("Tous les chiffres, un par un", "Every figure, one by one")}
            lede={t(
              "Cherchez, filtrez, triez sur plusieurs colonnes, comparez deux ou trois lignes. Chaque chiffre renvoie à sa source.",
              "Search, filter, sort on several columns, compare two or three rows. Every figure links to its source.",
            )}
          />
          <Explorer {...explorerProps(data, names)} />
        </>
      ),
    },
    {
      id: "method",
      nav: t("Méthode et exports", "Method and exports"),
      body: <Method r={r} />,
    },
    {
      id: "faq",
      nav: "FAQ",
      surface: "paper",
      body: <Faq r={r} />,
    },
    {
      id: "related",
      nav: t("À lire aussi", "Further reading"),
      body: <Related r={r} slug={slug} />,
    },
  ];
  return (
    <Shell page={data}>
      <Hero r={r} kpis={KPIS[key](r)} />
      <div className="dh-body">
        <Rail
          label={t("Chapitres de la page", "Chapters of the page")}
          items={bands.map(({ id, nav }) => ({ id, nav }))}
        />
        {bands.map((section) => (
          <Band key={section.id} section={section} />
        ))}
      </div>
      <FinalCTA action={data.cta} />
    </Shell>
  );
}
