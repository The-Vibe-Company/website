"""Read one source: download it, refuse a reading that cannot be trusted, compare it with the
last valid one. Nothing here writes to disk; daily_watch.py owns the state and the report.
"""

from __future__ import annotations

import contextlib
import json
import re
import time
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from typing import Any
from urllib.parse import urlsplit

import requests

from extractors import Extraction, ExtractionError, Page, currencies, extract, looks_like_html, squeeze

USER_AGENT = "TVC-DataHub-Watch/3.0 (+https://www.thevibecompany.co/en/data)"
ENGLISH, FRENCH = "en-US,en;q=0.9", "fr-FR,fr;q=0.9,en;q=0.5"
MAX_BYTES = 15_000_000
MAX_SECONDS = 60

SHRINK_RATIO = 0.5  # under half of the usual signals, the page is considered broken
REREADS = 3
MAX_MISSED = 10  # readings after which a version of a page is considered withdrawn
CATALOGUE_RATIO = 0.8
MAX_FEED_PAGES = 5
OLD_ITEM_DAYS = 45
FORGET_DAYS = 90
PRICE_EXTRACTORS = ("prices", "kimi")


class SourceFailure(Exception):
    """One source cannot be trusted today; its last valid baseline stays in place."""

    def __init__(self, code: str, message: str, transient: bool = False) -> None:
        super().__init__(message)
        self.code, self.message, self.transient = code, message, transient


@dataclass
class Reading:
    """A valid reading. `incomplete` reports what could not be read next to it."""

    baseline: dict[str, Any]
    alerts: list[dict[str, Any]] = field(default_factory=list)
    digest: list[dict[str, str]] = field(default_factory=list)
    evidence: str = ""
    incomplete: SourceFailure | None = None
    # Some extractors report only a publication date, without the figures.
    document: bytes | None = None
    pages: dict[str, Page] = field(default_factory=dict)


@dataclass(frozen=True)
class Context:
    web: Web
    now: datetime
    routing: dict[str, Any]
    deadline: float  # on the monotonic clock


# --- Network ---------------------------------------------------------------------------


class Web:
    """The only code that touches the network. Tests replace it."""

    archive_get = staticmethod(requests.get)

    def get(self, url: str, language: str = ENGLISH) -> Page:
        with contextlib.suppress(requests.RequestException):
            page = self.get_once(url, language)
            if not _is_transient(page.status):
                return page
        time.sleep(2)
        try:
            return self.get_once(url, language)
        except requests.RequestException as exc:
            raise SourceFailure("NETWORK", type(exc).__name__, transient=True) from exc

    def get_once(self, url: str, language: str = ENGLISH) -> Page:
        headers = {"User-Agent": USER_AGENT, "Accept-Language": language}
        deadline = time.monotonic() + MAX_SECONDS
        with requests.get(url, headers=headers, timeout=(10, 25), stream=True) as response:
            body = bytearray()
            for chunk in response.iter_content(1024):  # small: the clock is read between chunks
                body += chunk
                if len(body) > MAX_BYTES:
                    raise SourceFailure("FORMAT", f"réponse de plus de {MAX_BYTES // 10**6} Mo")
                if time.monotonic() > deadline:
                    message = f"lecture interrompue après {MAX_SECONDS} s"
                    raise SourceFailure("NETWORK", message, transient=True)
            content_type = response.headers.get("Content-Type", "")
            return Page(response.url, response.status_code, bytes(body), content_type,
                        response.headers.get("Retry-After", ""))

    def render(self, url: str, language: str = ENGLISH) -> Page:
        """Headless Chrome, for the rare pages that print nothing without JavaScript."""
        try:
            from playwright.sync_api import Error, sync_playwright
        except ImportError as exc:
            raise SourceFailure("SETUP", "Playwright absent (pip install playwright)") from exc
        try:
            with sync_playwright() as playwright:
                try:
                    browser = playwright.chromium.launch(headless=True, channel="chrome")
                except Error as exc:
                    raise SourceFailure("SETUP", f"Chrome ne démarre pas : {_reason(exc)}") from exc
                try:
                    tab = browser.new_context(locale=language.split(",")[0]).new_page()
                    response = tab.goto(url, wait_until="domcontentloaded", timeout=25_000)
                    tab.wait_for_timeout(4_000)
                    status = response.status if response else 0
                    return Page(tab.url, status, tab.content().encode(), "text/html; charset=utf-8")
                finally:
                    browser.close()
        except Error as exc:
            raise SourceFailure("NETWORK", f"Chrome : {_reason(exc)}", transient=True) from exc


