import { logAndLinear } from "@/lib/data-axis";
import { price } from "@/lib/data-format";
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
  const signOf = ({ id }: LaneMark) => r.sign(/^[a-z]+-\d+/.exec(id)![0]);
  const signs = [...new Set(lanes.flatMap((lane) => lane.marks.map(signOf)))];
  return signs.map((sign) => {
    const own = lanes
      .map((lane) => ({
        ...lane,
        marks: lane.marks.filter((mark) => signOf(mark) === sign),
      }))
      .filter((lane) => lane.marks.length);
    const currency =
      signs.length < 2
        ? ""
        : sign === "€"
          ? t(", en euros", ", in euros")
          : t(", en dollars", ", in dollars");
    return (
      <Lanes
        key={sign}
        fr={r.fr}
        label={label + currency}
        axis={t("Par mois", "Per month") + currency}
        lanes={own}
        scales={logAndLinear(
          own.flatMap((lane) => lane.marks.map((mark) => mark.x)),
          (v) => price(v, r.fr, { min: 0, max: 2, sign }),
          8,
        )}
      />
    );
  });
}
