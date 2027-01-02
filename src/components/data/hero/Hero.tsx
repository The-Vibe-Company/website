import type { CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import { dataFor, downloadUrl, extensions, freshness } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { titleWidth } from "@/lib/em-width";
import { CopyButton } from "../CopyButton";
import { KPIS } from "../figures";
import { Day, Kpis, Parts, room, Whole } from "../parts";
import { Cue } from "../Shell";
import { Spectrum } from "../Spectrum";
import { spectrum } from "../spectra";
import { FLAGSHIPS, type Flagship } from "./flagships";

const vars = (values: Record<string, number>) => values as CSSProperties;
const names = (source: string) => source.replaceAll(" ; ", ", ");
/** `letter-spacing` of the title, in em, as hero.css sets it. */
const TRACKING = -0.065;

/** The drawing of the page, and the one reading that hangs from it. */
function Flag({ r, flag }: { r: Reader; flag: Flagship }) {
  const { lead, at, tags = [] } = flag;
  const { source, checkedAt } = r.row(lead.id);
  return (
    <figure
      className="dh-flag"
      data-bleed={flag.bleed || undefined}
      data-left={flag.left || undefined}
      style={vars({
        "--fx": at.x / 10,
        "--fy": at.y / 10,
        "--len": room(lead.value),
      })}
    >
      <div className="dh-flag-in">
        <div className="dh-flag-plot">
          <svg
            role="img"
            aria-label={flag.label}
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
          >
            {flag.art}
          </svg>
          <div aria-hidden className="dh-flag-tags">
            {tags.map((tag, i) => (
              <span
                key={i}
                data-align={tag.align}
                data-over={tag.over || undefined}
                data-step={tag.step || undefined}
                data-minor={tag.minor || undefined}
                data-tone={tag.tone}
                style={vars({ "--x": tag.x / 10, "--y": tag.y / 10 })}
              >
                {tag.text}
              </span>
            ))}
          </div>
          <i aria-hidden className="dh-flag-drop" />
        </div>
        <div className="dh-lead">
          <b>
            <Parts {...lead.value} />
          </b>
          <p>
            <Whole>{lead.label}</Whole>
          </p>
          <a href={"#" + lead.id}>
            {names(source)} <time dateTime={checkedAt}>{checkedAt}</time>
          </a>
        </div>
      </div>
      <figcaption>{flag.caption}</figcaption>
    </figure>
  );
}

/** First screen of a dataset: its name, its drawing, its key figures. */
export function Hero({ r, id }: { r: Reader; id: string }) {
  const { data, fr, t } = r;
  const entry = dataFor(data.locale).hub.pages.find((p) => p.url === data.slug);
  const title = entry?.title ?? data.title;
  const flag = FLAGSHIPS[id](r);
  const { lines, scale } = spectrum(data);
  const kpis = KPIS[id](r)
    .filter((kpi) => kpi.id !== flag.lead.id)
    .slice(0, 3);
  return (
    <header
      className="dh-hero dh-cover"
      // The drawing starts where the title ends, whatever the title says.
      style={vars({ "--w": +titleWidth(title, TRACKING).toFixed(3) })}
    >
      <Cue fr={fr} href="#studio" />
      <div className="dh-cover-top">
        <div className="dh-in">
          <p className="dh-kick">
            <BrandSquare />
            <a href={data.hub}>Data</a>
            {t(" · Vérifié le ", " · Verified ")}
            <Day iso={freshness(data)} fr={fr} />
          </p>
          <h1>{title}</h1>
          <p className="dh-hero-lede">
            {entry?.description ?? data.seoDescription}
          </p>
          <p className="dh-sign">{data.signature}</p>
          <div className="dh-actions">
            <a href="#studio" className="dh-btn-main">
              {t("Explorer les graphes", "Explore charts")}
              <ArrowDown size={16} aria-hidden />
            </a>
            <a href="#observations" className="dh-link">
              {t("Comparer et citer", "Compare and cite")}
            </a>
            <span className="dh-files">
              {extensions.map((ext) => (
                <a key={ext} className="dh-link" href={downloadUrl(data, ext)}>
                  {ext.toUpperCase()}
                </a>
              ))}
            </span>
            <CopyButton
              fr={fr}
              url={downloadUrl(data, "md")}
              label={t(
                "Copier pour un LLM (Markdown)",
                "Copy for an LLM (Markdown)",
              )}
            />
          </div>
        </div>
        <Flag r={r} flag={flag} />
      </div>
      <div className="dh-in dh-cover-foot">
        <Kpis
          items={[
            ...kpis.map((kpi) => ({
              ...kpi,
              href: "#" + kpi.id,
              source: names(r.row(kpi.id).source),
              date: r.row(kpi.id).checkedAt,
            })),
            {
              id: "sources",
              value: data.sourcesCount,
              label: (
                <>
                  {t(
                    "sources primaires, dernière lecture le ",
                    "primary sources, latest reading on ",
                  )}
                  <Day iso={r.lastRead} fr={fr} />
                </>
              ),
              href: "#method",
              source: t("Méthode et sources", "Method and sources"),
            },
          ]}
        />
        <div className="dh-spectrum">
          <Spectrum
            label={t(
              "Spectre du jeu de données : une raie par chiffre, flèches pour parcourir",
              "Spectrum of the dataset: one line per figure, arrow keys to browse",
            )}
            rows={new Set(r.sent.values())}
            lines={lines.map(({ h, top }) => ({ h, ...(top && { top }) }))}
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
