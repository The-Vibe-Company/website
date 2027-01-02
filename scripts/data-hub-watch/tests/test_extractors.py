"""From a payload to signals. The samples keep the structure of the real pages, reduced."""

from __future__ import annotations

import json
import unittest
from typing import Any

from support import FakeWeb, page, stars

from extractors import PRICE_RE, ExtractionError, currencies, extract, html_blocks, squeeze


def signals(
    body: str | bytes, web: FakeWeb | None = None, url: str = "https://vendor.test/", **source: Any
) -> list[str]:
    fetch = (web or FakeWeb()).get
    return extract(page(url, body), {"extractor": "prices", **source}, fetch).signals


def html(body: str) -> str:
    return f"<!doctype html><html><body>{body}</body></html>"


class Prices(unittest.TestCase):
    def test_amounts(self) -> None:
        for text in (
            "$20",
            "US$20",
            "20 $US",
            "19,99 €",
            "€1.299,00",
            "14.99 EUR",
            "¥3,000",
            "$0.30 / MTok",
            "0 JPY",
        ):
            self.assertTrue(PRICE_RE.search(text), text)
        for text in ("$10M+ revenue", "$18.7B raised", "$2 billion", "20 tokens", "GPT-6.3"):
            self.assertFalse(PRICE_RE.search(text), text)

    def test_currencies(self) -> None:
        self.assertEqual(currencies(["$20", "23 €"]), ["EUR", "USD"])
        self.assertEqual(currencies(["CA$20"]), ["other dollar"])
        self.assertEqual(currencies(["¥3,000"]), ["JPY"])

    def test_plan_name_stays_attached_to_its_price(self) -> None:
        sentence = "<p>Everything in Free, and more room to work.</p>"
        body = f"<h1>Pricing</h1><h2>Personal</h2><div>Pro</div>{sentence}<b>$20</b>"
        self.assertEqual(signals(html(body)), ["[Personal] Pro > $20"])

    def test_amounts_written_in_an_attribute_or_in_noscript(self) -> None:
        prices = json.dumps({"priceEur": 14.99, "priceUsd": 14.99}).replace('"', "&quot;")
        self.assertEqual(
            signals(html(f'<div>Pro</div><p data-prices="{prices}"></p>')), ["Pro > 14.99 EUR 14.99 USD"]
        )
        self.assertEqual(signals(html("<noscript><p>Pro costs $20</p></noscript>")), ["Pro costs $20"])

    def test_scripts_are_not_read_and_struck_prices_are_marked(self) -> None:
        self.assertEqual(signals(html("<script>var a = '$5'</script><p><s>$30</s> $20</p>")), ["~~$30~~ $20"])

    def test_price_printed_outside_the_main_part_is_read(self) -> None:
        text = "<p>" + "Long description of the offer. " * 20 + "</p>"
        body = html(f"<main>{text}<p>Pro $20</p></main><section>Credits: $5 per seat</section>")
        self.assertEqual(signals(body), ["Pro $20", "Credits: $5 per seat"])


class Tables(unittest.TestCase):
    def test_rowspan_and_colspan_rebuild_the_visual_row(self) -> None:
        table = (
            "<table><tr><th>Model</th><th>Mode</th><th>Price</th></tr>"
            "<tr><td rowspan=2>big</td><td>batch</td><td>$1</td></tr><tr><td>live</td><td>$2</td></tr>"
            "<tr><td colspan=2>small</td><td>$3</td></tr></table>"
        )
        self.assertEqual(
            signals(html(table)),
            ["Model | Mode | Price", "big | batch | $1", "big | live | $2", "small | $3"],
        )

    def test_nested_table_does_not_swallow_the_row_around_it(self) -> None:
        inner = "<table><tr><td>in</td></tr></table>"
        rows = [
            b.cells
            for b in html_blocks(f"<table><tr><td>a{inner}</td><td>b</td></tr></table>")
            if b.kind == "row"
        ]
        self.assertEqual(rows, [("in",), ("a", "b")])

    def test_free_rows_of_a_price_list_are_kept(self) -> None:
        table = "| Plan | Price |\n|---|---|\n| Free | Free of charge |\n| Pro | $20 |\n"
        self.assertEqual(
            signals(table, url="https://vendor.test/p.md"),
            ["Plan | Price", "Free | Free of charge", "Pro | $20"],
        )

    def test_markdown_export_with_tabs_and_html_table(self) -> None:
        body = (
            '# Pricing\n\n## Models\n\n<Tab title="Batch">\n\n'
            "| Model | In |\n| :-- | --: |\n| **a-1** | \\$1.50 |\n\n</Tab>\n"
            '\n<Tab title="Live">\n<table><tr><td>0<Token≤32k</td><td>$3</td></tr></table>\n</Tab>\n'
        )
        self.assertEqual(
            signals(body, url="https://vendor.test/p.md"),
            [
                "[Models > Batch] Model | In",
                "[Models > Batch] a-1 | $1.50",
                "[Models > Live] 0<Token≤32k | $3",
            ],
        )

    def test_leaderboard_keeps_only_the_chosen_columns(self) -> None:
        header = "<tr><th>Model</th><th>Score</th><th>Speed</th></tr>"
        table = f"<table>{header}<tr><td>a</td><td>65</td><td>120</td></tr></table>"
        self.assertEqual(signals(html(table), extractor="table", columns=[0, 1]), ["a | 65"])


