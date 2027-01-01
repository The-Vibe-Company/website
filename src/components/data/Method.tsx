import { archiveFields, archiveKey, type Archive } from "@/lib/data-archive";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { downloadUrl, extensions, pageCitation } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { absoluteUrl } from "@/lib/site";
import { Cite } from "./Cite";
import { CopyButton } from "./CopyButton";
import { Links } from "./live";
import { Day, Head } from "./parts";

const ARTICLES: Record<string, ReactNode> = {
  "/fr/data/cout-projet-ia": (
    <>
      Le guide du{" "}
      <Link className="dh-link" href="/resources/articles/cout-projet-ia">
        coût d’un projet IA
      </Link>{" "}
      détaille les budgets par étape.
    </>
  ),
  "/en/data/ai-project-cost": (
    <>
      The{" "}
      <Link className="dh-link" href="/resources/articles/ai-project-cost">
        AI project cost guide
      </Link>{" "}
      breaks down budgets by stage.
    </>
  ),
};

/** How the figures were read, set as the pages of a lab notebook. */
export function Method({ r }: { r: Reader }) {
  const { t, fr, data } = r;
  const { methodology: m } = data;
  const archives: Record<string, Archive[]> = {};
  for (const row of data.chapters.flatMap((c) => c.stats)) {
    if (!row.archive_url) continue;
    const proofs = (archives[row.url.replace(/\/$/, "")] ??= []);
    const proof = archiveFields(row, row.kind);
    const key = archiveKey(proof);
    if (!proofs.some((entry) => archiveKey(entry) === key)) proofs.push(proof);
  }
  const facts: [string, ReactNode][] = [
    [t("Chiffres vérifiés", "Verified figures"), data.statsCount],
    [t("Sources primaires", "Primary sources"), data.sourcesCount],
    [
      t("Dernière lecture", "Last reading"),
      <Day key="day" iso={r.lastRead} fr={fr} />,
    ],
    [t("Licence", "License"), "CC BY 4.0"],
  ];
  return (
    <>
      <Head
        id="method"
        kicker={t("Méthode et sources", "Method and sources")}
        title={m.title}
        lede={data.verifiedBadge}
      />
      <p className="dh-abstract">{data.intro}</p>
      <dl className="dh-facts">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="dh-note dh-frame">
        <h3>{t("Protocole", "Protocol")}</h3>
        <ol>
          {m.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ol>
        {ARTICLES[data.slug] && <p>{ARTICLES[data.slug]}</p>}
      </section>
      <section className="dh-note dh-frame" data-index>
        <h3>Sources</h3>
        <Links urls={m.sources} archives={archives} fr={fr} />
      </section>
      <section className="dh-note dh-frame" data-log>
        <h3>{t("Journal des modifications", "Changelog")}</h3>
        <ul>
          {m.changelog.map(({ date, change }) => (
            <li key={date + change}>
              <time dateTime={date}>{date}</time>
              {change}
            </li>
          ))}
        </ul>
      </section>
      <Exports r={r} />
      <section className="dh-note dh-frame">
        <h3>{t("Comment citer cette page", "How to cite this page")}</h3>
        <Cite fr={fr} line={pageCitation(data)} shown />
      </section>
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
      </div>
    </div>
  );
}
