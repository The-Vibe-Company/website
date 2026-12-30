"""One run after the other: exit codes, idempotence, alert queue, tasks and command line."""

from __future__ import annotations

import fcntl
import json
import os
import re
import subprocess
import sys
import unittest
from collections import Counter
from datetime import date
from pathlib import Path
from unittest import mock

from support import SCRIPT_DIR, SHIPPED_REGISTRY, WatchCase, down, feed, price_page, source

import daily_watch
from collectors import SourceFailure

EMPTY = "<!doctype html><html><body><main><h1>Pricing</h1><p>Loading</p></main></body></html>"


class ExitCodes(WatchCase):
    def setUp(self) -> None:
        super().setUp()
        self.register(pages=[source(name) for name in ("a", "b", "c", "d")])
        self.start(**{name: price_page(Plus="$20", Pro="$100") for name in ("a", "b", "c", "d")})

    def break_sources(self, *names: str) -> None:
        for name in names:
            self.web.serve(f"https://vendor.test/{name}", down())

    def test_healthy_run_exits_0_and_asks_for_nothing(self) -> None:
        self.assertEqual(self.watch(), 0)
        self.assertRegex(self.output, r"^2027-01-05 08:00 Paris \| OK \| 4/4 .*\| STOP\n$")

    def test_non_french_ip_alerts_even_when_all_sources_are_read(self) -> None:
        self.web.serve(daily_watch.GEO_URL, "DE")
        self.assertEqual(self.watch(), 2)
        self.assertIn("PARTIAL | 4/4", self.latest)
        self.assertIn("| ACTION", self.latest)
        self.watch("--digest")
        self.assertIn("GEO (machine) : IP hors de France (DE)", self.output)
        self.web.serve(daily_watch.GEO_URL, "FR")
        self.assertEqual(self.watch(), 0)
        self.assertNotIn("GEO", self.latest)

    def test_country_check_alerts_even_with_no_sources_due(self) -> None:
        self.register(pages=[source("a", frequency="weekly")])
        self.web.serve(daily_watch.GEO_URL, "DE")
        self.assertEqual(self.watch(), 2)
        self.assertIn("PARTIAL | 0/0", self.latest)
        self.assertIn("GEO (machine)", self.latest)

    def test_unavailable_country_check_alerts(self) -> None:
        self.web.serve(daily_watch.GEO_URL, down())
        self.assertEqual(self.watch(), 2)
        self.assertIn("GEO (machine) : pays de l’IP invérifiable", self.latest)

    def test_page_currency_change_alerts_even_on_a_french_ip(self) -> None:
        self.register(pages=[source("a", expected_currency="USD")])
        before = self.state["sources"]["a"]["baseline"]
        self.web.serve("https://vendor.test/a", price_page(Plus="$20", Pro="103 €"))
        self.assertEqual(self.watch(), 2)
        self.assertEqual(self.state["sources"]["a"]["baseline"], before)
        self.watch("--digest")
        self.assertIn("a (GEO)", self.output)
        self.assertIn("devises modifiées", self.output)

    def test_first_line_tells_whether_an_agent_must_start(self) -> None:
        def verdict(*arguments: str) -> tuple[str, str]:
            self.watch(*arguments)
            fields = self.latest.split("\n")[0].split(" | ")
            return fields[1], fields[-1]

        self.assertEqual(verdict(), ("OK", "STOP"))
        self.web.serve("https://vendor.test/a", price_page(Plus="$25", Pro="$100"))
        self.assertEqual(verdict(), ("OK", "ACTION"))  # an alert, no task
        self.assertEqual(verdict("--ack", *self.state["alerts"]), ("OK", "STOP"))
        self.break_sources("b")
        self.assertEqual(verdict(), ("PARTIAL", "STOP"))  # one network error asks for nobody
        self.next_day(6)  # Monday
        self.web.serve("https://vendor.test/b", price_page(Plus="$20", Pro="$100"))
        self.assertEqual(verdict(), ("OK", "ACTION"))  # a task, no alert
        self.assertIn("weekly_review", self.latest)
        self.assertEqual(verdict("--done", "weekly_review"), ("OK", "STOP"))

    def test_blind_page_exits_2_and_keeps_the_last_valid_baseline(self) -> None:
        before = self.state["sources"]["a"]["baseline"]
        self.web.serve("https://vendor.test/a", EMPTY)
        self.assertEqual(self.watch(), 2)
        self.assertIn("BLIND", self.latest)
        self.assertEqual(self.state["sources"]["a"]["baseline"], before)

    def test_blind_page_stays_partial_every_day_but_is_queued_once(self) -> None:
        self.web.serve("https://vendor.test/a", EMPTY)
        for _ in range(3):
            self.assertEqual(self.watch(), 2)
            self.next_day()
        self.assertEqual([alert["kind"] for alert in self.pending()], ["source_failure"])

    def test_recovery_exits_0_and_closes_the_failure_without_a_false_change(self) -> None:
        self.web.serve("https://vendor.test/a", EMPTY)
        self.watch()
        self.next_day()
        self.web.serve("https://vendor.test/a", price_page(Plus="$20", Pro="$100"))
        self.assertEqual(self.watch(), 0)
        self.assertEqual(self.pending(), [])

    def test_one_network_failure_exits_2_and_asks_for_a_human_on_the_third_day(self) -> None:
        self.break_sources("a")
        pending = []
        for _ in range(3):
            self.assertEqual(self.watch(), 2)
            pending.append(len(self.pending()))
            self.next_day()
        self.assertEqual(pending, [0, 0, 1])

    def test_errors_that_alternate_are_one_outage(self) -> None:
        busy = SourceFailure("HTTP", "HTTP 503", transient=True)
        pending = []
        for error in (down(), busy, down(), busy):
            self.web.serve("https://vendor.test/a", error)
            self.assertEqual(self.watch(), 2)
            pending.append(len(self.pending()))
            self.next_day()
        self.assertEqual(pending, [0, 0, 1, 1])

    def test_failure_that_comes_back_the_same_day_returns_to_the_queue(self) -> None:
        for body, code, expected in (
            (EMPTY, 2, 1),
            (price_page(Plus="$20", Pro="$100"), 0, 0),
            (EMPTY, 2, 1),
        ):
            self.web.serve("https://vendor.test/a", body)
            self.assertEqual(self.watch(), code)
            self.assertEqual(len(self.pending()), expected)
        self.watch("--ack", *self.state["alerts"], "--status", "rejected")
        self.next_day()
        self.assertEqual((self.watch(), self.pending()), (2, []))

    def test_passing_error_does_not_close_the_alert_of_a_blind_page(self) -> None:
        def day(body: str | SourceFailure, code: int = 200) -> list[str]:
            self.web.serve("https://vendor.test/a", body, status=code)
            self.assertEqual(self.watch(), 2)
            self.next_day()
            return [alert["title"].split(" :")[0] for alert in self.pending()]

        blind, gone = ["source illisible, BLIND"], ["source illisible, HTTP"]
        self.assertEqual([day(EMPTY), day(down()), day(EMPTY)], [blind, blind, blind])
        self.assertEqual([day("gone", 404), day(down())], [gone, gone])  # another lasting error is news
        self.watch("--ack", *self.state["alerts"])
        self.assertEqual([day(down()), day("gone", 404)], [[], []])  # somebody already knows
        self.assertEqual(len(self.state["alerts"]), 2)

    def test_general_outage_exits_1(self) -> None:
        self.break_sources("a", "b")
        self.assertEqual(self.watch(), 1)
        self.assertRegex(self.latest, r"\| FAILED \| 2/4 .*\| ACTION\n")

    def test_checking_one_source_again_does_not_hide_the_other_failures(self) -> None:
        self.web.serve("https://vendor.test/a", EMPTY)
        self.watch()
        self.assertEqual(self.watch("--source", "b"), 2)
        self.assertIn("a : BLIND", self.latest)

    def test_reading_one_source_by_hand_keeps_the_verdict_of_the_day(self) -> None:
        self.break_sources("a", "b", "c")
        self.assertEqual(self.watch(), 1)
        self.assertEqual(self.watch("--source", "d"), 2)
        self.assertIn("Lecture demandée : 1/1", self.output)
        self.assertRegex(self.latest, r"^2027-01-05 .*\| FAILED \| 1/4 .*\| ACTION\n")
        self.next_day()  # no daily run that day
        self.watch("--source", "d")
        self.assertRegex(self.latest, r"^2027-01-05 ")

    def test_bug_on_one_source_exits_2_and_the_others_are_still_read(self) -> None:
        self.web.serve("https://vendor.test/a", ValueError("boom"))
        self.web.serve("https://vendor.test/b", price_page(Plus="$25", Pro="$100"))
        self.assertEqual(self.watch(), 2)
        self.assertIn("a : ERROR, ValueError : boom", self.output)
        self.assertIn("$25", self.output)

    def test_crash_exits_1_and_yesterday_report_does_not_stay_ok(self) -> None:
        self.assertIn("| OK |", self.latest)
        crash = (
            "import sys; sys.path.insert(0, sys.argv.pop(1)); import daily_watch;"
            "daily_watch.load_state = lambda runtime: 1 / 0;"
            "sys.exit(daily_watch.main(sys.argv[1:]))"
        )
        arguments = ["--runtime-dir", self.runtime, "--registry", self.runtime / "registry.yaml"]
        command = [sys.executable, "-B", "-c", crash, SCRIPT_DIR, *arguments]
        run = subprocess.run(command, capture_output=True)
        self.assertEqual(run.returncode, 1)
        self.assertRegex(self.latest, r"\| FAILED \| ZeroDivisionError.*\| ACTION")

    def test_killed_run_does_not_leave_the_report_of_yesterday(self) -> None:
        self.web.serve("https://vendor.test/a", KeyboardInterrupt())
        self.assertRaises(KeyboardInterrupt, self.watch)
        self.assertRegex(self.latest, r"\| EN COURS \| .*\| ACTION")


