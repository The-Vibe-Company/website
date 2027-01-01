# Data Hub agent protocol v1

The [operations guide](OPERATIONS.md) still governs the watch, current prices, editorial data and approvals. Only bots write changes. The first structured metric is `enterprise.ai_use`. It powers a comparison on the existing French and English adoption pages. All other series keep their current producer. This change does not schedule an external bot or enable merging.

## Ownership

| Input | Producer | Consumer |
|---|---|---|
| `content/data/*/{fr,en}.json` and both `history.csv` files | Existing editorial and history bots | Existing pages, exports, search and editorial cross-checks |
| Two primary responses in `data-archive/sources` | Dave via `capture.py` | Offline replay in CI |
| [Observation request](../../scripts/data-hub-agents/contract.json) | Grok or any replacement bot | Dave via `data:agent` |
| `content/data-series/enterprise-ai` | Deterministic publisher | Server, API and catalogue |
| Persistent SQLite journal outside the checkout | One publication worker and its authenticated PR event adapter | Retry and deployment agents |
| Disposable SQLite catalogue outside the checkout | Any bot | Paged lookup, 25 matches at a time |

The watch keeps its read-only role. The external scheduler runs watch and discovery at 08:00 and 20:00 Europe/Paris and the separate full inventory on day one. Keep the existing fact-check and rejection logs. The PR worker must not mark a proposal published just because the watch closed an alert.

## First run and ordinary refresh

Use Bun from the repository root and Python 3.11+ with the [watch dependencies](../../scripts/data-hub-watch/requirements.txt). Set `STATE` to a persistent absolute directory outside the checkout. Give the worker its own private, backed-up volume. Never commit a database or request queue. Use a single writer checkout per run and serialize captures before publishing.

```bash
mkdir -p "$STATE"
bun run --silent data:agent --describe
bun run data:catalogue --build "$STATE/catalogue.sqlite"
bun run data:catalogue --query "$STATE/catalogue.sqlite" --locale fr --id prix-43
bun run data:catalogue --query "$STATE/catalogue.sqlite" --geo FR --tech ANY --year 2026 --size GE10
```

The catalogue validates translations, IDs, sources and dates. It returns editorial anchors for existing figures and a ready-to-submit `request` for neutral observations. A locale filter selects editorial rows. Rebuild after each fast-forward or publication.

```bash
python3 -B scripts/data-hub-agents/capture.py
bun run --silent data:agent --discover > "$STATE/requests.ndjson" 2> "$STATE/holds.ndjson"
bun run --silent data:agent --plan < "$STATE/requests.ndjson" > "$STATE/plan.ndjson"
bun run --silent data:agent --apply "$STATE/publication.sqlite" < "$STATE/requests.ndjson" > "$STATE/decisions.ndjson"
bun run data:agent-check
bun run data:freshness-check
bun run data-history:build --check
python3 -B scripts/data-hub-watch/check_archives.py
bun run test
bun run seo:check
```

Archive each run's files and stderr under its job ID before the next run. Abort downstream steps on failed capture. Retry transient errors with backoff and revisit unresolved holds at the next scheduled read. A changed capture with no eligible changes stays in the work area. No empty publication PR.

A bot can also submit one JSON object per line. This request is safe to replay.

```json
{"v":1,"metric":"enterprise.ai_use","geo":"ES","size":"GE10","year":2026,"expected":null}
```

The bot selects a coordinate. It cannot provide a value, URL, text, ID, command or permission. Omitted `tech` selects `ANY`. A new cell expects null. A revision expects that cell's last batch digest, even if another cell has a newer digest. The same value and flag yield `UNCHANGED`. A batch sorts keys and includes the previous edition, two proof hashes, source update time and original capture time. One SQLite lock serializes writers in the same local checkout. The manifest is replaced atomically. Identical retries reuse the existing bytes and journal entry.

| Result | Action |
|---|---|
| `ADD`, `UPDATE` | Plan only unless explicitly running `--apply`. Save the batch reference printed to stderr. |
| `DUPLICATE`, `UNCHANGED` | No second write. Keep the latest check in the operational log. |
| `REBASE`, stale manifest | Refresh the checkout, rebuild the catalogue and rerun discovery. |
| `REJECT_SCHEMA` | Re-read the contract and construct a new request. |
| `MISSING`, `SOURCE_MISMATCH`, `QUALITY_OR_MISSING`, `HOLD_REVISION`, `EDITORIAL_MISMATCH`, `CONFLICT_*` | Log the coordinate and evidence. Keep the previous dated value. Retry after new primary evidence. |

