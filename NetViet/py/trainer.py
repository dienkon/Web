"""NV4 paper form, registration, ink extraction and writer calibration."""

import base64
import json
from io import BytesIO

import numpy as np

from learn import fit, letters, plain, resize, tones, word_metrics
from PIL import Image, ImageFilter






alpha = letters + "f"
rows = [list(alpha[i : i + 10]) for i in (0, 10, 20)]
short = [
    "không",
    "được",
    "những",
    "người",
    "cũng",
    "nhưng",
    "tác giả",
    "tác phẩm",
    "nhân vật",
    "nghệ thuật",
    "biết",
    "trong",
]
forms = [
    rows
    + [[x.upper() for x in row] for row in rows]
    + [list("jwzJWZ0123"), list("456789.,:;"), list("!?(“”)-/…+"), list(tones)],
    rows
    + [
        s.split()
        for s in (
            "ch gh gi kh ng ngh nh ph",
            "qu th tr ai ao ay an anh",
            "ang ac ach at au am en em",
            "eo ia im in inh ich oa oi",
            "om on ong ua ui un ung ưa",
            "ưu ươ ương uy iên yêu uôn ên",
            "ba me to la ra ta đi về",
        )
    ],
    [
        s.split()
        for s in (
            "tôi bạn trời đất mưa nắng",
            "quê hương bình yên tuổi thơ",
            "cây xanh tiếng chim dòng sông",
            "khi ấy ngày mai trở lại",
            "một lần mùa hè năm xưa",
            "nhà trường cô giáo học sinh",
            "chúng mình luôn nhớ nơi này",
            "viết bài cảm xúc đầu tiên",
        )
    ]
    + [["@" + s for s in short[:6]], ["@" + s for s in short[6:]]],
    [
        s.split()
        for s in (
            "người tác phẩm nhân vật nghệ thuật nghị luận cảm xúc hình ảnh",
            "mạnh mẽ nhịp điệu thông điệp sinh động giàu sức gợi",
            "chính hữu vẻ đẹp tinh thần chiến sĩ quê hương đất nước",
            "trong sáng giản dị sâu sắc tự nhiên thuyết phục",
            "mưa nắng chiều tối dòng sông mái trường kỷ niệm",
            "@không @được @những @người @cũng @nhưng",
            "@tác giả @tác phẩm @nhân vật @nghệ thuật @biết @trong",
        )
    ],
]
labels = dict(zip(tones, ["Sắc", "Huyền", "Hỏi", "Ngã", "Nặng"]))
titles = [
    "Chữ cái và dấu thanh",
    "Nét nối và biến thể",
    "Từ thường dùng và viết tắt",
    "Cụm từ mở rộng và viết tắt cá nhân",
]
codes = ["1011001011", "1100101101", "1001110101", "1110010110"]


def display(s):
    shown = labels.get(s, s[1:] if s.startswith("@") else s)
    return shown.replace("_", " ")


def cells(p):
    for j, row in enumerate(forms[p]):
        for k, s in enumerate(row):
            yield j, k, s, 15 + 180 * k / len(row), 39 + 23 * j, 180 / len(row)


K = 9


