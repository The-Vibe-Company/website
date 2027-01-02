# Data Hub agent protocol

Only bots write changes. The [operations guide](OPERATIONS.md) governs the watch, primary-source checks, editorial data and approvals. Every dataset now has a versioned series in both languages. Both hubs can open any series. V1 preserves the Eurostat comparison and its published citations. V2 adds a shared coordinate format for the entire catalogue. The external scheduler, PR adapter and merge permissions remain external.

## Coverage

| Dataset | V2 measurements | Primary evidence and limits |
|---|---|---|
| `prix-modeles-ia` | `pricing.input_usd`, `pricing.output_usd` | OpenAI, Anthropic, MiniMax and DeepSeek standard short-context tables. No inferred rates. |
| `benchmarks-modeles-ia` | `benchmarks.aa_index`, `benchmarks.hle_diamond`, `benchmarks.terminal_bench`, `benchmarks.frontier_code`, `benchmarks.arc_agi_2`, `benchmarks.arc_agi_3` | Artificial Analysis with configuration and index edition, ARC Prize with matching effort column. |
| `coding-agents` | `coding.monthly_usd` | Claude, GitHub and Devin plan tables. Billing terms remain in the description. |
| `prix-intelligence-ia` | `models.blended_usd` | Official model pricing plus matching Artificial Analysis configuration. Three input tokens per output token. Both proofs required. |
| `sorties-modeles-ia` | `releases.announcement` | Publisher publication date or first paper version. Both translations must agree. |
| `modeles-open-weight` | `models.total_parameters`, `models.active_parameters`, `models.open_index` | Model cards and Artificial Analysis. A disputed throughput stays separate from a valid score. |
| `adoption-ia-entreprise` | `insee.ai_adoption`, `insee.ai_barriers` | Insee ICT tables by sector, size and reason. Eurostat remains separately addressable in v1. |
| `ia-souveraine` | `commission.ai_sites` | European Commission named factories and antennas by country and type, with aggregate controls. |
| `cout-projet-ia` | `gartner.ai_spending` | Gartner worldwide spending forecasts, distinct from observed project costs. |

An observation is a measurement in a specific series. Some correspond to editorial figures. Never sum the two as unique statistics. The existing producers retain ownership of the editorial JSON, history, headlines and original IDs. Coverage of a dataset does not certify every legacy number. Each registered source has its own scope. Table connectors enumerate only recognized rows. A release or model that needs a new editorial identity first goes through the existing bot workflow.

## Ownership

| Input | Producer | Consumer |
|---|---|---|
| `content/data/*/{fr,en}.json` and both `history.csv` files | Existing editorial and history bots | Existing pages, exports, search and editorial cross-checks |
| Existing primary captures in `data-archive/sources` | Existing archive bot, separate from the watch | V2 connector replay |
| Two primary responses in `data-archive/sources` | Dave via `capture.py` | Offline replay in CI |
| [Observation request](../../scripts/data-hub-agents/contract.json) | Grok or any replacement bot | Dave via `data:agent` |
| V2 requests from `data:agent --discover --v2` | Grok or any replacement bot | Dave via `data:agent` |
| `content/data-series/observations` | Deterministic publisher | All hubs, datasets, API and catalogue |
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
bun run data:catalogue --query "$STATE/catalogue.sqlite" --metric gartner.ai_spending --key total.2027
bun run data:catalogue --query "$STATE/catalogue.sqlite" --geo FR --tech ANY --year 2026 --size GE10
```

The catalogue validates translations, IDs, sources and dates. It returns editorial anchors for existing figures and a ready-to-submit `request` for neutral observations. A locale filter selects editorial rows. Rebuild after each fast-forward or publication.

Run the v2 job after the normal bot has refreshed the primary archives in the base branch. The discovery step is offline. It cannot discover a new source reading until the source bot has captured it. A bot can inspect a single dataset with `--discover --dataset prix-modeles-ia`. The unfiltered `--discover` inventories both protocols. For publication, use separate queues, checkouts and PRs. Run the following in the v2 checkout. For a v1 checkout, first run `python3 -B scripts/data-hub-agents/capture.py` and substitute `--v1` for `--v2`.

```bash
bun run --silent data:agent --discover --v2 > "$STATE/requests.ndjson" 2> "$STATE/holds.ndjson"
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

The equivalent v2 request selects an existing connector and one stable key.

```json
{"v":2,"dataset":"prix-modeles-ia","metric":"pricing.input_usd","key":"deepseek-v4-pro","expected":null}
```

The bot selects a coordinate. It cannot supply a value, source URL, label, command or permission. The machine contract from `--describe` lists both schemas and all bilingual measure definitions. Each v2 request carries the last digest for this key, or null for a new key. The server derives display values from the same observation for both languages. The release includes the captured source digests and the relevant editorial fields, reused by reference on later unchanged snapshots. Replay reads the pinned bytes and these historical inputs. The independent scope gate instead rebuilds each candidate from the trusted base. A revised value requires newer evidence and no older input. Changes of identity, configuration or source trigger a hold. A withdrawn price stays reproducible in the dated series. The current editorial price list follows its separate removal rule. Existing links remain reproducible after a correction.