Exit 2 means at least one request was blocked. In apply mode the verified subset may already be staged on disk. Inspect every decision. A fatal error stops the run. After an interruption retry the same input on the same checkout before advancing the base. CI rejects orphan files, divergent checksums, broken parent links, repeated values and revisions without a newer source edition.

## Evidence and scope

The two reads come from **one publisher**, Eurostat [ISOC_E_AITS](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_e_aits?format=JSON&lang=EN). The verifier decodes the annual English table, then addresses each coordinate in the French table filtered to `PC_ENT`. Both reads must agree on edition, value, flag, sector `C10-T951_X_L` and unit. Only percentages of enterprises in this sector scope are admitted. A series break (`b`) stays visible. Other flags or missing values never become zero. A missing cell never deletes history.

The [2026 release](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2) and the table disagree for two EU totals, 2025 any use and 2026 text mining. The corresponding aggregates remain on hold. The other size classes can still support a comparison. The gap is the percentage for 250+ employees minus the percentage for 10-49. The comparison subtracts the EU gap, in percentage points at one decimal place. The EU includes its member states. No cross-year interpolation.

## Independent publication gate

Dave attaches the plan, rejected coordinates, source digests, changed keys, exact base and proposed commit to the PR. The merge bot must authenticate the PR author and event source, then run the following against the exact head. Run the classifier in a trusted base checkout containing both Git objects. A green classification workflow alone grants no permission.

```bash
bun run --silent data:policy "$BASE_SHA" "$HEAD_SHA"
```

Exit 1 or any failure means no automatic observation merge. The only eligible diff appends an immutable batch chain to the index and optionally adds its proved Eurostat captures with all prior metadata preserved. Existing editorial PRs keep their own rules. A new source, metric, workflow, formula, topic, structure, design or wording requires Stan's written approval for the specific change. A bot makes any edits.

After an eligible diff, check out that exact candidate in the verification job. Run offline replay, the other CI checks and an independent fresh read. Pass only the batch paths returned by the trusted classifier, for example for one digest:

```bash
python3 -B scripts/data-hub-agents/capture.py --verify "content/data-series/enterprise-ai/$BATCH.json"
```

This last command writes nothing. Any unavailable or changed source blocks automatic publication. Recheck that main, the PR head, approvals and required statuses still match before an external merge. The repository has no merge credentials, webhook integration or scheduler for this step.

## Reconciliation

The journal is created by the first non-empty apply. A trusted external adapter sends verified PR events as NDJSON to `bun run --silent data:journal "$STATE/publication.sqlite"`. Each event carries `ref` (batch SHA-256), `revision` (current integer) and `event`. The first revision is 0. For `pr`, `abandoned` and `merged`, include numeric `pr` and the 40-character `head` commit. Include `merge` on a merge event. Replaying a delivery is safe. A replaced head first abandons the previous attempt. Never infer a merge from a closed PR.

```bash
bun run data:journal "$STATE/publication.sqlite" --list
bun run data:journal "$STATE/publication.sqlite" --history "$BATCH"
bun run data:confirm "$STATE/publication.sqlite"
```

The deployment worker checks pending merged batches against the public receipt endpoint. An exact hash marks them published. An HTTP or network failure leaves them pending. Different bytes reopen the case. The next run retries that same merge until the bytes match or a new PR supersedes it. Exit 2 requires retry or reconciliation. The receipt proves the batch bytes, not a deployment's Git SHA. After loss of the journal, restore its backup and redeliver verified events. A fresh catalogue cannot reconstruct pending PRs. Correct published observations by appending evidence-backed revisions. Never rewrite a cited edition.

## Public interface and rollout

`/api/data-series/enterprise-ai` returns the dimensions and latest edition. Pass `geo=FR&year=2026&tech=ANY` for at most ten cells and add `format=csv` or `format=md` for exports. Pin `edition` to the manifest digest returned by the API (the last batch in the chosen prefix). The separate `receipt` parameter returns a single immutable batch. A comparison link stores the selection and edition in the page fragment. Filters create no extra sitemap entries. Existing JSON, CSV and Markdown dataset routes remain available.

Before enabling automatic publication, run two scheduled discovery cycles and one simulated monthly refresh in parallel with the existing flow. Compare both locales and every protected anchor and export. Exercise an abandoned PR, a changed base, a failed deployment and restored state. Add other metrics one at a time with fixtures, explicit dimensions, source conditions and approval. The existing price and release producers remain authoritative until migrated.
