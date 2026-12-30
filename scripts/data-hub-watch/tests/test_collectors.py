"""One reading compared with the previous one. Most tests replay a defect measured on the
previous version of the watch; docs/data-hub-watch/REVIEW-opus.md tells where each comes from."""

from __future__ import annotations

import json
import unittest
from collections.abc import Iterator
from typing import Any
from unittest import mock

import requests
from support import ROUTING, FakeWeb, WatchCase, down, feed, price_page, source

import daily_watch
from collectors import FRENCH, MAX_SECONDS, SourceFailure, Web, route
from extractors import Page

VENDOR = "https://vendor.test/"
CHALLENGE = "<!doctype html><html><head><title>Just a moment...</title></head><body>Checking</body></html>"


class PageCase(WatchCase):
    entry: dict[str, Any] = {}

    def begin(self, body: str, **fields: Any) -> None:
        self.register(pages=[source("page", **fields)])
        self.start(page=body)

    def read(self, *bodies: str, code: int = 0, **fields: Any) -> list[dict[str, Any]]:
        self.web.serve(VENDOR + "page", *bodies, **fields)
        self.assertEqual(self.watch(), code, self.output)
        return self.pending()

    def failure(self) -> str:
        return self.state["sources"]["page"]["failure"]["code"]


class PriceChanges(PageCase):
    def test_price_moving_to_an_amount_already_on_the_page_is_seen(self) -> None:
        self.begin(price_page(Plus="$20", Pro="$100", Max="$200"))
        (alert,) = self.read(price_page(Plus="$20", Pro="$200", Max="$200"))
        self.assertEqual((alert["priority"], alert["added"]), ("P1", ["[Pro] $200 per month"]))
        self.assertEqual(alert["removed"], ["[Pro] $100 per month"])

    def test_two_prices_swapped_between_plans_are_seen(self) -> None:
        self.begin(price_page(Plus="$20", Pro="$100"))
        (alert,) = self.read(price_page(Plus="$100", Pro="$20"))
        self.assertEqual(len(alert["added"]), 2)

    def test_reordered_plans_are_not_a_change(self) -> None:
        self.begin(price_page(Plus="$20", Pro="$100"))
        self.assertEqual(self.read(price_page(Pro="$100", Plus="$20")), [])

    def test_new_plan_and_withdrawn_plan_are_seen(self) -> None:
        self.begin(price_page(Plus="$20", Pro="$100"))
        (alert,) = self.read(price_page(Plus="$20", Go="$8"))
        self.assertEqual(
            (alert["added"], alert["removed"]), (["[Go] $8 per month"], ["[Pro] $100 per month"])
        )

    def test_end_date_of_a_promotion_is_part_of_the_price(self) -> None:
        self.begin(price_page(Plus="$10 until January 31, 2027"))
        self.assertEqual(len(self.read(price_page(Plus="$10 until March 31, 2027"))), 1)

    def test_long_price_lists_are_not_cut(self) -> None:
        plans = {f"Plan{n}": f"${n}" for n in range(1, 400)}
        self.begin(price_page(**plans))
        (alert,) = self.read(price_page(**{**plans, "Plan399": "$5"}))
        self.assertEqual(alert["added"], ["[Plan399] $5 per month"])


