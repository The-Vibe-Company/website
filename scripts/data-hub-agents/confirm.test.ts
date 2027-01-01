import { afterEach, beforeEach, expect, test } from "bun:test";
import { GET } from "../../src/app/api/data-series/enterprise-ai/route";
import { batchBytes, hash, readRevisions } from "../../src/lib/enterprise-series-store";
import { absoluteUrl } from "../../src/lib/site";
import { confirm } from "./confirm";
import { Journal } from "./journal";

const head = "b".repeat(40);
const merge = "c".repeat(40);
let journal: Journal;

beforeEach(() => {
  journal = new Journal(":memory:");
});
afterEach(() => journal.close());

function merged(payload: string, ref = hash(payload)) {
  journal.observe(ref, payload);
  journal.reconcile({ event: "pr", ref, revision: 0, head, pr: 123 });
  journal.reconcile({ event: "merged", ref, revision: 1, head, pr: 123, merge });
  return ref;
}

test("the public receipt route confirms the exact merged batch once without visiting pending PRs", async () => {
  const ref = merged(batchBytes(readRevisions()[0]));
  const pending = journal.observe(hash("pending"), "pending");
  journal.reconcile({ event: "pr", ref: pending.ref, revision: 0, head, pr: 124 });
  journal.observe(hash("proposed"), "proposed");
  const calls: [string, RequestInit][] = [];
  const run = () => Array.fromAsync(confirm(journal, async (url, init) => {
    calls.push([url, init]);
    return GET(new Request(url, init));
  }));
  expect(await run()).toEqual([{ ref, state: "published", revision: 3, merge, observedSha256: ref }]);
  expect(await run()).toEqual([]);
  expect(calls).toHaveLength(1);
  const [[url, options]] = calls;
  expect(url).toBe(absoluteUrl(`/api/data-series/enterprise-ai?receipt=${ref}`));
  expect(options).toMatchObject({ method: "GET", redirect: "error" });
  expect(options.signal).toBeInstanceOf(AbortSignal);
  expect(journal.history(ref)).toHaveLength(4);
});

test("a complete 200 with a changed byte reopens the original proposal and keeps its merge proof", async () => {
  const body = '{"value":"é"}';
  const ref = merged(body + "\n");
  const results = await Array.fromAsync(confirm(journal, async () => new Response(body)));
  expect(results).toEqual([{ ref, state: "reopened", revision: 3, merge, observedSha256: hash(body) }]);
  expect(journal.get(ref)).toMatchObject({ state: "reopened", expectedSha256: ref, pr: 123, merge });
  expect(await Array.fromAsync(confirm(journal, async () => new Response(body)))).toEqual(results);
  expect(journal.history(ref)).toHaveLength(4);
  const corrected = await Array.fromAsync(confirm(journal, async () => new Response(body + "\n")));
  expect(corrected).toEqual([{ ref, state:"published", revision:4, merge, observedSha256:ref }]);
  expect(journal.history(ref)).toHaveLength(5);
});

test("HTTP errors, network failures and incomplete or oversized responses stay pending for a retry", async () => {
  const refs = ["404", "503", "network", "partial", "large", "ok"].map(payload => merged(payload));
  const results = await Array.fromAsync(confirm(journal, async (url) => {
    const ref = new URL(url).searchParams.get("receipt")!;
    if (ref === refs[0]) return new Response("404", { status: 404 });
    if (ref === refs[1]) return new Response(null, { status: 503 });
    if (ref === refs[2]) throw new Error("unreachable");
    if (ref === refs[3]) return new Response(new ReadableStream({
      start(controller) { controller.enqueue(new TextEncoder().encode("partial")); },
      pull(controller) { controller.error(new Error("disconnected")); },
    }));
    if (ref === refs[4]) return new Response(new Uint8Array(2 * 1024 * 1024 + 1));
    return new Response("ok");
  }));
  const reasons = ["HTTP_404", "HTTP_503", "NETWORK_ERROR", "NETWORK_ERROR", "TOO_LARGE"];
  expect(results).toHaveLength(refs.length);
  for (const [i, reason] of reasons.entries()) {
    const ref = refs[i];
    expect(results.find(r => r.ref === ref)).toMatchObject({ state: "merged", revision: 2, reason });
    expect(journal.history(ref)).toHaveLength(3);
  }
  expect(journal.get(refs[5])?.state).toBe("published");
  const retry = await Array.fromAsync(confirm(journal, async url => {
    const ref = new URL(url).searchParams.get("receipt")!;
    return new Response(journal.get(ref)!.payload);
  }));
  expect(retry).toHaveLength(5);
  expect(retry.every(r => r.state === "published")).toBe(true);
});

test("a receipt cannot supply an arbitrary URL or a different batch hash", async () => {
  merged("other", "x&receipt=abc");
  merged("mismatch", hash("expected"));
  let requests = 0;
  const results = await Array.fromAsync(confirm(journal, async () => {
    requests++;
    return new Response();
  }));
  expect(requests).toBe(0);
  expect(results.map(r => r.reason)).toEqual(["INVALID_RECEIPT", "INVALID_RECEIPT"]);
});

test("a delayed HTTP response cannot publish over a concurrent reopen", async () => {
  const ref = merged("batch");
  const results = await Array.fromAsync(confirm(journal, async () => {
    journal.reconcile({ event: "deployed", ref, revision: 2, merge, observedSha256: hash("other") });
    return new Response("batch");
  }));
  expect(results).toEqual([{ ref, state: "reopened", revision: 3, merge, reason: "STALE_REVISION" }]);
  expect(journal.get(ref)?.observedSha256).toBe(hash("other"));
});
