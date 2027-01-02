"""Offline release gate for the source copies referenced by Data Hub JSON and CSV."""
import csv
import gzip
import hashlib
import json
from datetime import datetime
from pathlib import Path

import source_store
from archives import DATA, published


def references(data):
    for path, row in published(data):
        yield path, row, row["url"]
    for path in data.glob("*/history.csv"):
        with path.open(newline="", encoding="utf-8") as file:
            for row in csv.DictReader(file):
                yield path, row, row["source_url"]


def check(data=DATA):
    files = {}
    for path in source_store.SOURCES.glob("*/meta.json"):
        meta = json.loads(path.read_text())
        url = meta["original_url"]
        if path.parent != source_store.folder(url):
            raise ValueError(f"{path}: wrong URL hash")
        files[url] = set()
        for item in [*meta["history"], meta]:
            name = item["file"]
            stamp = item["captured_at"]
            if (item["original_url"] != url or not item["final_url"] or item["http_status"] != 200
                    or not stamp.endswith("Z") or not name.startswith(datetime.fromisoformat(stamp).date().isoformat())
                    or Path(name).name != name or not name.endswith((".html.gz", ".txt.gz", ".png.gz"))):
                raise ValueError(f"{path}: invalid capture metadata")
            source_store.validate_capture(item)
            if "markdown_file" in item:
                markdown = path.parent / item["markdown_file"]
                text = gzip.decompress(markdown.read_bytes())
                if not text.strip() or hashlib.sha256(text).hexdigest() != item["markdown_sha256"]:
                    raise ValueError(f"{markdown}: markdown hash mismatch")
            if "image_file" in item:
                image = path.parent / item["image_file"]
                png = gzip.decompress(image.read_bytes())
                if not png.startswith(b"\x89PNG\r\n\x1a\n") or hashlib.sha256(png).hexdigest() != item["image_sha256"]:
                    raise ValueError(f"{image}: invalid PNG or image hash mismatch")
            blob = path.parent / name
            body = gzip.decompress(blob.read_bytes())
            if name.endswith(".png.gz") and not body.startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError(f"{blob}: invalid PNG")
            key = "text_sha256" if name.endswith(".txt.gz") else "content_sha256"
            if not body or hashlib.sha256(body).hexdigest() != item[key]:
                raise ValueError(f"{blob}: content hash mismatch")
            files[url].add("data-archive/sources/" + path.parent.name + "/" + name)

    count = 0
    for path, row, url in references(data):
        local = [value.lstrip("/") for key, value in row.items()
                 if isinstance(value, str) and value and (value.lstrip("/").startswith("data-archive/")
                 or key in {"local_copy", "local_archive", "archive_path", "local_archive_path"})]
        if not (row.get("archive_url") or local):
            continue
        if not files.get(url) or any(ref not in files[url] for ref in local):
            raise ValueError(f"{path} {row['id']}: missing capture for {url}")
        count += 1
    return len(files), count


if __name__ == "__main__":
    sources, rows = check()
    print(f"[ok] {sources} source folders verified, {rows} JSON/CSV references covered")
