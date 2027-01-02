import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";

export const localVersion = "0.1.1";
const limit = 32 * 1024 * 1024;
type Request = (url: string, init: RequestInit) => Promise<Response>;
type Options = {
  requireCountry?: "FR";
  requireCurrency?: "EUR";
  checkCountry?: () => Promise<string>;
  request?: Request; // Fixture transport replaces both the server and direct HTTP.
};

async function read(response: Response, max = limit) {
  if (response.status !== 200 || !response.body) throw Error("HTTP " + response.status);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw Error("Oversized response");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

// The server controls blocked-page fallback. Never send a URL to an existing
// listener whose cloud mode cannot be verified through /health.
async function withLocal<T>(port: string, scrape: () => Promise<T>) {
  const env = { ...process.env, FIRECRAWL_CLOUD: "off" };
  const version = execFileSync("firecrawl-local", ["--version"], { env, timeout: 5000 }).toString();
  if (version.trim().split(" ").at(-1) !== localVersion) throw Error("Wrong Firecrawl Local version");
  const server = spawn("firecrawl-local", ["serve", "--port", port], { env, stdio: ["ignore", "ignore", "pipe"] });
  const exited = once(server, "close").catch(() => undefined);
  const timeout = setTimeout(() => server.kill("SIGKILL"), 10000);
  try {
    let log = "";
    for await (const chunk of server.stderr) {
      log += chunk;
      // 0.1.1 emits this notice only after successfully binding its listener.
      if (log.includes("Firecrawl cloud is off (FIRECRAWL_CLOUD)")) {
        clearTimeout(timeout);
        return await scrape();
      }
    }
    throw Error("Local server did not confirm cloud off");
  } finally {
    clearTimeout(timeout);
    server.kill();
    const stop = setTimeout(() => server.kill("SIGKILL"), 2000);
    await exited;
    clearTimeout(stop);
  }
}

function displaysEuros(html: string) {
  let text = "";
  const visible = new HTMLRewriter()
    .on("script, style, template, noscript, [hidden], [aria-hidden=true]", { element(el) { el.remove(); } })
    .transform(html);
  new HTMLRewriter().onDocument({ text(part) { text += part.text; } }).transform(visible);
  return /(?:\d\s*(?:€|EUR\b)|(?:€|\bEUR)\s*\d)/i.test(
    text.replace(/&(?:euro|#8364|#x20ac);/gi, "€").replace(/&nbsp;/gi, " "),
  );
}

export async function capture(url: string, options: Options = {}) {
  if (!options.request && (process.env.CI || process.env.NODE_ENV === "test"))
    throw Error("Live capture disabled in CI and tests");
  process.env.FIRECRAWL_CLOUD = "off";
  const endpoint = new URL(process.env.FIRECRAWL_API_URL ?? "http://localhost:3002");
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/$/.test(endpoint.href)) throw Error("Expected loopback API");
  if (new URL(url).protocol !== "https:") throw Error("Expected HTTPS source");
  const request = options.request ?? fetch;
  const get = (target: string) => request(target, { signal: AbortSignal.timeout(30000), redirect: "error" });
  const country = options.requireCountry && (options.checkCountry
    ? await options.checkCountry()
    : (await read(await get("https://ipinfo.io/country"), 64)).toString().trim());
  if (country !== options.requireCountry) throw Error("Expected FR egress");

  async function scrape() {
    const response = await request(endpoint.origin + "/v2/scrape", {
      method: "POST", headers: { "Content-Type": "application/json" }, redirect: "error",
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ url, formats: ["html", "markdown", "rawHtml"], onlyMainContent: false }),
    });
    const { success, data } = JSON.parse((await read(response, limit * 3)).toString());
    if (!success || data?.metadata?.statusCode !== 200 ||
        new URL(data.metadata.url).href !== new URL(url).href) throw Error("Invalid local source or redirect");
    const html = data.rawHtml ?? data.html;
    const markdown = data.markdown;
    if (typeof markdown !== "string" || !markdown.trim() || Buffer.byteLength(markdown) > limit)
      throw Error("Missing or oversized markdown");
    // The PDF parser returns markdown only. Keep the original bytes alongside it.
    const body = data.metadata.engine === "local-pdf" ? await read(await get(url)) : Buffer.from(html);
    if (data.metadata.engine === "local-pdf" && body.subarray(0, 4).toString() !== "%PDF")
      throw Error("Missing PDF");
    if (!body.length || body.length > limit) throw Error("Missing or oversized source");
    return { body, markdown, tool: "firecrawl-local", tool_version: localVersion };
  }

  let result;
  try {
    result = options.request ? await scrape() : await withLocal(endpoint.port || "80", scrape);
  } catch (error) {
    // Parser diagnostics can contain fragments of the rejected response.
    const reason = error instanceof SyntaxError ? "Invalid local JSON" :
      error instanceof Error ? error.message.slice(0, 240) || "Local scrape failed" : "Local scrape failed";
    result = { markdown: undefined, body: await read(await get(url)), tool: "http", fallback: { from: "firecrawl-local", reason } };
  }
  const { body, markdown, ...meta } = result;
  const evidence = body.subarray(0, 4).toString() === "%PDF" ? markdown ?? "%PDF" : body.toString();
  if (!evidence.trim() || /complete a CAPTCHA|<title>\s*(?:429|Just a moment|Access denied)/i.test(evidence))
    throw Error("Empty or blocked capture");
  if (options.requireCurrency && !displaysEuros(evidence)) throw Error("Expected EUR price");
  return {
    body, markdown,
    meta: { ...meta, original_url: url, final_url: url, http_status: 200, captured_at: new Date().toISOString(),
      capture_ip_country: country, displayed_currency: options.requireCurrency },
  };
}

// Keep the immutable history, compression and capacity rules in a single writer.
export function storeCapture(reading: Awaited<ReturnType<typeof capture>>, figureIds: string[]) {
  const { body, markdown, meta } = reading;
  return JSON.parse(execFileSync("python3", ["-B", join(import.meta.dir, "../data-hub-watch/source_store.py")], {
    input: JSON.stringify({ meta, markdown, body: body.toString("base64"), figureIds }),
  }).toString());
}
