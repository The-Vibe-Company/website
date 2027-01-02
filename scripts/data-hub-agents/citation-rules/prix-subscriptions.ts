import type { CitationRule } from "../citations";

type SupplementalPrice = [tier: string, position: number, value: number | string, extractor: RegExp];

function supplements(
  figureId: string,
  market: "fr" | "en" | "both",
  currency: "EUR" | "USD",
  capture: Pick<CitationRule, "fixturePath" | "sha256" | "sourceUrl" | "archive">,
  prices: SupplementalPrice[],
): CitationRule[] {
  return prices.map(([tier, position, value, extractor]) => {
    const figure = { position, currency };
    return {
      ...capture, id: figureId + "-" + tier, figureIds: [figureId], key: figureId,
      dataset: "prix-modeles-ia", metric: "pricing.additional_monthly_" + currency.toLowerCase(),
      publishedFigure: {
        ...(market !== "en" ? { fr: figure } : {}),
        ...(market !== "fr" ? { en: figure } : {}),
      },
      value, extractor,
    };
  });
}

// Primary subscription connectors check the first plan or billing period.
// These pinned extracts cover the other amounts shown in the same figures.
export const subscriptionFigureRules: CitationRule[] = [
  ...supplements("prix-23", "fr", "EUR", {
    sourceUrl: "https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers",
    fixturePath: "chatgpt-pro-fr.html",
    sha256: "36cf5dabf59906578d466aac30c35f953e5a9cd7f63f4efeff68565bec8bef3d",
    archive: {
      digest: "0db8d09acadbaeaa27085449112ebfd60c3473cf23184d223522cf0334172143",
      capturedAt: "2027-01-02T11:46:15.618000Z",
    },
  }, [
    ["pro-200-fr", 1, 229, /<span>Pro 200<\/span><\/td><td><span><a [^>]+>(\d+)\s*€<\/a>/],
    ["pro-500-fr", 2, 510, /<span>Pro 500<\/span><\/td><td><span><a [^>]+>(\d+)\s*€<\/a>/],
  ]),
  ...supplements("prix-23", "en", "USD", {
    sourceUrl: "https://learn.chatgpt.com/docs/pricing",
    fixturePath: "chatgpt-pro-usd.html",
    sha256: "3a5ccce91a6565011b3b7dee35f4110035f7a2e9882b72df74654f87e44a5dce",
    archive: {
      digest: "38cd5a293134d5f7855cd79607c3d82e29eb461460f0e631f8bdb54f594d3665",
      capturedAt: "2027-01-02T11:46:15.834000Z",
    },
  }, [
    ["pro-200-en", 1, 200, /Plans at \$\d+, \$(\d+), or \$\d+ USD per month/],
    ["pro-500-en", 2, 500, /Plans at \$\d+, \$\d+, or \$(\d+) USD per month/],
  ]),
  ...supplements("prix-24", "both", "USD", {
    sourceUrl: "https://claude.com/pricing",
    fixturePath: "claude-pro-monthly.html",
    sha256: "14ce25299e9b63aced47e0b90c5d1296e031c93e8452eb4fab4596cdde722d76",
    archive: {
      digest: "844eb8d124d3b0322132950aa103be7a983f59c5c04622d8fe340e4996927039",
      capturedAt: "2027-01-02T11:46:16.231000Z",
    },
  }, [
    ["monthly", 1, 20, /data-plan="pro_monthly">\$(\d+)<\/span> if billed monthly/],
  ]),
  ...supplements("prix-32", "both", "USD", {
    sourceUrl: "https://claude.com/pricing",
    fixturePath: "claude-team-monthly.html",
    sha256: "83efcc7d6805f2e6686287f851586ed2ce96f67de8637bdf1a92b85d1c1e454c",
    archive: {
      digest: "844eb8d124d3b0322132950aa103be7a983f59c5c04622d8fe340e4996927039",
      capturedAt: "2027-01-02T11:46:16.231000Z",
    },
  }, [
    ["monthly", 1, 25, /data-plan="team_monthly_per_seat">\$(\d+)<\/span> if billed monthly/],
  ]),
  ...supplements("prix-29", "fr", "EUR", {
    sourceUrl: "https://gemini.google/subscriptions/",
    fixturePath: "google-ai-ultra-fr.html",
    sha256: "2daa0637356cffbe804c77cecf9e908dced7653beb7dc6bb8b65c90f4ecad8a8",
    archive: {
      digest: "34d224964529f0cd75595b4210e9ecbd27d0f6f1ab8e84da99f671def3e20813",
      capturedAt: "2027-01-02T11:46:16.625000Z",
    },
  }, [
    ["20x-fr", 1, "219,99", /price-amount">(\d+,\d{2})\s*<\/span><\/span> EUR\s+\/ mois\s*: limites d’utilisation 20 fois/],
  ]),
  ...supplements("prix-29", "en", "USD", {
    sourceUrl: "https://gemini.google/us/subscriptions/?hl=en",
    fixturePath: "google-ai-ultra-en.html",
    sha256: "b6b7188154bdda496eb38955801b5306dfd7f53bc3582ecd37bfdb08b0cd6cb5",
    archive: {
      digest: "d6edb971388728fef8763a4a768a3acb0a72e5cce736a13c841220c7b85b668f",
      capturedAt: "2027-01-02T11:46:17.427000Z",
    },
  }, [
    ["20x-en", 1, 199.99, /price-amount">\$(\d+\.\d{2})<\/span><\/span> \/ month: 20x higher usage limits/],
  ]),
  ...supplements("prix-39", "both", "USD", {
    sourceUrl: "https://www.perplexity.ai/pro",
    fixturePath: "perplexity-max.html",
    sha256: "50df30e4757cd0e9c6aebca5141bb987022e3916d89643ebc1a263cd503b93ce",
    archive: {
      digest: "0c5916d66dec4ebba4cb4aa58cbffd623e8a2edeba25187bdff4c48501af853e",
      capturedAt: "2027-01-02T09:02:02.638000Z",
    },
  }, [
    ["max-annual", 1, 167, /aria-label="Perplexity Max"[\s\S]+?>(\d+)&nbsp;\$US<\/div> <div[^>]*>\/mois ou équivalent, en cas de facturation annuelle/],
  ]),
  ...supplements("prix-40", "both", "USD", {
    sourceUrl: "https://docs.grok.com/x-subscription/pricing",
    fixturePath: "x-monthly.md",
    sha256: "6081227250b88532c0ce369e2712f8f161912a7c027d58a70932cacbc673ce65",
    archive: {
      digest: "0377d3da92794580ae6c7744f9373c1d5a39a991993d3ea45f914e1dc4b204fe",
      capturedAt: "2027-01-02T11:46:18.220000Z",
    },
  }, [
    ["premium-monthly", 1, 30, /^\| Premium \| \$(\d+)\/mo \|/m],
    ["super-monthly", 2, 100, /^\| Super \| \$(\d+)\/mo \|/m],
    ["ultra-monthly", 3, 200, /^\| Ultra \| \$(\d+)\/mo \|/m],
  ]),
];