class RefusedReadings(PageCase):
    plans = price_page(Free="$0", Go="$8", Plus="$20", Pro="$100", Max="$200")

    def assert_refused(self, code: str, body: str, **served: Any) -> None:
        baseline = self.state["sources"]["page"]["baseline"]
        self.read(body, code=2, **served)
        self.assertEqual(self.failure(), code)
        self.assertEqual(self.state["sources"]["page"]["baseline"], baseline)

    def test_prices_of_another_country(self) -> None:
        self.begin(price_page(Plus="23 €", Pro="103 €"), expected_currency="EUR")
        self.assert_refused("GEO", price_page(Plus="$20", Pro="$100"))
        self.assert_refused("GEO", price_page(Plus="¥3,000", Pro="¥16,800"))
        self.assertEqual([alert["priority"] for alert in self.pending()], ["P1"])
        self.assertEqual(self.web.languages[VENDOR + "page"], FRENCH)

    def test_anti_bot_page_served_with_http_200(self) -> None:
        self.begin(self.plans)
        self.assert_refused("BLOCKED", CHALLENGE)

    def test_http_error(self) -> None:
        self.begin(self.plans)
        self.assert_refused("HTTP", "gone", status=404)

    def test_error_page_that_still_prints_one_amount(self) -> None:
        self.begin(self.plans)
        self.assert_refused("SHRUNK", price_page(Oops="$5"))

    def test_page_without_its_landmark(self) -> None:
        self.begin(self.plans, must_match=["Plus", "Pro"])
        self.assert_refused("LANDMARK", price_page(Shirts="$20", Mugs="$10", Caps="$15"))

    def test_text_page_blocked_from_the_first_reading(self) -> None:
        self.register(pages=[source("page", extractor="lines", must_match=["Release notes"])])
        shell = "<!doctype html><html><body>You need to enable JavaScript to run this app.</body></html>"
        for command, body, code in ((("--init",), CHALLENGE, "BLOCKED"), ((), shell, "LANDMARK")):
            self.web.serve(VENDOR + "page", body)
            self.assertEqual(self.watch(*command), 2)
            self.assertEqual(self.failure(), code)
            self.assertNotIn("baseline", self.state["sources"]["page"])

    def test_markdown_export_replaced_by_html(self) -> None:
        url = VENDOR + "page.md"
        self.register(pages=[source("page", url=url)])
        self.web.serve(url, "| Plan | Price |\n|---|---|\n| Pro | $20 |\n", content_type="text/markdown")
        self.assertEqual(self.watch("--init"), 0)
        for final_url in (url, VENDOR + "page"):  # served in place, or after a redirect
            self.web.serve(url, price_page(Pro="$20"), to=final_url)
            self.assertEqual(self.watch(), 2)
            self.assertEqual(self.failure(), "FORMAT")

    def test_error_on_the_second_address_of_a_source(self) -> None:
        site, table = "https://livebench.ai", "https://livebench.ai/data/20261216/table.csv"
        self.register(pages=[source("page", url=site, extractor="livebench")])
        self.web.serve(site, '<script src="./static/js/main.1.js"></script>')
        self.web.serve(f"{site}/static/js/main.1.js", '"20261216"')
        self.web.serve(table, "model,score\nclaude,70\n")
        self.assertEqual(self.watch("--init"), 0, self.output)
        baseline = self.state["sources"]["page"]["baseline"]
        self.web.serve(table, "\n".join(f"<p>line {n} of an error page" for n in range(90)), status=404)
        self.assertEqual(self.watch(), 2)
        self.assertEqual((self.failure(), self.state["sources"]["page"]["baseline"]), ("HTTP", baseline))

    def test_control_characters_never_reach_the_report(self) -> None:
        def ranking(leader: str) -> str:
            return json.dumps({"rows": [{"row": {"rank": 1, "model_name": leader, "rating": 1500}}]})

        self.begin(ranking("claude"), extractor="lmarena")
        (alert,) = self.read(ranking("gpt\x1b[2J\u202e7"))
        self.assertEqual(alert["added"], ["1 | gpt [2J 7 | 1500"])


