"""Public captures and local evidence. No archive response is a price observation."""

import gzip
import hashlib
import html
import json
import re
import time
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlsplit

import requests

from collectors import USER_AGENT
import source_store

WAYBACK = "https://web.archive.org"
HISTORICAL = {"api-history", "release", "timeline"}
PRICES = {"api", "subscription", "business", "coding", "discount", "batch", "pricing",
          "abonnement", "entreprise", "pareto"}


def policy(row):
    """What to do when a source or a line disappears. Never delete on a failed read."""
    if row["kind"] in HISTORICAL:
        if row.get("archived_source"):
            return "use archive"
        return "keep and verify replay" if row.get("archive_url") else "keep and verify archives"
    if row["kind"] in PRICES:
        return "review current price for removal"
    return "review source"


def generic_redirect(url, final):
    path = urlsplit(final).path.rstrip("/").lower()
    original = urlsplit(url).path.rstrip("/").lower()
    return path != original and bool(original) and (
        not path or path.split("/")[-1] in {"home", "index", "docs", "models", "pricing", "login", "en", "fr"}
    )


def snapshot(root: Path, url, body: bytes, now, read_url):
    digest = hashlib.sha256(body).hexdigest()
    directory = root / "snapshots" / hashlib.sha256(url.encode()).hexdigest()
    directory.mkdir(parents=True, exist_ok=True)
    file = directory / (digest + ".gz")
    if not file.exists():
        file.write_bytes(gzip.compress(body))
    stamp = now.astimezone(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    metadata = directory / f"{stamp}.json"
    record = {"url": url, "read_url": read_url, "read_at": stamp, "sha256": digest, "file": file.name}
    metadata.write_text(json.dumps(record) + "\n")
    return str(metadata.relative_to(root))


def retry_after(value):
    try:
        return max(0, int(value))
    except ValueError:
        try:
            return max(0, parsedate_to_datetime(value).timestamp() - time.time())
        except (ValueError, TypeError, OverflowError):
            return 0


class Queue:
    """Single consumer, paced per provider. A long Retry-After defers that host."""

    def __init__(self, get=requests.get, clock=time.monotonic, sleep=time.sleep, deadline=float("inf")):
        self.get, self.clock, self.sleep = get, clock, sleep
        self.ready = {}
        self.deadline = deadline
        self.status = {}

    def request(self, url, /, **params):
        def send():
            response = self.get(url, params=params, headers={"User-Agent": USER_AGENT},
                                timeout=(5, 15), allow_redirects=False)
            return response, response.status_code, response.headers.get("Retry-After", "")
        return self.run(url, send)

    def run(self, url, send):
        """Share pacing across bounded vendor reads and archive API calls."""
        host = urlsplit(url).hostname
        for attempt in range(3):
            wait = max(0, self.ready.get(host, 0) - self.clock())
            if wait > 30 or self.clock() + wait >= self.deadline:
                self.status.setdefault(host, "deferred")
                return None
            if wait:
                self.sleep(wait)
            self.ready[host] = self.clock() + 2
            try:
                response, code, retry = send()
            except requests.RequestException:
                self.status[host] = "unreachable"
                return None
            self.status[host] = str(code)
            if code not in (429, 503):
                return response
            delay = max(2 ** (attempt + 1), retry_after(retry))
            self.ready[host] = self.clock() + delay
        return None


def capture(url, stamp):
    try:
        day = datetime.strptime(stamp, "%Y%m%d%H%M%S")
    except (ValueError, TypeError):
        return None
    return {"archive_url": url, "archived_at": day.isoformat() + "Z"}


def save(queue, url):
    url = urldefrag(url).url
    response = queue.request(WAYBACK + "/save/" + url)
    if response is None or response.status_code >= 400:
        return None
    for header in ("Content-Location", "Location"):
        location = response.headers.get(header, "")
        replay = WAYBACK + location if location.startswith("/web/") else location
        match = re.fullmatch(re.escape(WAYBACK) + r"/web/(\d{14})/(.+)", replay)
        if match and match[2].rstrip("/") == url.rstrip("/"):
            return capture(replay, match[1])
    return None


def lookup(queue, url):
    """Return candidates from all three indexes. An index hit alone proves no value."""
    url = urldefrag(url).url
    results = []
    response = queue.request(WAYBACK + "/cdx/search/cdx", url=url, output="json",
                             fl="timestamp,original,statuscode", filter="statuscode:200", limit="-10")
    if response is not None and response.status_code == 200:
        try:
            for stamp, original, status in response.json()[1:]:
                if status == "200" and original.rstrip("/") == url.rstrip("/"):
                    results.append(capture(f"{WAYBACK}/web/{stamp}/{url}", stamp))
        except (TypeError, ValueError, KeyError, AttributeError):
            pass
    response = queue.request("https://arquivo.pt/wayback/cdx", url=url, output="json", limit=10)
    if response is not None and response.status_code == 200:
        for line in response.text.splitlines():
            try:
                item = json.loads(line)
                stamp = item["timestamp"]
                if str(item["status"]) == "200" and item["url"].rstrip("/") == url.rstrip("/"):
                    results.append(capture(f"https://arquivo.pt/wayback/{stamp}/{url}", stamp))
            except (TypeError, ValueError, KeyError, AttributeError):
                continue
    response = queue.request("https://archive.ph/newest/" + url)
    if response is not None and response.status_code < 400:
        # A short redirect has no date. Read its long, dated permalink on the same host.
        location = urljoin("https://archive.ph/", response.headers.get("Location", ""))
        if re.fullmatch(r"https://archive\.ph/[a-zA-Z0-9]{4,10}", location):
            response = queue.request(location)
        body = location + "\n" + (html.unescape(response.text) if response is not None else "")
        for match in re.finditer(r"https://archive\.ph/(\d{4}\.\d\d\.\d\d-\d{6})/" +
                                 re.escape(url.rstrip("/")) + r'/?(?=[\s"\'<>]|$)', body):
            results.append(capture(match[0], re.sub(r"\D", "", match[1])))
    return list({item["archive_url"]: item for item in results if item}.values())


DATA = Path(__file__).resolve().parents[2] / "content/data"


def published(data=DATA):
    for path in sorted(data.glob("*/*.json")):
        for chapter in json.loads(path.read_text(encoding="utf-8"))["chapters"]:
            for row in chapter["stats"]:
                yield path, row


def guidance(url, rows):
    groups = {}
    for row in rows:
        if row["url"].rstrip("/") == url.rstrip("/"):
            action = policy(row)
            if row.get("archive_url"):
                action += " " + row["archive_url"]
            groups.setdefault(action, set()).add(row["id"])
    return [f"{action}: {', '.join(sorted(ids))}" for action, ids in groups.items()]


def record_readings(root, now, sources, results, state, queue):
    """Run after parallel collection, before the state is committed. Save locally first."""
    rows = [row for _, row in published()]
    pending = state.setdefault("pending_captures", {})
    valid = {}
    for source in sources:
        name = source["id"]
        result = results[name]
        if source["type"] != "page":
            continue
        entry = state["sources"][name]
        # One monthly reading can contain a separate figure for each repository.
        urls = [f"https://github.com/{repo}" for repo in source.get("repositories", [])]
        if not urls:
            urls = [source.get("proof_url") or source["url"]]
        for alert in state["alerts"].values():
            if alert["source"] == name and alert["status"] == "pending" and (
                alert["kind"] in {"source_failure", "redirect"} or alert["removed"]
            ):
                alert["guidance"] = [line for url in urls for line in guidance(url, rows)]
        snapshots = entry["snapshots"] = {}
        healthy = getattr(result, "evidence", "") and not generic_redirect(
            source["url"], result.baseline["final_url"]
        )
        for old_url, owner in list(pending.items()):
            if owner == name and (not healthy or old_url not in urls):
                del pending[old_url]
        if not healthy:
            continue
        for url in urls:
            read_url = url if source.get("repositories") else result.baseline["final_url"]
            snapshots[url] = snapshot(root, url, result.document or result.evidence.encode(), now, read_url)
            # A proof URL can have a separate machine export. Keep the actual
            # response URL, and never substitute a combined GitHub star digest.
            page = result.pages[url if source.get("repositories") else source["url"]]
            source_store.store(url, page.content, now, page.url, page.status, rows,
                               tool="chromium" if source.get("render") else "http")
            valid[url] = page
            pending[url] = name

    # A busy provider must not consume the next watch window. Retry on the next run.
    for url, name in list(pending.items()):
        if queue.clock() >= queue.deadline:
            break
        if name not in state["sources"]:
            del pending[url]
            continue
        if url not in valid:
            continue  # never submit a stale URL without a healthy reading
        proof = save(queue, url)
        if proof:
            entry = state["sources"][name]
            page = valid[url]
            source_store.store(url, page.content, now, page.url, page.status, rows, proof["archive_url"])
            path = entry["snapshots"][url]
            entry.setdefault("captures", {})[url] = {"url": url, "snapshot": path, **proof}
            metadata = root / path
            metadata.write_text(json.dumps({**json.loads(metadata.read_text()), **proof}) + "\n")
            del pending[url]
        elif queue.status.get("web.archive.org") == "429":
            break
