#!/usr/bin/env python3
"""Archive published sources. Only an editor can attest that a discovered replay shows a value."""

import argparse
import csv
import gzip
import io
import json
import os
import re
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

import source_store
from archives import DATA, HISTORICAL, Queue, generic_redirect, lookup, policy, published, save, snapshot
from collectors import SourceFailure, Web, _CHALLENGE_RE
from daily_watch import Runtime, load_state, write_atomically

FIELDS = ["archive_url", "archived_at", "archived_source"]


def inventory(data):
    by_url = defaultdict(dict)
    for path, row in published(data):
        by_url[row["url"]][path.parent.name, row["id"]] = row
    for path in sorted(data.glob("*/history.csv")):
        with path.open(newline="", encoding="utf-8") as file:
            for line in csv.DictReader(file):
                key = (path.parent.name, line["id"])
                kind = "release" if "chapter" in line else (
                    "api-history" if line["id"].startswith("prix-hist-") else "api"
                )
                by_url[line["source_url"]].setdefault(key, {**line, "kind": kind})
    return by_url


def update_json(text, changes):
    """Edit just the source fields, retaining the file's own number and whitespace formats."""
    original = json.loads(text)
    for chapter in original["chapters"]:
        for row in chapter["stats"]:
            proof = changes.get((row["id"], row["url"]))
            if not proof:
                continue
            start = text.index('"id": ' + json.dumps(row["id"]))
            pattern = r'(?m)^( +)"url": ' + re.escape(json.dumps(row["url"], ensure_ascii=False)) + r',\n'
            pattern += r'(?: +"(?:archive_url|archived_at|archived_source)": .*?,\n)*'
            fields = {"url": row["url"], **proof}
            def replace(match):
                return "".join(f'{match[1]}"{k}": {json.dumps(v, ensure_ascii=False)},\n'
                               for k, v in fields.items())
            text = text[:start] + re.sub(pattern, replace, text[start:], count=1)
            for key in FIELDS:
                row.pop(key, None)
            row.update(proof)
    if json.loads(text) != original:
        raise ValueError("unexpected source format, refusing to write")
    return text


