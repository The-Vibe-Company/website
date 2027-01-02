import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { asCoordinate, eurostat, type Batch } from "../../src/lib/enterprise-series";
import { hash, revisionPattern } from "../../src/lib/enterprise-series-store";
import { replayObservation, verifyObservations } from "./observations";

const series = "content/data-series/enterprise-ai";
const index = series + "/index.json";
const observations = "content/data-series/observations";
const observationsIndex = observations + "/index.json";
const sources = {
  source: eurostat + "?format=JSON&lang=EN",
  control: eurostat + "?format=JSON&lang=FR&unit=PC_ENT",
} as const;

function requirePolicy(condition: unknown, reason: string): asserts condition {
  if (!condition) throw Error(reason);
}

function digest(value: unknown): value is string {
  return typeof value === "string" && revisionPattern.test(value);
}

function manifest(raw: string): string[] {
  const refs = JSON.parse(raw);
  requirePolicy(Array.isArray(refs) && refs.every(digest) && new Set(refs).size === refs.length &&
    raw === JSON.stringify(refs) + "\n", "INVALID_INDEX");
  return refs;
}

function readBatch(raw: Buffer, ref: string, previous: string): Batch {
  requirePolicy(hash(raw) === ref, "CHECKSUM_MISMATCH");
  const { v, parent, source, control, updated, capturedAt, cells } = JSON.parse(raw.toString());
  requirePolicy(parent === previous, "BROKEN_CHAIN");
  requirePolicy(v === 1 && digest(source) && digest(control) &&
    typeof updated === "string" && Number.isFinite(Date.parse(updated)) &&
    typeof capturedAt === "string" && Number.isFinite(Date.parse(capturedAt)) &&
    cells && typeof cells === "object" && Object.keys(cells).length, "INVALID_BATCH");
  const sorted = Object.keys(cells).sort().map(key => {
    asCoordinate(key);
    const cell = cells[key];
    requirePolicy(Array.isArray(cell) && cell.length === 2 && typeof cell[0] === "number" &&
      cell[0] >= 0 && cell[0] <= 100 && Number.isInteger(cell[0] * 10) &&
      (cell[1] === "" || cell[1] === "b"), "INVALID_CELL");
    return [key, cell];
  });
  const batch = { v, parent, source, control, updated, capturedAt, cells: Object.fromEntries(sorted) };
  requirePolicy(raw.equals(Buffer.from(JSON.stringify(batch) + "\n")), "NONCANONICAL_BATCH");
  return batch;
}

