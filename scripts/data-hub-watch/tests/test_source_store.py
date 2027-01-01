"""Versioned evidence and the offline CI gate."""
import gzip
import hashlib
import json
from datetime import timedelta
from unittest.mock import patch

from support import WatchCase, price_page, source

import source_store as store
from check_archives import check


URL = "https://vendor.test/model"
REPLAY = "https://web.archive.org/web/20250101120000/" + URL


class SourceStoreTests(WatchCase):
    def setUp(self):
        super().setUp()
        self.data = self.runtime / "data"
        self.dataset = self.data / "example"
        self.dataset.mkdir(parents=True)
        self.row = dict(id="figure", url=URL, archive_url=REPLAY)
        self.publish()
        self.directory = self.runtime / "sources" / hashlib.sha256(URL.encode()).hexdigest()

    def publish(self):
        page = {"chapters": [{"stats": [self.row]}]}
        (self.dataset / "fr.json").write_text(json.dumps(page))

    def capture(self, body=b"one"):
        return store.store(URL, body, self.now, URL + "/", 200, [self.row])

    def test_only_content_changes_add_files_even_with_same_day_corrections(self):
        first = self.capture()
        self.assertEqual(first["captured_at"], "2027-01-05T07:00:00Z")
        self.assertEqual(first["file"], "2027-01-05.html.gz")
        self.assertEqual(first["archive_url"], REPLAY)
        self.assertEqual(first["figure_ids"], ["figure"])
        self.assertEqual(first["final_url"], URL + "/")
        self.assertEqual(first["http_status"], 200)
        self.now += timedelta(days=1)
        self.assertEqual(self.capture(), first)
        second = self.capture(b"two")
        self.assertEqual(second["history"][0]["file"], first["file"])
        third = self.capture(b"three")
        self.assertNotEqual(second["file"], third["file"])
        self.assertEqual(len(list(self.directory.glob("*.gz"))), 3)
        self.assertEqual(check(self.data), (1, 1))

    def test_missing_corrupt_or_unrelated_copy_fails(self):
        with self.assertRaises(ValueError):
            check(self.data)
        meta = self.capture()
        self.row["local_copy"] = "data-archive/sources/another/2026-01-01.html.gz"
        self.publish()
        with self.assertRaises(ValueError):
            check(self.data)
        self.row["local_copy"] = "data-archive/sources/" + self.directory.name + "/" + meta["file"]
        self.row.pop("archive_url")
        self.publish()
        self.assertEqual(check(self.data), (1, 1))
        (self.directory / meta["file"]).write_bytes(gzip.compress(b"changed"))
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            check(self.data)

    def test_csv_reference_and_missing_gzip(self):
        (self.dataset / "fr.json").unlink()
        (self.dataset / "history.csv").write_text(f"id,source_url,archive_url\nfigure,{URL},{REPLAY}\n")
        meta = self.capture()
        self.assertEqual(check(self.data), (1, 1))
        (self.directory / meta["file"]).unlink()
        with self.assertRaises(FileNotFoundError):
            check(self.data)

    def test_size_fallback_preserves_the_original_digest(self):
        body = price_page(Plus="$20").encode()
        with patch.object(store, "TOTAL_LIMIT", 1):
            meta = self.capture(body)
        self.assertTrue(meta["file"].endswith(".txt.gz"))
        self.assertEqual(meta["content_sha256"], hashlib.sha256(body).hexdigest())
        self.assertIn(b"$20", gzip.decompress((self.directory / meta["file"]).read_bytes()))
        self.assertEqual(check(self.data), (1, 1))

    def test_watch_keeps_full_html_and_runtime_text_separately(self):
        self.register([source("model")])
        body = price_page(Plus="$20")
        self.start(model=body)
        self.next_day()
        self.assertEqual(self.watch(), 0)
        blob, = self.directory.glob("*.html.gz")
        self.assertEqual(gzip.decompress(blob.read_bytes()), body.encode())
        self.assertEqual(len(list((self.runtime / "snapshots").glob("*/*.json"))), 2)