class UnusableSetup(WatchCase):
    """Nothing here may end with "OK, 0 source, stop"."""

    def assert_failed(self, *arguments: str, reason: str) -> None:
        self.assertEqual(self.watch(*arguments), 1)
        self.assertRegex(self.output, rf"\| FAILED \| .*{reason}")

    def test_missing_state_exits_1(self) -> None:
        self.register(pages=[source("a")])
        self.assert_failed(reason="aucun état")

    def test_lost_state_points_to_its_backup_and_refuses_a_new_start(self) -> None:
        self.register(pages=[source("a")])
        self.start(a=price_page(Plus="$20"))
        state = self.runtime / "state" / "state.json"
        previous = state.read_bytes()
        self.watch()
        backup = state.with_name("state.json.bak")
        self.assertEqual(backup.read_bytes(), previous)
        state.unlink()
        for command in ((), ("--init",)):
            self.assert_failed(*command, reason="restaurer .*state.json.bak")
        self.assertEqual(backup.read_bytes(), previous)

    def test_corrupted_state_exits_1_and_is_left_untouched(self) -> None:
        self.register(pages=[source("a")])
        self.start(a=price_page(Plus="$20"))
        state = self.runtime / "state" / "state.json"
        for content in ("{", "[]", '{"schema": 2}'):
            state.write_text(content, encoding="utf-8")
            self.assert_failed(reason="état")
            self.assertEqual(state.read_text(encoding="utf-8"), content)

    def test_wrong_registry_exits_1(self) -> None:
        cases = {
            "aucune source": [],
            "en double": [source("a"), source("a")],
            "extracteur inconnu": [source("a", extractor="magic")],
            "fréquence inconnue": [source("a", frequency="hourly")],
            "alert_on": [source("a", extractor="lines", keep=".", alert_on=["prices"])],
            "must_match ou keep": [source("a", extractor="lines")],
            "illisible": [source("a", must_match=["("])],
        }
        for reason, pages in cases.items():
            with self.subTest(reason):
                self.register(pages=pages)
                self.assert_failed("--init", reason=reason)

    def test_unknown_source_or_empty_filter_exits_1(self) -> None:
        self.register(pages=[source("a")])
        self.start(a=price_page(Plus="$20"))
        report = self.latest
        self.assert_failed("--source", "openai_pricng", reason="source inconnue")
        self.assert_failed("--dataset", "nope", reason="aucune source")
        self.assertEqual(self.latest, report)  # nothing was read: the report of the day still holds

    def test_wrong_option_exits_1_and_not_2(self) -> None:
        with mock.patch("sys.stderr"), self.assertRaises(SystemExit) as stop:
            daily_watch.main(["--frequency", "hourly"])
        self.assertEqual(stop.exception.code, 1)

    def test_first_run_during_an_outage_writes_no_state(self) -> None:
        self.register(pages=[source(name) for name in "abcd"])
        for name in "abcd":
            self.web.serve(f"https://vendor.test/{name}", down())
        self.assert_failed("--init", reason="initialisation abandonnée")
        self.assertFalse((self.runtime / "state" / "state.json").exists())

    def test_second_init_is_refused_because_it_would_absorb_changes(self) -> None:
        self.register(pages=[source("a")])
        self.start(a=price_page(Plus="$20"))
        self.assert_failed("--init", reason="état déjà présent")

    def test_two_runs_cannot_overlap(self) -> None:
        self.register(pages=[source("a")])
        self.start(a=price_page(Plus="$20"))
        with (self.runtime / "state" / "watch.lock").open("w") as handle:
            fcntl.flock(handle, fcntl.LOCK_EX)
            self.assert_failed(reason="une autre exécution")