def _reason(error: Exception) -> str:
    return next(iter(str(error).splitlines()), type(error).__name__)[:160]


def _is_transient(status: int) -> bool:
    return status in (408, 429) or status >= 500


# --- Health of one page ------------------------------------------------------------------

_CHALLENGE_RE = re.compile(
    r"<title>\s*(?:just a moment|attention required|access denied|un instant|robot check)"
    r"|_Incapsula_Resource|Incapsula incident|captcha-delivery\.com|px-captcha"
    r"|enable javascript and cookies to continue|verify(?:ing)? you are (?:a )?human",
    re.I,
)
_CHALLENGE_MAX_TEXT = 1500  # a real page may mention a captcha, a challenge page is short


def fetch(source: dict[str, Any], context: Context) -> Page:
    if time.monotonic() > context.deadline:
        raise SourceFailure("NETWORK", "temps de lecture épuisé pour cette exécution", transient=True)
    language = FRENCH if source.get("expected_currency") == "EUR" else ENGLISH
    load = context.web.render if source.get("render") else context.web.get
    page = load(source["url"], language)
    if page.status != 200:
        blocked = " (protection anti-bot)" if _CHALLENGE_RE.search(page.text) else ""
        raise SourceFailure("HTTP", f"HTTP {page.status}{blocked}", _is_transient(page.status))
    return page


def _fetch_json(source: dict[str, Any], context: Context) -> Any:
    page = fetch(source, context)
    try:
        return json.loads(page.text)
    except ValueError as exc:
        raise SourceFailure(*_blocked_or("FORMAT", "réponse illisible, JSON attendu", page, 0)) from exc


def read_signals(source: dict[str, Any], page: Page, known: list[list[str]], context: Context,
                 pages: dict[str, Page] | None = None) -> Extraction:
    """Extract, then refuse any reading that a human would not trust."""
    if urlsplit(source["url"]).path.endswith(".md") and looks_like_html(page.text):
        raise SourceFailure("FORMAT", "page HTML servie à la place de l'export Markdown")

    def read_related(url):
        related = fetch({**source, "url": url}, context)
        if pages is not None:
            pages[url] = related
        return related

    try:
        found = extract(page, source, read_related)
    except ExtractionError as exc:
        raise SourceFailure(*_blocked_or("FORMAT", str(exc), page, 0)) from exc
    if not found.signals:
        what = "prix" if source["extractor"] in PRICE_EXTRACTORS else "contenu utile"
        message = f"page aveugle, aucun {what} ({len(found.text)} caractères lus)"
        raise SourceFailure(*_blocked_or("BLIND", message, page, len(found.text)))
    expected, seen = source.get("expected_currency"), currencies(found.signals)
    if expected and expected not in seen:
        observed = ", ".join(seen) or "aucune devise"
        raise SourceFailure("GEO", f"{expected} attendu, {observed} servi (IP hors zone ?)")
    if expected and known and all(seen != currencies(lines) for lines in known):
        previous = ", ".join(currencies(known[0]))
        raise SourceFailure("GEO", f"devises modifiées : {previous} → {', '.join(seen)}")
    everything = "\n".join(found.signals)
    missing = [mark for mark in source.get("must_match", []) if not re.search(mark, everything)]
    if missing:
        message = f"repère absent de la page : {', '.join(missing)}"
        raise SourceFailure(*_blocked_or("LANDMARK", message, page, len(found.text)))
    usual = max(map(len, known), default=0)
    partial = usual >= 4 and len(found.signals) < SHRINK_RATIO * usual
    if partial and not any(_same(found.signals, lines) for lines in known):
        message = f"{len(found.signals)} lignes au lieu de {usual} : page partielle ou refondue"
        raise SourceFailure("SHRUNK", message)
    return found


def _blocked_or(code: str, message: str, page: Page, text_length: int) -> tuple[str, str]:
    if text_length < _CHALLENGE_MAX_TEXT and _CHALLENGE_RE.search(page.text):
        return "BLOCKED", "page de contrôle anti-bot servie en HTTP 200"
    return code, message


# --- Collectors: one function per kind of source -------------------------------------------