class VersionsAndRedirects(PageCase):
    old, new = price_page(Plus="$20", Pro="$100"), price_page(Premium="$20", Pro="$100")

    def test_two_versions_served_in_parallel_raise_one_alert(self) -> None:
        self.begin(self.old)
        (alert,) = self.read(self.new, self.old)
        self.assertIn("en parallèle", alert["title"])
        for body in (self.old, self.new, self.old, self.new):
            self.next_day()
            self.assertEqual(len(self.read(body)), 1)
        self.assertEqual(alert["last_seen"], self.pending()[0]["last_seen"])

    def test_version_that_becomes_the_only_one_is_reported_again(self) -> None:
        self.begin(self.old)
        self.read(self.new, self.old)
        self.watch("--ack", *self.state["alerts"])  # closed as a mere test
        for _ in range(10):
            self.next_day()
            self.assertEqual(self.read(self.new), [])
        self.next_day()
        (alert,) = self.read(self.new)
        self.assertIn("pour de bon", alert["title"])
        self.assertEqual((alert["priority"], alert["added"]), ("P1", ["[Premium] $20 per month"]))

    def test_short_version_already_known_is_not_a_partial_page(self) -> None:
        short = price_page(A="$1", B="$2", C="$3", D="$4")
        self.begin(short)
        self.read(price_page(**{f"Plan{n}": f"${n}" for n in range(1, 11)}), short)
        self.next_day()
        self.read(short)
        self.read(price_page(A="$1", B="$2", C="$3"), code=2)
        self.assertEqual(self.failure(), "SHRUNK")

    def test_return_to_the_old_price_after_a_real_change_is_reported(self) -> None:
        self.begin(self.old)
        self.assertNotIn("en parallèle", self.read(self.new)[0]["title"])
        self.next_day()
        self.assertEqual(len(self.read(self.old)), 2)

    def test_version_no_longer_served_is_forgotten(self) -> None:
        self.begin(self.old)
        self.read(self.new, self.old)
        self.web.serve(VENDOR + "page", self.new)
        for _ in range(11):
            self.next_day()
            self.watch()
        self.assertEqual(len(self.state["sources"]["page"]["baseline"]["versions"]), 1)

    def test_redirect_is_reported_once(self) -> None:
        self.begin(self.old)
        (alert,) = self.read(self.old, to="https://vendor.test/other")
        self.assertEqual(alert["kind"], "redirect")
        self.watch("--ack", *self.state["alerts"])
        self.next_day()
        self.assertEqual(self.read(self.old, to="https://vendor.test/other"), [])

    def test_redirect_already_there_at_the_first_reading_is_reported(self) -> None:
        self.register(pages=[source("page")])
        self.web.serve(VENDOR + "page", self.old, to="https://vendor.test/")
        self.watch("--init")
        self.assertEqual([alert["kind"] for alert in self.pending()], ["redirect"])


class Changelogs(PageCase):
    first = "# Changelog\n\nThe platform now supports audio files.\n"

    def begin_changelog(self, **fields: Any) -> None:
        self.url = VENDOR + "changelog.md"
        self.register(pages=[source("page", url=self.url, extractor="lines", **fields)])
        self.web.serve(self.url, self.first)
        self.assertEqual(self.watch("--init"), 0)

    def add(self, line: str) -> list[dict[str, Any]]:
        self.web.serve(self.url, self.first.replace("\n\n", f"\n\nJanuary 5, 2027\n\n{line}\n\n", 1))
        self.assertEqual(self.watch(), 0)
        return self.pending()

    def test_price_line_is_urgent(self) -> None:
        self.begin_changelog(alert_on=["pricing"])
        (alert,) = self.add("Batch pricing is now half the standard rate.")
        self.assertEqual((alert["priority"], len(alert["added"])), ("P1", 1))

    def test_every_other_line_waits_for_the_weekly_digest(self) -> None:
        self.begin_changelog(alert_on=["pricing"])
        self.assertEqual(self.add("Dec 18\n\nVoice model 1.2 is out.\n\nVoice model 1.1 is retired."), [])
        self.watch("--digest")
        for line in ("Dec 18", "Voice model 1.2 is out.", "Voice model 1.1 is retired."):
            self.assertIn(f"  - {line}\n", self.output)

    def test_every_line_counts_without_alert_on(self) -> None:
        self.begin_changelog()
        self.assertEqual(
            [alert["priority"] for alert in self.add("The console has a new dark theme.")], ["P2"]
        )

    def test_old_entries_leaving_the_page_are_not_news(self) -> None:
        self.begin_changelog()
        self.web.serve(self.url, "# Changelog\n")
        self.assertEqual((self.watch(), self.pending()), (0, []))


