"""Version accepted response bodies separately from the watch's private runtime."""
import base64
import sys
import gzip
import hashlib
import json
import os
import re
import subprocess
import tempfile
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

from extractors import blocks_text, html_blocks, looks_like_html

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "data-archive" / "sources"
OBSERVATIONS = ROOT / "content" / "data-series" / "observations"
FILE_LIMIT = 5_000_000
TOTAL_LIMIT = 50_000_000
STRUCTURED_TOTAL_LIMIT = 250_000_000
STRUCTURED_BODY_LIMIT = 32 * 1024 * 1024  # Match the offline connector's decompression limit.


@lru_cache(maxsize=1)
def _proof_urls(directory, manifest):
    """Include control reads as well as direct citations. Ignore unlisted proposals."""
    refs = json.loads(manifest)
    if not isinstance(refs, list):
        raise ValueError("Invalid observation manifest")
    urls = set()
    parent = None
    for ref in refs:
        if not isinstance(ref, str) or not re.fullmatch(r"[a-f0-9]{64}", ref):
            raise ValueError("Invalid observation revision")
        raw = (directory / f"{ref}.json").read_bytes()
        if hashlib.sha256(raw).hexdigest() != ref:
            raise ValueError("Observation release checksum mismatch")
        release = json.loads(raw)
        if (release["v"] != 2 or release["parent"] != parent
                or not isinstance(release["proofs"], dict)):
            raise ValueError("Invalid observation release")
        urls.update(release["proofs"])
        parent = ref
    return frozenset(urls)


def structured_urls():
    # A running worker can pick up a newly published manifest between reads.
    return _proof_urls(OBSERVATIONS, (OBSERVATIONS / "index.json").read_bytes())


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


def validate_capture(meta):
    """Legacy copies have no tool. New fields describe one immutable reading."""
    tool = meta.get("tool")
    if meta.get("file", "").endswith(".png.gz") and tool != "arquivo.pt":
        raise ValueError("Invalid PNG capture tool")
    if not tool and not any(k in meta for k in ("tool", "tool_version", "fallback", "capture_ip_country",
                                                "displayed_currency", "markdown_file", "markdown_sha256",
                                                "image_file", "image_sha256")):
        return
    if not isinstance(tool, str) or not re.fullmatch(r"[a-z][a-z0-9.-]*", tool):
        raise ValueError("Invalid capture tool")
    for key, pattern in (("capture_ip_country", "[A-Z]{2}"), ("displayed_currency", "[A-Z]{3}"),
                         ("tool_version", r"[\w.-]+")):
        if key in meta and (not isinstance(meta[key], str) or not re.fullmatch(pattern, meta[key])):
            raise ValueError(f"Invalid {key}")
    if "image_file" in meta or "image_sha256" in meta:
        if (tool != "cloud-browser" or not meta["file"].endswith(".html.gz")
                or meta.get("image_file") != meta["file"].removesuffix(".html.gz") + ".png.gz"
                or not isinstance(meta.get("image_sha256"), str)
                or not re.fullmatch("[a-f0-9]{64}", meta["image_sha256"])):
            raise ValueError("Invalid capture image metadata")
    if "fallback" in meta:
        fallback = meta["fallback"]
        if (tool != "http" or not isinstance(fallback, dict) or fallback.get("from") != "firecrawl-local"
                or not isinstance(fallback.get("reason"), str) or not fallback["reason"].strip()):
            raise ValueError("Invalid fallback")
    if tool == "firecrawl-local":
        if (meta.get("tool_version") != "0.1.1" or not meta["file"].endswith(".html.gz")
                or meta.get("markdown_file") != meta["file"].removesuffix(".html.gz") + ".md.gz"
                or not re.fullmatch("[a-f0-9]{64}", meta.get("markdown_sha256", ""))):
            raise ValueError("Invalid Firecrawl Local metadata")
    elif "markdown_file" in meta or "markdown_sha256" in meta:
        raise ValueError("Unexpected markdown")


def store(url, body, now, final_url, status, rows, replay=None, *, structured=False,
          tool=None, tool_version=None, capture_ip_country=None, displayed_currency=None,
          fallback=None, markdown=None, sources=None, pin_time=False):
    """Keep immutable bodies. Pass structured=True for a connector's first capture."""
    if status != 200 or not body:
        raise ValueError(f"Not a successful reading of {url}")
    details = {k: v for k, v in dict(tool=tool, tool_version=tool_version, fallback=fallback,
               capture_ip_country=capture_ip_country, displayed_currency=displayed_currency).items()
               if v is not None}
    packed_md = b""
    if markdown is not None:
        if not markdown.strip() or len(markdown) > STRUCTURED_BODY_LIMIT:
            raise ValueError("Empty or oversized markdown")
        packed_md = gzip.compress(markdown, mtime=0)
        details["markdown_sha256"] = hashlib.sha256(markdown).hexdigest()
        details["markdown_file"] = "capture.md.gz"
    validate_capture(dict(details, file="capture.html.gz"))
    structured = structured or bool(packed_md) or url in structured_urls()
    if structured and len(body) > STRUCTURED_BODY_LIMIT:
        raise ValueError(f"Structured capture of {url} exceeds the uncompressed body limit")
    sources = SOURCES if sources is None else sources
    directory = sources / folder(url).name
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
    # A prior text fallback records the original digest but cannot reproduce a table.
    promote = structured and old.get("file", "").endswith(".txt.gz")
    changed = details and any(old.get(k) != v for k, v in details.items() if k != "markdown_file")
    if pin_time and old and datetime.fromisoformat(old["captured_at"]) != now:
        changed = True
    if old.get("content_sha256") != digest or promote or changed:
        stamp = now.astimezone(UTC)
        packed = gzip.compress(body, mtime=0)
        suffix = ".html.gz"
        size = sum(p.stat().st_size for p in sources.glob("*/*"))
        if structured:
            if max(len(packed), len(packed_md)) > FILE_LIMIT:
                raise ValueError(f"Structured capture of {url} exceeds the file budget")
            if size + len(packed) + len(packed_md) > STRUCTURED_TOTAL_LIMIT:
                raise ValueError(f"Structured capture of {url} exceeds the aggregate archive budget")
        elif len(packed) > FILE_LIMIT or size + len(packed) > TOTAL_LIMIT:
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
        directory.mkdir(parents=True, exist_ok=True)
        if packed_md:
            details["markdown_file"] = file.removesuffix(".html.gz") + ".md.gz"
            write(directory / details["markdown_file"], packed_md)
        write(directory / file, packed)
        history = old.get("history", [])
        if old:
            history = [*history, {k: v for k, v in old.items() if k != "history"}]
        meta = dict(original_url=url, final_url=final_url, http_status=status,
                    captured_at=stamp.isoformat().replace("+00:00", "Z"),
                    content_sha256=digest, file=file, history=history, **details)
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


if __name__ == "__main__":
    # Offline bridge from capture.ts. Keep prior figure links for partial selections.
    reading = json.load(sys.stdin)
    meta = reading["meta"]
    url = meta.pop("original_url")
    path = folder(url) / "meta.json"
    ids = set(reading["figureIds"])
    if path.exists():
        ids.update(json.loads(path.read_text())["figure_ids"])
    result = store(url, base64.b64decode(reading["body"], validate=True),
                   datetime.fromisoformat(meta.pop("captured_at")), meta.pop("final_url"),
                   meta.pop("http_status"), [dict(id=i, url=url) for i in ids], structured=True,
                   markdown=reading["markdown"].encode() if "markdown" in reading else None, **meta)
    print(json.dumps(result))
