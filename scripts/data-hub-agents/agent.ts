import { Database } from "bun:sqlite";
import { tmpdir } from "node:os";
import {
  linkSync,
  rmSync,
  realpathSync,
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  asCoordinate,
  cellKey,
  metric,
  type Batch,
  type Cell,
  type Observation,
} from "../../src/lib/enterprise-series";
import {
  applyBatch,
  batchBytes,
  hash,
  readRevisions,
  revisionPattern,
  seriesDir,
} from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import { discover, plan, schema, measures, verifyObservations } from "./observations";
import contract from "./contract.json";
import { editorialChecks, evidence } from "./eurostat";
import { Journal } from "./journal";

type Evidence = ReturnType<typeof evidence>;
type Checks = ReturnType<typeof editorialChecks>;
const encode = (value: unknown) => JSON.stringify(value) + "\n";

function parse(line: string) {
  const p = JSON.parse(line);
  if (
    !p ||
    typeof p !== "object" ||
    Object.keys(p).some((k) => !Object.hasOwn(contract.properties, k)) ||
    p.v !== contract.properties.v.const ||
    p.metric !== metric ||
    typeof p.geo !== "string" ||
    typeof p.size !== "string" ||
    !Number.isInteger(p.year) ||
    ("tech" in p && typeof p.tech !== "string") ||
    !(p.expected === null || (typeof p.expected === "string" && revisionPattern.test(p.expected)))
  )
    throw Error("BAD_REQUEST");
  const key = cellKey({ ...p, tech: p.tech ?? "ANY" });
  asCoordinate(key);
  return { key, expected: p.expected as string | null };
}

function conflict(key: string, value: number, checks: Checks) {
  const locked = checks.values.get(key);
  return checks.held.get(key) ?? (locked !== undefined && value !== locked ? "EDITORIAL_MISMATCH" : null);
}

export function propose(lines: string[], input: Evidence, current: Map<string, Observation>, checks: Checks) {
  const changes = new Map<string, Cell>();
  const decisions = lines.map((line, i) => {
    const number = i + 1;
    let request;
    try {
      request = parse(line);
    } catch {
      return { number, status: "REJECT_SCHEMA" };
    }
    const { key, expected } = request;
    const before = current.get(key);
    const cell = input.cells.get(key);
    const result = { number, key, revision: before?.batch ?? null };
    if (!cell) return { ...result, status: input.holds.get(key) ?? "MISSING" };
    const [value, flag] = cell;
    const reason = conflict(key, value, checks);
    if (reason) return { ...result, status: reason, value };
    if (changes.has(key)) return { ...result, status: "DUPLICATE" };
    if (before && before.value === value && before.flag === flag)
      return { ...result, status: "UNCHANGED", value };
    if ((before?.batch ?? null) !== expected) return { ...result, status: "REBASE" };
    if (before && Date.parse(input.proof.updated) <= Date.parse(before.updated))
      return { ...result, status: "HOLD_REVISION" };
    changes.set(key, cell);
    return { ...result, status: before ? "UPDATE" : "ADD", value };
  });
  return { changes, decisions };
}

function batch(parent: string | null, input: Evidence, changes: Map<string, Cell>): Batch {
  const cells = Object.fromEntries([...changes.keys()].sort().map((key) => [key, changes.get(key)!]));
  return { v: 1, parent, ...input.proof, cells };
}