def make_alert(
    source: dict[str, Any],
    kind: str,
    priority: str,
    title: str,
    *,
    added: Iterable[str] = (),
    removed: Iterable[str] = (),
    url: str = "",
    actor: str = "",
) -> dict[str, Any]:
    return {
        "source": source["id"],
        "actor": actor or source["actor"],
        "datasets": source["datasets"],
        "kind": kind,
        "priority": priority,
        "title": squeeze(title),
        "added": [squeeze(line) for line in added],
        "removed": [squeeze(line) for line in removed],
        "url": squeeze(url or source.get("proof_url") or source["url"]),
    }


def digest_item(source: dict[str, Any], title: str, url: str = "") -> dict[str, str]:
    return {"source": source["id"], "title": squeeze(title), "url": squeeze(url)}


PARALLEL = ", l'ancienne version reste servie en parallèle (test ou cache)"
SETTLED = ", pour de bon : l'autre version de la page n'est plus servie"


def read_page(source: dict[str, Any], previous: dict[str, Any] | None, context: Context) -> Reading:
    versions = previous["versions"] if previous else []
    pages = {}
    page, found = _read_version(source, versions, context, pages)
    current = {"signals": found.signals, "missed": 0}
    reading = Reading({"versions": [current], "final_url": page.url}, evidence=found.text, pages=pages)
    if source["extractor"] in {"pdf_date", "eurostat"}:
        reading.document = page.content
    if not _same_page(page.url, source["url"]) and page.url != (previous or {}).get("final_url"):
        title = f"la page redirige vers {page.url} : adresse à vérifier dans le registre"
        reading.alerts.append(make_alert(source, "redirect", "P2", title, url=page.url))
    if not versions:
        return reading
    if source["extractor"] == "github_stars":
        # Counters can go back down. Compare only to the last read, without A/B retries.
        _report_change(source, reading, *_changes(versions[0]["signals"], found.signals), "", context)
        return reading
    others = [version for version in versions if not _same(version["signals"], found.signals)]
    if len(others) < len(versions):  # nothing new; a version that nobody serves any more fades out
        for version in others:
            if version["missed"] < MAX_MISSED:
                reading.baseline["versions"].append({**version, "missed": version["missed"] + 1})
            elif source["extractor"] != "lines":  # the first alert may have been closed as a mere test
                change = _changes(version["signals"], found.signals)
                _report_change(source, reading, *change, SETTLED, context)
        return reading
    parallel = _still_served(source, versions, context)
    if parallel:
        reading.baseline["versions"] += versions
    changes = [_changes(version["signals"], found.signals) for version in versions]
    closest = min(changes, key=lambda change: len(change[0]) + len(change[1]))
    _report_change(source, reading, *closest, PARALLEL if parallel else "", context)
    return reading


def _read_version(
    source: dict[str, Any], versions: list[dict[str, Any]], context: Context,
    pages: dict[str, Page] | None = None,
) -> tuple[Page, Extraction]:
    page = fetch(source, context)
    if pages is not None:
        pages[source["url"]] = page
    return page, read_signals(source, page, [version["signals"] for version in versions], context, pages)


def _still_served(source: dict[str, Any], versions: list[dict[str, Any]], context: Context) -> bool:
    """Vendors test two versions of a page at the same time, and caches serve old copies: read
    again before believing that the known page has been replaced."""
    for _ in range(REREADS):
        with contextlib.suppress(SourceFailure):
            _, again = _read_version(source, versions, context)
            if any(_same(version["signals"], again.signals) for version in versions):
                return True
    return False


def _same(old: list[str], new: list[str]) -> bool:
    """A line that only moved on the page is not a change."""
    return Counter(old) == Counter(new)


def _changes(old: list[str], new: list[str]) -> tuple[list[str], list[str]]:
    """Lines added and removed."""
    before, after = Counter(old), Counter(new)
    return list((after - before).elements()), list((before - after).elements())


