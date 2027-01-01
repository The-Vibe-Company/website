import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Journal, type Signal } from "./journal";

let dir: string;
let path: string;
let journal: Journal;

const ref = "adopt-01:1";
const head = "a".repeat(40);
const merge = "b".repeat(40);
const seen = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const opened = { ref, revision: 0, event: "pr", pr: 512, head } as const;
const merged = { ...opened, revision: 1, event: "merged", merge } as const;
const deployed = { ref, revision: 2, event: "deployed", merge, observedSha256: seen } as const;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "data-hub-journal-"));
  path = join(dir, "journal.sqlite");
  journal = new Journal(path);
  journal.observe(ref, "abc");
});

afterEach(() => {
  journal.close();
  rmSync(dir, { recursive: true, force: true });
});

test("restarts preserve pending work and exact replays never append a second event", () => {
  const first = journal.get(ref);
  expect(first).toMatchObject({ ref, payload: "abc", expectedSha256: seen, revision: 0, state: "proposed" });
  expect(journal.observe(ref, "abc")).toEqual(first!);
  expect(() => journal.observe(ref, "different")).toThrow("REF_CONFLICT");
  const other = journal.observe("adopt-02:2", "xyz");
  const pr = journal.reconcile(opened);
  journal.close();
  journal = new Journal(path);
  expect(journal.list()).toEqual([pr, other]);
  expect(journal.reconcile(opened)).toEqual(pr);
  journal.reconcile(merged);
  const published = journal.reconcile(deployed);
  expect(published).toMatchObject({ revision: 3, state: "published", pr: 512, head, merge });
  expect(journal.reconcile(deployed)).toEqual(published);
  expect(journal.reconcile(opened)).toEqual(published);
  expect(journal.observe(ref, "abc")).toEqual(published);
  expect(journal.history(ref).map((entry) => entry.state)).toEqual([
    "proposed", "in_pr", "merged", "published",
  ]);
});

test("an abandoned PR or the wrong deployed bytes reopen the proposal without losing proof", () => {
  journal.reconcile(opened);
  expect(journal.reconcile({ ...opened, event: "abandoned", revision: 1 }).state).toBe("reopened");
  const pr = { ...opened, revision: 2, pr: 513, head: "c".repeat(40) };
  journal.reconcile(pr);
  expect(() => journal.reconcile({ ...merged, revision: 3 })).toThrow("INVALID_TRANSITION");
  journal.reconcile({ ...pr, event: "merged", revision: 3, merge });
  const mismatch = { ...deployed, observedSha256: "d".repeat(64), revision: 4 };
  expect(journal.reconcile(mismatch)).toMatchObject({
    state: "reopened", revision: 5, pr: 513, merge, expectedSha256: seen,
    observedSha256: mismatch.observedSha256,
  });
  const retry = journal.reconcile({ ...opened, revision: 5, pr: 514 });
  expect(retry).toMatchObject({ state: "in_pr", revision: 6, merge: null, observedSha256: null });
  expect(journal.reconcile(mismatch)).toEqual(retry);
  expect(journal.history(ref)).toHaveLength(7);
});

test("a stale or incomplete signal cannot skip a check or change the recorded commit", () => {
  expect(() => journal.reconcile({ ...opened, ref: "unknown" })).toThrow("UNKNOWN_REF");
  expect(() => journal.reconcile({ ...deployed, revision: 0 })).toThrow("INVALID_TRANSITION");
  for (const bad of [{ head: "short" }, { pr: 0 }, { revision: -1 }, { autoMerge: true }, { event: "approved" }]) {
    expect(() => journal.reconcile({ ...opened, ...bad } as Signal)).toThrow("INVALID_SIGNAL");
  }
  journal.reconcile(opened);
  expect(() => journal.reconcile({ ...opened, pr: 513 })).toThrow("STALE_REVISION");
  expect(() => journal.reconcile({ ...merged, head: merge })).toThrow("INVALID_TRANSITION");
  journal.reconcile(merged);
  expect(() => journal.reconcile({ ...deployed, merge: head })).toThrow("INVALID_TRANSITION");
  expect(() => journal.reconcile({ ...deployed, observedSha256: "" })).toThrow("INVALID_SIGNAL");
  expect(journal.get(ref)?.state).toBe("merged");
  expect(journal.history(ref)).toHaveLength(3);
});

async function submit(input: string) {
  const child = Bun.spawn([process.execPath, join(import.meta.dir, "journal.ts"), path], {
    stdin: new Blob([input]), stdout: "pipe", stderr: "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([
    child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
  ]);
  expect(stderr).toBe("");
  return { code, events: stdout.trim().split("\n").map((line) => JSON.parse(line)) };
}

test("only one bot can attach a PR to a given revision across processes", async () => {
  const results = await Promise.all([512, 513].map((pr) => submit(JSON.stringify({ ...opened, pr }))));
  expect(results.map((r) => r.code).sort()).toEqual([0, 1]);
  expect(results.find((r) => r.code === 1)?.events).toEqual([{ error: "STALE_REVISION" }]);
  expect(results.find((r) => r.code === 0)?.events).toEqual([journal.get(ref)]);
  expect(journal.history(ref)).toHaveLength(2);
});

test("one malformed signal does not interrupt the next line", async () => {
  const { code, events } = await submit("bad json\n" + JSON.stringify(opened) + "\r\n");
  expect(code).toBe(1);
  expect(events).toEqual([{ error: "INVALID_JSON" }, journal.get(ref)]);
  expect(journal.get(ref)?.state).toBe("in_pr");
});

test("reconciliation cannot mistake missing state for an empty queue", () => {
  const missing = join(dir, "missing.sqlite");
  expect(() => new Journal(missing, false)).toThrow();
  expect(existsSync(missing)).toBe(false);
});
