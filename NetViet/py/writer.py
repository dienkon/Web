"""Offline renderer. All distances before layout are in units of the scan."""

import functools
import json
import math
import random
import re
import unicodedata as ud
import zlib
from collections import Counter
from dataclasses import dataclass, field
from io import BytesIO
from pathlib import Path

import numpy as np
from learn import desc, letters, plain, refit_advances, root, tone, tones, word_metrics
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps




profiles = root / "data/profiles"


def names():
    return sorted(
        d.name
        for d in profiles.iterdir()
        if d.is_dir() and (d / "model.json").is_file() and (d / "ink.npz").is_file()
    )


def fit_shorthand(im, body):
    """Locate the main strokes independently of the spelling of the expansion."""
    ink = np.asarray(im) > 65
    columns = ink[:, ink.any(axis=0)]
    if not columns.size:
        return im, im.height
    # A few columns reach the tone above or the loop of g below. Estimate the
    # writing band from the rest, including a small allowance for curved ends.
    top = max(0, round(np.percentile(columns.argmax(0), 41)) - 1)
    bottoms = im.height - columns[::-1].argmax(0)
    base = min(im.height, round(np.percentile(bottoms, 65)) + 1)
    # In forms such as n with a raised tilde, most of the right side is a
    # detached mark. Use the left letter alone to locate its writing line.
    mid = len(bottoms) // 2
    if (mid and np.percentile(bottoms[mid:], 85) < im.height * 0.45
            and np.percentile(bottoms[:mid], 85) > im.height * 0.85):
        top = round(np.percentile(columns[:, :mid].argmax(0), 35))
        base = round(np.percentile(bottoms[:mid], 90))
    if base - top < im.height * 0.27:
        top, base = 0, im.height
    ratio = float(np.clip((body - 2) / (base - top), 0.78, 2.1))
    width = max(1, round(im.width * ratio ** 0.85))
    # Preserve the relative size of the main strokes. Only limit the space
    # occupied by accents and descenders to fit the line spacing.
    bands = [(0, top, 25), (top, base, 40), (base, im.height, 22)]
    parts = []
    baseline = 0
    for start, end, limit in bands:
        if end <= start:
            continue
        h = max(1, min(limit, round((end - start) * ratio)))
        part = im.crop((0, start, im.width, end))
        parts.append(part.resize((width, h), Image.Resampling.LANCZOS))
        if end <= base:
            baseline += h
    result = Image.new("L", (width, sum(part.height for part in parts)))
    y = 0
    for part in parts:
        result.paste(part, (0, y))
        y += part.height
    return result, baseline


def ink_runs(im):
    # Inclusive start, exclusive end. Ignore faint resampling halos.
    rows = np.any(np.asarray(im) > 50, axis=1)
    edges = np.flatnonzero(np.diff(np.r_[False, rows, False]))
    return list(zip(edges[::2].tolist(), edges[1::2].tolist()))


