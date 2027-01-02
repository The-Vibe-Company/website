import { afterEach, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { eurostat } from "../../src/lib/enterprise-series";
import { batchBytes, hash, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import type { Rows } from "./connector";
import { classify } from "./policy";

const series = "content/data-series/enterprise-ai/";
const index = series + "index.json";
const url = eurostat + "?format=JSON&lang=EN";
const folder = "data-archive/sources/" + hash(url) + "/";
const meta = folder + "meta.json";
const capturedAt = "2026-03-02T10:01:02.123456Z";
const updated = "2026-03-01T10:00:00+0100";
const table = JSON.stringify({source:"ESTAT", extension:{id:"ISOC_E_AITS",lang:"EN"}, updated});
const old = {
  original_url: url, final_url: url, http_status: 200, captured_at: "2026-02-01T10:00:00Z",
  content_sha256: hash("old"), file: "2026-02-01.html.gz", figure_ids: [],
};
const capture = {
  original_url: url, final_url: url, http_status: 200, captured_at: capturedAt,
  content_sha256: hash(table), file: "2026-03-02-002.html.gz", history: [old], figure_ids: [],
};

const dirs: string[] = [];
// A test launched by a Git hook must never stage or commit in the caller's repository.
const env: NodeJS.ProcessEnv = {...process.env};
for (const key of Object.keys(env)) if (key.startsWith("GIT_")) delete env[key];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, {recursive:true, force:true});
});

function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), "hub-policy-"));
  dirs.push(cwd);
  const git = (...args: string[]) => execFileSync("git",
    ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false",
      "-c", "core.hooksPath=/dev/null", "-c", "core.autocrlf=false", ...args], {cwd, env}).toString().trim();
  const write = (path: string, value: string | Buffer) => {
    mkdirSync(dirname(join(cwd,path)), {recursive:true});
    writeFileSync(join(cwd,path), value);
  };
  const commit = () => {
    git("add", "-A");
    git("commit", "-qm", "fixture");
    return git("rev-parse", "HEAD");
  };
  const refs: string[] = [];
  function append(overrides = {}) {
    const raw = JSON.stringify({
      v:1, parent:refs.at(-1) ?? null, source:old.content_sha256, control:hash("control"),
      updated, capturedAt, cells: { ["FR." + (2020 + refs.length) + ".ANY.GE10"]: [8.6,""] }, ...overrides,
    }) + "\n";
    const ref = hash(raw);
    write(series + ref + ".json", raw);
    refs.push(ref);
    write(index, JSON.stringify(refs) + "\n");
    return ref;
  }
  git("init", "-q");
  write(meta, JSON.stringify({...old,history:[]}, null, 2) + "\n");
  write(folder + old.file, gzipSync("old"));
  const first = append();
  const second = append();
  const base = commit();
  return {cwd, base, first, second, append, commit, write, git};
}

test("classifies only the pinned commits, including multiple linked batches", () => {
  const f = fixture();
  const a = f.append(), b = f.append();
  const head = f.commit();
  f.write(index, "uncommitted");
  expect(classify(f.base, "HEAD", f.cwd)).toEqual({eligible:true, base:f.base, head, batches:[a,b], archives:[]});
  f.write("scripts/changed.ts", "");
  f.commit();
  expect(classify(f.base, head, f.cwd).eligible).toBe(true);
  expect(classify(f.base, "HEAD", f.cwd).eligible).toBe(false);
  expect(classify(head, head, f.cwd).eligible).toBe(false);
  expect(classify(f.base, "--help", f.cwd).eligible).toBe(false);
  expect(classify("HEAD", head, f.cwd).eligible).toBe(false);
});

test("CLI prints JSON and exits unsuccessfully for mixed changes", () => {
  const f = fixture();
  f.append();
  f.commit();
  const run = () => Bun.spawnSync([process.execPath, join(import.meta.dir,"policy.ts"), f.base], {cwd:f.cwd, env});
  const accepted = run();
  expect(accepted.exitCode).toBe(0);
  expect(JSON.parse(accepted.stdout.toString()).eligible).toBe(true);
  f.write("docs/new.md", "wording");
  f.commit();
  const refused = run();
  expect(refused.exitCode).toBe(1);
  expect(JSON.parse(refused.stdout.toString()).eligible).toBe(false);
});