class Idempotence(WatchCase):
    def setUp(self) -> None:
        super().setUp()
        self.register(pages=[source("plans")], feeds=[source("news")])
        self.start(plans=price_page(Plus="$20", Pro="$100"), news=feed("Company update"))

    def test_same_content_changes_nothing_but_the_time_of_the_run(self) -> None:
        def stable() -> str:
            state = self.state
            state["last_run"] = None
            for entry in state["sources"].values():
                entry["last_success"] = ""
            return json.dumps(state, sort_keys=True)

        self.watch()
        before = stable()
        self.assertEqual(self.watch("--force"), 0)
        self.assertEqual(stable(), before)

    def test_a_change_is_queued_once_whatever_the_number_of_runs(self) -> None:
        self.web.serve("https://vendor.test/plans", price_page(Plus="$25", Pro="$100"))
        self.web.serve("https://vendor.test/news", feed("Company update", "GPT-7 is here"))
        for _ in range(3):
            self.assertEqual(self.watch(), 0)
        self.assertEqual(sorted(alert["kind"] for alert in self.pending()), ["change", "models"])

    def test_a_crash_while_saving_loses_no_alert(self) -> None:
        replace = os.replace

        def full_disk(origin: str, target: str) -> None:
            if Path(target).name == "state.json":
                raise OSError("No space left on device")
            replace(origin, target)

        self.web.serve("https://vendor.test/plans", price_page(Plus="$25", Pro="$100"))
        with mock.patch("daily_watch.os.replace", side_effect=full_disk):
            self.assertRaises(OSError, self.watch)
        self.assertRegex(self.latest, r"\| FAILED \| OSError.*\| ACTION")
        self.assertEqual(self.watch(), 0)
        self.assertEqual([alert["kind"] for alert in self.pending()], ["change"])

    def test_the_queue_survives_until_it_is_closed(self) -> None:
        self.web.serve("https://vendor.test/plans", price_page(Plus="$25", Pro="$100"))
        self.watch()
        self.next_day(9)
        self.assertEqual(self.watch(), 0)
        self.assertRegex(self.output, r"1 alerte\(s\) .*\| ACTION")
        (key,) = self.state["alerts"]
        self.assertEqual(self.watch("--ack", key, "--status", "proposed", "--done", "weekly_review"), 0)
        self.assertIn("| STOP", self.latest)

    def test_a_price_that_goes_back_and_forth_is_reported_each_time(self) -> None:
        reported = 0
        for price in ("$25", "$20", "$25"):
            self.web.serve("https://vendor.test/plans", price_page(Plus=price, Pro="$100"))
            self.watch()
            reported += len(self.pending())
            self.watch("--ack", *(k for k, v in self.state["alerts"].items() if v["status"] == "pending"))
            self.next_day()
        self.assertEqual(reported, 3)
        self.assertEqual(max(alert["reopened"] for alert in self.state["alerts"].values()), 1)

    def test_dry_run_writes_nothing(self) -> None:
        def files() -> dict[str, bytes]:
            return {str(p): p.read_bytes() for p in self.runtime.rglob("*") if p.is_file()}

        before = files()
        self.web.serve("https://vendor.test/plans", price_page(Plus="$25", Pro="$100"))
        self.assertEqual(self.watch("--dry-run"), 0)
        self.assertIn("$25", self.output)
        self.assertEqual(files(), before)

    def test_mistyped_alert_id_changes_nothing(self) -> None:
        before = self.latest
        self.assertEqual(self.watch("--ack", "deadbeef"), 1)
        self.assertEqual(self.latest, before)

    def test_source_added_later_asks_for_a_comparison_with_the_published_figures(self) -> None:
        self.register(pages=[source("plans"), source("new")], feeds=[source("news")])
        self.web.serve("https://vendor.test/new", price_page(Max="$200"))
        self.assertEqual(self.watch(), 0)
        (alert,) = self.pending()
        self.assertEqual((alert["kind"], alert["added"]), ("new_source", ["[Max] $200 per month"]))

    def test_redesigned_page_is_accepted_by_hand_for_one_source(self) -> None:
        plans = {f"Plan{n}": f"${n}" for n in range(1, 11)}
        self.web.serve("https://vendor.test/plans", price_page(**plans))
        self.watch()
        self.web.serve("https://vendor.test/plans", price_page(Pro="$100"))
        self.assertEqual(self.watch(), 2)  # SHRUNK
        self.assertEqual(self.watch("--init", "--source", "plans"), 0)
        versions = self.state["sources"]["plans"]["baseline"]["versions"]
        self.assertEqual([version["signals"] for version in versions], [["[Pro] $100 per month"]])
        self.assertEqual(self.archived("plans")[-1].count("[Pro]"), 0)
        self.assertIn("Pro\n$100 per month", self.archived("plans")[-1])
        self.assertEqual(self.watch(), 0)

    def test_reopened_alert_shows_the_proof_of_the_day(self) -> None:
        proofs = []
        for price in ("$25", "$20", "$25"):
            self.next_day()
            self.web.serve("https://vendor.test/plans", price_page(Plus=price, Pro="$100"))
            self.watch()
            proofs.append(self.pending()[0]["evidence"])
            self.watch("--ack", *self.state["alerts"])
        self.assertEqual(len(set(proofs)), 3)

    def test_a_source_can_be_tried_without_any_state(self) -> None:
        (self.runtime / "state" / "state.json").unlink()
        self.assertEqual(self.watch("--dry-run", "--source", "plans"), 0, self.output)
        self.assertIn("+ [Pro] $100 per month", self.output)
        self.assertFalse((self.runtime / "state" / "state.json").exists())