def fit_letters(im, word, heights, body):
    runs = ink_runs(im)
    if not runs:
        return im, im.height
    start, end = runs[0][0], runs[-1][1]
    stem = plain(word)
    has_tail = desc(word) or "j" in stem
    dot = None
    if (tones[-1] in ud.normalize("NFD", word) and not has_tail
            and len(runs) > 1 and runs[-1][0] >= start + (end - start) * .68):
        dot = im.crop((0, runs[-1][0], im.width, end))
        runs.pop()
        end = runs[-1][1]
    # A detached upper mark can otherwise consume half the height of a vowel.
    # Retain all ink and size the underlying letter independently.
    accent = None
    if len(runs) > 1 and (tone(word) or any(c in "iăâêôĂÂÊÔơưƠƯ" for c in word)):
        gaps = [(b-a, a, b) for (_, a), (b, _) in zip(runs, runs[1:])
                if a-start <= .43*(end-start) and b-start <= .62*(end-start)]
        if gaps:
            _, last, first = max(gaps)
            accent = im.crop((0, start, im.width, last))
            start = first
    ascent, tail = word_metrics(word, heights, body)
    if accent:
        # A dot on i and a circumflex are above the body. Tall letters in
        # the same syllable still require their full ascender height.
        ascent = max([body] + [heights.get(c, body) for c in stem
                                if c in "bđdfhkl" or c.isupper()])
        if len(stem) == 1 and stem in "ĂÂÊÔ":
            ascent = 53
        if len(stem) > 1 and any(c in "ăâêôơư" for c in stem):
            ascent = max(ascent, 45)
    if dot:
        tail = 1
    if len(stem) == 1 and stem in "gjpqy" and not tone(word):
        ascent, tail = body, 21
    height = max(1, round(ascent + tail))
    core = im.crop((0, start, im.width, end))
    if core.height != height:
        core = core.resize((im.width, height), Image.Resampling.LANCZOS)
    base = round(ascent)
    if len(word) > 1 and (has_tail or tail == 1):
        ink = np.asarray(core) > 60
        bottoms = height - ink[::-1, ink.any(axis=0)].argmax(0)
        if len(bottoms):
            # Avoid using the last pixel of an exit flourish as the baseline.
            observed = np.percentile(bottoms, 63 if has_tail else 86)
            base = round(np.clip(observed, base - (5 if has_tail else 3), base + 3))
    if accent:
        cap = 9 if word == "i" else 14
        h = int(np.clip(accent.height, 5, cap))
        accent = accent.resize((im.width, h), Image.Resampling.LANCZOS)
        gap = 5 if word == "i" else 4
        base += h + gap
        combined = Image.new("L", (im.width, h + gap + height))
        combined.paste(accent)
        combined.paste(core, (0, h + gap))
        core = combined
    if dot:
        dot = dot.resize((im.width, int(np.clip(dot.height, 5, 9))), Image.Resampling.LANCZOS)
        top = max(core.height + 3, base + 5)
        combined = Image.new("L", (im.width, top + dot.height))
        combined.paste(core)
        combined.paste(dot, (0, top))
        core = combined
    return core, base


def compact_marks(im, base):
    # Move detached ink toward the body, never the body toward the mark.
    runs = ink_runs(im)
    for (_, end), (start, _) in reversed(list(zip(runs, runs[1:]))):
        gap = start - end
        if gap <= 6:
            continue
        remove = gap - 5
        dst = Image.new("L", (im.width, im.height - remove))
        dst.paste(im.crop((0, 0, im.width, end)))
        dst.paste(im.crop((0, start, im.width, im.height)), (0, end + 5))
        if start <= base:
            base -= remove
        im = dst
    return im, base


# Adjacent rejected pen strokes on three original scans. Fingerprints keep
# these trims specific to the reviewed bitmaps, even after a profile rename.
SCAN_TRIMS = {("5", 3135139331): 44, ("n", 2249023320): 17, ("I", 2117721040): 42}


