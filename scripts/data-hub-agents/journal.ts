import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";

type PullRequest = { pr: number; head: string };
export type Signal = { ref: string; revision: number } & (
  | ({ event: "pr" | "abandoned" } & PullRequest)
  | ({ event: "merged"; merge: string } & PullRequest)
  | { event: "deployed"; merge: string; observedSha256: string }
);

export type Entry = {
  ref: string;
  payload: string;
  expectedSha256: string;
  revision: number;
  event: "observed" | Signal["event"];
  state: "proposed" | "in_pr" | "merged" | "published" | "reopened";
  pr: number | null;
  head: string | null;
  merge: string | null;
  observedSha256: string | null;
  recordedAt: string;
};

function validText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" && !value.includes("\0");
}

function validate(input: unknown): asserts input is Signal {
  if (!input || typeof input !== "object") throw new Error("INVALID_SIGNAL");
  const { ref, revision, event, pr, head, merge, observedSha256 } = input as Record<string, unknown>;
  const sha = (v: unknown) => typeof v === "string" && /^[a-f0-9]{40}$/.test(v);
  const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
  const fields = Object.keys(input).length;
  if (validText(ref) && integer(revision) && revision >= 0) {
    if (event === "deployed" && fields === 5 && sha(merge) &&
      typeof observedSha256 === "string" && /^[a-f0-9]{64}$/.test(observedSha256)) return;
    if (integer(pr) && pr > 0 && sha(head)) {
      if ((event === "pr" || event === "abandoned") && fields === 5) return;
      if (event === "merged" && fields === 6 && sha(merge)) return;
    }
  }
  throw new Error("INVALID_SIGNAL");
}

function matches(entry: Entry, signal: Signal) {
  if (entry.event !== signal.event) return false;
  if (signal.event === "deployed") {
    return entry.merge === signal.merge && entry.observedSha256 === signal.observedSha256;
  }
  return entry.pr === signal.pr && entry.head === signal.head &&
    (signal.event !== "merged" || entry.merge === signal.merge);
}

function nextState(entry: Entry, signal: Signal): Entry["state"] {
  if (signal.event === "pr") {
    if (entry.state === "proposed" || entry.state === "reopened") return "in_pr";
  } else if (signal.event === "deployed") {
    if ((entry.state === "merged" || entry.state === "published" || entry.state === "reopened") && signal.merge === entry.merge) {
      return signal.observedSha256 === entry.expectedSha256 ? "published" : "reopened";
    }
  } else if (entry.state === "in_pr" && entry.pr === signal.pr && entry.head === signal.head) {
    return signal.event === "merged" ? "merged" : "reopened";
  }
  throw new Error("INVALID_TRANSITION");
}

// Local, append-only reconciliation of reports from the PR and deployment bots.
// The journal neither approves a merge nor performs one. Each revision is scoped to one ref.
export class Journal {
  private readonly db: Database;

  constructor(path: string, create = true) {
    if (!validText(path)) throw new Error("MISSING_JOURNAL_PATH");
    this.db = new Database(path, { strict: true, readwrite: true, create });
    this.db.run("PRAGMA busy_timeout = 5000");
    this.db.run("PRAGMA foreign_keys = ON");
    this.db.run("PRAGMA synchronous = FULL");
    if (!create) return;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS proposals (
        ref TEXT PRIMARY KEY, payload TEXT NOT NULL, expectedSha256 TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS events (
        ref TEXT REFERENCES proposals(ref), revision INTEGER NOT NULL,
        event TEXT NOT NULL, state TEXT NOT NULL, pr INTEGER, head TEXT,
        "merge" TEXT, observedSha256 TEXT,
        recordedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        PRIMARY KEY(ref, revision)
      ) STRICT;
      CREATE VIEW IF NOT EXISTS journal AS SELECT * FROM proposals JOIN events USING(ref);
    `);
  }

  get(ref: string) {
    return this.db.query<Entry, [string]>(
      "SELECT * FROM journal WHERE ref = ? ORDER BY revision DESC LIMIT 1",
    ).get(ref);
  }

  list() {
    return this.db.query<Entry, []>(`
      SELECT * FROM journal AS j
      WHERE revision = (SELECT max(revision) FROM events WHERE ref = j.ref)
      ORDER BY ref
    `).all();
  }

  history(ref: string) {
    return this.db.query<Entry, [string]>(
      "SELECT * FROM journal WHERE ref = ? ORDER BY revision",
    ).all(ref);
  }

  // Payload is the exact canonical byte string the verifier must reproduce from published output.
  observe(ref: string, payload: string): Entry {
    if (!validText(ref) || !validText(payload)) throw new Error("INVALID_PROPOSAL");
    return this.db.transaction(() => {
      const current = this.get(ref);
      if (current) {
        if (current.payload !== payload) throw new Error("REF_CONFLICT");
        return current;
      }
      const digest = createHash("sha256").update(payload).digest("hex");
      this.db.query("INSERT INTO proposals VALUES (?, ?, ?)").run(ref, payload, digest);
      this.db.query(
        "INSERT INTO events(ref, revision, event, state) VALUES (?, 0, 'observed', 'proposed')",
      ).run(ref);
      return this.get(ref)!;
    }).immediate();
  }

  reconcile(signal: Signal): Entry {
    validate(signal);
    return this.db.transaction(() => {
      const { ref, revision, event } = signal;
      const current = this.get(ref);
      if (!current) throw new Error("UNKNOWN_REF");
      if (current.revision !== revision) {
        // A delivery can be retried after later transitions, including a reopen.
        const applied = this.db.query<Entry, [string, number]>(
          "SELECT * FROM journal WHERE ref = ? AND revision = ?",
        ).get(ref, revision + 1);
        if (applied && matches(applied, signal)) return current;
        throw new Error("STALE_REVISION");
      }
      const state = nextState(current, signal);
      this.db.query(`
        INSERT INTO events(ref, revision, event, state, pr, head, "merge", observedSha256)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        ref, revision + 1, event, state,
        event === "deployed" ? current.pr : signal.pr,
        event === "deployed" ? current.head : signal.head,
        event === "deployed" || event === "merged" ? signal.merge : null,
        event === "deployed" ? signal.observedSha256 : null,
      );
      return this.get(ref)!;
    }).immediate();
  }

  close() {
    this.db.close();
  }
}

if (import.meta.main) {
  const [path, mode, ref, ...rest] = Bun.argv.slice(2);
  if (!path || path.startsWith("--") || rest.length ||
    (mode === "--history" ? !ref : mode !== undefined && (mode !== "--list" || ref))) {
    throw new Error("Usage: bun journal.ts <db-path> [--list | --history <ref>]");
  }
  // Only ingestion initializes a journal. Missing state is never an empty queue.
  const journal = new Journal(path, false);
  try {
    if (mode === "--list") console.log(JSON.stringify(journal.list()));
    else if (mode === "--history") console.log(JSON.stringify(journal.history(ref)));
    else {
      for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
        if (!line.trim()) continue;
        try {
          console.log(JSON.stringify(journal.reconcile(JSON.parse(line))));
        } catch (error) {
          const reason = error instanceof Error && !(error instanceof SyntaxError) ? error.message : "INVALID_JSON";
          console.log(JSON.stringify({ error: reason }));
          process.exitCode = 1;
        }
      }
    }
  } finally {
    journal.close();
  }
}
