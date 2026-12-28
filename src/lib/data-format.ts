import type { Locale } from "@/i18n/routing";

export function formatUnit(unit: string, locale: Locale) {
  return locale === "fr"
    ? unit
    : unit
        .replace("mois", "month")
        .replace("siège", "seat")
        .replace("utilisateur", "user")
        .replace(/\/ an$/, "/ year");
}

export function markdownRow(values: (string | number | null)[]) {
  return (
    "| " +
    values
      .map((v) =>
        String(v ?? "-")
          .replaceAll("|", "\\|")
          .replace(/\r?\n/g, " "),
      )
      .join(" | ") +
    " |"
  );
}