def calibrate_samples(index, images, advances):
    """Fit joined samples to the profile's single-letter metrics in memory."""
    heights = {
        c: float(np.median([b for _, b, _ in entries]))
        for c, entries in index.items() if len(c) == 1 and c.isalpha()
    }
    body = float(np.median([heights.get(c, 35) for c in "acemnouvx"]))
    digit_widths = [images[k].width for s, vs in index.items()
                    if s.isdigit() for k, _, _ in vs]
    digit_limit = round(np.median(digit_widths) * 1.55) if digit_widths else 0
    for label, entries in index.items():
        if label in ("5", "n", "I", "đã"):
            for entry in entries:
                key = entry[0]
                im = images[key]
                fingerprint = zlib.crc32(im.tobytes())
                left = SCAN_TRIMS.get((label, fingerprint))
                if left:
                    images[key] = im.crop((left, 0, im.width, im.height))
                if label == "đã" and fingerprint == 1865894747:
                    # Incomplete second letter. Compose it from the same hand.
                    entry[2] = "incomplete"
        if label.isdigit():
            for key, _, _ in entries:
                im = images[key]
                if im.width > digit_limit:
                    images[key] = im.resize((digit_limit, im.height), Image.Resampling.LANCZOS)
            continue
        if not any(c.isalpha() for c in label):
            continue
        word = label.lstrip("~")
        for entry in entries:
            key, _, kind = entry
            im = images[key]
            if kind == "short" or label.startswith("@"):
                im, base = fit_shorthand(im, body)
            else:
                im, base = fit_letters(im, word, heights, body)
                if len(word) == 1 and word in advances:
                    # Advances exclude overlapping entry and exit strokes.
                    advance = advances[word]
                    limit = max(23, round(advance * 1.45))
                    width = int(np.clip(im.width, round(advance * .72), limit))
                    if width != im.width:
                        im = im.resize((width, im.height), Image.Resampling.LANCZOS)
            images[key], entry[1] = compact_marks(im, base)


def switch(name):
    global profile, model, bank, masks, shorts, cal
    if name not in names():
        raise ValueError("Hồ sơ chưa có dữ liệu.")
    target = profiles / name
    meta = json.loads((target / "model.json").read_text("utf8"))
    with np.load(target / "ink.npz", allow_pickle=False) as raw:
        images = {k: Image.fromarray(raw[k]) for k in raw}
    calibrate_samples(meta["index"], images, meta["advances"])
    if meta.get("source") == "NV4" and all(meta["index"].get(c) for c in letters):
        meta["advances"] = refit_advances(meta["index"], images)
    profile, model, bank, masks, shorts, cal = (
        target,
        meta,
        meta["index"],
        images,
        meta["short"],
        meta.get("calibration", {}),
    )
    if "pieces" in globals():
        pieces.cache_clear()


profile = Path("empty")


@dataclass
class Settings:
    size: float = 3.15
    step: float = 10
    margin: float = 22
    darkness: float = 1.08
    lined: bool = True
    allowed: list = field(default_factory=lambda: shorts.copy())
    title: bool = False
    justify: bool = True
    indent: float = 10
    seed: int = 152
    variation: float = 1.0
    color: str = "#073085"
    bleed: float = 0.0
    ink_spread: float = 0.0
    ink_blur: float = 0.0


def scale(im, x, y):
    return im.resize(
        (max(1, round(im.width * x)), max(1, round(im.height * y))),
        Image.Resampling.LANCZOS,
    )


def merge(layers):
    x0 = min(x for _, x, _ in layers)
    y0 = min(y for _, _, y in layers)
    w = max(x + im.width for im, x, _ in layers) - x0
    h = max(y + im.height for im, _, y in layers) - y0
    out = Image.new("L", (w, h))
    for im, x, y in layers:
        rect = (x - x0, y - y0, x - x0 + im.width, y - y0 + im.height)
        out.paste(ImageChops.lighter(out.crop(rect), im), rect)
    return out, -y0


def get(entry):
    k, off, _ = entry
    return masks[k], round(off)