class Lines(unittest.TestCase):
    def test_stamps_that_move_on_their_own_are_left_out(self) -> None:
        stamps = ("Last updated: today", "Updated: 6 days ago", "Updated over a week ago", "3 min read")
        dates = ("December 30, 2026", "Dernière mise à jour : 30 décembre 2026", "© 2026 Vendor")
        body = "".join(f"<p>{line}</p>" for line in (*stamps, *dates, "GPT-6.3 is out"))
        self.assertEqual(signals(html(body), extractor="lines"), ["GPT-6.3 is out"])

    def test_sentence_starting_like_a_stamp_is_kept(self) -> None:
        lines = ["Updated models and usage limits in ChatGPT Voice", "Updated prices on December 3, 2026"]
        body = "".join(f"<p>{line}</p>" for line in lines)
        self.assertEqual(signals(html(body), extractor="lines"), lines)

    def test_navigation_is_left_out_when_the_page_has_a_main_part(self) -> None:
        text = "A long paragraph about the release. " * 20
        body = html(f"<nav>Products</nav><main><p>{text}</p></main><footer>Careers</footer>")
        self.assertEqual(signals(body, extractor="lines"), [text.strip()])

    def test_keep_filter(self) -> None:
        body = html("<p>Index v5 is out</p><p>New host added</p>")
        self.assertEqual(signals(body, extractor="lines", keep=r"Index v\d"), ["Index v5 is out"])

    def test_text_is_normalised(self) -> None:
        self.assertEqual(squeeze(" GPT\u20116.3\u00a0\u200b\x1b\u202e now \n"), "GPT-6.3 now")

    def test_declared_charset(self) -> None:
        body = html("<p>Forfait à 20 €</p>").encode("cp1252")
        found = extract(
            page("https://v.test/", body, content_type="text/html; charset=windows-1252"),
            {"extractor": "prices"},
            FakeWeb().get,
        )
        self.assertEqual(found.signals, ["Forfait à 20 €"])


class Boards(unittest.TestCase):
    def test_terminal_bench(self) -> None:
        def row(rank: int) -> dict[str, Any]:
            display = {"agent_display": {"label": "Agent"}, "model_display": {"label": f"model-{rank}"}}
            return {
                "rank": rank,
                "metadata": display,
                "metrics": {"display_accuracy": f"**{80 - rank}%** ± 2"},
            }

        data = {"leaderboard": {"id": "1", "title": "Terminal-Bench"}, "rows": [row(2), row(1)]}
        push = json.dumps("prefix" + json.dumps(data, separators=(",", ":")))
        body = f"<script>self.__next_f.push([1,{push}])</script>"
        self.assertEqual(
            signals(body, extractor="terminal_bench"),
            ["Terminal-Bench", "1 | Agent | model-1 | 79% ± 2", "2 | Agent | model-2 | 78% ± 2"],
        )

    def test_swebench(self) -> None:
        board = {
            "name": "Verified",
            "results": [{"name": "b", "resolved": 60}, {"name": "a", "resolved": 70.5}],
        }
        body = f'<script type="application/json" id="leaderboard-data">{json.dumps([board])}</script>'
        self.assertEqual(signals(body, extractor="swebench", max_rows=1), ["Verified | a | 70.5"])

    def test_lmarena(self) -> None:
        body = json.dumps({"rows": [{"row": {"rank": 1.0, "model_name": "a", "rating": 1546.7}}]})
        self.assertEqual(signals(body, extractor="lmarena"), ["1 | a | 1547"])

    def test_livebench_reads_the_latest_release(self) -> None:
        web = FakeWeb()
        web.serve("https://livebench.ai/static/js/main.abc.js", 'x=["20261101","20261216"]')
        web.serve("https://livebench.ai/data/20261216/table.csv", "model,score\nb,1\na,2\n")
        found = signals('<script src="/static/js/main.abc.js"></script>', web, extractor="livebench")
        self.assertEqual(found, ["release 20261216", "a", "b"])

    def test_epoch(self) -> None:
        body = "Model,Organization,Publication date\nold,X,2026-01-01\nnew,Y,2026-12-01\n"
        self.assertEqual(signals(body, extractor="epoch", max_rows=1), ["new | Y | 2026-12-01"])

    def test_kimi(self) -> None:
        body = "rows: [[`kimi-k3`, `$0.30 / MTok`, `/docs`], [`kimi-k2`, `$0.10 / MTok`]] }"
        self.assertEqual(
            signals(body, extractor="kimi"), ["kimi-k3 | $0.30 / MTok", "kimi-k2 | $0.10 / MTok"]
        )

    def test_eurostat(self) -> None:
        time = {"category": {"index": {"2024": 0, "2025": 1}}}
        body = json.dumps(
            {"value": {"0": 20}, "updated": "2026-12-15", "label": "AI", "dimension": {"time": time}}
        )
        self.assertEqual(signals(body, extractor="eurostat"), ["updated 2026-12-15", "last period 2025"])

    def test_github_stars(self) -> None:
        web = FakeWeb()
        web.serve("https://github.com/a/b", stars("other/b", 1) + stars("a/b", 1234))
        self.assertEqual(signals("", web, extractor="github_stars", repositories=["a/b"]), ["a/b | 1234"])

    def test_pdf_date(self) -> None:
        self.assertEqual(
            signals(b"%PDF-1.7 /CreationDate (D:20261217)", extractor="pdf_date"), ["PDF created D:20261217"]
        )

    def test_unexpected_payload_is_an_error_and_never_an_empty_success(self) -> None:
        maintenance = html("<p>Temporary service unavailability</p>")
        for name in ("terminal_bench", "swebench", "lmarena", "livebench", "epoch", "eurostat", "pdf_date"):
            with self.subTest(name), self.assertRaises(ExtractionError):
                signals(maintenance, extractor=name)


if __name__ == "__main__":
    unittest.main()