def update_csv(text, changes):
    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)
    changed = False
    for row in rows:
        proof = changes.get((row["id"], row["source_url"]))
        if proof:
            row.update(proof, archived_source="true" if proof.get("archived_source") else "")
            changed = True
    if not changed:
        return text
    header = [key for key in reader.fieldnames if key not in FIELDS]
    at = header.index("source_url") + 1
    header[at:at] = FIELDS
    output = io.StringIO()
    writer = csv.DictWriter(output, header, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return output.getvalue()


def apply(data, updates):
    files = {}
    for dataset, changes in updates.items():
        for path in (data / dataset).iterdir():
            if path.name not in {"fr.json", "en.json", "history.csv"}:
                continue
            text = path.read_text(encoding="utf-8")
            rewrite = update_csv if path.suffix == ".csv" else update_json
            result = rewrite(text, changes)
            if result != text:
                files[path] = result
    for path, result in files.items():
        write_atomically(path, result)


def probe(web, url, queue):
    def send():
        page = web.get_once(url)
        return page, page.status, page.retry_after

    try:
        page = queue.run(url, send)
        if page is None:
            return queue.status[urlsplit(url).hostname], None
    except SourceFailure as error:
        return error.code, None
    if page.status != 200:
        return f"HTTP {page.status}", None
    if generic_redirect(url, page.url):
        return "generic redirect to " + page.url, None
    if not page.content or _CHALLENGE_RE.search(page.text):
        return "unreadable", None
    return "live", page


def main(argv=None, data=DATA, web=None, queue=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="probe and search only, no saves or writes")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--url", action="append", default=[], help="exact published URL, repeatable")
    parser.add_argument("--dataset")
    parser.add_argument("--id", action="append", default=[])
    parser.add_argument("--runtime-dir", type=Path, default=os.getenv("DATA_HUB_WATCH_RUNTIME") or Path(__file__).parent)
    parser.add_argument("--from-watch", action="store_true", help="apply recorded captures offline")
    parser.add_argument("--missing-value", action="store_true", help="look up a vanished line on a live page")
    parser.add_argument("--verified", help="exact replay URL verified for one --dataset and --id")
    args = parser.parse_args(argv)
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    if (args.verified or args.missing_value) and (not args.dataset or len(args.id) != 1 or args.from_watch):
        parser.error("--verified requires one dataset and one ID and an online lookup")
    sources = inventory(data)
    if set(args.url) - sources.keys():
        parser.error("unknown --url, specify an exact source in the inventory")
    saved = {}
    readings = {}
    if args.from_watch:
        state = load_state(Runtime(args.runtime_dir))
        if not state:
            parser.error("watch state missing")
        for entry in state["sources"].values():
            for url, path in entry.get("snapshots", {}).items():
                proof = entry.get("captures", {}).get(url)
                if proof and proof["snapshot"] == path and not entry.get("failure"):
                    readings[url.rstrip("/")] = args.runtime_dir / path
                    saved[url.rstrip("/")] = {k: proof[k] for k in FIELDS[:2]}
    updates = defaultdict(dict)
    web, queue = web or Web(), queue or Queue()
    count = 0
    for url in dict.fromkeys(args.url or sources):
        if args.limit and count >= args.limit:
            break
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.username or parts.hostname in {"archive.ph", "arquivo.pt", "web.archive.org"}:
            continue
        rows = {key: row for key, row in sources[url].items()
                if (not args.dataset or key[0] == args.dataset) and (not args.id or key[1] in args.id)}
        if not rows:
            continue
        candidates = []
        proof = None
        dead = False
        missing = False
        if args.from_watch:
            proof = saved.get(url.rstrip("/"))
            if not proof:
                continue
            status = "watch"
            if not args.dry_run and not (source_store.folder(url) / "meta.json").exists():
                path = readings[url.rstrip("/")]
                meta = json.loads(path.read_text())
                stamp = datetime.strptime(meta["read_at"], "%Y%m%dT%H%M%S%fZ").replace(tzinfo=UTC)
                source_store.store(url, gzip.decompress((path.parent / meta["file"]).read_bytes()),
                                   stamp, meta["read_url"], 200, sources[url].values(), proof["archive_url"])
        else:
            status, page = probe(web, url, queue)
            if page and args.verified and not args.missing_value:
                parser.error("source is live, use --missing-value only after checking the figure")
            if page and not args.missing_value:
                if not args.dry_run:
                    now = datetime.now(UTC)
                    snapshot(args.runtime_dir, url, page.content, now, page.url)
                    proof = save(queue, url)
                    source_store.store(url, page.content, now, page.url, page.status,
                                       sources[url].values(), proof and proof["archive_url"])
                status += " | would request Wayback capture" if args.dry_run else (
                    " | " + proof["archive_url"] if proof else " | local only, retry capture"
                )
            else:
                if page:
                    status = "reported missing value"
                dead = True
                missing = status.startswith(("HTTP 404", "HTTP 410", "generic redirect", "reported missing"))
                queue.status.clear()
                candidates = lookup(queue, url)
                status += " | " + ", ".join(f"{host} {code}" for host, code in queue.status.items())
                status += f" | {len(candidates)} candidates"
                proof = next((p for p in candidates if p["archive_url"] == args.verified), None)
        count += 1
        print(f"{url} | {status}")
        for candidate in candidates:
            print("  candidate " + candidate["archive_url"])
        for (dataset, identifier), row in rows.items():
            historical = row["kind"] in HISTORICAL
            chosen = proof
            if dead:
                if not historical:
                    chosen = None
                elif args.verified and args.verified == row.get("archive_url"):
                    chosen = {k: row[k] for k in FIELDS[:2]}
                decision = policy({**row, **chosen, "archived_source": True}) if chosen else policy(row)
                if not historical and not missing:
                    decision = "retry source"
                replay = row.get("archive_url") or ""
                print(f"  {dataset}/{identifier} | {decision} {replay}".rstrip())
            elif historical and row.get("archive_url"):
                # Never replace historical evidence with today's version of a shared price page.
                continue
            elif chosen and row.get("archived_at") and (
                datetime.fromisoformat(row["archived_at"]) >= datetime.fromisoformat(chosen["archived_at"])
            ):
                continue  # the publication may be newer than the watch state
            if chosen and dead and not args.dry_run:
                replay = chosen["archive_url"]
                replay_status, copy = probe(web, replay, queue)
                if not copy or copy.url.rstrip("/") != replay.rstrip("/"):
                    parser.error(f"verified replay unavailable or redirected: {replay_status}")
                source_store.store(url, copy.content, datetime.now(UTC), copy.url, copy.status,
                                   sources[url].values(), replay)
            if chosen:
                updates[dataset][identifier, url] = {**chosen, **({"archived_source": True} if dead else {})}
    if args.verified and not any(p["archive_url"] == args.verified for rows in updates.values() for p in rows.values()):
        parser.error("verified candidate not found for this historical item")
    if not args.dry_run:
        apply(data, updates)
    print(f"{'Dry run' if args.dry_run else 'Backfill'} | {count} URLs | {sum(map(len, updates.values()))} row updates")


if __name__ == "__main__":
    main()
