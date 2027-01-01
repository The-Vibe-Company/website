/**
 * What the social cards of the Data Hub say, and what each image was last drawn with.
 *
 * `bun run data-og:generate` draws `cards`, then notes their texts and the hash of each image
 * in src/generated/data-og.json. `bun run data:freshness-check` holds that record against the
 * data (`staleCards`): an image with an old count or an old row is found without the network.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { cardStat, DATASETS, hubFigure } from "../src/lib/data-hub";
import { DATA_HUBS, SITE_NAME } from "../src/lib/site";

export type CardProps = {
  locale: string;
  title: string;
  figure: string;
  label: string;
  source: string;
  /** Size at which a long figure still stands on one line. */
  size?: number;
};

/** Both languages of a card, by image. */
export function cards(id: string): [image: string, props: CardProps][] {
  if (id === "hub")
    return Object.values(DATA_HUBS).map(({ slug, locale, title, seoDescription }) => [
      `public/og${slug}.jpg`,
      {
        locale, title, figure: hubFigure(locale), label: seoDescription, source: SITE_NAME,
        size: locale === "fr" ? 95 : 88,
      },
    ]);
  return Object.entries(DATASETS[id]).map(([locale, data]) => {
    const { title } = DATA_HUBS[locale as keyof typeof DATA_HUBS].pages.find((page) => page.id === id)!;
    const { figure, label, source } = cardStat(data);
    return [`public/og${data.slug}.jpg`, { locale, title, figure, label, source }];
  });
}

const RECORD = "src/generated/data-og.json";
const TEXTS = ["title", "figure", "label", "source"] as const;
type Drawn = Record<(typeof TEXTS)[number] | "sha256", string>;

const at = (file: string) => new URL(`../${file}`, import.meta.url);
const sha256 = (image: string) => createHash("sha256").update(readFileSync(at(image))).digest("hex");

export const recorded = (): Record<string, Drawn> => JSON.parse(readFileSync(at(RECORD), "utf8"));

/** Notes what an image has just been drawn with. */
export function record(image: string, { title, figure, label, source }: CardProps) {
  const drawn = { ...recorded(), [image]: { title, figure, label, source, sha256: sha256(image) } };
  writeFileSync(at(RECORD), JSON.stringify(drawn, null, 2) + "\n");
}

/** The images drawn with something else than what the data says now, or changed since. */
export function staleCards(drawn = recorded()): string[] {
  return ["hub", ...Object.keys(DATASETS)].flatMap((id) =>
    cards(id).flatMap(([image, props]) => {
      const was = drawn[image];
      const wrong = was
        ? TEXTS.filter((text) => was[text] !== props[text]).map((text) => `says "${was[text]}", not "${props[text]}"`)
        : [`is not in ${RECORD}`];
      if (was && was.sha256 !== sha256(image)) wrong.push(`is not the image ${RECORD} was written for`);
      return wrong.map((what) => `${image} ${what}: redraw it with bun run data-og:generate ${id}`);
    }),
  );
}