test("rejects changes to the complete prefix, unrelated files, old batches, modes and links", () => {
  for (const change of ["prefix","duplicate","truncated","orphan","old","delete","code","executable","link","checksum"]) {
    const f = fixture();
    const ref = f.append();
    const file = series + ref + ".json";
    const prior = series + f.first + ".json";
    switch (change) {
      case "prefix": f.write(index, JSON.stringify([hash("replaced"), f.second, ref]) + "\n"); break;
      case "duplicate": f.write(index, JSON.stringify([f.first, f.second, ref, ref]) + "\n"); break;
      case "truncated": f.write(index, JSON.stringify([f.second, ref]) + "\n"); break;
      case "orphan": f.write(series + hash("extra") + ".json", "extra"); break;
      case "old": f.write(prior, "{}"); break;
      case "delete": rmSync(join(f.cwd, prior)); break;
      case "code": f.write("scripts/file\nwith a newline.ts", ""); break;
      case "executable": chmodSync(join(f.cwd, file), 0o755); break;
      case "link": rmSync(join(f.cwd,file)); symlinkSync("index.json",join(f.cwd,file)); break;
      case "checksum": f.write(file, "{}"); break;
    }
    expect(classify(f.base,f.commit(),f.cwd).eligible,change).toBe(false);
  }
});

test("rejects wrong parents, malformed cells or additions to the batch schema", () => {
  for (const override of [{parent:hash("other")},{cells:{}},{cells:{"FR.2020.ANY.GE10":[400,""]}},{notes:"text"}]) {
    const f = fixture();
    f.append();
    f.append(override);
    expect(classify(f.base,f.commit(),f.cwd).eligible).toBe(false);
  }
});

test("only referenced Eurostat additions may extend archive history", () => {
  for (const change of ["valid","unused","history","url","body","extra","prior","missing"]) {
    const f = fixture();
    f.append({source:change === "unused" ? old.content_sha256 : hash(table)});
    const next = {...capture};
    if (change === "history") next.history = [{...old, file:"renamed.html.gz"}];
    if (change === "url") next.final_url = "https://example.com";
    f.write(meta, JSON.stringify(next, null, 2) + "\n");
    if (change !== "missing") f.write(folder + next.file, gzipSync(change === "body" ? table + " " : table));
    if (change === "extra") f.write(folder + "2026-03-03.html.gz", gzipSync(table));
    if (change === "prior") f.write(folder + old.file, gzipSync(table));
    expect(classify(f.base,f.commit(),f.cwd).eligible,change).toBe(change === "valid");
  }
});

