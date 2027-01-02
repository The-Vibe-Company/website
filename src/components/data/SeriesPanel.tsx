import { initialView } from "@/lib/observation-store";
import { DATA_HUBS, absoluteUrl } from "@/lib/site";
import { Head } from "./parts";
import { SeriesExplorer } from "./SeriesExplorer";
import "./observations.css";

export function SeriesPanel({ locale, dataset }: { locale: string; dataset?: string }) {
  const language = locale === "fr" ? "fr" : "en";
  const { options, view } = initialView(language, dataset);
  const pages = Object.fromEntries(
    DATA_HUBS[language].pages
      .filter((p) => !dataset || dataset === p.id)
      .map((p) => [p.id, absoluteUrl(p.url)]),
  );
  const fr = language === "fr";
  return (
    <>
      <Head
        id="observations"
        kicker={fr ? "Séries vérifiées" : "Verified series"}
        title={fr ? "Comparer et citer" : "Compare and cite"}
        lede={
          fr
            ? "Sélectionnez une ligne pour retrouver la source et copier sa citation. Le lien conserve la version affichée."
            : "Select a row to see the source and copy its citation. The link keeps this edition available."
        }
      />
      <SeriesExplorer initial={view} options={options} pages={pages} locale={language} />
    </>
  );
}
