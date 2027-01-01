"""Version accepted response bodies separately from the watch's private runtime."""
import gzip
import hashlib
import json
import os
import subprocess
import tempfile
from datetime import UTC
from pathlib import Path

from extractors import blocks_text, html_blocks, looks_like_html

SOURCES = Path(__file__).resolve().parents[2] / "data-archive" / "sources"
FILE_LIMIT = 5_000_000
TOTAL_LIMIT = 50_000_000


def folder(url):
    return SOURCES / hashlib.sha256(url.encode()).hexdigest()


def write(path, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(content)
    os.replace(tmp.name, path)


def extracted(body):
    if body.startswith(b"%PDF"):
        return subprocess.run(["pdftotext", "-", "-"], input=body, capture_output=True,
                              check=True, timeout=30).stdout
    text = body.decode("utf-8", errors="replace")
    return blocks_text(html_blocks(text)).encode() if looks_like_html(text) else body


def store(url, body, now, final_url, status, rows, replay=None):
    """Keep immutable bodies. A second distinct reading on a UTC day gets a suffix."""
    if status != 200 or not body:
        raise ValueError(f"Not a successful reading of {url}")
    directory = folder(url)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / "meta.json"
    old = json.loads(path.read_text()) if path.exists() else {}
    cited = [r for r in rows if r.get("url", r.get("source_url")) == url]
    links = {r["archive_url"] for r in cited if r.get("archive_url")}
    if replay:
        links.add(replay)
    if not replay and old.get("archive_url"):
        links.add(old["archive_url"])
    digest = hashlib.sha256(body).hexdigest()
    meta = old.copy()
    if old and not (directory / old["file"]).is_file():
        raise FileNotFoundError(directory / old["file"])
    if old.get("content_sha256") != digest:
        stamp = now.astimezone(UTC)
        packed = gzip.compress(body, mtime=0)
        suffix = ".html.gz"
        size = sum(p.stat().st_size for p in SOURCES.glob("*/*"))
        if len(packed) > FILE_LIMIT or size + len(packed) > TOTAL_LIMIT:
            text = extracted(body)
            if not text.strip():
                raise ValueError(f"No usable text for oversized capture of {url}")
            packed = gzip.compress(text, mtime=0)
            suffix = ".txt.gz"
            if len(packed) > FILE_LIMIT:
                raise ValueError(f"Extracted capture of {url} exceeds the file budget")
        day = stamp.date().isoformat()
        file = day + suffix
        sequence = 1
        while (directory / file).exists():
            sequence += 1
            file = f"{day}-{sequence:03d}{suffix}"
        write(directory / file, packed)
        history = old.get("history", [])
        if old:
            history = [*history, {k: v for k, v in old.items() if k != "history"}]
        meta = dict(original_url=url, final_url=final_url, http_status=status,
                    captured_at=stamp.isoformat().replace("+00:00", "Z"),
                    content_sha256=digest, file=file, history=history)
        if suffix == ".txt.gz":
            meta["text_sha256"] = hashlib.sha256(text).hexdigest()
    meta["figure_ids"] = sorted({r["id"] for r in cited})
    meta.pop("archive_urls", None)
    if links:
        meta["archive_url"] = replay or old.get("archive_url") or sorted(links)[0]
        if len(links) > 1:
            meta["archive_urls"] = sorted(links)
    if meta != old:
        write(path, (json.dumps(meta, indent=2, ensure_ascii=False) + "\n").encode())
    return meta
