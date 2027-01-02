import { archive } from "./connector";
import { compact } from "./market";
import { releaseRuleCapture } from "./sorties-modeles-ia";
import rules from "./citation-rules/sorties-modeles-ia/rules.json";
import captures from "./sorties-modeles-ia-captures.json";

export function replayReleaseNotes() {
  function body(key: keyof typeof captures | "rel-48" | "rel-56") {
    if (key === "rel-48" || key === "rel-56") {
      const rule = rules.find(rule => rule.key === key);
      if (!rule) throw Error(key + ": missing release rule");
      return releaseRuleCapture(rule).toString("utf8");
    }
    const { url, ...pin } = captures[key];
    return archive(url, pin).body;
  }
  function match(key: Parameters<typeof body>[0], pattern: RegExp, raw = false) {
    const html = body(key);
    const text = raw ? html : compact(html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " "));
    const readings = new Set([...text.matchAll(pattern)].map(([, ...cells]) => JSON.stringify(cells)));
    if (readings.size !== 1) throw Error(key + ": missing or conflicting supplemental evidence for " + pattern);
    return JSON.parse([...readings][0]) as string[];
  }

  const openWeights = new Map([
    ["rel-21", [
      ...match("rel-21", /DeepSeek-V4-Pro: ([\d.]+T) total \/ (\d+B) active params/g),
      ...match("rel-21", /DeepSeek-V4-Flash: (\d+B) total \/ (\d+B) active params/g),
    ]],
    ["rel-23", match("rel-23", /ML4 is a (\d+) trillion-parameter .*? with (\d+) billion active parameters/g)
      .map((n, index) => n + (index === 0 ? "T" : "B"))],
    ["rel-24", match("kimi", /Total Parameters ([\d.]+T) Activated Parameters (\d+B)/g)],
    ["rel-25", match("glm", /Total parameters (\d+B) Active parameters (\d+B) Number of parameters active per token/g)],
    ["rel-26", [
      ...match("rel-26", /at (\d+B) parameters \((\d+B) active\)\. Nano delivers/g),
      ...match("rel-26", /at a significantly smaller size of (\d+B) \((\d+B) active\)/g),
    ]],
  ]);
  const flash = match("mistral-flash", /Context window (\d+M) ~[\d,]+ A4 pages/g);
  const nano = match("mistral-nano", /Context window (\d+M) ~[\d,]+ A4 pages/g);
  if (flash[0] !== nano[0]) throw Error("Mistral 5 context windows disagree");

  const contexts = new Map([
    ["rel-07", match("rel-07", /natively support context lengths of up to (\d+k)/gi)],
    ["rel-21", match("rel-21", /Both models support (\d+M) context/g)],
    ["rel-24", match("kimi", /With a (\d+)-million-token context window/g).map(n => n + "M")],
    ["rel-25", match("glm", /has a (\d+M) tokens context window/g)],
    ["rel-26", flash],
    ["rel-31", match("rel-31", /pre-trained and post-trained with a (\d+K) context length/g)],
    ["rel-45", match("rel-45", /processing requests for the (\d+K) and (\d+K) engines/g)],
    ["rel-48", match("rel-48", /Users can input up to (\d+K) tokens in each prompt/g)],
    ["rel-52", match("rel-52", /It has a (\d+k) context window/gi)],
    ["rel-53", match("rel-53", /industry-leading (\d+K) token context window/g)],
    ["rel-58", match("rel-58", /models will initially offer a (\d+K) context window upon launch/g)],
    ["rel-65", match("rel-65", /latest models expand context length to (\d+K)/g)],
    ["rel-66", match("rel-66", /Mistral Large 2 has a (\d+k) context window/gi)],
  ]);
  const [grokPreviousDate] = match("grok", /<time dateTime="(\d{4}-\d\d-\d\d)" class="text-eyebrow"/g, true);
  const [geminiLaunch] = match("rel-56", /enterprise customers can try it with a context window of up to (\d+) million tokens/g);
  // The pinned comparison payload records named milestones that have no row
  // in the releases series. The publisher remains the source for each row's own date.
  const [hydrogenDate] = match("glm",
    /\\"slug\\":\\"gemini-4-hydrogen\\",\\"name\\":\\"Gemini 4 Hydrogen\\",\\"releaseDate\\":\\"(\d{4}-\d\d-\d\d)\\"/g, true);
  const [deepSeekGaDate] = match("glm",
    /\\"slug\\":\\"deepseek-v4-pro\\",\\"name\\":\\"DeepSeek V4 Pro 0813\\",\\"releaseDate\\":\\"(\d{4}-\d\d-\d\d)\\"/g, true);
  return { openWeights, contexts, grokPreviousDate, geminiLaunch, hydrogenDate, deepSeekGaDate };
}
