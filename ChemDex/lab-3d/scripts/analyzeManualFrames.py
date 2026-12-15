"""Compare every decoded frame of local educational films.

Run with Python 3, av and numpy. Input names and source links are listed
in docs/research/manual-reactions.vi.md and manual-indicators.vi.md. The report stores statistics,
never images or video. Use --summarize to reuse existing CSV files.
"""
import argparse
import csv
import hashlib
import json
from pathlib import Path

FILMS = {
    "halides.webm": ((.35, .62, .54, .75), [.47, 10.2, 19.93, 23.83, 31.63, 33.57, 41.33, 45.23]),
    "sugar.webm": ((.412, .694, .574, .814), [28, 34, 39, 41.36, 42, 44, 46.16, 47]),
    "iron.webm": ((.15, .26, .65, .68), [16.38, 21.43, 31.55, 72, 97, 102.3, 110, 117.45]),
    "silver.ogv": ((.34, .16, .62, .78), [5.84, 8.44, 11.04, 34.43, 37.04, 39.64, 49, 50.08]),
    "ammonia.webm": ((.534, .714, .59, .839), [6.57, 8.1, 10, 14.27, 15.8, 17.33, 18.9, 20.43]),
    "dehydrate.webm": ((.548, .294, .642, .409), [.67, 16.92, 30, 47, 52.15, 55, 57.57, 62.98]),
}
FIELDS = "i t change brightness contrast edges r g b blue red white dark".split()


INDICATORS = {
    "pink.webm": ((.49, .59, .60, .694), [5, 12.37, 17, 18, 19, 20, 21, 24]),
    "titration.webm": ((.246, .825, .44, .994), [14.47, 17.88, 21.3, 24.7, 38.35, 41.77, 69, 72]),
    "traffic.webm": ((.245, .80, .464, .875), [.57, 3, 5, 8, 13, 17, 20, 28, 31, 35, 41, 46]),
    "red.ogg": ((.526, .294, .623, .431), [4.5, 6.64, 7.6, 8.76, 9.8, 10.88, 12, 17.24]),
}


def measure(path, roi, target):
    import av
    import numpy as np
    x, y, end_x, end_y = [round(f * size) for f, size in zip(roi, (320, 180, 320, 180))]
    previous = None
    with av.open(str(path)) as source, target.open("w", newline="") as output:
        writer = csv.writer(output)
        writer.writerow(FIELDS)
        source.streams.video[0].thread_type = "AUTO"
        for index, frame in enumerate(source.decode(video=0)):
            rgb = frame.reformat(width=320, height=180, format="rgb24").to_ndarray()
            pixels = rgb[y:end_y, x:end_x].astype("int16")
            intensity = pixels.mean(axis=2)
            r, g, b = pixels.transpose(2, 0, 1)
            change = 0 if previous is None else np.abs(pixels - previous).mean()
            previous = pixels
            values = [
                change, intensity.mean(), intensity.std(), np.abs(np.diff(intensity, axis=0)).mean(),
                r.mean(), g.mean(), b.mean(), ((b-r > 22) & (g-r > 8)).mean(),
                ((r-b > 25) & (r-g > 15)).mean(),
                ((intensity > 155) & (np.ptp(pixels, axis=2) < 32)).mean(), (intensity < 70).mean(),
            ]
            writer.writerow([index, round(frame.time, 5), *[round(float(x), 5) for x in values]])


def summarize(path, roi, marks, reuse):
    traces = []
    for suffix, crop in [(".csv", (0, 0, 1, 1)), ("-roi.csv", roi)]:
        target = path.with_name(path.stem + suffix)
        if not reuse:
            measure(path, crop, target)
        with target.open() as data:
            traces.append([dict(zip(FIELDS, [int(row["i"]), *[float(row[k]) for k in FIELDS[1:]]]))
                           for row in csv.DictReader(data)])
    full, local = traces
    if len(full) != len(local) or any(a["i"] != i or b["i"] != i or a["t"] != b["t"]
                                       for i, (a, b) in enumerate(zip(full, local))):
        raise ValueError(f"Time stamps are inconsistent for {path.name}")
    return {
        "source_sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "decoded_frames": len(full), "first_s": full[0]["t"], "last_s": full[-1]["t"],
        "normalized_roi": roi,
        "peak_global_rgb_changes_s": [r["t"] for r in sorted(full, key=lambda r: -r["change"])[:5]],
        "roi_samples": [min(local, key=lambda row: abs(row["t"] - mark)) for mark in marks],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--series", choices=["manual", "indicators"], default="manual")
    parser.add_argument("--summarize", action="store_true")
    parser.add_argument("--output", type=Path, default=Path("manual-frames.json"))
    args = parser.parse_args()
    films = INDICATORS if args.series == "indicators" else FILMS
    report = {name: summarize(args.directory / name, roi, marks, args.summarize)
              for name, (roi, marks) in films.items()}
    args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    print(sum(r["decoded_frames"] for r in report.values()), "frames")

