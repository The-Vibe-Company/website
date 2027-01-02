import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { GET } from "@/app/api/data-series/observations/route";
import { initialView } from "@/lib/observation-store";
import { fragment, observationUrl, type View } from "@/lib/observations";
import { SeriesExplorer } from "./SeriesExplorer";

const dataset = "benchmarks-modeles-ia";
const productionMeasures = [
  "aa_index", "hle_diamond", "terminal_bench", "frontier_code", "arc_agi_2", "arc_agi_3",
].map((measure) => "benchmarks." + measure);

for (const locale of ["fr", "en"] as const) {
  test(`${locale} benchmarks keep six selector choices and resolve hidden measure permalinks`, async () => {
    const { options, view } = initialView(locale, dataset);
    const page = locale === "fr" ? "/fr/data/benchmarks-modeles-ia" : "/en/data/ai-model-benchmarks";
    const render = (initial: View) =>
      renderToStaticMarkup(<SeriesExplorer initial={initial} options={options} pages={{ [dataset]: page }} locale={locale} />);
    const choices = (html: string) =>
      [...html.matchAll(/<option value="([^"]+)"/g)].map((match) => match[1]);

    expect(choices(render(view))).toEqual(productionMeasures);

    const query = { dataset, metric: "benchmarks.hle_diamond_scale_full_high", edition: view.edition, key: "bench-17" };
    expect(options.some((option) => option.dataset === dataset && option.metric === query.metric)).toBe(true);
    const response = GET(new Request("https://example.com" + observationUrl(locale, query)));
    expect(response.status).toBe(200);
    const linked: View = await response.json();
    expect(linked.rows.map((row) => row.key)).toEqual([query.key]);

    const html = render(linked);
    expect(choices(html)).toEqual([query.metric, ...productionMeasures]);
    expect(html).toContain(`<option value="${query.metric}" disabled="" selected="">${linked.label}</option>`);
    expect(html).toContain(`href="${page + fragment(query).replaceAll("&", "&amp;")}"`);
  });
}

for (const locale of ["fr", "en"] as const) {
  test(`${locale} coding keeps the measure selector hidden and resolves each new series`, async () => {
    const dataset = "coding-agents";
    const { options, view } = initialView(locale, dataset);
    const page = `/${locale}/data/coding-agents`;
    const render = (initial: View) =>
      renderToStaticMarkup(<SeriesExplorer initial={initial} options={options} pages={{ [dataset]: page }} locale={locale} />);

    expect(view.metric).toBe("coding.monthly_usd");
    expect(render(view)).not.toContain("<select");
    for (const [metric, key] of [
      ["coding.swebench_pct", "coding-27"],
      ["coding.subscription", "coding-04"],
      ["coding.subscription_usd", "coding-02"],
      ["coding.seat_usd", "coding-14"],
    ]) {
      const query = { dataset, metric, edition: view.edition, key };
      expect(options.some((option) => option.metric === metric)).toBe(true);
      const response = GET(new Request("https://example.com" + observationUrl(locale, query)));
      expect(response.status).toBe(200);
      const linked: View = await response.json();
      expect(linked.rows.map((row) => row.key)).toEqual([key]);
      const html = render(linked);
      expect(html).not.toContain("<select");
      expect(html).toContain(`href="${page + fragment(query).replaceAll("&", "&amp;")}"`);
    }
  });
}
