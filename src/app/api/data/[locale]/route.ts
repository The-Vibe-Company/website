import { dataFor, dataResponse } from "@/lib/data-hub";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ locale: "fr" }, { locale: "en" }];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  if (locale !== "fr" && locale !== "en")
    return new Response(null, { status: 404 });
  const { pricing, datasets } = dataFor(locale);
  return dataResponse(pricing, "json", datasets);
}