class Report(WatchCase):
    def test_changes_show_the_old_and_the_new_line_with_their_context(self) -> None:
        self.register(pages=[source("plans")])
        self.start(plans=price_page(Plus="$20", Pro="$100"))
        self.web.serve("https://vendor.test/plans", price_page(Plus="$25", Pro="$100"))
        self.watch()
        self.assertIn("- [Plus] $20 per month", self.output)
        self.assertIn("+ [Plus] $25 per month", self.output)
        key = next(iter(self.state["alerts"]))
        self.watch("--show", key)
        archived = self.output.split("preuve : ")[1].split("\n")[0]
        self.assertTrue((self.runtime / archived).is_file())

    def test_a_flood_becomes_one_alert(self) -> None:
        self.register(feeds=[source("news")])
        self.start(news=feed("Company update"))
        titles = (f"GPT-{n} is here" for n in range(5, 25))
        self.web.serve("https://vendor.test/news", feed("Company update", *titles))
        self.watch()
        (alert,) = self.pending()
        self.assertEqual((alert["kind"], alert["priority"], len(alert["added"])), ("flood", "P1", 20))

    def test_titles_left_out_are_listed_in_the_weekly_digest(self) -> None:
        self.register(feeds=[source("news")])
        self.start(news=feed("Company update"))
        self.web.serve("https://vendor.test/news", feed("Company update", "A new office in Lyon"))
        self.watch()
        self.assertEqual(self.pending(), [])
        self.watch("--digest")
        self.assertIn("A new office in Lyon", self.output)
        self.assertIn("https://vendor.test/post/A-new-office-in-Lyon", self.output)
        self.watch("--done", "weekly_review")
        self.watch("--digest")
        self.assertIn("0 ligne(s)", self.output)

    def test_weekly_digest_stays_short_and_recalls_the_failures(self) -> None:
        self.register(pages=[source("plans")], feeds=[source("news")])
        self.start(plans=price_page(Plus="$20"), news=feed("Company update"))
        titles = (f"Story {n}" for n in range(100))
        self.web.serve("https://vendor.test/news", feed("Company update", *titles))
        self.web.serve("https://vendor.test/plans", EMPTY)
        self.assertEqual(self.watch(), 2)
        self.watch("--digest")
        self.assertIn("+40 autre(s)", self.output)
        self.assertIn("Toujours en échec : plans (BLIND)", self.output)


    def test_weekly_done_preserves_overflow_and_items_added_after_display(self) -> None:
        self.register(feeds=[source("news")])
        self.start(news=feed("Company update"))
        titles = [f"Story {n:03}" for n in range(100)]
        self.web.serve("https://vendor.test/news", feed("Company update", *titles))
        self.watch()
        self.watch("--digest", "--dry-run")
        self.assertNotIn("digest_shown", self.state)
        self.watch("--digest")
        shown = {item["title"] for item in self.state["digest"].values() if item["title"] in self.output}
        self.assertEqual(len(shown), 60)
        self.web.serve("https://vendor.test/news", feed("A new office in Lyon", *titles))
        self.watch()
        self.watch("--done", "weekly_review")
        remaining = {item["title"] for item in self.state["digest"].values()}
        self.assertEqual(remaining, (set(titles) - shown) | {"A new office in Lyon"})
        self.watch("--done", "weekly_review")
        self.assertEqual(len(self.state["digest"]), 41)
        self.watch("--digest")
        self.watch("--done", "weekly_review")
        self.assertEqual(self.state["digest"], {})


