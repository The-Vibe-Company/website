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

    def capture(self, body=b"one", **kwargs):
        return store.store(URL, body, self.now, URL + "/", 200, [self.row], **kwargs)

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

    def test_cloud_browser_image_is_bound_to_capture_and_checked_offline(self):
        meta = self.capture(tool="cloud-browser")
        png = b"\x89PNG\r\n\x1a\n" + b"test"
        meta.update(image_file="2027-01-05.png.gz", image_sha256=hashlib.sha256(png).hexdigest())
        for key in ("image_sha256", "image_file", "tool"):
            with self.assertRaises(ValueError):
                store.validate_capture({k: v for k, v in meta.items() if k != key})
        with self.assertRaises(ValueError):
            store.validate_capture(dict(meta, image_file="../2027-01-05.png.gz"))
        (self.directory / "meta.json").write_text(json.dumps(meta))
        image = self.directory / meta["image_file"]
        with self.assertRaises(FileNotFoundError):
            check(self.data)
        image.write_bytes(gzip.compress(png))
        self.assertEqual(check(self.data), (1, 1))
        image.write_bytes(gzip.compress(png + b"changed"))
        with self.assertRaisesRegex(ValueError, "image hash mismatch"):
            check(self.data)

    def test_csv_reference_and_missing_gzip(self):
        (self.dataset / "fr.json").unlink()
        (self.dataset / "history.csv").write_text(f"id,source_url,archive_url\nfigure,{URL},{REPLAY}\n")
        meta = self.capture()
        self.assertEqual(check(self.data), (1, 1))
        (self.directory / meta["file"]).unlink()
        with self.assertRaises(FileNotFoundError):
            check(self.data)

    def test_arquivo_png_capture_requires_signature_and_digest(self):
        url = "https://arquivo.pt/wayback/20250101120000id_/https://vendor.test/pricing.png"
        directory = store.folder(url)
        directory.mkdir(parents=True)
        meta = dict(original_url=url, final_url=url, http_status=200, captured_at="2025-01-01T12:00:00Z",
                    file="2025-01-01.png.gz", history=[], tool="arquivo.pt")
        png = b"\x89PNG\r\n\x1a\n" + b"test"
        meta["content_sha256"] = hashlib.sha256(png).hexdigest()
        path = directory / "meta.json"
        image = directory / meta["file"]
        path.write_text(json.dumps(meta))
        image.write_bytes(gzip.compress(png))
        self.capture()
        self.assertEqual(check(self.data), (2, 1))
        image.write_bytes(gzip.compress(png + b"changed"))
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            check(self.data)
        image.write_bytes(gzip.compress(b"not an image"))
        with self.assertRaisesRegex(ValueError, "invalid PNG"):
            check(self.data)
        path.write_text(json.dumps(dict(meta, tool="curl")))
        with self.assertRaisesRegex(ValueError, "Invalid PNG capture tool"):
            check(self.data)

    def test_size_fallback_preserves_the_original_digest(self):
        body = price_page(Plus="$20").encode()
        with patch.object(store, "TOTAL_LIMIT", 1):
            meta = self.capture(body)
        self.assertTrue(meta["file"].endswith(".txt.gz"))
        self.assertEqual(meta["content_sha256"], hashlib.sha256(body).hexdigest())
        self.assertIn(b"$20", gzip.decompress((self.directory / meta["file"]).read_bytes()))
        self.assertEqual(check(self.data), (1, 1))

    def test_published_proofs_keep_exact_html_above_the_normal_budget(self):
        first = json.loads((store.OBSERVATIONS / "index.json").read_bytes())[0]
        proofs = json.loads((store.OBSERVATIONS / f"{first}.json").read_bytes())["proofs"]
        url = "https://www.insee.fr/fr/statistiques/9025878"
        self.assertIn(url, proofs)
        self.assertTrue(set(proofs).issubset(store.structured_urls()))
        self.assertNotIn(URL, store.structured_urls())
        body = b"<html><table><tr><td>12</td></tr></table></html>"
        with patch.object(store, "TOTAL_LIMIT", 1):
            meta = store.store(url, body, self.now, url, 200, [])
        self.assertTrue(meta["file"].endswith(".html.gz"))
        self.assertEqual(gzip.decompress((store.folder(url) / meta["file"]).read_bytes()), body)
        self.assertNotIn("text_sha256", meta)

    def test_only_installed_releases_count_and_manifest_changes_invalidate_the_cache(self):
        directory = self.runtime / "observations"
        directory.mkdir()
        index = directory / "index.json"

        def release(parent, url):
            raw = json.dumps({"v": 2, "parent": parent, "proofs": {url: {}}}).encode()
            ref = hashlib.sha256(raw).hexdigest()
            (directory / f"{ref}.json").write_bytes(raw)
            return ref

        with patch.object(store, "OBSERVATIONS", directory):
            first = release(None, URL)
            second = release(first, URL + "/next")
            index.write_text(json.dumps([first]))
            self.assertEqual(store.structured_urls(), {URL})
            index.write_text(json.dumps([first, second]))
            self.assertEqual(store.structured_urls(), {URL, URL + "/next"})
            bad = "a" * 64
            (directory / f"{bad}.json").write_text("{}")
            index.write_text(json.dumps([first, second, bad]))
            with self.assertRaisesRegex(ValueError, "checksum mismatch"):
                self.capture()
            self.assertFalse(self.directory.exists())

    def test_explicit_registration_promotes_identical_text_fallback_without_losing_history(self):
        body = price_page(Plus="$20").encode()
        with patch.object(store, "TOTAL_LIMIT", 1):
            text = self.capture(body)
            self.now += timedelta(hours=1)
            full = self.capture(body, structured=True)
            self.assertEqual(self.capture(body, structured=True), full)
        self.assertTrue(text["file"].endswith(".txt.gz"))
        self.assertTrue(full["file"].endswith(".html.gz"))
        self.assertEqual(full["history"], [{k: v for k, v in text.items() if k != "history"}])
        self.assertEqual(full["content_sha256"], text["content_sha256"])
        self.assertNotIn("text_sha256", full)
        self.assertEqual(gzip.decompress((self.directory / full["file"]).read_bytes()), body)
        self.assertEqual(check(self.data), (1, 1))

    def test_structured_overflow_never_downgrades_or_mutates_the_previous_capture(self):
        self.capture(structured=True)
        before = {p.name: p.read_bytes() for p in self.directory.iterdir()}
        body = price_page(Plus="$30").encode()
        packed_size = len(gzip.compress(body, mtime=0))
        for field, limit, reason in [
            ("STRUCTURED_BODY_LIMIT", len(body) - 1, "uncompressed body limit"),
            ("FILE_LIMIT", packed_size - 1, "file budget"),
            ("STRUCTURED_TOTAL_LIMIT", packed_size, "aggregate archive budget"),
        ]:
            with self.subTest(field=field), patch.object(store, field, limit):
                with self.assertRaisesRegex(ValueError, reason):
                    self.capture(body, structured=True)
                self.assertEqual({p.name: p.read_bytes() for p in self.directory.iterdir()}, before)

    def test_watch_keeps_full_html_and_runtime_text_separately(self):
        self.register([source("model")])
        body = price_page(Plus="$20")
        self.start(model=body)
        self.next_day()
        self.assertEqual(self.watch(), 0)
        blob, = self.directory.glob("*.html.gz")
        self.assertEqual(gzip.decompress(blob.read_bytes()), body.encode())
        self.assertEqual(len(list((self.runtime / "snapshots").glob("*/*.json"))), 2)


