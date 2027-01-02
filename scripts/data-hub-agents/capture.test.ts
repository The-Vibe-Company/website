import { afterEach, beforeEach, expect, test } from "bun:test";
import { capture } from "./capture";

const url = "https://vendor.test/pricing";
const env = { FIRECRAWL_API_URL: process.env.FIRECRAWL_API_URL, FIRECRAWL_CLOUD: process.env.FIRECRAWL_CLOUD };
beforeEach(() => { delete process.env.FIRECRAWL_API_URL; });
afterEach(() => {
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function local(rawHtml: string) {
  return Response.json({ success: true, data: {
    html: "cleaned", rawHtml, markdown: "10 EUR", metadata: { statusCode: 200, url },
  } });
}

test("FR is checked before local capture and only raw HTML plus markdown enter the archive", async () => {
  process.env.FIRECRAWL_API_URL = "http://127.0.0.1:3030";
  process.env.FIRECRAWL_CLOUD = "auto";
  const calls: string[] = [];
  const reading = await capture(url, {
    requireCountry: "FR", requireCurrency: "EUR",
    checkCountry: async () => { calls.push("geo"); return "FR"; },
    request: async (target, init) => {
      calls.push(target);
      expect(process.env.FIRECRAWL_CLOUD).toBe("off");
      expect(init.method).toBe("POST");
      expect(init.redirect).toBe("error");
      expect(JSON.parse(String(init.body))).toMatchObject({ url, formats: ["html", "markdown", "rawHtml"] });
      return local("<p>10&nbsp;&euro;</p>");
    },
  });
  expect(calls).toEqual(["geo", "http://127.0.0.1:3030/v2/scrape"]);
  expect(reading.body.toString()).toBe("<p>10&nbsp;&euro;</p>");
  expect(reading.markdown).toBe("10 EUR");
  expect(reading.meta).toMatchObject({ tool: "firecrawl-local", tool_version: "0.1.1",
    capture_ip_country: "FR", displayed_currency: "EUR", original_url: url });
  expect(Date.parse(reading.meta.captured_at)).toBeFinite();
});

test("remote API and foreign IP stop before scraping", async () => {
  let calls = 0;
  const request = async () => { calls++; return local("10 EUR"); };
  await expect(capture(url, { request, requireCountry: "FR", checkCountry: async () => "DE" }))
    .rejects.toThrow("FR egress");
  process.env.FIRECRAWL_API_URL = "https://remote.test";
  await expect(capture(url, { request })).rejects.toThrow("loopback");
  expect(calls).toBe(0);
});

test("direct HTTP fallback records the local failure and enforces EUR", async () => {
  const calls: string[] = [];
  const reading = await capture(url, {
    requireCurrency: "EUR",
    request: async target => {
      calls.push(target);
      return target === url ? new Response("EUR 15") : new Response(null, { status: 503 });
    },
  });
  expect(calls).toEqual(["http://localhost:3002/v2/scrape", url]);
  expect(reading.markdown).toBeUndefined();
  expect(reading.meta).toMatchObject({ tool: "http", fallback: { from: "firecrawl-local", reason: "HTTP 503" } });
  await expect(capture(url, { requireCurrency: "EUR", request: async () => new Response("$10") }))
    .rejects.toThrow("Expected EUR");
});

test("hidden currency, challenge pages and rate limits are not evidence", async () => {
  await expect(capture(url, { requireCurrency: "EUR", request: async () =>
    local("<script>10 EUR</script><p hidden>€10</p><p>$10</p>") })).rejects.toThrow("Expected EUR");
  await expect(capture(url, { request: async () => local("Please complete a CAPTCHA") }))
    .rejects.toThrow("blocked");
  await expect(capture(url, { request: async () => new Response(null, { status: 429 }) }))
    .rejects.toThrow("HTTP 429");
});

test("tests cannot start a real capture process", async () => {
  await expect(capture(url)).rejects.toThrow("Live capture disabled");
});
