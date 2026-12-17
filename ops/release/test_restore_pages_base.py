import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

from check_pages import pages_hash
import restore_pages_base as base


def digest(body):
    return hashlib.sha256(body).hexdigest()


def packed(entries):
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        for name, body in entries:
            entry = tarfile.TarInfo(name)
            if isinstance(body, tuple):
                entry.type, entry.linkname = body
                tar.addfile(entry)
            else:
                entry.size = len(body)
                tar.addfile(entry, io.BytesIO(body))
    return gzip.compress(stream.getvalue(), mtime=0)


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.output = self.root / "output"
        self.parts = self.root / "parts"
        self.parts.mkdir()
        self.manifest = self.root / "reference.json"
        self.lock = self.root / "lock.json"
        original = self.root / "index.html"
        original.write_bytes(b"fixture")
        self.page = ("./sub/index.html", original.read_bytes())
        self.rules = [("_headers", b"headers"), ("_redirects", b"rules")]
        self.manifest.write_text(json.dumps({
            "assets": {"/sub/index.html": pages_hash(original)},
            "asset_count": 1,
            "controls": {name: digest(body) for name, body in self.rules}
        }))
        self.first = self.parts / "part-1.tar.gz"
        self.second = self.parts / "part-2.tar.gz"
        self.first.write_bytes(packed([self.page]))
        self.second.write_bytes(packed(self.rules))
        self.pin()

    def pin(self):
        self.lock.write_text(json.dumps({
            "version": 1, "reference_sha256": digest(self.manifest.read_bytes()),
            "parts": {p.name: digest(p.read_bytes()) for p in (self.first, self.second)}
        }))
        self.lock_sha = digest(self.lock.read_bytes())

    def restore(self):
        return base.restore(self.parts, self.manifest, self.lock, self.lock_sha, self.output)

    def rejected(self):
        before = set(self.root.iterdir())
        with self.assertRaises(ValueError):
            self.restore()
        self.assertEqual(before, set(self.root.iterdir()))
        self.assertFalse(self.output.exists())

    def test_roundtrip_and_existing_output(self):
        self.assertEqual(self.restore(), (1, 2))
        for name, body in [self.page, *self.rules]:
            self.assertEqual((self.output / name).read_bytes(), body)
        with self.assertRaises(ValueError):
            self.restore()
        self.assertEqual((self.output / self.page[0]).read_bytes(), self.page[1])

    def test_lock_reference_and_part_pins_before_parsing(self):
        with patch.object(base, "members", side_effect=AssertionError("premature parse")):
            for file in (self.lock, self.manifest, self.second):
                with self.subTest(name=file.name):
                    saved = file.read_bytes()
                    file.write_bytes(saved + b" ")
                    self.rejected()
                    file.write_bytes(saved)

    def test_duplicate_lock_key(self):
        self.lock.write_bytes(b'{"version":1,' + self.lock.read_bytes()[1:])
        self.lock_sha = digest(self.lock.read_bytes())
        self.rejected()

    def test_missing_or_extra_parts(self):
        extra = self.parts / "unexpected.tar.gz"
        self.second.rename(extra)
        self.rejected()
        self.second.write_bytes(extra.read_bytes())
        self.rejected()

    def test_archive_symlink(self):
        target = self.root / "file"
        self.second.rename(target)
        self.second.symlink_to(target)
        self.rejected()

    def test_forbidden_entries_and_missing_members(self):
        for entries in (
            self.rules + [("sub/index.html", b"fixture")],
            self.rules + [("other.html", b"extra")],
            self.rules + [self.rules[0]],
            self.rules[1:],
            [("_headers", (tarfile.SYMTYPE, "index.html")), self.rules[1]],
            [("_headers", (tarfile.LNKTYPE, "index.html")), self.rules[1]],
            [("_headers", (tarfile.FIFOTYPE, "")), self.rules[1]],
            [("_headers", b"changed"), self.rules[1]],
            self.rules + [("../evil", b"escape")],
            self.rules + [("/abs/path", b"escape")],
            self.rules + [("sub/../index.html", b"escape")],
            self.rules + [(r"..\evil", b"escape")],
        ):
            with self.subTest(entries=entries):
                self.second.write_bytes(packed(entries))
                self.pin()
                self.rejected()

    def test_re_pinned_but_wrong_asset(self):
        self.first.write_bytes(packed([(self.page[0], b"changed")]))
        self.pin()
        self.rejected()

    def test_traversal_in_reference(self):
        ref = json.loads(self.manifest.read_text())
        ref["assets"]["/../evil"] = ref["assets"].pop("/sub/index.html")
        self.manifest.write_text(json.dumps(ref))
        self.first.write_bytes(packed([("../evil", b"fixture")]))
        self.pin()
        self.rejected()

    def test_invalid_tar_or_gzip_streams(self):
        valid = self.second.read_bytes()
        raw = gzip.decompress(valid)
        for payload in (valid + valid, valid[:-4], b"not-gzip", gzip.compress(raw + raw),
                        gzip.compress(raw[:2048]), gzip.compress(b"!" + raw[1:])):
            self.second.write_bytes(payload)
            self.pin()
            self.rejected()

    def test_resource_limits(self):
        for name, size in (("MAX_PARTS", 1), ("MAX_FILES", 2), ("MAX_COMPRESSED", 40),
                           ("MAX_TAR", 512), ("MAX_MEMBER", 6), ("MAX_TOTAL", 18)):
            with self.subTest(name=name), patch.object(base, name, size):
                self.rejected()


if __name__ == "__main__":
    unittest.main()
