"""Measure the Fehling water-bath scene in docs/research/thermal-bench.vi.md.

Requires PyAV and NumPy. CSV counts are image measurements, not concentrations.
"""
import argparse
import csv
import hashlib
from pathlib import Path
from statistics import median


def measure(source, output):
    import av

    expected = "9a97c488fb2e533065e3b322eb6c7aa0a2d1cefa"
    with source.open("rb") as video:
        if hashlib.file_digest(video, "sha1").hexdigest() != expected:
            raise ValueError("This fixed measurement region requires the original Wikimedia file")
    if source.resolve() == output.resolve():
        raise ValueError("Choose a separate output CSV")
    windows = {s: [] for s in (88, 92, 93, 96, 100, 110, 115, 130)}
    with av.open(str(source)) as movie, output.open("w", newline="", encoding="utf-8") as out:
        stream = movie.streams.video[0]
        stream.codec_context.thread_count = 4
        writer = csv.writer(out)
        writer.writerow(["frame", "pts_s", "blue", "orange_red", "red_left", "red_right"])
        for i, frame in enumerate(movie.decode(stream)):
            rgb = frame.reformat(width=384, height=216, format="rgb24").to_ndarray()
            r, g, b = rgb[151:189, 110:212].astype("int16").transpose(2, 0, 1)
            blue = (b > g + 15) & (b > r + 23)
            red = (r > g + 30) & (r > b + 34) & (g < 122) & (r > 85)
            counts = int(blue.sum()), int(red.sum())
            writer.writerow([i, frame.time, *counts, red[:, :51].sum(), red[:, 51:].sum()])
            if int(frame.time) in windows:
                windows[int(frame.time)].append(counts)
    for second, window in windows.items():
        if len(window) != 25:
            raise ValueError(f"Incomplete window at {second} s")
        print(second, *map(median, zip(*window)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("csv", type=Path)
    args = parser.parse_args()
    measure(args.original, args.csv)
