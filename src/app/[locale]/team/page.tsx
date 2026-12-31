import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { TeamPage, teamMetadata } from "@/components/team/TeamPage";
import { permanentRedirect } from "@/i18n/navigation";
import { TEAM_PATHS } from "@/lib/site";

/**
 * The English team page. Each language owns its own URL segment (/fr/equipe,
 * /en/team); reached under the other language, it redirects to that one's.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return teamMetadata(locale);
}

export default async function TeamRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "en") {
    permanentRedirect({ href: TEAM_PATHS.fr, locale: "fr" });
  }

  setRequestLocale(locale);
  return <TeamPage locale={locale} />;
}
