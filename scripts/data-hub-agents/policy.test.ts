import { afterEach, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { eurostat } from "../../src/lib/enterprise-series";
import { hash } from "../../src/lib/enterprise-series-store";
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