def _report_change(
    source: dict[str, Any],
    reading: Reading,
    added: list[str],
    removed: list[str],
    note: str,
    context: Context,
) -> None:
    priority = "P1" if source["extractor"] in PRICE_EXTRACTORS else "P2"
    if source["extractor"] == "lines":
        removed = []  # old entries leave a changelog without any news
        wanted = {name: context.routing[name] for name in source.get("alert_on", context.routing)}
        priorities = {line: route(line, wanted)[1] for line in added}
        if added and "alert_on" in source and not any(priorities.values()):
            reading.digest += [digest_item(source, line) for line in added]
            return
        priority = min(filter(None, priorities.values()), default="P2")
        added.sort(key=lambda line: not priorities[line])  # the lines that matter come first
    if added or removed:
        title = f"{len(added)} ligne(s) ajoutée(s), {len(removed)} retirée(s){note}"
        change = make_alert(source, "change", priority, title, added=added, removed=removed)
        reading.alerts.append(change)


def _same_page(actual: str, expected: str) -> bool:
    def key(url: str) -> tuple[str, str]:
        parts = urlsplit(url)
        return parts.netloc.lower().removeprefix("www."), parts.path.rstrip("/")

    return key(actual) == key(expected)


def route(title: str, routing: dict[str, Any]) -> tuple[str, str]:
    """First category whose words appear in the title: ("pricing", "P1"), or ("", "")."""
    for category, rule in routing.items():
        if re.search(rf"(?<!\w)(?:{'|'.join(rule['words'])})(?!\w)", title, re.I):
            return category, rule["priority"]
    return "", ""


def read_feed(source: dict[str, Any], previous: dict[str, Any] | None, context: Context) -> Reading:
    seen = previous["seen"] if previous else {}
    items = _read_feed_page(source, source["url"], context)
    for number in range(2, MAX_FEED_PAGES + 1):
        if not source.get("paged") or not _has_gap(items, seen):
            break
        items += _read_feed_page(source, f"{source['url']}?paged={number}", context)
    today = context.now.date()
    # An id is kept while it is in the feed: purging it earlier would replay the whole feed.
    recent = (today - timedelta(days=FORGET_DAYS)).isoformat()
    remembered = {guid: day for guid, day in seen.items() if day >= recent}
    reading = Reading({"seen": remembered | {item["guid"]: today.isoformat() for item in items}})
    if previous is None:
        return reading  # the backlog belongs to the inventory task, not to the alerts
    if _has_gap(items, seen):
        title = "aucun titre en commun avec la lecture précédente : des titres ont pu être manqués"
        reading.alerts.append(make_alert(source, "feed_gap", "P2", title))
    oldest = context.now - timedelta(days=OLD_ITEM_DAYS)
    for item in {item["guid"]: item for item in items if item["guid"] not in seen}.values():
        title, link = item["title"], item["link"]
        if source.get("match"):  # general feed (statistics office): only its own filter counts
            if re.search(source["match"], title):
                reading.alerts.append(make_alert(source, "studies", "P2", title, url=link))
            continue
        category, priority = route(title, context.routing)
        if category and (item["published"] is None or item["published"] >= oldest):
            reading.alerts.append(make_alert(source, category, priority, title, url=link))
        else:
            reading.digest.append(digest_item(source, title, link))
    return reading


def _read_feed_page(source: dict[str, Any], url: str, context: Context) -> list[dict[str, Any]]:
    page = fetch({**source, "url": url}, context)
    try:
        items = list(_feed_items(ET.fromstring(page.content)))
    except ET.ParseError as exc:
        raise SourceFailure(*_blocked_or("FORMAT", f"flux illisible ({exc})", page, 0)) from exc
    if not items:
        raise SourceFailure("BLIND", "flux sans aucun élément")
    return items


def _has_gap(items: list[dict[str, Any]], seen: dict[str, str]) -> bool:
    """Not one title of the last reading left: a short feed, a busy day or a long stop."""
    return bool(seen) and not any(item["guid"] in seen for item in items)


_ATOM = "{http://www.w3.org/2005/Atom}"


def _feed_items(root: ET.Element) -> Iterator[dict[str, Any]]:
    for node in [*root.iter("item"), *root.iter(f"{_ATOM}entry")]:
        link_node = node.find(f"{_ATOM}link")
        link = _text(node, "link") or (link_node.get("href", "") if link_node is not None else "")
        title = squeeze(_text(node, "title", f"{_ATOM}title"))
        guid = _text(node, "guid", f"{_ATOM}id") or link or title
        if guid:
            published = _parse_date(_text(node, "pubDate", f"{_ATOM}published", f"{_ATOM}updated"))
            yield {"guid": guid, "title": title or link, "link": link, "published": published}