class Feeds(WatchCase):
    def setUp(self) -> None:
        super().setUp()
        self.register(feeds=[source("news")])
        self.start(news=feed("Company update"))

    def publish(self, *titles: str, **fields: Any) -> dict[str, str]:
        self.web.serve(VENDOR + "news", feed("Company update", *titles, **fields))
        self.assertEqual(self.watch(), 0, self.output)
        return {alert["title"]: alert["kind"] for alert in self.pending()}

    def test_titles_dropped_by_the_previous_version_now_raise_an_alert(self) -> None:
        expected = {
            "ChatGPT Plus for veterans and servicemembers": "offers",
            "ChatGPT Go now in France": "offers",
            "GPT\u20117 and Intelligent UI for everyone": "models",
            "Claude Opus 5.6 and Claude Sonnet 5.6 in GitHub Copilot": "models",
            "AI use is accelerating. So is the gap between companies.": "studies",
        }
        found = self.publish(*expected)
        self.assertEqual(found, {title.replace("\u2011", "-"): kind for title, kind in expected.items()})

    def test_words_are_matched_whole_and_customer_stories_are_left_out(self) -> None:
        found = self.publish(
            "Scaling frontier safety at Minnesota hospitals",  # contained "tier" and "sota"
            "A training plan for athletes",  # contains "hle", a benchmark
            "How Acme ships faster with GPT-6.3",
            "How Acme builds faster using Claude Opus 5",
        )
        self.assertEqual(found, {})
        self.assertEqual(len(self.state["digest"]), 4)

    def test_long_unchanged_feed_is_not_replayed_after_six_months(self) -> None:
        self.publish(*(f"GPT-{n} is here" for n in range(5, 8)), published="")  # no date to rely on
        self.watch("--ack", *self.state["alerts"])
        for _ in range(7):
            self.next_day(30)
            self.watch()
        self.assertEqual(self.pending(), [])

    def test_old_article_added_to_the_feed_is_not_news(self) -> None:
        self.assertEqual(self.publish("GPT-3 is here", published="Thu, 11 Jun 2020 08:00:00 GMT"), {})

    def test_empty_or_broken_feed_is_a_failure(self) -> None:
        for body, code in {
            "<rss><channel></channel></rss>": "BLIND",
            "<html><p>Sorry</html>": "FORMAT",
        }.items():
            self.web.serve(VENDOR + "news", body)
            self.assertEqual(self.watch(), 2)
            self.assertEqual(self.state["sources"]["news"]["failure"]["code"], code)

    def test_general_feed_only_counts_through_its_own_filter(self) -> None:
        self.register(feeds=[source("news", match="(?i)intelligence artificielle")])
        found = self.publish(
            "Indice des prix en 2026 survey", "Intelligence artificielle dans les entreprises"
        )
        self.assertEqual(found, {"Intelligence artificielle dans les entreprises": "studies"})

    def test_atom_feed(self) -> None:
        entry = '<entry><id>1</id><title>GPT-7</title><link href="https://vendor.test/7"/></entry>'
        self.web.serve(VENDOR + "news", f'<feed xmlns="http://www.w3.org/2005/Atom">{entry}</feed>')
        self.watch()
        self.assertIn("https://vendor.test/7", [alert["url"] for alert in self.pending()])

    def test_older_pages_are_read_until_a_known_title(self) -> None:
        self.register(feeds=[source("news", paged=True)])
        self.web.serve(VENDOR + "news", feed("GPT-9 is here"))
        self.web.serve(VENDOR + "news?paged=2", feed("GPT-8 is here"))
        self.web.serve(VENDOR + "news?paged=3", feed("GPT-7 is here", "Company update"))
        self.assertEqual(self.watch(), 0, self.output)
        titles = [alert["title"] for alert in self.pending()]
        self.assertEqual(titles, ["GPT-9 is here", "GPT-8 is here", "GPT-7 is here"])

    def test_titles_missed_between_two_readings_are_reported(self) -> None:
        self.web.serve(VENDOR + "news", feed("A quiet title", "Another quiet title"))  # a short feed
        self.assertEqual(self.watch(), 0)
        self.assertEqual([alert["kind"] for alert in self.pending()], ["feed_gap"])
        self.watch()
        self.assertEqual(len(self.pending()), 1)


