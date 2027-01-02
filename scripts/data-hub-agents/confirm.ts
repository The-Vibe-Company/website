import { createHash } from "node:crypto";
import { hash, revisionPattern } from "../../src/lib/enterprise-series-store";
import { absoluteUrl } from "../../src/lib/site";
import { Journal } from "./journal";

type Get = (url: string, init: RequestInit) => Promise<Response>;
const maxBytes = 2 * 1024 * 1024;

async function checkReceipt(ref: string, get: Get, route: string) {
  const signal = AbortSignal.timeout(10_000);
  try {
    const url = absoluteUrl(`/api/data-series/${route}?receipt=${ref}`);
    const response = await get(url, { method: "GET", redirect: "error", signal });
    if (response.status !== 200) {
      await response.body?.cancel();
      return { reason: `HTTP_${response.status}` };
    }
    // Hash the exact bytes, including whitespace. Never use a partial response as proof.
    const digest = createHash("sha256");
    const reader = response.body?.getReader();
    let bytes = 0;
    if (reader) {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > maxBytes) {
          await reader.cancel();
          return { reason: "TOO_LARGE" };
        }
        digest.update(chunk.value);
      }
    }
    return { observedSha256: digest.digest("hex") };
  } catch {
    return { reason: signal.aborted ? "TIMEOUT" : "NETWORK_ERROR" };
  }
}

// The merge comes from the PR bot. Production proves availability of the immutable
// batch, even if a newer revision has already superseded it in the current series.
export async function* confirm(journal: Journal, get: Get = fetch) {
  for (const { ref, revision, state, merge, expectedSha256, payload, observedSha256 } of journal.list()) {
    if (state !== "merged" && !(state === "reopened" && merge)) continue;
    if (!merge || !revisionPattern.test(ref) || ref !== expectedSha256 || hash(payload) !== ref) {
      yield { ref, revision, state, merge, reason: "INVALID_RECEIPT" };
      continue;
    }
    const result = await checkReceipt(ref, get, payload.startsWith('{"v":2,') ? "observations" : "enterprise-ai");
    if (result.observedSha256 === undefined) {
      yield { ref, revision, state, merge, reason: result.reason };
      continue;
    }
    if (state === "reopened" && observedSha256 === result.observedSha256) {
      // Keep warning on every attempt without duplicating the same journal event.
      yield {ref,revision,state,merge,observedSha256};
      continue;
    }
    try {
      const current = journal.reconcile({
        event: "deployed", ref, revision, merge, observedSha256: result.observedSha256,
      });
      yield { ref, revision: current.revision, state: current.state,
        merge: current.merge, observedSha256: current.observedSha256 };
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "STALE_REVISION") throw error;
      const current = journal.get(ref)!;
      yield { ref, revision: current.revision, state: current.state, merge: current.merge, reason: error.message };
    }
  }
}

if (import.meta.main) {
  const [path, ...extra] = Bun.argv.slice(2);
  if (!path || path.startsWith("--") || extra.length) throw Error("Usage: bun confirm.ts <journal.sqlite>");
  const journal = new Journal(path, false);
  try {
    for await (const result of confirm(journal)) {
      console.log(JSON.stringify(result));
      if (result.state !== "published" || result.reason) process.exitCode = 2;
    }
  } finally {
    journal.close();
  }
}
