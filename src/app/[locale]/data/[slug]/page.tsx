import { notFound, permanentRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { DataPage } from "@/components/data/DataPages";
import { publicDataFor, dataMetadata } from "@/lib/data-hub";

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  return publicDataFor(params.locale).datasets.map((page) => ({
    slug: page.slug.split("/").pop(),
  }));
}
async function resolve(params: Props["params"]) {
  const { locale, slug } = await params;
  const { datasets } = publicDataFor(locale);
  const local = datasets.find((page) => page.slug === `/${locale}/data/${slug}`);
  if (local) return local;
  const other = datasets.find((page) => page.alternate.endsWith("/" + slug));
  if (other) permanentRedirect(other.slug);
  notFound();
}

export async function generateMetadata({ params }: Props) {
  return dataMetadata(await resolve(params));
}

export default async function Page({ params }: Props) {
  const data = await resolve(params);
  setRequestLocale(data.locale);
  return <DataPage locale={data.locale} slug={data.slug} />;
}