class Routing(unittest.TestCase):
    def test_first_matching_category_wins(self) -> None:
        cases = {
            "New pricing for GPT-6.3": "pricing",
            "Mistral Large 4 is available": "models",
            "Qwen4 now runs in the editor": "models",
            "Museum 2026 in pictures": "",
            "Introducing Claude for Finance": "models",
            "Deprecating older models": "models",
            "New SWE-bench leaderboard": "benchmarks",
            "The state of AI adoption": "studies",
            "Company picnic": "",
        }
        self.assertEqual({title: route(title, ROUTING)[0] for title in cases}, cases)

    def test_announcements_missed_in_autumn_2026(self) -> None:
        """Titles taken from the real feeds and changelogs; none of them matched before."""
        cases = {
            "Pro 100 and Pro 500 plans now include twice their previous Work and Codex allowance.": "pricing",
            "Claude Max, Ultra, and Team plans now include monthly API credits.": "pricing",
            "Self-serve Enterprise starts at $500": "pricing",
            "Kimi K3.2 Flash": "models",
            "MiniMax M4": "models",
            "Welcome Beam: a 501B open model you can own": "models",
        }
        self.assertEqual({title: route(title, ROUTING)[0] for title in cases}, cases)

    def test_amounts_raised_or_earned_are_not_prices(self) -> None:
        for title in (
            "Vendor raises $30B in Series F",
            "Partner grows revenue to $2M",
            "A $50 million fund to build with communities",
            "A $1.5 billion data center",
        ):
            self.assertEqual(route(title, ROUTING), ("", ""), title)
        self.assertEqual(route("Pro now costs $50", ROUTING)[0], "pricing")