def center(crop, size):
    ar = np.asarray(crop.convert("L")) < 100
    r = int(size * 0.39)
    n = 2 * r
    it = np.pad(ar.astype("int32"), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    win = it[n:, n:] - it[:-n, n:] - it[n:, :-n] + it[:-n, :-n]
    if win.max() < 0.71 * n * n:
        raise ValueError("Không tìm thấy đủ bốn mốc đen. Hãy quét trọn trang NV4.")
    y, x = np.unravel_index(win.argmax(), win.shape)
    x += r
    y += r
    yy, xx = np.where(
        ar[
            max(0, y - int(size * 0.7)) : y + int(size * 0.7),
            max(0, x - int(size * 0.7)) : x + int(size * 0.7),
        ]
    )
    return float(np.median(xx) + max(0, x - int(size * 0.7))), float(
        np.median(yy) + max(0, y - int(size * 0.7))
    )


def align(im):
    if im.width > im.height:
        im = im.transpose(Image.Transpose.ROTATE_90)
    w, h = im.size
    if not 0.6 < w / h < 0.85:
        raise ValueError("Quét từng trang A4 dọc của phiếu NV4.")
    pts = []
    for right, bottom in [(0, 0), (1, 0), (0, 1), (1, 1)]:
        x0 = (w - round(w * 0.123)) * right
        y0 = (h - round(h * 0.088)) * bottom
        x, y = center(
            im.crop((x0, y0, x0 + round(0.123 * w), y0 + round(0.088 * h))), w / 42
        )
        pts.append((x + x0, y + y0))
    mat = []
    v = []
    for (x, y), (a, b) in zip([(12, 12), (198, 12), (12, 285), (198, 285)], pts):
        x *= K
        y *= K
        mat.extend(
            [[x, y, 1, 0, 0, 0, -a * x, -a * y], [0, 0, 0, x, y, 1, -b * x, -b * y]]
        )
        v.extend([a, b])
    params = np.linalg.solve(mat, v)
    warped = im.transform(
        (210 * K, 297 * K),
        Image.Transform.PERSPECTIVE,
        params,
        Image.Resampling.BILINEAR,
        fillcolor="white",
    )
    for _ in range(2):
        strip = np.asarray(warped.convert("L"))
        bits = "".join(
            "1"
            if np.mean(
                strip[
                    11 * K : 13 * K,
                    round((82.7 + i * 4.8) * K) : round((84.5 + i * 4.8) * K),
                ]
            )
            < 124
            else "0"
            for i in range(10)
        )

        if bits in codes:
            return codes.index(bits), warped
        warped = warped.transpose(Image.Transpose.ROTATE_180)
    raise ValueError(
        "Không đọc được mã trang NV4. Kiểm tra mã đen phía trên hoặc tải phiếu mới."
    )


def isolate(c):
    a = np.asarray(c).astype("float32")
    grey = a.mean(2)
    light = np.percentile(grey, 87)
    # Background-adaptive threshold suppresses the pale ruling in grayscale, too.
    val = np.maximum((light - grey - 42) * 1.62, (a[:, :, 2] - a[:, :, 0] - 27) * 2.9)
    mask = Image.fromarray(np.clip(val, 0, 255).astype("uint8"))
    # Reject isolated speckles, preserving short dots.
    ink = np.asarray(mask)
    count = sum(
        np.roll(ink > 55, (i, j), (0, 1)).astype("int16")
        for i in range(-1, 2)
        for j in range(-1, 2)
    )
    valid = (count >= 4) & (ink > 45)
    ys, xs = np.where(valid)
    if len(xs) < 9:
        return None
    m = np.asarray(
        Image.fromarray(valid.astype("uint8")).filter(ImageFilter.MaxFilter(3))
    )
    return (ink * m)[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1].copy()


def review(result):
    out = []
    for key, (s, a) in result.items():
        thumb = ""
        if a is not None:
            im = Image.fromarray(255 - a)
            im.thumbnail((142, 74))
            buf = BytesIO()
            im.save(buf, "PNG")
            thumb = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
        out.append(
            dict(
                key=key,
                label=display(s),
                tag=s,
                required=s in letters + letters.upper() + tones,
                thumb=thumb,
            )
        )
    return out


def train(result, omit):
    rows = [(s, a) for k, (s, a) in result.items() if k not in omit and a is not None]
    present = {s for s, a in rows}
    missing = [
        display(s) for s in letters + letters.upper() + tones if s not in present
    ]
    if missing:
        raise ValueError(
            "Thiếu mẫu bắt buộc. Hãy bổ sung và quét lại: " + ", ".join(missing)
        )
    masks = {}
    index = {}
    shorts = []
    measures = []
    joins = []
    adv = {}
    variances = []

    def put(s, a, b, kind):
        key = "s%d" % len(masks)
        masks[key] = a
        index.setdefault(s, []).append([key, float(b), kind])

    def height(c):
        if c in "gjpqy":
            return 56, 35
        if c in "bđdfhkl":
            return 55, 54
        if c in "iơư":
            return 46, 45
        if c in "âăêô":
            return 55, 54
        if c.isupper():
            return (71, 70) if c in "ĂÂÊÔ" else (54, 53)
        if c.isdigit():
            return 53, 52
        return {
            ".": (9, 9),
            ",": (21, 9),
            ";": (47, 34),
            ":": (32, 32),
            "“": (20, 53),
            "”": (20, 53),
            "…": (7, 7),
            "-": (6, 22),
            "!": (55, 54),
            "?": (55, 54),
            "(": (65, 55),
            ")": (65, 55),
            "/": (52, 50),
        }.get(c, (36, 35))

    for s, a in rows:
        s = s.replace("_", " ")
        h, w = a.shape
        if s in tones:
            tw, th = [(18, 14), (19, 13), (14, 17), (24, 10), (9, 8)][tones.index(s)]
            put(s, resize(a, tw, th), 0, "mark")
        elif len(s) == 1:
            th, off = height(s)
            tw = np.clip(w * th / h, 9, 62)
            if s in ".,!;:":
                tw = min(tw, 18)
            if s in letters:
                adv.setdefault(s, []).append(float(tw))
            put(s, resize(a, tw, th), off, "char")
    for widths in adv.values():
        if len(widths) > 1:
            variances.append(abs(np.log(widths[1] / widths[0])))
    prior = np.array([np.clip(np.median(adv[c]) * 0.92, 14, 47) for c in letters])
    factors = []
    widths = []
    for s, a in rows:
        if len(s) <= 1:
            continue
        h, w = a.shape
        if s.startswith("@"):
            if s[1:] not in shorts:
                shorts.append(s[1:])
            tw = np.clip(w * 52 / h, 22, 154)
            put(s, resize(a, tw, 52), 49, "short")
            continue
        body = plain(s)
        upper, tail = word_metrics(s, {c: height(c)[1] for c in body})
        th = upper + tail
        f = np.array([body.count(c) for c in letters])
        target = f @ prior
        tw = np.clip(w * th / h, target * 0.68, target * 1.24)
        if not target:
            continue
        factors.append(f)
        widths.append(tw)
        kind = (
            "part"
            if s
            in "ch gh gi kh ng ngh nh ph qu th tr ai ao ay an anh ang ac ach at au am en em eo ia im in inh ich oa oi om on ong ua ui un ung ưa ưu ươ ương uy iên yêu uôn ên".split()
            else "sample"
        )
        if len(s) == 2:
            joins.append(float(np.sum(a[:, w // 3 : 2 * w // 3].max(axis=0) < 58) < 2))
        put(s, resize(a, tw, th), upper, kind)
    coef = fit(factors, widths, prior, 5) if factors else prior
    deviation = (
        float(np.clip(np.median(variances) * 0.55, 0.03, 0.078)) if variances else 0.045
    )
    meta = dict(
        index=index,
        advances=dict(zip(letters, np.clip(coef, 12, 55).tolist())),
        gap=float(np.clip(np.mean(coef) * 1.63, 38, 58)),
        short=shorts,
        observations=len(widths),
        source="NV4",
        calibration=dict(
            connected=float(np.clip(np.mean(joins), 0.2, 0.93)) if joins else 0.6,
            jitter=[deviation * 0.9, deviation],
            gap=9,
        ),
    )
    buf = BytesIO()
    np.savez_compressed(buf, **masks)
    return json.dumps(meta, ensure_ascii=False), base64.b64encode(
        buf.getvalue()
    ).decode()