def bend(im, b, rng, strength):
    # Continuous mesh around the baseline so connected strokes stay connected.
    if strength <= 0 or im.width < 13:
        return im, b
    pad = 6
    im = ImageOps.expand(im, pad)
    b += pad
    w, h = im.size
    skew = rng.uniform(-0.098, 0.098) * strength
    amp = rng.uniform(0.75, 2.3) * strength
    xs = list(range(0, w, 29)) + [w]
    ys = list(range(0, h, 27)) + [h]
    xj = [rng.uniform(-amp, amp) for x in xs]
    yj = [rng.uniform(-amp, amp) for x in xs]
    nodes = {}
    for i, x in enumerate(xs):
        for j, y in enumerate(ys):
            nodes[i, j] = (
                x + skew * (y - b) + xj[i] + rng.uniform(-0.52, 0.52) * strength,
                y + yj[i] + rng.uniform(-0.75, 0.75) * strength,
            )
    mesh = [
        (
            (x, y, xs[i + 1], ys[j + 1]),
            nodes[i, j] + nodes[i, j + 1] + nodes[i + 1, j + 1] + nodes[i + 1, j],
        )
        for i, x in enumerate(xs[:-1])
        for j, y in enumerate(ys[:-1])
    ]
    im = im.transform(
        im.size, Image.Transform.MESH, mesh, resample=Image.Resampling.BICUBIC
    )
    rect = im.point(lambda v: 255 if v > 38 else 0).getbbox()
    return (im.crop(rect), b - rect[1]) if rect else (im, b)


def bridge(a, b, x0, y0, x1, y1, rng):
    # Estimate a short exit and entry pair within the lower writing band.
    def edge(im, y, x, side):
        yy, xx = np.where(np.asarray(im) > 112)
        use = (yy + y > -27) & (yy + y < 0)
        if not np.any(use):
            return None
        xx = xx[use] + x
        yy = yy[use] + y
        j = np.argmax(side * xx - 0.16 * abs(yy + 10))
        return int(xx[j]), int(yy[j])

    p = edge(a, y0, x0, 1)
    q = edge(b, y1, x1, -1)
    if not p or not q:
        return None
    dx = q[0] - p[0]
    dy = q[1] - p[1]
    if not 1 <= dx <= 14 or dy > 9 or dy < -17:
        return None
    # Cubic tangent toward the entry, with a lighter touch halfway through.
    x, y = p
    top = min(y, q[1]) - 5
    im = Image.new("L", ((dx + 9) * 3, (abs(dy) + 14) * 3))
    points = []
    for t in np.linspace(0, 1, 19):
        f = 1 - t
        points.append(
            ((4 + t * dx) * 3, (y - top + t * t * (3 - 2 * t) * dy + 6 * t * f) * 3)
        )
    ImageDraw.Draw(im).line(
        points, fill=rng.randint(137, 201), width=rng.randint(6, 9), joint="curve"
    )
    return scale(im, 1 / 3, 1 / 3), x - 4, top


