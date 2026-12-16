import hashlib
import json
from pathlib import Path
import tempfile
import unittest

from check_pages import compare, load_reference, pages_hash


class PagesParityTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.directory = Path(temp.name)
        self.candidate = self.directory / "candidate"
        self.candidate.mkdir()
        self.asset = self.candidate / "index.html"
        self.asset.write_bytes(b"<!doctype html><title>Tacivora</title>\n")
        self.controls = {}
        for name in ("_headers", "_redirects"):
            (self.candidate / name).write_bytes(b"baseline")
            self.controls[name] = hashlib.sha256(b"baseline").hexdigest()
        self.assets = {"/index.html": pages_hash(self.asset)}

    def test_exact_candidate(self):
        self.assertEqual(compare(self.candidate, self.assets, self.controls), [])

    def test_modified_asset_and_routing_rejected(self):
        self.asset.write_bytes(b"wrong site")
        (self.candidate / "_redirects").write_bytes(b"wrong routes")
        self.assertEqual(compare(self.candidate, self.assets, self.controls),
                         ["modified asset: /index.html", "modified control: _redirects"])

    def test_extra_and_missing_rejected(self):
        self.asset.unlink()
        (self.candidate / "extra.js").write_bytes(b"extra")
        self.assertEqual(compare(self.candidate, self.assets, self.controls),
                         ["missing asset: /index.html", "unexpected asset: /extra.js"])

    def test_symlink_rejected(self):
        (self.candidate / "link").symlink_to(self.asset)
        self.assertIn("symlink not allowed: link", compare(self.candidate, self.assets, self.controls))

    def test_malformed_reference_rejected(self):
        reference = self.directory / "manifest.json"
        reference.write_text(json.dumps({"asset_count": 1, "assets": {"/../index.html": "1" * 32},
                                         "controls": self.controls}))
        with self.assertRaises(ValueError):
            load_reference(reference)
        reference.write_text('{"asset_count":1,"asset_count":2}')
        with self.assertRaisesRegex(ValueError, "duplicate"):
            load_reference(reference)


if __name__ == "__main__":
    unittest.main()
