import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { TeamPage, teamMetadata } from "@/components/team/TeamPage";
import { permanentRedirect } from "@/i18n/navigation";
import { TEAM_PATHS } from "@/lib/site";

/**
 * The French team page. Each language owns its own URL segment (/fr/equipe,
 * /en/team); reached under the other language, it redirects to that one's.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return teamMetadata(locale);
}

export default async function EquipeRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "fr") {
    permanentRedirect({ href: TEAM_PATHS.en, locale: "en" });
  }

  setRequestLocale(locale);
  return <TeamPage locale={locale} />;
}
