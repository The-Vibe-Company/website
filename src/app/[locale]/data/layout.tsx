import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import type translations from "../../../../messages/fr.json";

// Use short, neutral navigation labels throughout Data, including the mobile menu.
export default async function DataLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await getMessages()) as typeof translations;
  const fr = locale === "fr";
  const portfolio = fr ? "Projets" : "Portfolio";
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{
        accessibility: messages.accessibility,
        nav: {
          ...messages.nav,
          portfolio,
          getInTouch: "Contact",
          contactEmail: fr ? "Écrire un e-mail" : "Email",
        },
        footer: {
          ...messages.footer,
          portfolio,
          offerings: {
            ...messages.footer.offerings,
            healthcareAi: fr ? "IA santé" : "Healthcare AI",
          },
        },
      }}
    >
      {children}
    </NextIntlClientProvider>
  );
}