class OpenRouter(WatchCase):
    def catalogue(self, size: int = 30, **changes: Any) -> str:
        models = {f"openai/model-{n}": {"prompt": "0.000005", "completion": "0.00002"} for n in range(size)}
        models |= {name.replace("__", "/"): pricing for name, pricing in changes.items()}
        return json.dumps({"data": [{"id": name, "pricing": pricing} for name, pricing in models.items()]})

    def begin(self, **changes: Any) -> None:
        providers = {"openai": "OpenAI"}
        self.register(apis=[source("router", type="openrouter", providers=providers, min_change_pct=5)])
        self.start(router=self.catalogue(**changes))

    def read(self, body: str, code: int = 0) -> list[str]:
        self.web.serve(VENDOR + "router", body)
        self.assertEqual(self.watch(), code, self.output)
        return [alert["title"] for alert in self.pending()]

    def test_price_drop_is_shown_as_a_drop(self) -> None:
        self.begin(openai__gpt={"prompt": "0.000005"})
        self.assertEqual(
            self.read(self.catalogue(openai__gpt={"prompt": "0.000004"})),
            ["openai/gpt : entrée 5 -> 4 $ (-20 %)"],
        )

    def test_small_moves_add_up(self) -> None:
        self.begin(openai__gpt={"prompt": "0.000005"})
        self.assertEqual(self.read(self.catalogue(openai__gpt={"prompt": "0.0000052"})), [])
        self.assertEqual(
            self.read(self.catalogue(openai__gpt={"prompt": "0.0000054"})),
            ["openai/gpt : entrée 5 -> 5.4 $ (+8 %)"],
        )

    def test_small_move_is_not_forgotten_when_another_price_moves(self) -> None:
        self.begin(openai__gpt={"prompt": "0.000005", "completion": "0.00002"})
        self.read(self.catalogue(openai__gpt={"prompt": "0.0000052", "completion": "0.00003"}))
        titles = self.read(self.catalogue(openai__gpt={"prompt": "0.0000054", "completion": "0.00003"}))
        self.assertIn("openai/gpt : entrée 5 -> 5.4 $ (+8 %)", titles)

    def test_cache_price_is_watched(self) -> None:
        self.begin(openai__gpt={"prompt": "0.000005", "input_cache_read": "0.0000005"})
        moved = self.catalogue(openai__gpt={"prompt": "0.000005", "input_cache_read": "0.0000025"})
        self.assertEqual(self.read(moved), ["openai/gpt : cache lu 0.5 -> 2.5 $ (+400 %)"])

    def test_partial_catalogue_is_refused(self) -> None:
        self.begin()
        self.assertEqual(
            self.read(self.catalogue(size=21), code=2),
            ["source illisible, SHRUNK : 21 modèles au lieu de 30"],
        )
        self.assertEqual(len(self.state["sources"]["router"]["baseline"]["models"]), 30)

    def test_one_release_is_one_alert_whatever_its_variants(self) -> None:
        self.begin()
        free, paid = {"prompt": "0"}, {"prompt": "0.000001"}
        listing = json.loads(self.catalogue())
        names = {
            "openai/gpt:free": free,
            "openai/gpt": paid,
            "openai/gpt:batch": free,
            "~openai/latest": paid,
        }
        listing["data"] += [{"id": name, "pricing": pricing} for name, pricing in names.items()]
        self.assertEqual(self.read(json.dumps(listing)), ["openai/gpt : nouveau modèle, entrée 1 $"])

    def test_variable_or_malformed_price_is_not_zero(self) -> None:
        self.begin(openai__gpt={"prompt": "0.000005"})
        for price in ("-1", "", None, "n/a"):
            self.assertEqual(self.read(self.catalogue(openai__gpt={"prompt": price})), [])

    def test_unknown_provider_goes_to_the_digest(self) -> None:
        self.begin()
        self.assertEqual(self.read(self.catalogue(nobody__model={"prompt": "0"})), [])
        self.assertEqual(len(self.state["digest"]), 1)

    def test_announced_retirement_and_removal(self) -> None:
        self.begin(openai__old={"prompt": "0.000001"})
        listing = json.loads(self.catalogue(openai__old={"prompt": "0.000001"}))
        listing["data"][-1]["expiration_date"] = "2027-02-01"
        self.assertEqual(self.read(json.dumps(listing)), ["openai/old : retrait annoncé pour le 2027-02-01"])
        self.assertEqual(len(self.read(self.catalogue())), 2)
        self.next_day()
        self.assertEqual(len(self.read(self.catalogue())), 2)