class CadenceAndTasks(WatchCase):
    def test_weekly_and_monthly_sources_are_read_again_only_when_due(self) -> None:
        self.register(
            pages=[source("day"), source("week", frequency="weekly"), source("month", frequency="monthly")]
        )
        self.start(day=price_page(A="$1"), week=price_page(A="$1"), month=price_page(A="$1"))
        read = []
        for _ in range(28):  # from Wednesday 6 January to Tuesday 2 February 2027
            self.next_day()
            self.web.calls.clear()
            self.watch()
            read.append((self.now.date(), {url.rsplit("/", 1)[1] for url in self.web.calls}))
        self.assertTrue(all("day" in names for _, names in read))
        self.assertEqual([d.day for d, names in read if "week" in names], [11, 18, 25, 1])
        self.assertEqual([d for d, names in read if "month" in names], [date(2027, 2, 1)])

    def test_weekly_source_that_failed_is_read_again_the_next_day(self) -> None:
        self.register(pages=[source("day"), source("week", frequency="weekly")])
        self.start(day=price_page(A="$1"), week=price_page(A="$1"))
        self.web.serve("https://vendor.test/week", down())
        self.assertEqual(self.watch("--source", "week"), 2)  # already read once this week
        self.next_day()
        self.web.serve("https://vendor.test/week", price_page(A="$1"))
        self.assertEqual(self.watch(), 0)
        self.assertIn("2/2 sources", self.output)

    def test_first_business_day(self) -> None:
        for month, day in {(2027, 1): 1, (2027, 5): 3, (2027, 8): 2, (2027, 2): 1}.items():
            self.assertEqual(daily_watch.first_business_day(date(*month, 20)).day, day)

    def test_inventory_is_due_from_the_first_run_and_stays_due_until_done(self) -> None:
        self.register(pages=[source("a")])
        self.web.serve("https://vendor.test/a", price_page(A="$1"))
        self.watch("--init")
        self.assertIn("monthly_inventory", self.output)
        self.next_day(3)
        self.watch()
        self.assertIn("monthly_inventory", self.output)
        self.watch("--done", "monthly_inventory", "weekly_review")
        self.assertIn("| STOP", self.output)
        self.next_day(28)
        self.watch()
        self.assertIn("monthly_inventory", self.output)

    def test_event_is_not_lost_when_the_watch_was_off_that_day(self) -> None:
        self.register(
            pages=[source("a")], events=[{"id": "survey", "date": date(2027, 1, 7), "text": "survey out?"}]
        )
        self.start(a=price_page(A="$1"))
        self.assertNotIn("survey", self.output)
        self.next_day(5)
        self.watch()
        self.assertIn("survey out?", self.output)
        self.watch("--done", "survey", "weekly_review")
        self.assertNotIn("survey", self.latest)


