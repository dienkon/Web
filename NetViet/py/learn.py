import unicodedata as ud
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]


def base(c):
    return ud.normalize("NFD", c)[0]


tones = "\u0301\u0300\u0309\u0303\u0323"


def tone(c):
    return next((x for x in ud.normalize("NFD", c) if x in tones), None)


def plain(c):
    return ud.normalize(
        "NFC", "".join(x for x in ud.normalize("NFD", c) if x not in tones)
    )


def desc(s):
    return any(base(c) in "gpqy" for c in s)


letters = "aăâbcdđeêghiklmnoôơpqrstuưvxy"


def fit(x, y, prior, reg):
    x = np.array(x)
    y = np.array(y)
    coef = np.array(prior, float)
    for _ in range(12):
        w = np.minimum(1, 14 / (np.abs(y - x @ coef) + 0.001))
        coef = np.linalg.solve(
            (x.T * w) @ x + np.eye(x.shape[1]) * reg,
            (x.T * w) @ y + reg * np.array(prior),
        )
    return coef


def resize(a, w, h):
    return np.array(
        Image.fromarray(a).resize(
            (max(1, round(w)), max(1, round(h))), Image.Resampling.LANCZOS
        )
    )


def word_metrics(word, heights, body=35):
    """Return ascent and descent in scan units, including Vietnamese marks."""
    upper = max((heights.get(c, body) for c in plain(word)), default=body)
    for c in word:
        if tone(c) and tone(c) != tones[-1]:
            upper = max(upper, heights.get(plain(c), body) + 19)
    tail = 21 if desc(word) else 16 if tones[-1] in ud.normalize("NFD", word) else 1
    return round(upper), tail


def refit_advances(index, images):
    """Relearn NV4 advances from stored ink, with isolated letters as priors."""
    prior = [
        np.clip(np.median([images[k].width for k, _, _ in index[c]]) * 0.92, 14, 47)
        for c in letters
    ]
    factors, widths = [], []
    for label, entries in index.items():
        stem = plain(label).lower()
        for key, _, kind in entries:
            if kind not in ("sample", "part", "passage"):
                continue
            row = [stem.count(c) for c in letters]
            if sum(row):
                factors.append(row)
                widths.append(images[key].width - 12 * label[0].isupper())
    coef = fit(factors, widths, prior, 5) if factors else prior
    return dict(zip(letters, np.clip(coef, 12, 55).tolist()))