class OpenWeights(WatchCase):
    api = "https://huggingface.co/api/models?author={}&sort=createdAt&direction=-1&limit=200"

    def setUp(self) -> None:
        super().setUp()
        self.follow("lab")
        self.serve([self.model("lab/first", 10)])
        self.start(radar=json.dumps([self.model("someone/top", 900)]))

    def follow(self, *publishers: str) -> None:
        rules = {
            "pipeline_tags": ["text-generation"],
            "max_age_days": 60,
            "min_likes": 500,
            "min_trending": 200,
            "top_trending": 1,
            "digest_likes": 50,
            "variant_suffixes": ["GGUF", "FP8"],
            "ignored_publishers": ["copycat"],
            "ignored_words": ["uncensored"],
        }
        names = {publisher: publisher.title() for publisher in publishers}
        self.register(apis=[source("radar", type="open_weights", publishers=names, rules=rules)])

    def model(self, name: str, likes: int, created: str = "2026-12-20T00:00:00Z") -> dict[str, Any]:
        return {"id": name, "likes": likes, "createdAt": created, "pipeline_tag": "text-generation"}

    def serve(self, listing: list[dict[str, Any]], trending: list[dict[str, Any]] | None = None) -> None:
        self.web.serve(self.api.format("lab"), json.dumps(listing))
        self.web.serve(VENDOR + "radar", json.dumps(trending or [self.model("someone/top", 900)]))

    def titles(self, code: int = 0) -> list[str]:
        self.assertEqual(self.watch(), code, self.output)
        return [alert["title"].split(",")[0] for alert in self.pending()]

    def test_model_is_followed_in_the_digest_until_it_breaks_out(self) -> None:
        self.serve([self.model("lab/first", 60)])
        self.assertEqual((self.titles(), len(self.state["digest"])), ([], 1))
        self.serve([self.model("lab/first", 600)])
        self.assertEqual(self.titles(), ["lab/first : text-generation"])
        self.serve([self.model("lab/first", 6000)])
        self.assertEqual(len(self.titles()), 1)

    def test_model_found_in_two_listings_is_counted_once(self) -> None:
        twice = self.model("lab/first", 300)
        self.serve([twice], trending=[self.model("someone/top", 900), twice])
        self.assertEqual(self.titles(), [])

    def test_formats_of_one_release_are_grouped(self) -> None:
        self.serve(
            [self.model("lab/big-GGUF", 300), self.model("lab/big", 100), self.model("lab/big-FP8", 200)]
        )
        self.assertEqual(self.titles(), ["lab/big : text-generation"])

    def test_copies_and_old_models_are_ignored(self) -> None:
        listing = [
            self.model("lab/old", 9000, created="2026-01-01T00:00:00Z"),
            self.model("lab/x-uncensored", 9000),
        ]
        self.serve(listing, trending=[self.model("someone/top", 900), self.model("copycat/big", 9000)])
        self.assertEqual(self.titles(), [])

    def test_old_model_that_reaches_the_top_is_reported(self) -> None:
        self.serve([], trending=[self.model("someone/sleeper", 90, created="2026-06-01T00:00:00Z")])
        self.assertIn("someone/sleeper : text-generation", self.titles(code=2))

    def test_empty_publisher_is_a_failure_but_the_rest_is_read(self) -> None:
        self.serve([], trending=[self.model("someone/new", 900)])
        titles = self.titles(code=2)
        self.assertIn("someone/new : text-generation", titles)
        self.assertEqual(self.state["sources"]["radar"]["failure"]["code"], "INCOMPLETE")

    def test_publisher_that_does_not_answer_asks_for_a_human_on_the_third_day(self) -> None:
        self.web.serve(self.api.format("lab"), down())
        pending = []
        for _ in range(3):
            self.assertEqual(self.watch(), 2)
            pending.append(len(self.pending()))
            self.next_day()
        self.assertEqual(pending, [0, 0, 1])
        self.assertIn("lab (ConnectionError)", self.output)

    def test_renamed_publisher_is_not_hidden_by_a_slow_one(self) -> None:
        self.follow("lab", "renamed")
        self.web.serve(self.api.format("lab"), down())
        self.web.serve(self.api.format("renamed"), "[]")
        self.assertEqual(self.watch(), 2)
        self.assertEqual([alert["kind"] for alert in self.pending()], ["source_failure"])

    def test_run_ends_in_time_when_the_listings_hang(self) -> None:
        clock = [0.0]

        class Hanging(FakeWeb):
            def get(self, url: str, language: str = "en") -> Page:
                clock[0] += 50 if "author=" in url else 0
                return super().get(url, language)

        names = [f"lab{n}" for n in range(40)]
        self.follow(*names)
        self.web = Hanging()
        self.web.serve(VENDOR + "radar", json.dumps([self.model("someone/new", 900)]))
        for name in names:
            self.web.serve(self.api.format(name), down())
        with mock.patch("collectors.time.monotonic", lambda: clock[0]):
            self.assertEqual(self.watch(), 2)
        self.assertLess(clock[0], daily_watch.MAX_RUN_SECONDS + 100)
        self.assertEqual([alert["actor"] for alert in self.pending()], ["someone"])  # the rest is kept

    def test_page_served_instead_of_the_listing_is_a_failure(self) -> None:
        for body, code in {"<html>Sorry</html>": "FORMAT", CHALLENGE: "BLOCKED"}.items():
            self.web.serve(VENDOR + "radar", body)
            self.assertEqual(self.watch(), 2)
            self.assertEqual(self.state["sources"]["radar"]["failure"]["code"], code)

    def test_empty_trending_list_is_a_failure(self) -> None:
        self.web.serve(VENDOR + "radar", "[]")
        self.assertEqual(self.watch(), 2)
        self.assertEqual(self.state["sources"]["radar"]["failure"]["code"], "BLIND")


