/**
 * Confirmed facts and links for the About page (/fr/a-propos, /en/about).
 *
 * Everything here is either already published elsewhere on the site or
 * validated by the founders. Nothing unconfirmed lives on this page: a fact we
 * cannot source is left off it entirely rather than guessed at.
 */

/** The moments numbered on the star curve, and their text's keys. */
export const ABOUT_STORY = [
  { key: "open", day: "2023-05-13" },
  { key: "trending", day: "2023-07-13" },
  { key: "yc", day: "2024-02-15" },
  { key: "support", day: "2025-04-15" },
  { key: "vibe", day: "2026-04-10" },
] as const;

/** What that story changes for a client. */
export const ABOUT_LESSON_KEYS = ["after", "useful", "own"] as const;

export interface AboutTeamMember {
  key: "stan" | "antoine";
  name: string;
  linkedin: string;
}

export const ABOUT_TEAM: AboutTeamMember[] = [
  {
    key: "stan",
    name: "Stan Girard",
    linkedin: "https://linkedin.com/in/stan-girard",
  },
  {
    key: "antoine",
    name: "Antoine Dewez",
    linkedin: "https://linkedin.com/in/antoine-dewez-gelpe-367774157",
  },
];

/**
 * The announcement that turned Quivr into The Vibe Company. Published in
 * English only, so it is linked under /en from both languages: the /fr URL
 * only redirects there.
 */
export const ABOUT_ORIGIN_ARTICLE_PATH =
  "/resources/articles/quivr-to-the-vibe-company";
export const ABOUT_ORIGIN_ARTICLE_LOCALE = "en";

/** Rows of the key facts, in reading order. */
export const ABOUT_FACT_KEYS = [
  "name",
  "type",
  "founded",
  "founders",
  "hq",
  "offer",
  "funding",
  "notToConfuse",
] as const;

/** Order of the FAQ entries. */
export const ABOUT_FAQ_KEYS = ["start", "timeline", "tenders", "data", "freelance"] as const;