/** Replay every immutable change from the original response bytes, without trusting the writer. */
export function verify(dir = seriesDir, checkCurrent = true) {
  const versions = readRevisions(dir);
  const rows = new Map<string, Observation>();
  let parent = null;
  const checks = editorialChecks();
  // The verifier only needs one source edition at a time.
  let previousProof: { id: string; input: Evidence } | undefined;
  for (const ref of versions) {
    const raw = batchBytes(ref, dir);
    const stored: Batch = JSON.parse(raw);
    const id = stored.source + "/" + stored.control;
    if (id !== previousProof?.id) previousProof = { id, input: evidence(stored.source, stored.control) };
    const { input } = previousProof;
    const changes = new Map<string, Cell>();
    for (const [key, cell] of Object.entries(stored.cells)) {
      const expected = input.cells.get(key),
        previous = rows.get(key);
      if (!expected || !isDeepStrictEqual(cell, expected) || checks.held.has(key))
        throw Error("No matching primary evidence for " + key);
      if (
        previous &&
        ((previous.value === cell[0] && previous.flag === cell[1]) ||
          Date.parse(input.proof.updated) <= Date.parse(previous.updated))
      )
        throw Error("Replayed or stale change for " + key);
      changes.set(key, cell);
    }
    if (!changes.size || raw !== encode(batch(parent, input, changes)))
      throw Error("Noncanonical batch " + ref);
    applyBatch(rows, stored, ref);
    parent = ref;
  }
  if (checkCurrent)
    for (const [key, value] of checks.values) {
      if (rows.has(key) && rows.get(key)!.value !== value)
        throw Error("Published data conflicts with " + key);
    }
  return { rows, versions };
}

// A crash can strand only the scratch file. Never expose a partial batch
// at its permanent, content-addressed name. A hard link refuses replacement.
function writeOnce(path: string, raw: string, scratch: string) {
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") !== raw) throw Error("Refusing to overwrite an existing batch");
    return;
  }
  writeFileSync(scratch, raw, { flag: "wx", flush: true });
  linkSync(scratch, path);
  rmSync(scratch);
}

export function publish(
  dir: string,
  dbPath: string,
  prior: string[],
  input: Evidence,
  changes: Map<string, Cell>,
) {
  const raw = encode(batch(prior.at(-1) ?? null, input, changes));
  return publishBatch(dir, dbPath, prior, raw);
}
export function publishBatch(dir: string, dbPath: string, prior: string[], raw: string) {
  const ref = hash(raw);
  // Serialize all writers to a checkout, even with separate journals. SQLite
  // releases the lock on process death. A retry reuses staged bytes and receipt.
  const lock = new Database(join(tmpdir(), "tvc-data-" + hash(realpathSync(dir)) + ".sqlite"));
  try {
    lock.run("PRAGMA busy_timeout = 5000");
    return lock
      .transaction(() => {
        if (!isDeepStrictEqual(readRevisions(dir), prior)) throw Error("Manifest advanced, retry");
        const journal = new Journal(dbPath);
        const temp = join(dir, ".publish.tmp");
        try {
          // Reclaim the previous worker's partial batch or manifest under the lock.
          rmSync(temp, { force: true });
          writeOnce(join(dir, ref + ".json"), raw, temp);
          journal.observe(ref, raw);
          writeFileSync(temp, encode([...prior, ref]), { flag: "wx", flush: true });
          renameSync(temp, join(dir, "index.json"));
          return ref;
        } finally {
          journal.close();
          rmSync(temp, { force: true });
        }
      })
      .immediate();
  } finally {
    lock.close();
  }
}

export function missingCells(input: Evidence, current: Map<string, Observation>) {
  // A sparse response can drop a cell without adding a status flag.
  return [...current.keys()].filter((key) => !input.cells.has(key) && !input.holds.has(key));
}