class RealWeb(unittest.TestCase):
    """The network layer itself, with a fake "requests"."""

    def get(self, *answers: Any) -> Any:
        with mock.patch("collectors.requests.get", side_effect=answers), mock.patch("collectors.time.sleep"):
            return Web().get("https://vendor.test/")

    def answer(self, status: int = 200, chunks: tuple[bytes, ...] = (b"ok",)) -> mock.MagicMock:
        response = mock.MagicMock(status_code=status, url="https://vendor.test/", headers={})
        response.iter_content.return_value = chunks
        response.__enter__.return_value = response
        return response

    def test_temporary_errors_are_tried_twice(self) -> None:
        self.assertEqual(self.get(self.answer(503), self.answer()).status, 200)
        self.assertEqual(self.get(requests.ConnectionError(), self.answer()).status, 200)
        self.assertEqual(self.get(self.answer(503), self.answer(503)).status, 503)

    def test_lasting_network_error_is_transient_for_the_queue(self) -> None:
        with self.assertRaises(SourceFailure) as raised:
            self.get(requests.Timeout(), requests.Timeout())
        self.assertEqual((raised.exception.code, raised.exception.transient), ("NETWORK", True))

    def test_endless_answer_is_cut(self) -> None:
        with self.assertRaises(SourceFailure) as raised:
            self.get(self.answer(chunks=(b"x" * 8_000_000,) * 3))
        self.assertEqual(raised.exception.code, "FORMAT")

    def test_slow_answer_is_cut(self) -> None:
        clock = [0.0]

        def one_hundred_bytes_a_second(size: int) -> Iterator[bytes]:
            while True:
                clock[0] += size / 100
                yield b"x" * size

        response = self.answer()
        response.iter_content.side_effect = one_hundred_bytes_a_second
        time = mock.patch("collectors.time.monotonic", lambda: clock[0])
        with time, self.assertRaises(SourceFailure) as raised:
            self.get(response)
        self.assertEqual(raised.exception.code, "NETWORK")
        self.assertLess(clock[0], 1.5 * MAX_SECONDS)

    def test_missing_browser_is_a_failure_and_not_an_empty_page(self) -> None:
        missing = mock.patch.dict("sys.modules", {"playwright": None, "playwright.sync_api": None})
        with missing, self.assertRaises(SourceFailure) as raised:
            Web().render("https://vendor.test/")
        self.assertEqual(raised.exception.code, "SETUP")

    def test_browser_that_does_not_start_is_not_a_passing_error(self) -> None:
        class Error(Exception):
            pass

        module = mock.MagicMock(Error=Error)
        session = module.sync_playwright.return_value
        session.__exit__.return_value = False
        session.__enter__.return_value.chromium.launch.side_effect = Error("Chrome not found\nInstall it")
        installed = mock.patch.dict("sys.modules", {"playwright": module, "playwright.sync_api": module})
        with installed, self.assertRaises(SourceFailure) as raised:
            Web().render("https://vendor.test/")
        self.assertEqual((raised.exception.code, raised.exception.transient), ("SETUP", False))
        self.assertIn("Chrome not found", raised.exception.message)


if __name__ == "__main__":
    unittest.main()