def patch(s, rng):
    t = tone(s)
    stem = plain(s)
    if not t or stem not in bank:
        return None
    a, b = get(rng.choice(bank[stem][:3] if stem == "ư" else bank[stem]))
    ix = next(i for i, c in enumerate(s) if tone(c))
    c = stem[ix]
    # A tone replaces the dot of lowercase i (except nặng).
    if c == "i" and t != tones[-1]:
        ar = np.asarray(a).copy()
        if len(s) == 1:
            runs = ink_runs(a)
            if len(runs) > 1:
                ar[:runs[-1][0]] = 0
            else:
                ar[:max(0, b - 35)] = 0
        else:
            tx = 0 if ix == 0 else int(a.width * 0.57)
            ar[: max(0, b - 34), tx : tx + int(a.width * 0.39)] = 0
        a = Image.fromarray(ar)
    m, _ = get(rng.choice(bank[t][:4] if t == tones[0] else bank[t]))
    if len(stem) == 1:
        xc = a.width * 0.49
    else:
        # Bound the vowel to its own letter, excluding following tall strokes.
        frac = {"i": 0.27, "u": 0.55, "ư": 0.56, "o": 0.49, "ô": 0.49, "a": 0.54}.get(
            stem[0], 0.50
        )
        if len(stem) > 2:
            frac *= 0.71
        xc = a.width * (
            frac * 0.5
            if ix == 0
            else frac + (1 - frac) * (0.50 if len(stem) == 2 else 0.29)
        )
    ar = np.asarray(a)
    if len(stem) == 1:
        band = ar[max(0, b-32):b]
        xs = np.nonzero(band > 65)[1]
        if len(xs):
            xc = float(np.median(xs))
    if t == tones[-1]:
        # Keep the lower dot close, but clear the descending stroke of y.
        if c == "y":
            region = ar[b:]
            candidates = range(0, a.width + 1)
            xc = min(candidates, key=lambda x: (
                np.count_nonzero(region[:, max(0, x-m.width//2-2):x+m.width//2+3] > 50),
                abs(x-xc)))
        left = round(xc - m.width * .5)
        y = 5
    else:
        if c.lower() in "âăêô":
            # Attach the tone to the actual cap, including very wide samples.
            xs = np.nonzero(ar[:max(1, b-(36 if c.islower() else 53))] > 65)[1]
            if len(xs):
                xc = float(np.median(xs))
            xc += min(8, round(a.width * .21))
        left = round(xc - m.width * .5) + rng.choice([-1, 0, 1])
        region = ar[:, max(0, left-2):left+m.width+2]
        ys = np.flatnonzero((region > 65).any(axis=1))
        top = int(ys[0]) - b if len(ys) else -b
        gap = rng.choice([3, 4, 4, 5])
        y = top - gap - m.height
    return merge([(a, 0, -b), (m, left, y)])


def fallback(s):
    if s in "FJWZ" and s.lower() in bank:
        a, b = get(bank[s.lower()][0])
        m = scale(a, 1.3, 55 / b)
        return m, 55
    if s in "–—−" and "-" in bank:
        a, b = get(bank["-"][0])
        return scale(a, 1.55, 1), b
    font = ImageFont.load_default(size=62)
    x, y, r, z = font.getbbox(s, anchor="ls")
    a = Image.new("L", (max(1, r - x + 4), max(1, z - y + 4)))
    ImageDraw.Draw(a).text((2 - x, 2 - y), s, font=font, anchor="ls", fill=215)
    if s.isdigit():
        runs = ink_runs(a)
        if runs:
            top, end = runs[0][0], runs[-1][1]
            return scale(a.crop((0, top, a.width, end)), 1, 53 / (end-top)), 52
    return a, 2 - y


@functools.lru_cache(4096)
def pieces(s):
    # Partition into familiar onsets, nuclei and finals, preferring joined samples.
    n = len(s)
    dp = [(0, [])] + [None] * n
    for end in range(1, n + 1):
        for start in range(max(0, end - 4), end):
            part = s[start:end]
            stem = plain(part)
            if len(part) > 1:
                if tone(part) or any(c in "âăêô" for c in part):
                    continue
                if not any(z[2] == "part" for z in bank.get(stem, [])):
                    continue
                if len(part) != len(stem):
                    continue
            score = dp[start][0] + 1 + (0.16 if part != stem and len(part) > 1 else 0)
            if dp[end] is None or score < dp[end][0]:
                dp[end] = (score, dp[start][1] + [part])
    return dp[-1][1]


def join_shift(left, lo, right, ro):
    l = np.array(left)
    r = np.array(right)
    ds = []
    for y in range(-33, 1):
        if not (0 <= lo + y < len(l) and 0 <= ro + y < len(r)):
            continue
        a = np.flatnonzero(l[lo + y] > 77)
        b = np.flatnonzero(r[ro + y] > 77)
        if len(a) and len(b):
            ds.append(int(a[-1]) - int(b[0]))
    return round(
        np.clip(
            (max(ds) + 1.7 if ds else left.width + 1), left.width - 10, left.width + 3
        )
    )


class Writer:
    def __init__(self, cfg):
        self.cfg = cfg
        self.rng = random.Random(cfg.seed)
        self.stats = Counter()
        self.synth = set()
        self.other = set()
        self.abbr = Counter()
        self.repl = (
            re.compile(
                r"(?<!\w)("
                + "|".join(
                    re.escape(s)
                    for s in sorted(cfg.allowed, key=len, reverse=True)
                    if s in shorts
                )
                + r")(?!\w)"
            )
            if cfg.allowed
            else None
        )

    def sample(self, s):
        rng = self.rng
        if (
            tone(s)
            and (
                len(s) == 1
                or (plain(s) in bank and any(v[2] == "part" for v in bank[plain(s)]))
            )
            and plain(s) in bank
        ):
            return patch(s, rng)
        if s in bank:
            variants = bank[s]
            if s == "i":
                variants = variants[:1]
            if s == "ư":
                variants = variants[:3]
            if s == "ô":
                variants = [variants[0], variants[-1]]
            im, off = get(rng.choice(variants))
        else:
            z = patch(s, rng)
            if z is None:
                if s not in "FJWZ–—−":
                    self.other.add(s)
                z = fallback(s)
            im, off = z
        return im, off

    def token(self, s):
        rng = self.rng
        # Use complete syllables before splitting or synthesizing their tones.
        originals = [entry for entry in bank.get(s, ()) if entry[2] == "passage"]
        if originals:
            im, off = get(rng.choice(originals))
        elif (
            len(s) == 1
            or (
                s in bank
                and all(e[2] != "incomplete" for e in bank[s])
                and (
                    s.startswith("@")
                    or s
                    in [
                        "mẹ",
                        "bạn",
                        "mình",
                        "người",
                        "đã",
                        "lời",
                        "và",
                        "cùng",
                        "cười",
                        "gió",
                        "nhớ",
                        "mưa",
                        "mà",
                    ]
                )
            )
        ):
            if s.startswith("@") and len(s) > 1:
                self.abbr[s[1:]] += 1
            im, off = self.sample(s)
        else:
            self.synth.add(s)
            self.stats["new"] += 1
            layers = []
            links = []
            pos = 0
            last = ""
            seq = pieces(s)
            for ii, part in enumerate(seq):
                if ii and ii == len(seq) - 1 and "~" + part in bank:
                    a, b = self.sample("~" + part)
                else:
                    a, b = self.sample(part)
                if layers:
                    prev, x, y = layers[-1]
                    pos = x + join_shift(prev, -y, a, b) + rng.choice([-1, 0, 0, 1])
                y2 = -b + rng.choice([-2, -1, 0, 0, 1])
                if (
                    layers
                    and last[-1].lower() in "aâăouưôơimnheêltkbcvry"
                    and part[0].islower()
                    and rng.random() < cal.get("connected", 0.65)
                ):
                    link = bridge(prev, a, x, y, pos, y2, rng)
                    if link:
                        links.append(link)
                        self.stats["joins"] += 1
                layers.append((a, pos, y2))
                last = plain(part)
            im, off = merge(layers + links)
            # Keep synthesized syllables close to the learned advances.
            exp = (
                sum(model["advances"].get(plain(c.lower()), 33) for c in s)
                + 12 * s[0].isupper()
            )
            im = scale(im, np.clip((exp / im.width) ** 0.65, 0.85, 1.10), 1)
        v = self.cfg.variation
        hj, wj = cal.get("jitter", [0.05, 0.05])
        sx = 1 + rng.uniform(-wj, wj) * v
        sy = 1 + rng.uniform(-hj, hj) * v * 0.74
        im, off = bend(im, off, rng, v)
        if v:
            pressure = 1 + rng.uniform(-0.07, 0.06) * v
            im = im.point(lambda i: i * pressure)
        # Transform the baseline exactly once, using the rounded bitmap size.
        # Accents and tails extend the ink box without changing the letter body.
        if any(c.isalpha() for c in s) and not s.startswith("@"):
            expected = sum(model["advances"].get(plain(c.lower()), 33) for c in s)
            expected += 12 * s[0].isupper()
            sx *= np.clip(expected / im.width, 0.75, 1.12)
        result = scale(im, sx, sy)
        base = round(off * result.height / im.height) + rng.choice([-1, 0, 0, 0, 1])
        if tone(s) or s.startswith("@"):
            result, base = compact_marks(result, base)
        if (s.isalpha() and not desc(s) and "j" not in s
                and tones[-1] not in ud.normalize("NFD", s)):
            # Mesh distortion and rounding can accumulate a second baseline shift.
            rows = ink_runs(result)
            if rows:
                bottom = rows[-1][1]
                base = min(bottom + 2, max(bottom - 4, base))
        return result, base

    def units(self, text, encoded=False):
        # Whitespace chunks keep punctuation and quotes attached to their words.
        if not encoded:
            text = text.replace("\ue000", "").replace("\ue001", "")
        if not encoded and self.repl:
            text = self.repl.sub(
                lambda m: "\ue000" + str(shorts.index(m.group())) + "\ue001", text
            )
        for item in text.split():
            if len(item) > 1024:
                raise ValueError("Chuỗi quá dài, hãy tách các từ bằng dấu cách.")
            layers = []
            x = 0
            for tok in re.findall(r"\ue000\d+\ue001|[^\W\d_]+|\d|.", item):
                if tok[0] == "\ue000":
                    tok = "@" + shorts[int(tok[1:-1])]
                if tok == '"':
                    tok = "“" if x == 0 else "”"
                if len(tok) > 16:
                    parts = [tok[i : i + 12] for i in range(0, len(tok), 12)]
                else:
                    parts = [tok]
                for t in parts:
                    a, b = self.token(t)
                    if x:
                        x += 5 if t in ".,;!?”:…" else 4
                    layers.append((a, x, -b))
                    x += a.width
            if layers:
                im, b = merge(layers)
                im.info["item"] = item
                yield im, b


def make_lines(units, width, first, gap):
    # Minimize uneven whitespace while avoiding single-word last lines.
    n = len(units)
    cost = [math.inf] * n + [0]
    cut = [0] * n
    for i in range(n - 1, -1, -1):
        target = width - (first if i == 0 else 0)
        used = 0
        for j in range(i, n):
            used += units[j][0].width
            rem = target - used - (j - i) * gap
            if rem < -gap * (j - i) * 0.18 and j > i:
                break
            loss = (rem / width) ** 2 * (3 if rem < 0 else 1)
            if j == n - 1:
                loss = 0.12 if j == i and i else 0.0
            if loss + cost[j + 1] < cost[i]:
                cost[i] = loss + cost[j + 1]
                cut[i] = j + 1
    i = 0
    while i < n:
        yield units[i : cut[i]]
        i = cut[i]


def layout(text, cfg):
    if not text.strip():
        raise ValueError("Hãy nhập văn bản trước.")
    wr = Writer(cfg)
    pages = [[]]
    step = max(cfg.step, cfg.size * 3.05)
    y = 23
    linecount = 0
    width = 210 - cfg.margin - 16
    blocks = (
        ud.normalize("NFC", text).replace("\r\n", "\n").replace("\r", "\n").split("\n")
    )
    for raw in blocks:
        raw = raw.strip()
        if not raw:
            if pages[-1]:
                y += step
            continue
        head = raw.startswith("# ") or (cfg.title and not linecount)
        if raw.startswith("# "):
            raw = raw[2:].strip()
        unit = cfg.size / 36 * (1.10 if head else 1)
        gap = model["gap"] * 0.88
        indent = 0 if head or re.match(r"^([-–—•]|\d+[.)])\s", raw) else cfg.indent
        chunks = []
        for m, b in wr.units(raw):
            item = m.info["item"]
            if m.width * unit > width - indent:
                ratio = (width - indent) / (unit * m.width)
                m = scale(m, ratio, 1)
            # Reserve a clean band above the following line even for stacked accents.
            above = round(step * 0.72 / unit)
            below = round(step * 0.265 / unit)
            if b > above or m.height - b > below:
                top = m.crop((0, 0, m.width, min(b, m.height)))
                bot = m.crop((0, b, m.width, m.height)) if b < m.height else None
                if b > above:
                    top = top.resize((m.width, above), Image.Resampling.LANCZOS)
                    b = above
                if bot and bot.height > below:
                    bot = bot.resize((m.width, below), Image.Resampling.LANCZOS)
                m = Image.new("L", (m.width, top.height + (bot.height if bot else 0)))
                m.paste(top)
                if bot:
                    m.paste(bot, (0, b))
            m.info.update(item=item, base=b)
            chunks.append((m, b))
        lines = list(make_lines(chunks, width / unit, indent / unit, gap))
        for i, row in enumerate(lines):
            left = len(lines) - i
            if y > 277 or (
                y + step > 277 and (head or left == 2 or (i == 0 and left > 1))
            ):
                pages.append([])
                y = 23
            offset = indent if not i else 0
            avail = width - offset
            total = sum(m.width for m, b in row) * unit
            gaps = len(row) - 1
            spacing = gap * unit
            if gaps:
                limit = (avail - total) / gaps
                spacing = min(
                    limit,
                    spacing * (1.30 if cfg.justify and not head and left > 1 else 1),
                )
            x = cfg.margin + offset
            if head:
                x += (avail - total - spacing * gaps) / 2
            deltas = [wr.rng.uniform(-0.38, 0.38) for _ in range(gaps)]
            mean = sum(deltas) / max(1, gaps)
            records = []
            for q, (im, b) in enumerate(row):
                records.append((im, x, y - b * unit, unit))
                x += im.width * unit
                if q < gaps:
                    x += spacing + deltas[q] - mean
            pages[-1].append(records)
            linecount += 1
            y += step
    wr.stats.update(lines=linecount, pages=len(pages))
    return pages, wr


def render(page, cfg, dpi=400):
    k = dpi / 25.4
    size = (round(210 * k), round(297 * k))
    buf = Image.new("L", size)
    for row in page:
        for m, x, y, u in row:
            a = scale(m, k * u, k * u)
            rect = (round(x * k), round(y * k))
            buf.paste(a, rect)
    gain = float(model.get("ink_gain", 1.0))
    lut = [int(min(255, (i / 255) ** 0.82 * 255 * cfg.darkness * gain)) for i in range(256)]
    out = Image.new("RGB", size, "white")
    if cfg.lined:
        d = ImageDraw.Draw(out)
        step = max(cfg.step, cfg.size * 3.05)
        y = 23
        while y <= 277:
            d.line(
                (
                    round((cfg.margin - 3) * k),
                    round(y * k),
                    round(196 * k),
                    round(y * k),
                ),
                fill="#ceddec",
                width=max(1, round(k * 0.115)),
            )
            y += step
    ink = buf.point(lut)
    if cfg.bleed > 0 or cfg.ink_spread > 0:
        original = ink
        radius = max(1, min(9, round(cfg.bleed * 20 + cfg.ink_spread * k / 2.5)))
        expanded = ink.filter(ImageFilter.MaxFilter(radius * 2 + 1))
        if cfg.bleed > 0:
            # Add only a fraction of the expanded edge. At 0% the original
            # mask is returned unchanged, while higher values increase spill
            # density instead of thickening every stroke.
            rng = np.random.default_rng(cfg.seed)
            keep = (rng.random((size[1], size[0])) < min(1.0, cfg.bleed)).astype("uint8") * 255
            spill = ImageChops.subtract(expanded, original)
            ink = ImageChops.lighter(original, ImageChops.multiply(spill, Image.fromarray(keep)))
        else:
            ink = original
    if cfg.ink_blur > 0:
        ink = ink.filter(ImageFilter.GaussianBlur(min(2.5, cfg.ink_blur)))
    out.paste(cfg.color, (0, 0, *size), ink)
    return out