class CaptureMetadataTests(WatchCase):
    def setUp(self):
        super().setUp()
        self.data = self.runtime / "data"
        self.local = dict(tool="firecrawl-local", tool_version="0.1.1", markdown=b"10 EUR",
                          capture_ip_country="FR", displayed_currency="EUR")

    def save(self, **details):
        return store.store(URL, b"<p>10 EUR</p>", self.now, URL, 200, [], **details)

    def test_markdown_checksum_and_history(self):
        self.save()  # Legacy HTML, identical bytes.
        meta = self.save(**self.local)
        self.assertEqual(meta["markdown_file"], "2027-01-05-002.md.gz")
        self.assertEqual(meta["capture_ip_country"], "FR")
        self.assertEqual(meta["displayed_currency"], "EUR")
        self.assertEqual(meta["markdown_sha256"], hashlib.sha256(b"10 EUR").hexdigest())
        self.assertEqual(self.save(**self.local), meta)
        fallback = {"from": "firecrawl-local", "reason": "HTTP 503"}
        current = self.save(tool="http", fallback=fallback)
        self.assertEqual(current["fallback"], fallback)
        self.assertNotIn("markdown_file", current)
        self.assertEqual(check(self.data), (1, 0))
        path = store.folder(URL) / meta["markdown_file"]
        self.assertEqual(gzip.decompress(path.read_bytes()), b"10 EUR")
        path.write_bytes(gzip.compress(b"edited"))
        with self.assertRaisesRegex(ValueError, "markdown hash"):
            check(self.data)

    def test_invalid_metadata_rejected_before_writing(self):
        for invalid in [dict(tool_version="0.1.2"), dict(markdown=None), dict(capture_ip_country="France"),
                        dict(displayed_currency="euro"), dict(fallback={"reason": "failed"})]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                self.save(**(self.local | invalid))
        self.assertFalse(store.folder(URL).exists())

    def test_markdown_counts_toward_budget(self):
        with patch.object(store, "STRUCTURED_TOTAL_LIMIT", 40), self.assertRaisesRegex(ValueError, "aggregate"):
            self.save(**self.local)
        self.assertFalse(store.folder(URL).exists())
