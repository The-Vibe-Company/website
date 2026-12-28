import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { DataPage } from "@/components/data/DataPages";
import { dataFor, dataMetadata } from "@/lib/data-hub";

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return [{ slug: dataFor(params.locale).pricing.slug.split("/").pop() }];
}
async function resolve(params: Props["params"]) {
  const { locale, slug } = await params;
  const { pricing } = dataFor(locale);
  if (pricing.alternate.endsWith("/" + slug)) permanentRedirect(pricing.slug);
  if (pricing.slug !== `/${locale}/data/${slug}`) notFound();
  return pricing;
}

export async function generateMetadata({ params }: Props) {
  return dataMetadata(await resolve(params));
}

export default async function Page({ params }: Props) {
  const data = await resolve(params);
  setRequestLocale(data.locale);
  return <DataPage data={data} />;
}
