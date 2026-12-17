from pathlib import Path
import tempfile
import unittest

from legacy_wrappers import SHELLS, recover_legacy_wrappers


class LegacyWrappersTest(unittest.TestCase):
    def test_exact_published_snapshot_reproduces_legacy_wrappers(self):
        repo = Path(__file__).absolute().parents[2]
        outputs = recover_legacy_wrappers(repo)
        self.assertEqual(set(outputs), set(SHELLS))
        for output in outputs.values():
            self.assertNotIn(b'<head><script>', output)

    def test_missing_checkout_cannot_silently_substitute_empty_output(self):
        with tempfile.TemporaryDirectory() as path:
            with self.assertRaisesRegex(ValueError, "Missing snapshot"):
                recover_legacy_wrappers(Path(path))


if __name__ == "__main__":
    unittest.main()