def _text(node: ET.Element, *tags: str) -> str:
    return next((v.strip() for tag in tags if (v := node.findtext(tag)) and v.strip()), "")


def _parse_date(value: str) -> datetime | None:
    for parse in (datetime.fromisoformat, parsedate_to_datetime):
        with contextlib.suppress(ValueError, TypeError):
            parsed = parse(value)
            return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
    return None


_PRICE_FIELDS = {"entrée": "prompt", "sortie": "completion", "cache lu": "input_cache_read"}


def read_openrouter(source: dict[str, Any], previous: dict[str, Any] | None, context: Context) -> Reading:
    """Discovery net under the vendor pages: new models, price moves, announced retirements."""
    current = _openrouter_catalogue(_fetch_json(source, context)["data"])
    known = previous["models"] if previous else {}
    listed_before = [model for model in known.values() if not model.get("gone")]
    if len(current) < 20 or len(current) < CATALOGUE_RATIO * len(listed_before):
        raise SourceFailure("SHRUNK", f"{len(current)} modèles au lieu de {len(listed_before)}")
    today = context.now.date()
    providers: dict[str, str] = source["providers"]
    models: dict[str, Any] = {}
    reading = Reading({"models": models})

    def report(kind: str, priority: str, name: str, text: str) -> None:
        vendor = providers.get(name.split("/")[0])
        title, url = f"{name} : {text}", f"https://openrouter.ai/{name}"
        if previous is None:
            return
        if vendor:
            alert = make_alert(source, kind, priority, title, url=url, actor=vendor)
            reading.alerts.append(alert)
        elif kind == "new_model":
            reading.digest.append(digest_item(source, title, url))

    for name, model in current.items():
        before = known.get(name)
        models[name] = model
        if before is None:
            report("new_model", "P1", name, f"nouveau modèle, {_describe(model['prices'])}")
            continue
        moves = _price_moves(before["prices"], model["prices"], source["min_change_pct"])
        if moves:
            report("price_change", "P1", name, ", ".join(moves.values()))
        # A price that moved too little keeps its old reference, otherwise small moves never add up.
        unreported = {label: price for label, price in before["prices"].items() if label not in moves}
        models[name] = {**model, "prices": {**model["prices"], **unreported}}
        if model["expires"] and model["expires"] != before.get("expires"):
            report("retirement", "P2", name, f"retrait annoncé pour le {model['expires']}")
    for name in known.keys() - current.keys():
        gone = known[name].get("gone")
        if not gone:
            report("removed_model", "P2", name, "absent du catalogue OpenRouter")
        if not gone or date.fromisoformat(gone) > today - timedelta(days=FORGET_DAYS):
            models[name] = {**known[name], "gone": gone or today.isoformat()}
    reading.evidence = "\n".join(f"{n} {_describe(m['prices'])}" for n, m in sorted(current.items()))
    return reading