For v1, omitted `tech` selects `ANY`. A new cell expects null. A revision expects that cell's last batch digest, even if another cell has a newer digest. The same value and flag yield `UNCHANGED`. A batch sorts keys and includes the previous edition, two proof hashes, source update time and original capture time. One SQLite lock serializes writers in the same local checkout. The manifest is replaced atomically. Identical retries reuse the existing bytes and journal entry.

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

Exit 1 or any failure means no automatic observation merge. A v2 data PR can only append immutable batches and extend the corresponding index. Run from a clean checkout of the exact base SHA with both commits available. The gate regenerates every byte from already accepted captures and editorial inputs. Forged snapshots, altered source files, mixed protocols and code changes are outside the v2 path. A separate v1 PR may additionally include its proved Eurostat captures with all prior metadata preserved. Existing editorial PRs keep their own rules. A new source, metric, workflow, formula, topic, structure, design or wording requires Stan's written approval for the specific change. A bot makes any edits.

After an eligible diff, check out that exact candidate in the verification job. Run offline replay, the other CI checks and an independent fresh read. Pass only the batch paths returned by the trusted classifier, for example for one digest:

```bash
# V2 only, after the independent base check
bun run data:recheck "$BATCH"
# V1 only
python3 -B scripts/data-hub-agents/capture.py --verify "content/data-series/enterprise-ai/$BATCH.json"
```

Both commands are read-only. V2 re-extracts each selected fact from a fresh direct read. An unreachable publisher, redirect or changed value stops this step. A historical replay alone cannot authorize an automatic merge. Any unavailable or changed source blocks automatic publication. Recheck that main, the PR head, approvals and required statuses still match before an external merge. The repository has no merge credentials, webhook integration or scheduler for this step.

## Reconciliation

The journal is created by the first non-empty apply. A trusted external adapter sends verified PR events as NDJSON to `bun run --silent data:journal "$STATE/publication.sqlite"`. Each event carries `ref` (batch SHA-256), `revision` (current integer) and `event`. The first revision is 0. For `pr`, `abandoned` and `merged`, include numeric `pr` and the 40-character `head` commit. Include `merge` on a merge event. Replaying a delivery is safe. A replaced head first abandons the previous attempt. Never infer a merge from a closed PR.

```bash
bun run data:journal "$STATE/publication.sqlite" --list
bun run data:journal "$STATE/publication.sqlite" --history "$BATCH"
bun run data:confirm "$STATE/publication.sqlite"
```

The deployment worker checks pending merged batches against the public receipt endpoint. An exact hash marks them published. An HTTP or network failure leaves them pending. Different bytes reopen the case. The next run retries that same merge until the bytes match or a new PR supersedes it. Exit 2 requires retry or reconciliation. The receipt proves the batch bytes, not a deployment's Git SHA. After loss of the journal, restore its backup and redeliver verified events. A fresh catalogue cannot reconstruct pending PRs. Correct published observations by appending evidence-backed revisions. Never rewrite a cited edition.

## Public interface and rollout

`/api/data-series/observations?locale=en` lists the published measures, their datasets and the latest edition. Follow each returned `url` for the first page. Filter the index by `dataset`, or a measure by `q` or exact `key`. Each page holds at most eight rows. Follow `next` in JSON or the HTTP Link header in CSV and Markdown. Use `format=csv` or `format=md` to export the visible selection. Each exported row carries its primary links, replay URLs when applicable, proof digests, edition and a permanent link. The `#observations?` fragment restores the selected language page and edition without generating indexable query pages. The original 54 exports retain their bodies and link to their dataset's series index in the HTTP Link header. Use `?receipt=<sha256>` alone to retrieve a committed batch. The journal verifier selects the matching v1 or v2 endpoint automatically.

`/api/data-series/enterprise-ai` returns the dimensions and latest edition. Pass `geo=FR&year=2026&tech=ANY` for at most ten cells and add `format=csv` or `format=md` for exports. Pin `edition` to the manifest digest returned by the API (the last batch in the chosen prefix). The separate `receipt` parameter returns a single immutable batch. A comparison link stores the selection and edition in the page fragment. Filters create no extra sitemap entries. Existing JSON, CSV and Markdown dataset routes remain available.

Before enabling automatic publication, run two scheduled discovery cycles and one simulated monthly refresh in parallel with the existing flow. Compare both locales and every protected anchor and export. Exercise an abandoned PR, a changed base, a failed deployment and restored state. For a new measure, a bot adds a typed connector, bilingual labels and units, evidence fixtures and rejection tests, then obtains the required approval. Preserve historical extractors or explicitly version them when a definition changes. Replay must keep passing for all older batches. The existing price and release producers remain authoritative until migrated.
