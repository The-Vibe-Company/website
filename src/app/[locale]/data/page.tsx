import { setRequestLocale } from "next-intl/server";
import { DataHub } from "@/components/data/DataPages";
import { publicDataFor, dataMetadata } from "@/lib/data-hub";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return dataMetadata(publicDataFor((await params).locale).hub);
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DataHub locale={locale} />;
}
