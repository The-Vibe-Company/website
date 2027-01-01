"""Shared by every test: a fake web, a temporary runtime and a ban on real connections."""

from __future__ import annotations

import contextlib
import gzip
import io
import shutil
import socket
import sys
import tempfile
import unittest
from unittest.mock import patch
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

import yaml

SCRIPT_DIR = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(SCRIPT_DIR))

import daily_watch  # noqa: E402
from collectors import SourceFailure  # noqa: E402
from extractors import Page  # noqa: E402

SHIPPED_REGISTRY = SCRIPT_DIR / "registry.yaml"
ROUTING = yaml.safe_load(SHIPPED_REGISTRY.read_text(encoding="utf-8"))["routing"]
TUESDAY = datetime(2027, 1, 5, 8, 0, tzinfo=daily_watch.PARIS)


def _refuse(*args: Any, **kwargs: Any) -> None:
    raise AssertionError("a test tried to open a real connection")


socket.socket.connect = _refuse  # type: ignore[method-assign]


class FakeWeb:
    """Answers by address. Give a list to serve different answers one after the other."""

    def __init__(self) -> None:
        self.answers: dict[str, list[Any]] = {}
        self.calls: Counter[str] = Counter()
        self.languages: dict[str, str] = {}
        self.serve(daily_watch.GEO_URL, "FR")

    @staticmethod
    def archive_get(url, **kwargs):
        from types import SimpleNamespace
        return SimpleNamespace(status_code=429, headers={"Retry-After": "120"})

    def serve(self, url: str, *bodies: str | bytes | BaseException, **fields: Any) -> None:
        self.answers[url] = [
            body if isinstance(body, BaseException) else page(url, body, **fields) for body in bodies
        ]

    def get(self, url: str, language: str = "en") -> Page:
        self.calls[url] += 1
        self.languages[url] = language
        answers = self.answers[url]
        answer = answers.pop(0) if len(answers) > 1 else answers[0]
        if isinstance(answer, BaseException):
            raise answer
        return answer

    get_once = get
    render = get


def page(
    url: str, body: str | bytes, status: int = 200, content_type: str = "text/html", to: str = ""
) -> Page:
    content = body if isinstance(body, bytes) else body.encode()
    return Page(to or url, status, content, content_type)


def down() -> SourceFailure:
    return SourceFailure("NETWORK", "ConnectionError", transient=True)


def price_page(**plans: str) -> str:
    """price_page(Plus="$20") -> a small pricing page with one block per plan."""
    blocks = "".join(f"<h3>{name}</h3><p>{price} per month</p>" for name, price in plans.items())
    return f"<!doctype html><html><body><main><h1>Pricing</h1>{blocks}</main></body></html>"


def feed(*titles: str, published: str = "Mon, 04 Jan 2027 08:00:00 GMT") -> str:
    items = "".join(
        f"<item><title>{title}</title><link>https://vendor.test/post/{title.replace(' ', '-')}</link>"
        f"<pubDate>{published}</pubDate></item>"
        for title in titles
    )
    return f"<rss><channel>{items}</channel></rss>"


def source(name: str, **fields: Any) -> dict[str, Any]:
    return {
        "id": name,
        "actor": "Vendor",
        "datasets": ["prix-modeles-ia"],
        "url": f"https://vendor.test/{name}",
        "frequency": "daily",
        "trust_tier": "tier1",
        **fields,
    }


class WatchCase(unittest.TestCase):
    """Runs the real command line on a temporary runtime directory."""

    def setUp(self) -> None:
        self.runtime = Path(tempfile.mkdtemp(prefix="data-hub-watch-"))
        self.addCleanup(shutil.rmtree, self.runtime)
        self.enterContext(patch("source_store.SOURCES", self.runtime / "sources"))
        self.web = FakeWeb()
        self.now = TUESDAY

    def register(
        self,
        pages: list[dict[str, Any]] | None = None,
        feeds: list[dict[str, Any]] | None = None,
        apis: list[dict[str, Any]] | None = None,
        events: list[dict[str, Any]] | None = None,
    ) -> None:
        pages = [{"extractor": "prices", **entry} for entry in pages or []]
        registry = {
            "routing": ROUTING,
            "apis": apis,
            "feeds": feeds,
            "pages": pages,
            "scheduled_events": events or [],
        }
        (self.runtime / "registry.yaml").write_text(yaml.safe_dump(registry), encoding="utf-8")

    def watch(self, *arguments: str) -> int:
        base = ["--runtime-dir", str(self.runtime), "--registry", str(self.runtime / "registry.yaml")]
        captured = io.StringIO()
        try:
            with contextlib.redirect_stdout(captured):
                return daily_watch.main([*base, *arguments], web=self.web, now=self.now)
        finally:
            self.output = captured.getvalue()

    def start(self, **answers: str) -> None:
        """First run on healthy sources, with the inventory task already done."""
        for name, body in answers.items():
            self.web.serve(f"https://vendor.test/{name}", body)
        self.assertEqual(self.watch("--init"), 0, self.output)
        self.assertEqual(self.watch("--done", "monthly_inventory"), 0)

    def next_day(self, days: int = 1) -> None:
        self.now += timedelta(days=days)

    @property
    def state(self) -> dict[str, Any]:
        state = daily_watch.load_state(daily_watch.Runtime(self.runtime))
        assert state is not None
        return state

    @property
    def latest(self) -> str:
        return (self.runtime / "reports" / "latest.md").read_text(encoding="utf-8")

    def archived(self, name: str) -> list[str]:
        files = sorted((self.runtime / "state" / "archive" / name).iterdir())
        return [gzip.decompress(file.read_bytes()).decode() for file in files]

    def pending(self) -> list[dict[str, Any]]:
        return [alert for _, alert in daily_watch.pending_alerts(self.state)]