async function main() {
  const [mode = "--plan", dbPath, ...extra] = Bun.argv.slice(2);
  const filter = mode === "--discover" && dbPath === "--dataset" && extra.length === 1 ? extra[0] : undefined;
  const protocol =
    mode === "--discover" && extra.length === 0 && (dbPath === "--v1" || dbPath === "--v2") ? dbPath : null;
  if (!protocol && !filter && (extra.length || (mode === "--apply" ? !dbPath : !!dbPath)))
    throw Error("Expected --apply <journal.sqlite> or one read-only option");
  if (mode === "--describe") return console.log(JSON.stringify({ oneOf: [contract, schema], measures }));
  if (mode === "--apply" || mode === "--plan") return requests(mode, dbPath);
  if (mode !== "--discover" && mode !== "--check") throw Error("Unknown agent command");
  if (protocol !== "--v1") {
    const state = verifyObservations(observationsDir, mode === "--check");
    if (mode === "--discover") {
      for (const request of discover(state, filter)) console.log(JSON.stringify(request));
      if (protocol === "--v2" || (filter && filter !== "adoption-ia-entreprise")) return;
    }
    if (mode === "--check")
      console.log(
        "[ok] " +
          state.groups.size +
          " measures, " +
          [...state.groups.values()].reduce((n, g) => n + g.rows.size, 0) +
          " observations, all datasets in both languages",
      );
  }
  const { rows, versions } = verify(seriesDir, mode === "--check");
  if (mode === "--check") {
    const files = readdirSync(seriesDir);
    if (
      !versions.length ||
      files.length !== versions.length + 1 ||
      readFileSync(join(seriesDir, "index.json"), "utf8") !== encode(versions)
    )
      throw Error("Missing, orphaned or noncanonical series files");
    return console.log(
      `[ok] immutable batches: ${versions.length}, ${rows.size} observations verified against both Eurostat responses`,
    );
  }
  const input = evidence();
  const checks = editorialChecks();
  if (mode === "--discover") {
    for (const key of missingCells(input, rows)) console.error(JSON.stringify({ key, status: "MISSING" }));
    for (const [key, status] of input.holds) console.error(JSON.stringify({ key, status }));
    for (const [key, [value, flag]] of input.cells) {
      const current = rows.get(key);
      const reason = conflict(key, value, checks);
      if (reason) {
        console.error(JSON.stringify({ key, status: reason }));
        continue;
      }
      if (current?.value === value && current.flag === flag) continue;
      console.log(JSON.stringify({ v: 1, metric, ...asCoordinate(key), expected: current?.batch ?? null }));
    }
    return;
  }
}

async function requests(mode: "--plan" | "--apply", dbPath?: string) {
  const lines = (await Bun.stdin.text()).split(/\r?\n/).filter((s) => s.trim());
  const parsed = lines.map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      return null;
    }
  });
  const modern = parsed.map((p) => p?.v === 2);
  if (mode === "--apply" && modern.includes(true) && parsed.some((p) => p?.v === 1))
    throw Error("Separate v1 and v2 into independent PRs before applying");

  // The two publication streams share a journal but have independent evidence.
  // An incomplete Eurostat refresh must not stall unrelated datasets.
  const legacy = parsed.map((p) => p?.v === 1);
  let eurostat: ReturnType<typeof propose>["decisions"] = [];
  if (legacy.includes(true)) {
    const { rows, versions } = verify(seriesDir, false);
    const input = evidence();
    const { changes, decisions } = propose(
      lines.filter((_, i) => legacy[i]),
      input,
      rows,
      editorialChecks(),
    );
    eurostat = decisions;
    const ref =
      mode === "--apply" && dbPath && changes.size
        ? publish(seriesDir, dbPath, versions, input, changes)
        : null;
    console.error(JSON.stringify({ mode, changes: changes.size, ref, proof: input.proof }));
  }
  let observations: ReturnType<typeof plan>["decisions"] = [];
  if (modern.includes(true)) {
    const state = verifyObservations();
    const { decisions, raw } = plan(
      state,
      parsed.filter((_, i) => modern[i]),
    );
    observations = decisions;
    const ref =
      mode === "--apply" && dbPath && raw ? publishBatch(observationsDir, dbPath, state.prior, raw) : null;
    console.error(
      JSON.stringify({
        mode,
        v: 2,
        changes: decisions.filter((d) => d.status === "ADD" || d.status === "UPDATE").length,
        ref,
      }),
    );
  }
  let a = 0,
    b = 0;
  const results = modern.map((isV2, i) => ({
    ...(isV2 ? observations[a++] : legacy[i] ? eurostat[b++] : { status: "REJECT_SCHEMA" }),
    number: i + 1,
  }));
  for (const result of results) console.log(JSON.stringify(result));
  if (results.some(({ status }) => !["UNCHANGED", "ADD", "UPDATE", "DUPLICATE"].includes(status)))
    process.exitCode = 2;
}

if (import.meta.main) await main();
