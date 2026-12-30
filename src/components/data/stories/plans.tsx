import { logAndLinear } from "@/lib/data-axis";
import { inWords } from "@/lib/data-format";
import type { Reader } from "@/lib/data-reader";
import type { TipRow } from "../kit/core";
import type { Lane, LaneMark } from "../kit/Lanes";
import { Lanes } from "../live";

/** Lines of a plan's tooltip. One of several plans sold in a single row gives its name. */
export const planTip = ({ t }: Reader, price: string, name?: string): TipRow[] => [
  ...(name ? [[t("Formule", "Plan"), name] as TipRow] : []),
  [t("Par mois", "Per month"), price],
];

/**
 * Plans by monthly price, one lane per publisher. An axis holds one currency: a
 * page that has prices in euros and in dollars gets a chart for each. The id of
 * a mark opens with the id of its row.
 */
export function planCharts(r: Reader, label: string, lanes: Lane[]) {
  const { t } = r;
  const rowOf = ({ id }: LaneMark) => /^[a-z]+-\d+/.exec(id)![0];
  const currencyOf = (mark: LaneMark) => r.currency(rowOf(mark));
  const currencies = [...new Set(lanes.flatMap((lane) => lane.marks.map(currencyOf)))];
  return currencies.map((currency) => {
    const own = lanes
      .map((lane) => ({
        ...lane,
        marks: lane.marks.filter((mark) => currencyOf(mark) === currency),
      }))
      .filter((lane) => lane.marks.length);
    const marks = own.flatMap((lane) => lane.marks);
    const named = currencies.length < 2 ? "" : ", " + inWords(currency, r.fr);
    return (
      <Lanes
        key={currency}
        fr={r.fr}
        label={label + named}
        axis={t("Par mois", "Per month") + named}
        lanes={own}
        scales={logAndLinear(
          marks.map((mark) => mark.x),
          (v) => r.paid(marks.map(rowOf), v),
          8,
        )}
      />
    );
  });
}