// A small repository with two real model prices, one published and one pending.
// Keep the original capture pinned even after a later watch run replaces it.
function observationFixture(holdPending = false) {
  const f = fixture();
  const path = "content/data-series/observations/";
  const dataset = "prix-modeles-ia";
  const url = "https://api-docs.deepseek.com/quick_start/pricing";
  const first: Publication = JSON.parse(batchBytes(readRevisions(observationsDir)[0], observationsDir));
  const evidence = first.proofs[url];
  const dir = "data-archive/sources/" + hash(url) + "/";
  const meta = JSON.parse(readFileSync(dir + "meta.json", "utf8"));
  const archived = [meta, ...meta.history].find(c =>
    c.content_sha256 === evidence.digest && c.captured_at === evidence.capturedAt);
  f.write(dir + "meta.json", JSON.stringify({...archived, history: []}));
  f.write(dir + archived.file, readFileSync(dir + archived.file));

  const rows = first.context[dataset] as Rows;
  for (const locale of ["fr", "en"] as const) {
    rows[locale] = rows[locale].filter(row => row.kind === "api" && row.url === url);
    const stats = structuredClone(rows[locale]);
    if (holdPending) stats.find(row => row.id === "prix-16")!.valueInput = 1;
    f.write("content/data/" + dataset + "/" + locale + ".json", JSON.stringify({chapters:[{stats}]}));
  }

  const refs: string[] = [];
  function append(metric: string, key: string, alter?: (pub: Publication) => void) {
    const change = first.changes.find(c => c.metric === metric)!;
    const pub: Publication = {
      v: 2, parent: refs.at(-1) ?? null, proofs: {[url]: evidence}, context: {[dataset]: refs[0] ?? rows},
      changes: [{...change, facts: [change.facts.find(r => r.key === key)!]}],
    };
    alter?.(pub);
    const raw = JSON.stringify(pub) + "\n";
    const ref = hash(raw);
    refs.push(ref);
    f.write(path + ref + ".json", raw);
    f.write(path + "index.json", JSON.stringify(refs) + "\n");
    return ref;
  }
  append("pricing.input_usd", "deepseek-v4-pro");
  const base = f.commit();
  function inspect(head: string) {
    const run = Bun.spawnSync([process.execPath, join(import.meta.dir, "policy.ts"), base, head], {cwd:f.cwd, env});
    const result = JSON.parse(run.stdout.toString());
    expect(run.exitCode).toBe(result.eligible ? 0 : 1);
    return result;
  }
  return {...f, base, path, append, inspect};
}

test("v2 replays a chain exclusively from a clean base and reports its exact digests", () => {
  const f = observationFixture();
  const a = f.append("pricing.input_usd", "deepseek-v4.1-flash");
  const b = f.append("pricing.output_usd", "deepseek-v4-pro");
  const head = f.commit();
  expect(f.inspect(head)).toEqual({eligible:false, reason:"TRUSTED_BASE_REQUIRED"});
  f.git("checkout", "-q", "--detach", f.base);
  expect(f.inspect(head)).toEqual({eligible:true, v:2, base:f.base, head, batches:[a,b], archives:[]});
  f.write("data-archive/sources/.untracked", "another source");
  expect(f.inspect(head)).toEqual({eligible:false, reason:"DIRTY_BASE_INPUTS"});
});

test("v2 rejects forged evidence, changed values, replay, unknown metrics and mixed scope", () => {
  for (const change of ["price", "type", "text", "money", "proof", "context", "parent", "metric", "replay", "source", "orphan", "mixed", "held"]) {
    const f = observationFixture(change === "held");
    f.append("pricing.input_usd", change === "replay" ? "deepseek-v4-pro" : "deepseek-v4.1-flash", pub => {
      const fact = pub.changes[0].facts[0];
      if (change === "price" && typeof fact.value === "number") fact.value += 1;
      if (change === "type") pub.changes[0].valueType = "text";
      if (change === "text") {
        pub.changes[0].valueType = "text";
        fact.value = ["MIT", " "];
      }
      if (change === "money") {
        pub.changes[0].valueType = "localized_money";
        fact.value = {fr: {value: 24, currency: "EUR", tax: "ttc"}, en: {value: 20, currency: "USD"}};
      }
      if (change === "proof") Object.values(pub.proofs)[0].capturedAt = "2026-01-01T00:00:00Z";
      if (change === "context") pub.context["prix-modeles-ia"] = {fr:[], en:[]};
      if (change === "parent") pub.parent = null;
      if (change === "metric") pub.changes[0].metric = "unknown.metric";
    });
    if (change === "source") f.write("data-archive/sources/new/meta.json", "{}");
    if (change === "orphan") f.write(f.path + hash("other") + ".json", "other");
    if (change === "mixed") f.write(index, "[]\n");
    const head = f.commit();
    f.git("checkout", "-q", "--detach", f.base);
    const result = f.inspect(head);
    expect(result.eligible, change).toBe(false);
    if (["type", "text", "money"].includes(change)) expect(result.reason).toBe("INVALID_OBSERVATION_VALUE");
  }
});
