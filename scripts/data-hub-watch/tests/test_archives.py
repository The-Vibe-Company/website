"""Offline replay of provider responses, watch and publication."""
import contextlib
import gzip
import hashlib
import io
import json
from unittest.mock import Mock, patch

import requests
from support import WatchCase, down, price_page, source

import source_store
from archives import Queue, WAYBACK, guidance, lookup, policy, retry_after, save
from backfill_archives import inventory, main, probe

URL = "https://vendor.test/model"
DATE = "20250304123456"
REPLAY = f"{WAYBACK}/web/{DATE}/{URL}"
PROOF = {"archive_url": REPLAY, "archived_at": "2025-03-04T12:34:56Z"}


def response(code=200, body="", **headers):
    result = requests.Response()
    result.status_code = code
    result.headers.update(headers)
    result._content = body.encode()
    return result


def cdx():
    return response(body=json.dumps([["timestamp", "original", "statuscode"], [DATE, URL, "200"]]))


class ArchiveTests(WatchCase):
    def queue(self, *answers):
        self.delay = []
        self.clock = 0

        def sleep(seconds):
            self.clock += seconds
            self.delay.append(seconds)

        return Queue(Mock(side_effect=answers), lambda: self.clock, sleep)

    def test_queue_retries_and_spaces_subsequent_requests(self):
        busy = response(429)
        saved = response(302, Location=REPLAY)
        queue = self.queue(busy, busy, saved, saved)
        self.assertEqual(save(queue, URL), PROOF)
        self.assertEqual(save(queue, URL), PROOF)
        self.assertEqual(self.delay, [2, 4, 2])
        self.assertEqual(queue.get.call_args.args[0], WAYBACK + "/save/" + URL)

    def test_retry_after_seconds_date_and_deferral(self):
        queue = self.queue(response(429, **{"Retry-After": "9"}), response(429, **{"Retry-After": "120"}))
        self.assertIsNone(save(queue, URL))
        self.assertIsNone(save(queue, URL))
        self.assertEqual(self.delay, [9])
        with patch("archives.time.time", return_value=0):
            self.assertEqual(retry_after("Thu, 01 Jan 1970 00:01:00 GMT"), 60)

    def test_no_invented_timestamps_or_wrong_target(self):
        for result in [response(200), response(302, Location=REPLAY + "x"), requests.Timeout()]:
            self.assertIsNone(save(self.queue(result), URL))

    def test_indexes(self):
        portuguese = json.dumps({"timestamp": DATE, "url": URL, "status": 200})
        permalink = "https://archive.ph/2025.03.04-123456/" + URL
        found = lookup(self.queue(cdx(), response(body=portuguese), response(302, Location="/abcde"),
                                  response(body=f'<input value="{permalink}">')), URL)
        self.assertEqual([p["archive_url"] for p in found],
                         [REPLAY, f"https://arquivo.pt/wayback/{DATE}/{URL}", permalink])
        self.assertEqual({p["archived_at"] for p in found}, {PROOF["archived_at"]})

    def test_watch_snapshots_each_reading_and_keeps_good_proof(self):
        self.register([source("model")])
        self.web.archive_get = Mock(side_effect=[response(302, Location=REPLAY), requests.Timeout()])
        self.start(model=price_page(Plus="$20"))
        self.fixture()
        self.run_backfill(self.queue(), "--from-watch")
        self.assertEqual(inventory(self.data)[URL]["prices", "prix-01"]["archive_url"], REPLAY)
        self.next_day()
        self.assertEqual(self.watch(), 0)
        entry = self.state["sources"]["model"]
        self.assertEqual(entry["captures"][URL]["archive_url"], REPLAY)
        self.assertNotEqual(entry["captures"][URL]["snapshot"], entry["snapshots"][URL])
        self.assertIn(URL, self.state["pending_captures"])
        path = self.runtime / entry["snapshots"][URL]
        self.assertEqual(len(list(path.parent.glob("*.json"))), 2)
        metadata = json.loads(path.read_text())
        body = gzip.decompress((path.parent / metadata["file"]).read_bytes())
        self.assertIn(b"$20", body)
        self.assertEqual(metadata["sha256"], hashlib.sha256(body).hexdigest())
        self.next_day()
        self.web.serve(URL, "", status=404)
        self.watch()
        self.assertNotIn(URL, self.state["pending_captures"])
        self.assertEqual(self.web.archive_get.call_count, 2)
        self.assertIn("0 URLs", self.run_backfill(self.queue(), "--from-watch"))

    def test_date_only_extractors_keep_original_document(self):
        for extractor, body in [
            ("pdf_date", b"%PDF-1.7 /CreationDate (D:20250304) actual figures"),
            ("eurostat", b'{"value":{"1":42},"label":"survey","dimension":{"time":{"category":{"index":{"2025":0}}}},"updated":"2025"}'),
        ]:
            with self.subTest(extractor=extractor):
                self.register([source("model", extractor=extractor)])
                self.web.serve(URL, body)
                args = ["--init", "--source", "model"] if extractor == "eurostat" else ["--init"]
                self.assertEqual(self.watch(*args), 0, self.output)
                path = self.runtime / self.state["sources"]["model"]["snapshots"][URL]
                copy = path.parent / json.loads(path.read_text())["file"]
                self.assertEqual(gzip.decompress(copy.read_bytes()), body)
                self.next_day()

    def test_import_never_rolls_back_a_newer_publication(self):
        self.register([source("model")])
        self.web.archive_get = Mock(return_value=response(302, Location=REPLAY))
        self.start(model=price_page(Plus="$20"))
        self.fixture()
        newer = REPLAY.replace("2025", "2026")
        self.run_backfill(self.queue(response(302, Location=newer)))
        self.run_backfill(self.queue(), "--from-watch")
        self.assertEqual(inventory(self.data)[URL]["prices", "prix-01"]["archive_url"], newer)

    def test_generic_redirect_cannot_publish_yesterdays_capture(self):
        self.register([source("model")])
        self.web.archive_get = Mock(return_value=response(302, Location=REPLAY))
        self.start(model=price_page(Plus="$20"))
        self.next_day()
        self.web.serve(URL, price_page(Other="$21"), to="https://vendor.test/models")
        self.watch()
        self.fixture()
        self.assertIn("0 URLs", self.run_backfill(self.queue(), "--from-watch"))

    def test_multiple_publications_in_one_reading(self):
        from support import stars
        repos = ["vendor/project", "vendor/agent"]
        self.register([source("stars", extractor="github_stars", repositories=repos)])
        urls = [f"https://github.com/{repo}" for repo in repos]
        for url, repo in zip(urls, repos):
            self.web.serve(url, stars(repo, 123))
        self.web.archive_get = Mock(side_effect=[
            response(302, Location=f"{WAYBACK}/web/{DATE}/{url}") for url in urls
        ])
        self.start(stars="index")
        entry = self.state["sources"]["stars"]
        self.assertEqual(list(entry["captures"]), urls)
        self.assertEqual(list(entry["snapshots"]), urls)
        for url in urls:
            copy, = source_store.folder(url).glob("*.html.gz")
            self.assertEqual(gzip.decompress(copy.read_bytes()), stars(url.removeprefix("https://github.com/"), 123).encode())

    def test_vendor_backoff(self):
        from extractors import Page
        self.web.get_once = Mock(side_effect=[Page(URL, 429, b"", retry_after="7"),
                                              Page(URL, 200, b"price"), Page(URL, 200, b"next")])
        queue = self.queue()
        self.assertEqual(probe(self.web, URL, queue)[0], "live")
        self.assertEqual(probe(self.web, URL + "/2", queue)[0], "live")
        self.assertEqual(self.delay, [7, 2])

    def test_rule_uses_kind_even_when_current_and_past_share_one_url(self):
        rows = [dict(id="old", kind="api-history", url=URL, **PROOF),
                dict(id="now", kind="api", url=URL, **PROOF)]
        self.assertEqual(guidance(URL, rows), [f"keep and verify replay {REPLAY}: old", f"review current price for removal {REPLAY}: now"])
        for kind in ("abonnement", "entreprise", "pareto"):
            self.assertIn("removal", policy({"kind": kind}))
        self.assertEqual(policy({"kind": "api-history"}), "keep and verify archives")

    def fixture(self):
        self.web.serve(REPLAY, price_page(Plus="$20"))
        self.data = self.runtime / "content"
        folder = self.data / "prices"
        folder.mkdir(parents=True)
        rows = [{"id": name, "kind": kind, "url": URL, "figure": "20"}
                for name, kind in [("prix-01", "api"), ("prix-hist-01", "api-history")]]
        for locale in ("en", "fr"):
            (folder / f"{locale}.json").write_text(json.dumps({"chapters": [{"stats": rows}]}, indent=2))
        (folder / "history.csv").write_text(f"id,source_url\nprix-01,{URL}\nprix-hist-01,{URL}\n")

    def run_backfill(self, queue, *args):
        with contextlib.redirect_stdout(io.StringIO()) as output:
            main(["--runtime-dir", str(self.runtime), *args], self.data, self.web, queue)
        return output.getvalue()

    def test_dead_candidates_need_value_review_and_only_history_switches(self):
        self.fixture()
        self.web.serve(URL, "", status=404)
        def search():
            return self.queue(cdx(), response(503, **{"Retry-After": "60"}), response(404))
        self.assertIn("1 candidates", self.run_backfill(search()))
        self.assertNotIn("archive_url", inventory(self.data)[URL]["prices", "prix-hist-01"])
        self.run_backfill(search(), "--dataset", "prices", "--id", "prix-hist-01", "--verified", REPLAY)
        for file in (self.data / "prices").glob("*.json"):
            current, historical = json.loads(file.read_text())["chapters"][0]["stats"]
            self.assertTrue(historical["archived_source"])
            self.assertEqual(historical["url"], URL)
            self.assertNotIn("archive_url", current)
        self.assertIn(REPLAY, (self.data / "prices/history.csv").read_text())
        record = json.loads((source_store.folder(URL) / "meta.json").read_text())
        self.assertEqual(record["original_url"], URL)
        self.assertEqual(record["final_url"], REPLAY)
        self.assertEqual(record["figure_ids"], ["prix-01", "prix-hist-01"])

    def test_dry_run_and_live_write(self):
        self.fixture()
        self.web.serve(URL, "price")
        self.run_backfill(self.queue(), "--dry-run", "--limit", "1", "--url", URL)
        self.assertFalse((self.runtime / "snapshots").exists())
        self.assertFalse(source_store.folder(URL).exists())
        self.run_backfill(self.queue(response(200, **{"Content-Location": f"/web/{DATE}/{URL}"})))
        copy, = source_store.folder(URL).glob("*.html.gz")
        self.assertEqual(gzip.decompress(copy.read_bytes()), b"price")
        self.web.serve(URL, "", status=503)
        self.run_backfill(self.queue(*[response(404)] * 3))
        self.assertNotIn("archived_source", inventory(self.data)[URL]["prices", "prix-hist-01"])
        self.web.serve(URL, "models", to="https://vendor.test/models")
        self.assertIn("generic redirect", self.run_backfill(self.queue(*[response(404)] * 3)))
        self.assertNotIn("archived_source", inventory(self.data)[URL]["prices", "prix-hist-01"])
        self.run_backfill(self.queue(*[response(404)] * 3), "--dataset", "prices", "--id", "prix-hist-01",
                          "--verified", REPLAY)
        rows = inventory(self.data)[URL]
        self.assertTrue(rows["prices", "prix-hist-01"]["archived_source"])
        self.assertNotIn("archived_source", rows["prices", "prix-01"])
        self.web.serve(URL, down())
        self.assertEqual(probe(self.web, URL, self.queue()), ("NETWORK", None))
