#!/usr/bin/env python3
"""TVC Data Hub watch: reads every source due today, compares it with its last valid reading
and keeps a queue of alerts. Deterministic, no LLM call, no paid API.

Exit codes
  0  every source is healthy
  2  PARTIAL: a source failed or the French IP check failed
  1  FAILED: general outage, crash, unusable state or registry, wrong arguments

Two rules hold everywhere:
  - a baseline is only replaced by a valid reading, never by an error page;
  - alerts, baselines and tasks live in one file replaced atomically, so a crash can neither
    lose an alert nor raise it twice.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import contextlib
import fcntl
import gzip
import hashlib
import json
import os
import re
import shutil
import sys
import time
from collections import Counter, defaultdict
from collections.abc import Callable, Iterator
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import partial
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import yaml

import archives

from collectors import COLLECTORS, Context, Reading, SourceFailure, Web, make_alert
from extractors import EXTRACTOR_NAMES, PRICE_RE

if sys.version_info < (3, 11):  # older versions fail to read some dates, without any error
    sys.exit("Python 3.11 ou plus récent est nécessaire")

EXIT_OK, EXIT_FAILED, EXIT_PARTIAL = 0, 1, 2
SCHEMA = 3
PARIS = ZoneInfo("Europe/Paris")
SCRIPT_DIR = Path(__file__).resolve().parent
RUNTIME_ENV = "DATA_HUB_WATCH_RUNTIME"
GEO_URL = "https://ipinfo.io/country"

OUTAGE_MIN_SOURCES = 4
MAX_RUN_SECONDS = 600  # then no new request: what was read is saved, the rest is a failure
TRANSIENT_DAYS = 3  # a network failure only calls for a human after three days
MAX_ALERTS_PER_SOURCE = 8
SILENT_DAYS = 45
KEEP_CLOSED_DAYS = 180
KEEP_REPORT_DAYS = 90

WEEKLY_TASK, MONTHLY_TASK = "weekly_review", "monthly_inventory"
FREQUENCIES = ("daily", "weekly", "monthly")
CLOSED_STATUSES = ("verified", "rejected", "proposed", "merged")


class WatchError(Exception):
    """The run as a whole cannot be trusted."""


class RefusedCommand(WatchError):
    """Wrong arguments: nothing was read, so the report of the day still holds."""


# --- Registry --------------------------------------------------------------------------------


def load_registry(path: Path) -> dict[str, Any]:
    try:
        registry = yaml.safe_load(path.read_text(encoding="utf-8"))
        sources = [
            {"type": kind, **entry}
            for section, kind in (("apis", ""), ("feeds", "feed"), ("pages", "page"))
            for entry in registry.get(section) or []
        ]
        events = registry.setdefault("scheduled_events", [])
        problems = list(_registry_problems(sources, registry["routing"], events))
    except (OSError, yaml.YAMLError, KeyError, TypeError, AttributeError, re.error) as exc:
        raise WatchError(f"registre illisible : {type(exc).__name__} {exc}") from exc
    if problems:
        raise WatchError("registre invalide : " + " ; ".join(problems[:5]))
    return {**registry, "sources": sources}


def _registry_problems(
    sources: list[dict[str, Any]], routing: dict[str, Any], events: list[dict[str, Any]]
) -> Iterator[str]:
    if not sources:
        yield "aucune source"
    for name, count in Counter(source["id"] for source in sources).items():
        if count > 1:
            yield f"identifiant en double : {name}"
    for source in sources:
        if source["type"] not in COLLECTORS:
            yield f"{source['id']} : type inconnu"
        if source["type"] == "page" and source.get("extractor") not in EXTRACTOR_NAMES:
            yield f"{source['id']} : extracteur inconnu"
        if source.get("frequency") not in FREQUENCIES:
            yield f"{source['id']} : fréquence inconnue"
        if not source["url"].startswith("https://") or not source["datasets"] or not source["actor"]:
            yield f"{source['id']} : url, datasets ou actor manquant"
        text_page = source.get("extractor") == "lines" and not source["url"].endswith(".md")
        if text_page and not {"must_match", "keep"} & set(source):  # any error page is a valid text
            yield f"{source['id']} : must_match ou keep obligatoire pour cette page"
        if unknown := set(source.get("alert_on", [])) - set(routing):
            yield f"{source['id']} : catégorie inconnue dans alert_on ({', '.join(sorted(unknown))})"
        for pattern in [*source.get("must_match", []), source.get("keep", ""), source.get("match", "")]:
            re.compile(pattern)
    for rule in routing.values():
        re.compile("|".join(rule["words"]))
    for event in events:
        if not isinstance(event["date"], date) or not event["id"] or not event["text"]:
            yield f"échéance invalide : {event['id']}"


# --- State -----------------------------------------------------------------------------------


@dataclass(frozen=True)
class Runtime:
    """Everything the watch writes. Lives outside Git."""

    root: Path

    @property
    def state(self) -> Path:
        return self.root / "state" / "state.json"

    @property
    def backup(self) -> Path:
        return self.root / "state" / "state.json.bak"

    @property
    def lock(self) -> Path:
        return self.root / "state" / "watch.lock"

    @property
    def archive(self) -> Path:
        return self.root / "state" / "archive"

    @property
    def reports(self) -> Path:
        return self.root / "reports"

    @property
    def latest(self) -> Path:
        return self.reports / "latest.md"


def write_atomically(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f"{path.name}.{os.getpid()}.tmp")
    with temporary.open("w", encoding="utf-8") as handle:
        handle.write(content)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)


def new_state(now: datetime) -> dict[str, Any]:
    return {
        "schema": SCHEMA,
        "created": now.isoformat(),
        "last_run": None,
        "sources": {},
        "alerts": {},
        "digest": {},
        "done": {},
    }


def load_state(runtime: Runtime) -> dict[str, Any] | None:
    if not runtime.state.exists():
        return None
    try:
        state = json.loads(runtime.state.read_text(encoding="utf-8"))
        valid = state["schema"] == SCHEMA and set(new_state(datetime.now())) <= set(state)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise WatchError(f"état illisible, restaurer {runtime.backup} ({exc})") from exc
    if not valid:
        raise WatchError(f"état d'une autre version dans {runtime.state} : le déplacer puis --init")
    return state


def save_state(runtime: Runtime, state: dict[str, Any]) -> None:
    if runtime.state.exists():
        shutil.copy2(runtime.state, f"{runtime.backup}.tmp")
        os.replace(f"{runtime.backup}.tmp", runtime.backup)
    write_atomically(runtime.state, json.dumps(state, ensure_ascii=False, indent=1))


def archive_text(runtime: Runtime, now: datetime, name: str, text: str) -> str:
    """Proof of what a source printed that day, before and after each change."""
    path = runtime.archive / name / f"{now:%Y%m%d-%H%M%S}.txt.gz"
    path.parent.mkdir(parents=True, exist_ok=True)
    with gzip.open(path, "wt", encoding="utf-8") as handle:
        handle.write(text)
    return str(path.relative_to(runtime.root))


@contextlib.contextmanager
def exclusive(runtime: Runtime) -> Iterator[None]:
    runtime.lock.parent.mkdir(parents=True, exist_ok=True)
    with runtime.lock.open("w") as handle:
        try:
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as exc:
            raise WatchError("une autre exécution est en cours") from exc
        yield


# --- Cadence and tasks -----------------------------------------------------------------------


def first_business_day(day: date) -> date:
    first = day.replace(day=1)
    return first + timedelta(days=max(0, 7 - first.weekday()) if first.weekday() > 4 else 0)


def period_start(frequency: str, today: date) -> date:
    """A source or a task is due when it was last done before this day."""
    if frequency == "weekly":
        return today - timedelta(days=today.weekday())
    if frequency == "monthly":
        start = first_business_day(today)
        return start if start <= today else first_business_day(today.replace(day=1) - timedelta(days=1))
    return today + timedelta(days=1)


def is_due(source: dict[str, Any], entry: dict[str, Any], today: date) -> bool:
    last = entry.get("last_success")
    if not last or entry.get("failure"):
        return True
    return datetime.fromisoformat(last).date() < period_start(source["frequency"], today)


def due_tasks(registry: dict[str, Any], state: dict[str, Any], today: date) -> dict[str, str]:
    done = {name: date.fromisoformat(day) for name, day in state["done"].items()}
    created = datetime.fromisoformat(state["created"]).date()
    tasks = {}
    if done.get(WEEKLY_TASK, created) < period_start("weekly", today):
        tasks[WEEKLY_TASK] = f"lire --digest ({len(state['digest'])} lignes) et la cohérence entre jeux"
    # Due from the first day: a baseline proves nothing about what is already published.
    if done.get(MONTHLY_TASK, date.min) < period_start("monthly", today):
        tasks[MONTHLY_TASK] = "comparer toutes les offres officielles aux données publiées"
    for event in registry["scheduled_events"]:
        if event["date"] <= today and event["id"] not in done:
            tasks[event["id"]] = event["text"]
    return tasks


# --- Applying readings to the state ----------------------------------------------------------


def alert_id(*parts: Any) -> str:
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False).encode()).hexdigest()[:8]


def open_alert(state: dict[str, Any], alert: dict[str, Any], now: datetime) -> None:
    """Same change, same id. A change that comes back after being closed is news again."""
    key = [alert[name] for name in ("source", "kind", "title", "added", "removed", "url")]
    known = state["alerts"].setdefault(
        alert_id(*key), {**alert, "status": "pending", "first_seen": now.isoformat(), "reopened": 0}
    )
    known["last_seen"] = now.isoformat()
    if known["status"] != "pending":
        known.update(alert)  # with the proof of the day
        _reopen(known)


def _reopen(alert: dict[str, Any]) -> None:
    alert.update(status="pending", reopened=alert["reopened"] + 1)
    alert.pop("closed", None)


def collapse(source: dict[str, Any], alerts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """A redesigned feed or catalogue must not flood the queue: one alert with the list."""
    if len(alerts) <= MAX_ALERTS_PER_SOURCE:
        return alerts
    priority = min(alert["priority"] for alert in alerts)
    title = f"{len(alerts)} changements d'un coup"
    return [make_alert(source, "flood", priority, title, added=[a["title"] for a in alerts])]


def apply_reading(
    state: dict[str, Any],
    source: dict[str, Any],
    reading: Reading,
    now: datetime,
    initial: bool,
    archive: Callable[[str, str], str],
) -> None:
    entry = state["sources"].setdefault(source["id"], {})
    first = "baseline" not in entry
    alerts = collapse(source, reading.alerts)
    if first and not initial:
        title = "première lecture : comparer cette page aux données publiées"
        lines = [line for version in reading.baseline.get("versions", []) for line in version["signals"]]
        alerts.append(make_alert(source, "new_source", "P2", title, added=lines))
    if (alerts or first or initial) and reading.evidence:
        path = archive(source["id"], f"{source['url']}\n{now.isoformat()}\n\n{reading.evidence}\n")
        alerts = [{**alert, "evidence": path} for alert in alerts]
    for alert in alerts:
        open_alert(state, alert, now)
    for item in reading.digest:
        state["digest"].setdefault(alert_id(*item.values()), {**item, "seen": now.isoformat()})
    changed = first or alerts or reading.digest
    entry.update(baseline=reading.baseline, last_success=now.isoformat())
    if changed:
        entry["last_change"] = now.isoformat()
    if reading.incomplete:
        apply_failure(state, source, reading.incomplete, now)
    else:
        entry.pop("failure", None)
        _close_failures(state, source, now)


def apply_failure(
    state: dict[str, Any], source: dict[str, Any], failure: SourceFailure, now: datetime
) -> None:
    """The exit code reports a failure every day; the queue asks for a human only once.

    An outage lasts until the next valid reading: a timeout in the middle neither closes the
    alert of a blind page nor raises a second one."""
    entry = state["sources"].setdefault(source["id"], {})
    today = now.date().isoformat()
    outage = entry.setdefault("failure", {"cause": "", "since": today, "days": 0, "last": ""})
    outage["days"] += outage["last"] != today
    outage.update(code=failure.code, message=failure.message, last=today)
    if failure.transient and (outage["cause"] or outage["days"] < TRANSIENT_DAYS):
        return
    cause = "network" if failure.transient else failure.code
    if cause != outage["cause"]:
        _close_failures(state, source, now)
        outage["cause"] = cause
    title = f"source illisible, {failure.code} : {failure.message}"
    alert = make_alert(source, "source_failure", "P1" if source.get("expected_currency") else "P2", title)
    known = state["alerts"].setdefault(
        alert_id(source["id"], "failure", cause, outage["since"]),
        {**alert, "status": "pending", "first_seen": now.isoformat(), "reopened": 0},
    )
    known["last_seen"] = now.isoformat()
    if known["status"] == "resolved":  # closed by a recovery the same day, not by somebody
        _reopen(known)


def _close_failures(state: dict[str, Any], source: dict[str, Any], now: datetime) -> None:
    for alert in state["alerts"].values():
        same = alert["source"] == source["id"] and alert["kind"] == "source_failure"
        if same and alert["status"] == "pending":
            alert.update(status="resolved", closed=now.isoformat())


def forget_old_entries(state: dict[str, Any], registry: dict[str, Any], now: datetime) -> None:
    known = {source["id"] for source in registry["sources"]}
    state["sources"] = {k: v for k, v in state["sources"].items() if k in known}
    limit = (now - timedelta(days=KEEP_CLOSED_DAYS)).isoformat()
    state["alerts"] = {
        k: v for k, v in state["alerts"].items() if v["status"] == "pending" or v.get("closed", "") >= limit
    }


# --- Report ----------------------------------------------------------------------------------

# Four vendors a day is what the agent handles in one session (METHODOLOGY.md, section 5).
MAX_GROUPS, MAX_ALERTS_PER_GROUP, MAX_LINES, MAX_WIDTH = 4, 4, 3, 170
MAX_DIGEST_LINES, MAX_DIGEST_WIDTH = 60, 500


def pending_alerts(state: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
    return [(key, alert) for key, alert in state["alerts"].items() if alert["status"] == "pending"]


def failing_sources(state: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {k: v["failure"] for k, v in state["sources"].items() if v.get("failure")}


def render_report(state: dict[str, Any], registry: dict[str, Any], now: datetime) -> str:
    """First line for machines and calm days, details below only when somebody has to act.

    It is the verdict of the last daily run, with the failures and alerts of the whole state:
    checking a single source by hand must not hide what is wrong elsewhere."""
    run, failing, pending = state["last_run"], failing_sources(state), pending_alerts(state)
    tasks = due_tasks(registry, state, now.date())
    geo = state.get("geo_issue")
    status = "FAILED" if run["outage"] else "PARTIAL" if failing or geo else "OK"
    verdict = "ACTION" if run["outage"] or pending or tasks or geo else "STOP"
    lines = [
        f"{datetime.fromisoformat(run['at']):%Y-%m-%d %H:%M} Paris | {status}"
        f" | {run['ok']}/{run['read']} sources lues | {len(failing)} en échec"
        f" | {len(pending)} alerte(s) | {len(tasks)} tâche(s) | {verdict}"
    ]
    if geo:
        lines.append(f"GEO (machine) : {geo}")
    if failing:
        lines.append("ÉCHECS (dernière lecture valide conservée) :")
        for name, failure in sorted(failing.items()):
            since = f"depuis le {failure['since']}, jour {failure['days']}"
            lines.append(f"  - {name} : {failure['code']}, {failure['message']} ({since})")
    if pending:
        lines += ["ALERTES :", *_render_alerts(pending)]
    if tasks:
        lines += ["TÂCHES (à clore avec --done) :", *(f"  - {k} : {v}" for k, v in tasks.items())]
    return "\n".join(lines) + "\n"


def _render_alerts(pending: list[tuple[str, dict[str, Any]]]) -> Iterator[str]:
    groups: dict[str, list[tuple[str, dict[str, Any]]]] = defaultdict(list)
    for key, alert in sorted(pending, key=lambda pair: (pair[1]["priority"], pair[1]["first_seen"])):
        groups[alert["actor"]].append((key, alert))
    for actor, alerts in list(groups.items())[:MAX_GROUPS]:
        yield f"{actor} ({len(alerts)})"
        for key, alert in alerts[:MAX_ALERTS_PER_GROUP]:
            again = f" (réouverte {alert['reopened']}x)" if alert["reopened"] else ""
            yield f"  [{key}] {alert['priority']} {alert['source']}{again} : {alert['title'][:MAX_WIDTH]}"
            yield f"    {','.join(alert['datasets'])} | {alert['url']}"
            for line in alert.get("guidance", []):
                yield "    " + line
            yield from _render_changes(alert)
        if len(alerts) > MAX_ALERTS_PER_GROUP:
            yield f"  +{len(alerts) - MAX_ALERTS_PER_GROUP} autre(s) : --list"
    if len(groups) > MAX_GROUPS:
        yield f"+{len(groups) - MAX_GROUPS} autre(s) acteur(s) : --list"


def _render_changes(alert: dict[str, Any], limit: int | None = MAX_LINES) -> Iterator[str]:
    sides = {"-": alert["removed"], "+": alert["added"]}
    subjects = {sign: {_subject(line): line for line in lines} for sign, lines in sides.items()}
    for sign, lines in sides.items():
        opposite = subjects["+" if sign == "-" else "-"]
        for line in lines[:limit]:
            shown = _focus(line, opposite.get(_subject(line), "")) if limit else line
            yield f"    {sign} {shown}"
        if limit and len(lines) > limit:
            yield f"    {sign} et {len(lines) - limit} autre(s) ligne(s) : --show"


def _subject(line: str) -> str:
    price = PRICE_RE.search(line)
    return line[: price.start()] if price else line[:40]


def _focus(line: str, other: str) -> str:
    """Show the part of a long line that changed, not its first words."""
    if len(line) <= MAX_WIDTH:
        return line
    start = max(0, len(os.path.commonprefix([line, other])) - 60) if other else 0
    return ("…" if start else "") + line[start : start + MAX_WIDTH] + "…"


def render_digest(
    state: dict[str, Any], registry: dict[str, Any], now: datetime
) -> tuple[str, list[str]]:
    """Show skipped items and return the keys covered by this review."""
    pages = {source["id"]: source.get("proof_url") or source["url"] for source in registry["sources"]}
    groups: dict[str, list[tuple[str, dict[str, Any]]]] = defaultdict(list)
    for key, item in state["digest"].items():
        groups[item["source"]].append((key, item))
    shown = []
    lines = [f"{len(state['digest'])} ligne(s) non retenue(s) depuis la dernière revue"]
    for name, items in sorted(groups.items()):
        lines.append(f"{name} ({len(items)}) {pages.get(name, '')}".rstrip())
        for key, item in items[:MAX_DIGEST_LINES]:
            lines.append(f"  - {item['title'][:MAX_DIGEST_WIDTH]} {item['url']}".rstrip())
            shown.append(key)
        if len(items) > MAX_DIGEST_LINES:
            lines.append(f"  +{len(items) - MAX_DIGEST_LINES} autre(s) : relancer --digest après --done weekly_review")
    if geo := state.get("geo_issue"):
        lines.append(f"GEO (machine) : {geo}")
    if failing := failing_sources(state):
        lines.append("Toujours en échec : " + ", ".join(f"{k} ({v['code']})" for k, v in failing.items()))
        lines.extend(f"  - {k} : {v['message']}" for k, v in failing.items() if v["code"] == "GEO")
    limit = (now - timedelta(days=SILENT_DAYS)).isoformat()
    silent = [
        source["id"]
        for source in registry["sources"]
        if "" < state["sources"].get(source["id"], {}).get("last_change", "") < limit
    ]
    if silent:
        lines.append(f"Sans changement depuis {SILENT_DAYS} jours, à contrôler : {', '.join(silent)}")
    return "\n".join(lines) + "\n", shown


def write_run_report(
    runtime: Runtime, state: dict[str, Any], run: dict[str, Any], results: dict[str, Any], now: datetime
) -> None:
    detail = {}
    for name, result in results.items():
        failed = result if isinstance(result, SourceFailure) else result.incomplete
        detail[name] = f"{failed.code} : {failed.message}" if failed else "ok"
    report = {**run, "sources": detail, "pending": [k for k, _ in pending_alerts(state)]}
    path = runtime.reports / f"{now:%Y-%m-%d-%H%M%S}.json"
    write_atomically(path, json.dumps(report, ensure_ascii=False, indent=1))
    limit = f"{now - timedelta(days=KEEP_REPORT_DAYS):%Y-%m-%d}"
    for old in runtime.reports.glob("20*.json"):
        if old.name < limit:
            old.unlink()


# --- Commands --------------------------------------------------------------------------------


def select_sources(
    args: argparse.Namespace, registry: dict[str, Any], state: dict[str, Any], today: date
) -> list[dict[str, Any]]:
    """Without filter: what is due today. With a filter: exactly what was asked, due or not."""
    sources = registry["sources"]
    if args.source:
        unknown = set(args.source) - {source["id"] for source in sources}
        if unknown:
            raise RefusedCommand(f"source inconnue : {', '.join(sorted(unknown))}")
        sources = [source for source in sources if source["id"] in args.source]
    if args.dataset:
        sources = [source for source in sources if args.dataset in source["datasets"]]
    if args.frequency:
        sources = [source for source in sources if source["frequency"] == args.frequency]
    if not (args.filtered or args.force or args.init):
        sources = [s for s in sources if is_due(s, state["sources"].get(s["id"], {}), today)]
    if not sources and (args.filtered or args.force or args.init):
        raise RefusedCommand("aucune source à lire avec ces filtres")
    return sources


def read_source(
    source: dict[str, Any], entry: dict[str, Any], context: Context, initial: bool
) -> Reading | SourceFailure:
    try:
        previous = None if initial else entry.get("baseline")
        return COLLECTORS[source["type"]](source, previous, context)
    except SourceFailure as failure:
        return failure
    except Exception as exc:  # a bug on one source must not hide the others
        return SourceFailure("ERROR", f"{type(exc).__name__} : {exc}"[:200])


def check_country(web: Web) -> str:
    try:
        page = web.get(GEO_URL)
    except SourceFailure as failure:
        return f"pays de l’IP invérifiable ({failure.code})"
    country = page.text.strip()
    if page.status != 200 or not re.fullmatch(r"[A-Z]{2}", country):
        return f"pays de l’IP invérifiable (HTTP {page.status})"
    return "" if country == "FR" else f"IP hors de France ({country})"


def watch(args: argparse.Namespace, runtime: Runtime, web: Web, now: datetime) -> int:
    registry = load_registry(args.registry)
    state = load_state(runtime)
    if args.init and state and not args.source:
        raise RefusedCommand("état déjà présent : --init --source ID pour une seule source")
    if state is None:
        if runtime.backup.exists() and not args.dry_run:
            raise WatchError(f"état absent : restaurer {runtime.backup}, ou l'écarter avant --init")
        if not args.init and not args.dry_run:
            raise WatchError("aucun état : lancer --init une fois, puis comparer aux données publiées")
        if args.init and args.filtered:
            raise RefusedCommand("la première initialisation porte sur toutes les sources")
        state = new_state(now)
    selected = select_sources(args, registry, state, now.date())
    geo_issue = check_country(web)
    if not selected and not (geo_issue or state.get("geo_issue")):
        raise RefusedCommand("aucune source à lire avec ces filtres")
    state["geo_issue"] = geo_issue
    if not args.dry_run:  # if the run is killed, yesterday's "OK | STOP" must not stay the last word
        write_atomically(runtime.latest, status_line(now, "EN COURS", "exécution non terminée") + "\n")
    context = Context(web, now, registry["routing"], time.monotonic() + MAX_RUN_SECONDS)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        jobs = {
            s["id"]: pool.submit(read_source, s, state["sources"].get(s["id"], {}), context, args.init)
            for s in selected
        }
        results = {name: job.result() for name, job in jobs.items()}

    failed = sum(isinstance(result, SourceFailure) for result in results.values())
    ok = len(selected) - failed
    outage = len(selected) >= OUTAGE_MIN_SOURCES and failed * 2 >= len(selected)
    if outage and args.init:
        raise WatchError(f"initialisation abandonnée : {failed} sources illisibles sur {len(selected)}")
    archive = (lambda name, text: "") if args.dry_run else partial(archive_text, runtime, now)
    for source in selected:
        result = results[source["id"]]
        if isinstance(result, SourceFailure):
            apply_failure(state, source, result, now)
        else:
            apply_reading(state, source, result, now, args.init, archive)
    if not args.dry_run:
        queue = archives.Queue(get=web.archive_get, deadline=context.deadline)
        archives.record_readings(runtime.root, now, selected, results, state, queue)
    run = {"at": now.isoformat(), "read": len(selected), "ok": ok, "outage": outage, "geo_issue": state["geo_issue"]}
    if not args.filtered or not state["last_run"]:
        state["last_run"] = run
    forget_old_entries(state, registry, now)

    report = render_report(state, registry, now)
    if not args.dry_run:
        save_state(runtime, state)
        write_run_report(runtime, state, run, results, now)
        write_atomically(runtime.latest, report)
    if args.filtered:
        print(f"Lecture demandée : {ok}/{len(selected)} source(s) lue(s)")
    sys.stdout.write(report)
    if outage:
        return EXIT_FAILED
    return EXIT_PARTIAL if failing_sources(state) or state["geo_issue"] else EXIT_OK


def close(args: argparse.Namespace, runtime: Runtime, now: datetime) -> int:
    """--ack and --done: update the queue, then the report, without reading any source."""
    registry, state = load_registry(args.registry), load_state(runtime)
    if state is None or not state["last_run"]:
        raise WatchError("aucun état : rien à clore")
    events = {event["id"] for event in registry["scheduled_events"]}
    unknown = set(args.ack) - set(state["alerts"])
    unknown |= set(args.done) - {WEEKLY_TASK, MONTHLY_TASK} - events
    if unknown:
        raise WatchError(f"alerte ou tâche inconnue : {', '.join(sorted(unknown))}")
    for key in args.ack:
        state["alerts"][key].update(status=args.status, closed=now.isoformat())
    for task in args.done:
        if task == WEEKLY_TASK:
            for key in state.pop("digest_shown", []):
                state["digest"].pop(key, None)
            if state["digest"]:
                continue
        state["done"][task] = now.date().isoformat()
    report = render_report(state, registry, now)
    save_state(runtime, state)
    write_atomically(runtime.latest, report)
    sys.stdout.write(report)
    return EXIT_OK


def show(args: argparse.Namespace, runtime: Runtime, now: datetime) -> int:
    """Display state and remember the digest items shown for weekly review."""
    registry, state = load_registry(args.registry), load_state(runtime)
    if state is None:
        raise WatchError("aucun état : rien à afficher")
    if args.digest:
        report, shown = render_digest(state, registry, now)
        sys.stdout.write(report)
        sys.stdout.flush()
        if not args.dry_run and shown != state.get("digest_shown", []):
            state["digest_shown"] = shown
            save_state(runtime, state)
    if args.list:
        for key, alert in pending_alerts(state):
            title = alert["title"][:140]
            print(f"[{key}] {alert['priority']} {alert['actor']} | {alert['source']} | {title}")
    for key in args.show:
        if key not in state["alerts"]:
            raise WatchError(f"alerte inconnue : {key}")
        alert = state["alerts"][key]
        print(f"[{key}] {alert['priority']} {alert['actor']} | {alert['source']} | {alert['status']}")
        print(f"{alert['title']}\n{alert['url']}\npreuve : {alert.get('evidence', 'aucune')}")
        print("\n".join(_render_changes(alert, limit=None)))
    return EXIT_OK


class Parser(argparse.ArgumentParser):
    def error(self, message: str) -> None:  # type: ignore[override]
        """argparse exits with 2, which would read as PARTIAL."""
        self.exit(EXIT_FAILED, f"{self.format_usage()}{self.prog}: {message}\n")


def parse_arguments(argv: list[str] | None) -> argparse.Namespace:
    parser = Parser(description="TVC Data Hub watch (see README.md)")
    parser.add_argument("--due", action="store_true", help="read what is due today (default)")
    parser.add_argument("--frequency", choices=FREQUENCIES)
    parser.add_argument("--source", action="append", default=[], metavar="ID")
    parser.add_argument("--dataset", metavar="SLUG")
    parser.add_argument("--force", action="store_true", help="read every source, due or not")
    parser.add_argument("--init", action="store_true", help="first run, or new baseline with --source")
    parser.add_argument("--dry-run", action="store_true", help="read and report, write nothing")
    parser.add_argument("--ack", nargs="+", default=[], metavar="ALERT")
    parser.add_argument("--status", choices=CLOSED_STATUSES, default="verified")
    parser.add_argument("--done", nargs="+", default=[], metavar="TASK")
    parser.add_argument("--show", nargs="+", default=[], metavar="ALERT")
    parser.add_argument("--list", action="store_true", help="every pending alert")
    parser.add_argument("--digest", action="store_true", help="titles left out by the filters")
    parser.add_argument("--registry", type=Path, default=SCRIPT_DIR / "registry.yaml")
    default_runtime = Path(os.environ.get(RUNTIME_ENV) or SCRIPT_DIR)
    parser.add_argument("--runtime-dir", type=Path, default=default_runtime, help=f"or ${RUNTIME_ENV}")
    args = parser.parse_args(argv)
    args.filtered = bool(args.source or args.dataset or args.frequency)
    return args


def main(argv: list[str] | None = None, web: Web | None = None, now: datetime | None = None) -> int:
    args = parse_arguments(argv)
    runtime, now = Runtime(args.runtime_dir), now or datetime.now(PARIS)
    try:
        if args.digest and not args.dry_run:
            with exclusive(runtime):
                return show(args, runtime, now)
        if args.show or args.list or args.digest:
            return show(args, runtime, now)
        if args.dry_run:
            return watch(args, runtime, web or Web(), now)
        with exclusive(runtime):
            if args.ack or args.done:
                return close(args, runtime, now)
            return watch_or_report_failure(args, runtime, web or Web(), now)
    except WatchError as exc:
        print(status_line(now, "FAILED", str(exc)))
        return EXIT_FAILED


def watch_or_report_failure(args: argparse.Namespace, runtime: Runtime, web: Web, now: datetime) -> int:
    try:
        return watch(args, runtime, web, now)
    except RefusedCommand:
        raise
    except Exception as exc:
        reason = str(exc) if isinstance(exc, WatchError) else f"{type(exc).__name__} : {exc}"
        write_atomically(runtime.latest, status_line(now, "FAILED", reason) + "\n")
        raise


def status_line(now: datetime, status: str, reason: str) -> str:
    return f"{now:%Y-%m-%d %H:%M} Paris | {status} | {reason} | ACTION"


if __name__ == "__main__":
    sys.exit(main())