class ShippedRegistry(unittest.TestCase):
    registry = daily_watch.load_registry(SHIPPED_REGISTRY)
    repository = SCRIPT_DIR.parents[1]

    def test_every_dataset_exists_on_the_site(self) -> None:
        used = {
            slug for entry in self.registry["sources"] + self.registry["manual"] for slug in entry["datasets"]
        }
        published = {path.name for path in (self.repository / "content" / "data").iterdir() if path.is_dir()}
        self.assertEqual(used, published)

    def test_methodology_quotes_the_right_counts(self) -> None:
        sources = self.registry["sources"]
        kinds, cadence = (Counter(entry[key] for entry in sources) for key in ("type", "frequency"))
        text = (self.repository / "docs" / "data-hub-watch" / "METHODOLOGY.md").read_text(encoding="utf-8")
        self.assertEqual(set(re.findall(r"(\d+) sources", text)), {str(len(sources))})
        self.assertIn(f"{kinds['page']} pages, {kinds['feed']} feeds", text)
        self.assertIn(
            f"{cadence['daily']} are read every day, {cadence['weekly']} every week,"
            f" {cadence['monthly']} every month",
            text,
        )

    def test_every_price_page_declares_its_currency(self) -> None:
        prices = [s for s in self.registry["sources"] if s.get("extractor") in ("prices", "kimi")]
        self.assertEqual([s["id"] for s in prices if s.get("expected_currency") not in ("USD", "EUR")], [])


if __name__ == "__main__":
    unittest.main()