// Run from the trusted base checkout. Read committed objects only, never code from the PR.
// This gate classifies scope. Evidence replay, CI and approval checks remain separate gates.
export function classify(base: string, head = "HEAD", cwd = process.cwd()) {
  function git(...args: string[]) {
    return execFileSync("git", ["--no-replace-objects", ...args], {
      cwd, maxBuffer: 10_000_000, stdio: ["ignore", "pipe", "pipe"],
    });
  }
  try {
    const sha = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
    requirePolicy(sha.test(base) && (head === "HEAD" || sha.test(head)), "INVALID_REVISION");
    if (head === "HEAD") head = git("rev-parse", "--verify", "HEAD").toString().trim();
    for (const rev of [base, head]) {
      requirePolicy(sha.test(rev) && git("rev-parse", "--verify", rev + "^{commit}").toString().trim() === rev,
        "INVALID_COMMIT");
    }
    git("merge-base", "--is-ancestor", base, head);

    const blob = (commit: string, path: string) => git("cat-file", "blob", commit + ":" + path);
    const diff = git("diff-tree", "--no-commit-id", "--raw", "--no-renames", "--ignore-submodules=none",
      "-r", "-z", base, head).toString().split("\0");
    const files = new Map<string, string>();
    for (let i = 0; i < diff.length - 1; i += 2) {
      const [before, after, , , status] = diff[i].split(" ");
      requirePolicy(after === "100644" && ((before === ":000000" && status === "A") ||
        (before === ":100644" && status === "M")), "UNSUPPORTED_CHANGE");
      files.set(diff[i + 1], status);
    }
    function consume(path: string, status: "A" | "M") {
      requirePolicy(files.get(path) === status, "UNEXPECTED_DIFF");
      files.delete(path);
    }

    const v2 = files.has(observationsIndex);
    const manifestPath = v2 ? observationsIndex : index;
    consume(manifestPath, "M");
    const prior = manifest(blob(base, manifestPath).toString());
    const next = manifest(blob(head, manifestPath).toString());
    requirePolicy(prior.length > 0 && next.length > prior.length &&
      prior.every((ref, i) => ref === next[i]), "NOT_APPEND_ONLY");
    const batches = next.slice(prior.length);
    if (v2) {
      for (const ref of batches) consume(observations + "/" + ref + ".json", "A");
      requirePolicy(!files.size, "OUTSIDE_SCOPE");

      // The extractor reads the local data tree. Keep that tree on the trusted
      // base, including ignored files that could otherwise supply a new source.
      const inputs = ["content/data", "data-archive/sources", observations];
      requirePolicy(realpathSync(cwd) === process.cwd() &&
        git("rev-parse", "--show-toplevel").toString().trim() === process.cwd() &&
        git("rev-parse", "--verify", "HEAD").toString().trim() === base, "TRUSTED_BASE_REQUIRED");
      requirePolicy(!git("status", "--porcelain=v1", "--ignored", "--untracked-files=all", "--", ...inputs).length &&
        git("ls-files", "-v", "-z", "--", ...inputs).toString().split("\0").every(s => !s || s.startsWith("H ")),
        "DIRTY_BASE_INPUTS");

      const state = verifyObservations(observations);
      for (const ref of batches) {
        const bytes = blob(head, observations + "/" + ref + ".json");
        requirePolicy(bytes.length <= 2 * 1024 * 1024, "OVERSIZED_BATCH");
        const raw = bytes.toString("utf8");
        requirePolicy(bytes.equals(Buffer.from(raw)), "INVALID_ENCODING");
        // Only coordinates come from the PR. Regenerate every byte, including
        // editorial snapshots, archive pointers and values, from the base.
        // Replay validates each value against the trusted connector's type
        // before comparing the full bilingual payload byte for byte.
        replayObservation(state, ref, raw, false);
      }
      return { eligible: true, v: 2, base, head, batches, archives: [] };
    }
    const added = batches.map((ref, i) => {
      const path = series + "/" + ref + ".json";
      consume(path, "A");
      return readBatch(blob(head, path), ref, next[prior.length + i - 1]);
    });

    const archives: string[] = [];
    for (const role of ["source", "control"] as const) {
      const url = sources[role];
      const folder = "data-archive/sources/" + hash(url) + "/";
      const path = folder + "meta.json";
      if (!files.has(path)) continue;
      consume(path, "M");
      const { history, ...priorCapture } = JSON.parse(blob(base, path).toString());
      const raw = blob(head, path).toString();
      const { captured_at, content_sha256, file } = JSON.parse(raw);
      requirePolicy(typeof captured_at === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{6})?Z$/.test(captured_at) &&
        Date.parse(captured_at) > Date.parse(priorCapture.captured_at) && typeof file === "string" &&
        /^\d{4}-\d\d-\d\d(?:-\d{3,})?\.(html|txt)\.gz$/.test(file) && file.startsWith(captured_at.slice(0, 10)) &&
        digest(content_sha256) && ![...history, priorCapture].some(item => item.content_sha256 === content_sha256),
        "INVALID_CAPTURE");
      const expected = {
        original_url: url, final_url: url, http_status: 200, captured_at, content_sha256, file,
        history: [...history, priorCapture],
        ...(file.endsWith(".txt.gz") ? { text_sha256: content_sha256 } : {}),
        figure_ids: [],
      };
      requirePolicy(raw === JSON.stringify(expected, null, 2) + "\n", "INVALID_HISTORY");
      consume(folder + file, "A");
      const body = gunzipSync(blob(head, folder + file), { maxOutputLength: 5_000_000 });
      const table = JSON.parse(body.toString());
      requirePolicy(hash(body) === content_sha256 && table.source === "ESTAT" &&
        table.extension.id === "ISOC_E_AITS" && table.extension.lang === (role === "source" ? "EN" : "FR") &&
        added.some(batch => batch[role] === content_sha256 && batch.updated === table.updated &&
          (role !== "source" || batch.capturedAt === captured_at)), "UNUSED_OR_INVALID_ARCHIVE");
      archives.push(content_sha256);
    }
    requirePolicy(!files.size, "OUTSIDE_SCOPE");
    return { eligible: true, base, head, batches, archives };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { eligible: false, reason: /^[A-Z_]+$/.test(message) ? message : "INVALID_INPUT_OR_GIT_HISTORY" };
  }
}

if (import.meta.main) {
  const [base, head, ...extra] = Bun.argv.slice(2);
  const result = extra.length ? { eligible: false, reason: "INVALID_ARGUMENTS" } : classify(base, head);
  console.log(JSON.stringify(result));
  if (!result.eligible) process.exitCode = 1;
}
