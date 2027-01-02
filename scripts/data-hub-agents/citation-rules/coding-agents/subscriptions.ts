import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hash } from "../../../../src/lib/enterprise-series-store";
import { archive } from "../../connector";
import { check, compact, elements, only } from "../../market";
import { annualPrice, extract, jetbrains } from "./rendered";

const french = {
  digest: "3bcd24663af7cece97e2e5b1901f45a2f2ba0159b558261f735e0b3354332d73",
  capturedAt: "2027-01-02T12:36:28Z",
};

export const products = {
  "coding-12": {
    code: "AIP", value: 120, sha256: "1086af8228a51f9c31a2fa6b0c1ea1baf185fed13cd5a3e4a5986f2b82306837",
  },
  "coding-13": {
    code: "AIPU", value: 360, sha256: "737469dcf10fde7a2a021103a90b018650c084bab526611b6eb2ee4d5885b3ee",
  },
};

export const free = {
  fr: {
    url: "https://chatgpt.com/fr-FR/pricing/",
    digest: "34e9232973db45087af1a63ae77d7858c75ed704bf2fca7ce7e92e630d844d37",
    capturedAt: "2027-01-02T08:59:58.716000Z",
    sha256: "3452c2f7f749933144276e582978b32eaebdf645f8f7469e058411d9ea88c6cd",
  },
  en: {
    url: "https://learn.chatgpt.com/docs/pricing",
    digest: "38cd5a293134d5f7855cd79607c3d82e29eb461460f0e631f8bdb54f594d3665",
    capturedAt: "2027-01-02T11:46:15.834000Z",
    sha256: "bea8343a3f1cfee46b5775ffa1070016005b733939d68aeccfe62c3f90728395",
  },
};

function fixture(file: string, sha256: string, source: ReturnType<typeof archive>, locale: "fr" | "en") {
  const bytes = readFileSync(join(import.meta.dir, file));
  const text = bytes.toString("utf8");
  check(locale !== "fr" || source.frenchEuro);
  check(hash(bytes) === sha256 && source.body.includes(text));
  return text;
}

export function taxedAnnual(text: string, code: string, name: string) {
  const product = JSON.parse(text);
  check(product.code === code && product.name === name);
  check(only(product.tax_rates.personal.yearly) === "20");
  const price = only<string>(product.taxed_prices.personal.yearly);
  const match = /^€(\d+)\.00$/.exec(price);
  check(match);
  return Number(match[1]);
}

export function yearlyPrices(rule: typeof jetbrains[number]) {
  const product = products[rule.id];
  const text = fixture(rule.id + "-fr.txt", product.sha256, archive(rule.url, french), "fr");
  const fr = taxedAnnual(text, product.code, "JetBrains " + rule.plan);
  const en = annualPrice(extract(rule), rule.plan);
  check(fr === product.value && en === rule.value);
  return { fr, en };
}

// Only a literal zero in the Free card needs no French tax qualifier.
export function freePrice(html: string, locale: keyof typeof free) {
  check(compact(only(elements(html, "h3"))) === "Free");
  const text = compact(only(elements("<section>" + html + "</section>", "section")));
  const pattern = locale === "fr" ? /^Free [^€$]+ (0) € \/ mois Commencer gratuitement$/ :
    /^Free [^€$]+ \$(0) \/month Get Free$/;
  const match = pattern.exec(text);
  check(match);
  return Number(match[1]);
}

export function freeMonth(locale: keyof typeof free) {
  const pin = free[locale];
  const text = fixture("coding-40-" + locale + ".html", pin.sha256, archive(pin.url, pin), locale);
  return freePrice(text, locale);
}
