import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ locale: "fr" }, { locale: "en" }];
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "fr" && locale !== "en") return new Response(null, { status: 404 });
  const bytes = await readFile(join(process.cwd(), "content/data/prix-modeles-ia", locale + ".json"));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="tvc-pricing-${locale}.json"`,
    },
  });
}
