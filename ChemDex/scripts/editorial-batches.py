"""Recompute remaining editorial batches without assigning approvals or effort."""
import csv
import json
import math
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "docs/plan-2026-12-14"
LIBRARY = ROOT / "trung-tam/src/data"
GROUPS = ("tieusu", "nguyento", "khainiem", "phanung", "hopchat")


def read_rows(name):
    with (PLAN / name).open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def evaluate(ids, baseline, reviews):
    done = set()
    counted = set()
    hours = Counter()
    for item in reviews:
        key = item["ID"]
        if key in counted or key not in baseline:
            raise ValueError(f"ID trùng hoặc không có trong mốc cũ {key}")
        counted.add(key)
        for field in ("Giờ tra cứu", "Giờ viết", "Giờ duyệt"):
            if item[field]:
                value = float(item[field].replace(",", "."))
                if not math.isfinite(value) or value < 0:
                    raise ValueError(f"Số giờ không hợp lệ {key}")
                hours[field] += value
        if item["Trạng thái"] != "Đã duyệt":
            continue
        reviewer = item["Người duyệt"].strip().casefold()
        author = item["Người biên tập"].strip().casefold()
        if not reviewer or not author or reviewer == author or not item["Bằng chứng"].strip():
            raise ValueError(f"Thiếu đối chiếu độc lập {key}")
        if key not in ids and item["Chuyển hướng"].strip() not in ids:
            raise ValueError(f"Thiếu bài hoặc chuyển hướng {key}")
        done.add(key)
    return done, hours


def main():
    index = {}
    for name in ("index.json", "biography-index.generated.json", "editorial-index.generated.json", "reference-index.generated.json"):
        for row in json.loads((LIBRARY / name).read_text(encoding="utf-8")):
            if row["id"] in index or row["category"] not in GROUPS:
                raise ValueError(row["id"])
            index[row["id"]] = row
    baseline = read_rows("bien-tap.csv")
    keys = {row["ID"] for row in baseline}
    if len(keys) != len(baseline):
        raise ValueError("Trùng ID trong mốc cũ")
    done, hours = evaluate(index, keys, read_rows("duyet-thu.csv"))
    topics = read_rows("de-cuong.csv")
    if len({row["Mã"] for row in topics}) != len(topics):
        raise ValueError("Mã đề cương trùng")
    for row in topics:
        if row["Bài liên quan"] not in index or row["Nhóm"] not in GROUPS:
            raise ValueError(row["Mã"])
    result = []
    for group in GROUPS:
        total = sum(doc["category"] == group for doc in index.values())
        pending = [r["ID"] for r in baseline if r["Lô"].startswith(group + "-") and r["ID"] not in done]
        for i in range(0, len(pending), 10):
            result.append([group, "Duyệt lại", i // 10 + 1, len(pending[i:i+10]), " ".join(pending[i:i+10])])
        missing = max(0, 500 - total)
        for i in range(0, missing, 10):
            result.append([group, "Cần bổ sung", i // 10 + 1, min(10, missing-i), ""])
        print(group, total, len(pending), missing)
    if sum(r[3] for r in result if r[1] == "Duyệt lại") != len(keys - done):
        raise ValueError("Chuyên mục ngoài kế hoạch")
    with (PLAN / "lo-bien-tap.csv").open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.writer(out, quoting=csv.QUOTE_ALL, lineterminator="\n")
        writer.writerow(["Nhóm", "Loại", "Lô trong nhóm", "Số bài", "ID cũ", "Mốc đánh giá"])
        offsets = Counter()
        for row in result:
            offsets[row[1]] += 1
            writer.writerow(row + ["Đánh giá lại" if offsets[row[1]] % 5 == 0 else ""])
    print("Đã duyệt", len(done), "Giờ đã ghi", dict(hours))


if __name__ == "__main__":
    main()
