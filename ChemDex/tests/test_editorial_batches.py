import runpy
import unittest
from pathlib import Path

MODULE = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/editorial-batches.py"))
evaluate = MODULE["evaluate"]


class EditorialTests(unittest.TestCase):
    def setUp(self):
        self.row = {"Giờ viết": "", "Giờ duyệt": "", "Chuyển hướng": ""}
        self.row.update({"ID": "a", "Người biên tập": "Mai", "Người duyệt": "An",
                         "Bằng chứng": "review-01", "Trạng thái": "Đã duyệt",
                         "Giờ tra cứu": "0,5"})

    def test_pending_and_approved(self):
        pending = {**self.row, "Trạng thái": "Chờ duyệt"}
        done, hours = evaluate({"a"}, {"a"}, [pending])
        self.assertEqual(done, set())
        self.assertEqual(hours["Giờ tra cứu"], 0.5)
        self.assertEqual(evaluate({"a"}, {"a"}, [self.row])[0], {"a"})

    def test_invalid_reviews(self):
        for change in [{"Người duyệt": " MAI "}, {"Giờ viết": "nan"}, {"Giờ duyệt": "-1"},
                       {"ID": "x"}, {"Bằng chứng": ""}]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                evaluate({"a"}, {"a"}, [{**self.row, **change}])
        with self.assertRaises(ValueError):
            evaluate({"a"}, {"a"}, [self.row, self.row])

    def test_removed_article_needs_known_redirect(self):
        with self.assertRaises(ValueError):
            evaluate({"b"}, {"a"}, [{**self.row, "Chuyển hướng": "missing"}])
        self.assertEqual(evaluate({"b"}, {"a"}, [{**self.row, "Chuyển hướng": "b"}])[0], {"a"})