def _openrouter_catalogue(items: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """One entry per model: ":batch", ":tee" and ":free" are variants, "~x" moving aliases."""
    models: dict[str, dict[str, Any]] = {}
    for item in sorted(items, key=lambda i: ":" in i["id"]):
        name = item["id"].partition(":")[0]
        if name in models or name.startswith(("~", "openrouter/")):
            continue
        pricing = item.get("pricing") or {}
        prices = {label: _per_million(pricing.get(key)) for label, key in _PRICE_FIELDS.items()}
        known = {label: price for label, price in prices.items() if price is not None}
        models[name] = {"prices": known, "expires": item.get("expiration_date")}
    return models


def _per_million(value: Any) -> float | None:
    """None when the price is missing, malformed or variable (OpenRouter uses -1)."""
    try:
        price = float(value) * 1_000_000
    except (TypeError, ValueError):
        return None
    return round(price, 6) if price >= 0 else None


def _describe(prices: dict[str, float]) -> str:
    return ", ".join(f"{label} {price:g} $" for label, price in prices.items()) or "prix variable"


def _price_moves(old: dict[str, float], new: dict[str, float], min_pct: float) -> dict[str, str]:
    moves = {}
    for label in sorted(old.keys() & new.keys()):
        before, after = old[label], new[label]
        percent = (after - before) / before * 100 if before else 100.0
        if before != after and abs(percent) >= min_pct:
            detail = f"{percent:+.0f} %" if before and after else "gratuit d'un côté"
            moves[label] = f"{label} {before:g} -> {after:g} $ ({detail})"
    return moves


def read_open_weights(source: dict[str, Any], previous: dict[str, Any] | None, context: Context) -> Reading:
    """Hugging Face radar: trending models of any publisher, plus the listing of tracked ones."""
    trending = _fetch_json(source, context)
    if not trending:
        raise SourceFailure("BLIND", "liste des tendances vide")
    # By exact id: a model found in both listings must not have its likes counted twice.
    models = {model["id"]: {**model, "rank": rank} for rank, model in enumerate(trending, start=1)}
    unreadable: dict[str, SourceFailure] = {}
    for publisher in source["publishers"]:
        url = f"https://huggingface.co/api/models?author={publisher}&sort=createdAt&direction=-1&limit=200"
        try:
            listing = _fetch_json({**source, "url": url}, context)
        except SourceFailure as failure:
            unreadable[publisher] = failure
            continue
        if not listing:
            unreadable[publisher] = SourceFailure("BLIND", "aucun modèle : organisation renommée ?")
        for model in listing:
            models.setdefault(model["id"], model)

    rules = source["rules"]
    families: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for name, model in models.items():
        if _is_candidate(name, model, source, context.now):
            families[_family(name, rules["variant_suffixes"])].append(model)

    known = previous["seen"] if previous else {}
    seen = dict(known)
    reading = Reading({"seen": seen})
    for family, members in sorted(families.items()):
        exact = [m for m in members if m["id"].lower() == family]
        best = exact[0] if exact else max(members, key=lambda m: m.get("likes") or 0)
        likes = sum(m.get("likes") or 0 for m in members)
        score = max(m.get("trendingScore") or 0 for m in members)
        top = any(m.get("rank") and m["rank"] <= rules["top_trending"] for m in members)
        breakout = likes >= rules["min_likes"] or score >= rules["min_trending"] or top
        level = "alert" if breakout else "digest" if likes >= rules["digest_likes"] else ""
        if not level or known.get(family) in (level, "alert"):
            continue
        seen[family] = level
        if previous is None:
            continue
        publisher = best["id"].split("/")[0]
        url, tag = f"https://huggingface.co/{best['id']}", best.get("pipeline_tag") or "type non déclaré"
        title = f"{best['id']} : {tag}, {likes} likes, créé le {best['createdAt'][:10]}"
        if level == "alert":
            actor = source["publishers"].get(publisher, publisher)
            alert = make_alert(source, "open_weight", "P1", title, url=url, actor=actor)
            reading.alerts.append(alert)
        else:
            reading.digest.append(digest_item(source, title, url))
    if unreadable:
        reasons: dict[str, list[str]] = defaultdict(list)
        for publisher, failure in unreadable.items():
            reasons[failure.message].append(publisher)
        details = " ; ".join(f"{', '.join(names)} ({reason})" for reason, names in reasons.items())
        transient = all(failure.transient for failure in unreadable.values())
        reading.incomplete = SourceFailure("INCOMPLETE", f"non lu : {details}", transient)
    return reading


def _is_candidate(name: str, model: dict[str, Any], source: dict[str, Any], now: datetime) -> bool:
    rules, publisher = source["rules"], name.split("/")[0]
    tag = model.get("pipeline_tag")
    created = _parse_date(model.get("createdAt") or "")
    fresh = created is not None and (now - created).days <= rules["max_age_days"]
    top = model.get("rank", rules["top_trending"] + 1) <= rules["top_trending"]
    return (
        (fresh or top)  # an old model may still go viral
        and publisher not in rules["ignored_publishers"]
        and not any(word in name.lower() for word in rules["ignored_words"])
        # Many models have no declared type during their first hours.
        and (tag in rules["pipeline_tags"] or (not tag and publisher in source["publishers"]))
    )


def _family(name: str, suffixes: list[str]) -> str:
    """'nvidia/Dory2.0-4B-GGUF' and 'nvidia/Dory2.0-4B-BF16' are the same release."""
    pattern = re.compile(rf"-(?:{'|'.join(suffixes)})$", re.I)
    while (shorter := pattern.sub("", name)) != name:
        name = shorter
    return name.lower()


COLLECTORS = {
    "page": read_page,
    "feed": read_feed,
    "openrouter": read_openrouter,
    "open_weights": read_open_weights,
}
