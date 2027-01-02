import gzip
import hashlib
import json
import os
import shutil
from unittest.mock import patch

from support import WatchCase, source, stars
import source_store
from extractors import ExtractionError, github_stars
from prepare_stars import ARCHIVE, DATA, REPOS, RULES, prepare, snapshots


class Stars(WatchCase):
    def setUp(self):
        super().setUp()
        self.root = self.runtime / "checkout"
        (self.root / ARCHIVE).mkdir(parents=True)
        shutil.copytree(source_store.ROOT / RULES, self.root / RULES)
        (self.root / DATA).mkdir(parents=True)
        for locale, figure, day in (("fr", "10 000 étoiles", "1er janvier 2027"),
                                    ("en", "10,000 stars", "January 1, 2027")):
            citation = f"{figure} (GitHub, {day})"
            rows = [dict(id=ident, url="https://github.com/" + repo, checkedAt="2027-01-01",
                         valueInput=10000, figure=figure, citationText=citation, citationMarkdown=citation)
                    for ident, repo in REPOS.items()]
            (self.root / DATA / f"{locale}.json").write_text(
                json.dumps({"chapters": [{"stats": rows}]}, ensure_ascii=False, indent=2))
        self.primary = "https://github.com/openai/codex"
        self.register([source("github_stars", url=self.primary, extractor="github_stars",
                              repositories=list(REPOS.values()))])
        for i, repo in enumerate(REPOS.values()):
            self.web.serve("https://github.com/" + repo, stars("other/repo", 55) + stars(repo, 19000 + i))
        self.start()

    def test_one_star_in_either_direction(self):
        for count in (19000, 19001):
            self.next_day()
            self.web.serve(self.primary, stars("openai/codex", count))
            self.assertEqual(self.watch(), 0, self.output)
            self.assertIn([f"openai/codex | {count}"], [a["added"] for a in self.pending()])
        self.assertEqual(self.web.calls[self.primary], 3)

    def test_snapshot_to_archive_and_publication(self):
        readings = dict(snapshots(self.runtime))
        prepare(self.root, readings)
        pins = json.loads((self.root / RULES / "stars.json").read_text())
        for i, pin in enumerate(pins):
            repo = pin["repository"]
            stamp, body = readings[repo]
            self.assertEqual(pin["value"], 19000 + i)
            directory = self.root / ARCHIVE / source_store.folder("https://github.com/" + repo).name
            meta = json.loads((directory / "meta.json").read_text())
            self.assertEqual(gzip.decompress((directory / meta["file"]).read_bytes()), body)
            self.assertEqual(pin["archive"], dict(digest=hashlib.sha256(body).hexdigest(),
                                                  capturedAt=meta["captured_at"]))
            fixture = (self.root / RULES / (pin["id"] + ".txt")).read_bytes()
            self.assertEqual(fixture, stars(repo, pin["value"]).encode())
            self.assertEqual(hashlib.sha256(fixture).hexdigest(), pin["sha256"])
            for locale, day in (("fr", "5 janvier 2027"), ("en", "January 5, 2027")):
                data = json.loads((self.root / DATA / f"{locale}.json").read_text())
                row, = [r for c in data["chapters"] for r in c["stats"] if r["id"] == pin["id"]]
                self.assertEqual(row["valueInput"], pin["value"])
                self.assertEqual(row["checkedAt"], stamp.date().isoformat())
                for field in ("citationText", "citationMarkdown"):
                    self.assertIn(row["figure"], row[field])
                    self.assertIn(day, row[field])

    def test_rollback_on_last_write(self):
        def contents():
            return {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}

        replace = os.replace

        def fail_last(src, dst):
            if dst == self.root / DATA / "en.json":
                raise OSError("injected")
            replace(src, dst)

        before = contents()
        with patch("os.replace", fail_last), self.assertRaisesRegex(OSError, "injected"):
            prepare(self.root, dict(snapshots(self.runtime)))
        self.assertEqual(contents(), before)

    def test_reject_missing_or_conflicting_counts(self):
        for body in [stars("other/repo", 1), stars("a/b", 1) + stars("a/b", 2)]:
            with self.assertRaises(ExtractionError):
                github_stars(body.encode(), "a/b")
