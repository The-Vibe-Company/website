import { dataFor, dataResponse, extensions, fileName } from "@/lib/data-hub";
export const dynamic = "force-static";
export function generateStaticParams() {
  return ["fr", "en"].flatMap((locale) =>
    dataFor(locale).datasets.flatMap((data) =>
      extensions.map((ext) => ({ locale, file: fileName(data, ext) })),
    ),
  );
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; file: string }> },
) {
  const { locale, file } = await params;
  if (locale === "fr" || locale === "en")
    for (const data of dataFor(locale).datasets) {
      const ext = extensions.find((key) => file === fileName(data, key));
      if (ext) return dataResponse(data, ext);
    }
  return new Response(null, { status: 404 });
}
