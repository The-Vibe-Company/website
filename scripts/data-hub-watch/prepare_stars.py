"""Prepare a bilingual GitHub stars PR offline from one accepted watch reading."""
import gzip
import hashlib
import json
import os
import shutil
import tempfile
from datetime import UTC, date, datetime
from pathlib import Path

import source_store
from extractors import github_stars

REPOS = {"coding-19": "anomalyco/opencode", "coding-20": "openai/codex",
         "coding-21": "cline/cline", "coding-22": "Aider-AI/aider"}
RULES = Path("scripts/data-hub-agents/citation-rules/coding-agents")
DATA = Path("content/data/coding-agents")
ARCHIVE = Path("data-archive/sources")
MONTHS = {
    "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(),
    "en": "January February March April May June July August September October November December".split(),
}


def citation_day(day, locale):
    month = MONTHS[locale][day.month - 1]
    if locale == "fr":
        return f"{'1er' if day.day == 1 else day.day} {month} {day.year}"
    return f"{month} {day.day}, {day.year}"


def update(row, locale, count, day):
    previous = date.fromisoformat(row["checkedAt"])
    if day < previous:
        raise ValueError("older than published reading")
    separator = " " if locale == "fr" else ","
    old = format(row["valueInput"], ",").replace(",", separator)
    new = format(count, ",").replace(",", separator)
    for key in ("figure", "citationText", "citationMarkdown"):
        if row[key].count(old) != 1:
            raise ValueError(f"unexpected {key} for {row['id']}")
        row[key] = row[key].replace(old, new)
        if key != "figure":
            stamp = citation_day(previous, locale)
            if row[key].count(stamp) != 1:
                raise ValueError(f"unexpected citation date for {row['id']}")
            row[key] = row[key].replace(stamp, citation_day(day, locale))
    row.update(checkedAt=day.isoformat(), valueInput=count)


def snapshots(runtime):
    state = json.loads((runtime / "state/state.json").read_text())
    paths = state["sources"]["github_stars"]["snapshots"]
    for repo in REPOS.values():
        url = "https://github.com/" + repo
        path = runtime / paths[url]
        record = json.loads(path.read_text())
        stamp = datetime.strptime(record["read_at"], "%Y%m%dT%H%M%S%fZ").replace(tzinfo=UTC)
        body = gzip.decompress((path.parent / record["file"]).read_bytes())
        if (record["url"] != url or record["read_url"] != url
                or hashlib.sha256(body).hexdigest() != record["sha256"]):
            raise ValueError(f"invalid snapshot for {repo}")
        yield repo, (stamp, body)


def install(root, stage, files):
    """Each replacement is atomic. Keep the original inodes for rollback on error."""
    installed = []
    created = []
    try:
        for name in files:
            target = root / name
            if not target.parent.exists():
                target.parent.mkdir()
                created.append(target.parent)
            backup = stage / "before" / name
            if target.exists():
                backup.parent.mkdir(parents=True, exist_ok=True)
                os.link(target, backup)
            os.replace(stage / name, target)
            installed.append(name)
    except BaseException:
        for name in reversed(installed):
            backup = stage / "before" / name
            if backup.exists():
                os.replace(backup, root / name)
            else:
                (root / name).unlink()
        for directory in created:
            directory.rmdir()
        raise


def prepare(root, readings):
    datasets = {}
    for locale in MONTHS:
        raw = (root / DATA / f"{locale}.json").read_text()
        dataset = json.loads(raw)
        if json.dumps(dataset, ensure_ascii=False, indent=2) != raw:
            raise ValueError(f"unexpected formatting in {locale}")
        datasets[locale] = dataset

    with tempfile.TemporaryDirectory(dir=root) as temp:
        stage = Path(temp)
        # Preserve history and aggregate budgets. The store replaces files by rename.
        shutil.copytree(root / ARCHIVE, stage / ARCHIVE, copy_function=os.link)
        (stage / RULES).mkdir(parents=True)
        (stage / DATA).mkdir(parents=True)
        files = []
        pins = []
        for ident, repo in REPOS.items():
            url = "https://github.com/" + repo
            stamp, body = readings[repo]
            count, passage = github_stars(body, repo)
            rows = []
            for locale, dataset in datasets.items():
                row, = [r for c in dataset["chapters"] for r in c["stats"] if r["id"] == ident]
                if row["url"] != url:
                    raise ValueError(f"wrong repository for {ident}")
                update(row, locale, count, stamp.date())
                rows.append(row)
            directory = ARCHIVE / source_store.folder(url).name
            meta_path = directory / "meta.json"
            if (stage / meta_path).exists():
                old = json.loads((stage / meta_path).read_text())
                if stamp < datetime.fromisoformat(old["captured_at"]):
                    raise ValueError(f"stale snapshot for {repo}")
            meta = source_store.store(url, body, stamp, url, 200, rows, structured=True,
                                      tool="http", pin_time=True, sources=stage / ARCHIVE)
            capture = directory / meta["file"]
            if gzip.decompress((stage / capture).read_bytes()) != body:
                raise ValueError(f"invalid archive for {repo}")
            if not (root / capture).exists():
                files.append(capture)
            if not (root / meta_path).exists() or not (stage / meta_path).samefile(root / meta_path):
                files.append(meta_path)
            fixture = RULES / f"{ident}.txt"
            (stage / fixture).write_bytes(passage)
            files.append(fixture)
            pins.append(dict(id=ident, repository=repo, value=count,
                             sha256=hashlib.sha256(passage).hexdigest(),
                             archive=dict(digest=meta["content_sha256"], capturedAt=meta["captured_at"])))
        (stage / RULES / "stars.json").write_text(json.dumps(pins, indent=2) + "\n")
        files.append(RULES / "stars.json")
        for locale, dataset in datasets.items():
            path = DATA / f"{locale}.json"
            (stage / path).write_text(json.dumps(dataset, ensure_ascii=False, indent=2))
            files.append(path)
        install(root, stage, files)


if __name__ == "__main__":
    prepare(source_store.ROOT, dict(snapshots(Path(os.environ["DATA_HUB_WATCH_RUNTIME"]))))
