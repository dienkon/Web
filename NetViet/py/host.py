"""Line-delimited request/response worker for NetViet.exe. No network listener."""

import base64
import io
import json
import re
import secrets
import sys
import tempfile
import zipfile
from dataclasses import asdict, replace
from pathlib import Path


import trainer
import writer as w
from PIL import Image

here = Path(__file__).resolve().parent


def img(im):
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def sample(mask):
    im = Image.new("RGB", mask.size, "white")
    im.paste("#0c3688", (0, 0, *im.size), mask)
    return img(im)


def config():
    fields = asdict(w.Settings())
    path = here.parent / "data" / "preferences" / (w.profile.name + ".json")
    if not path.exists():
        path = w.profile / "settings.json"
    if path.is_file():
        fields.update(
            {k: v for k, v in json.loads(path.read_text("utf8")).items() if k in fields}
        )
    wr = w.Writer(w.Settings(allowed=[]))
    sign, b = wr.token(w.profile.name[:14])
    return dict(
        name=w.profile.name,
        names=w.names(),
        prefs=fields,
        sign=sample(sign),
        shorts={s: sample(w.get(w.bank["@" + s][0])[0]) for s in w.shorts},
    )


def decode(s):
    return base64.b64decode(s, validate=True)


def install(req):
    name = req["name"].strip()
    if not re.fullmatch(r"[\w -]{1,32}", name):
        raise ValueError("Chọn tên riêng, dùng chữ, số hoặc gạch nối.")
    if name.casefold() in ["kchi", "đánh máy"]:
        raise ValueError("Tên đã dành cho hồ sơ tích hợp.")
    if name.casefold() == "dienkon":
        raise ValueError("Dienkon là hồ sơ được bảo vệ. Hãy chọn tên khác.")
    if re.fullmatch(r"(?i)(con|prn|nul|aux|com[0-9]|lpt[0-9])", name):
        raise ValueError("Tên này không dùng được.")
    target = w.profiles / name
    if target.exists():
        raise ValueError("Tên đã tồn tại.")
    meta = json.loads(req["model"])
    data = decode(req["ink"])
    if not all(k in meta for k in ["index", "gap", "advances", "short"]) or not all(
        v in meta["index"] for v in "aăâeêioôơuưy" + w.tones
    ):
        raise ValueError("Thiếu dữ liệu chữ tiếng Việt.")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if sum(f.file_size for f in z.infolist()) > 40e6:
            raise ValueError("Hồ sơ quá lớn.")
    with w.np.load(io.BytesIO(data), allow_pickle=False) as raw:
        for group in meta["index"].values():
            for key, b, kind in group:
                a = raw[key]
                if a.ndim != 2 or max(a.shape) > 2048 or a.dtype != w.np.uint8:
                    raise ValueError("Mẫu nét không hợp lệ.")
    meta["name"] = name
    prev = w.profile.name
    target.mkdir()
    try:
        (target / "model.json").write_text(json.dumps(meta, ensure_ascii=False), "utf8")
        (target / "ink.npz").write_bytes(data)
        w.switch(name)
        return config()
    except Exception:
        if prev in w.names(): w.switch(prev)
        for f in ["model.json", "ink.npz"]:
            (target / f).unlink(missing_ok=True)
        target.rmdir()
        raise


def checkcfg(d):
    cfg = w.Settings(**d)
    for key, a, b in [
        ("size", 2, 4),
        ("step", 7, 16),
        ("margin", 12, 38),
        ("indent", 0, 25),
        ("darkness", 0.7, 1.5),
        ("variation", 0, 1.6),
        ("bleed", 0, 0.1),
        ("ink_spread", 0, 2.0),
        ("ink_blur", 0, 2.5),
    ]:
        if not a <= float(getattr(cfg, key)) <= b:
            raise ValueError("Thông số vượt giới hạn.")
    if not re.fullmatch("#[a-fA-F0-9]{6}", cfg.color):
        raise ValueError("Màu không hợp lệ.")
    cfg.allowed = [s for s in cfg.allowed if s in w.shorts]
    return cfg


job = None
typed = None
pending = None
history = []


def record_edit(page, before):
    history.append((page, before))
    if len(history) > 25:
        history.pop(0)
    return dict(page=page, undo=len(history), changed=len(before))


def retouch(pages, d, preview):
    """Edit copies in the current layout. Keep profile masks and text intact."""
    page = int(d["page"])
    selected = {tuple(pair) for pair in d["items"]}
    if not 0 <= page < len(pages) or not selected:
        raise ValueError("Hãy chọn chữ trên trang hiện tại.")
    for i, j in selected:
        if not (0 <= i < len(pages[page]) and 0 <= j < len(pages[page][i])):
            raise ValueError("Vùng chọn không hợp lệ.")
    i, j = min(selected)
    source = pages[page][i][j][0]
    text = source.info["item"]
    if preview:
        layer = Image.new("RGBA", source.size, "#073085")
        layer.putalpha(source)
        label = re.sub("\ue000([0-9]+)\ue001", lambda m: w.shorts[int(m[1])], text)
        return dict(src=img(layer), label=label, base=source.info["base"]/source.height)
    patch = None
    if not d.get("erase"):
        if len(selected) != 1:
            raise ValueError("Chọn một cụm để vẽ lại.")
        with Image.open(io.BytesIO(decode(d["png"]))) as layer:
            if layer.format != "PNG" or layer.mode != "RGBA" or max(layer.size) > 4096:
                raise ValueError("Nét vẽ không hợp lệ.")
            patch = layer.getchannel("A")
    repeat = d.get("repeat") and len(selected) == 1
    changes = []
    for p in range(len(pages)) if repeat else [page]:
        for i, row in enumerate(pages[p]):
            for j, (old, x, y, u) in enumerate(row):
                if not (old.info["item"] == text if repeat else (i, j) in selected):
                    continue
                mask = (Image.new("L", old.size) if patch is None
                        else patch.resize(old.size, Image.Resampling.LANCZOS))
                mask.info.update(old.info)
                changes.append((p, i, j, row[j], (mask, x, y, u)))
    for p, i, j, _, new in changes:
        pages[p][i][j] = new
    return record_edit(page, [(p, i, j, old) for p, i, j, old, _ in changes])


def positions(page):
    return [
        [
            i,
            j,
            round(x / 210, 6),
            round(y / 297, 6),
            round(m.width * u / 210, 6),
            round(m.height * u / 297, 6),
        ]
        for i, row in enumerate(page)
        for j, (m, x, y, u) in enumerate(row)
    ]


def reroll(pages, c, d):
    page = int(d["page"])
    if not 0 <= page < len(pages):
        raise ValueError("Trang không hợp lệ.")
    selected = set(tuple(z) for z in d["items"])
    if not selected:
        raise ValueError("Chưa chọn chữ.")
    wr = w.Writer(replace(c, seed=secrets.randbits(48)))
    changes = []
    before = []
    for i, row in enumerate(pages[page]):
        for j, (old, x, y, u) in enumerate(row):
            if (i, j) not in selected:
                continue
            item = old.info["item"]
            out = None
            for attempt in range(5):
                m, b = next(wr.units(item, encoded=True))
                # Reuse the existing slot, avoiding any reflow of neighbouring words.
                scale = float(d.get("scale", 1.0))
                anchor = min(old.height, max(0, old.info["base"]))
                # Fit both sides of the baseline independently to preserve accents.
                new = Image.new("L", old.size)
                width = max(1, min(old.width, round(m.width * scale)))
                for start, end, room, upper in (
                    (0, min(b, m.height), anchor, True),
                    (max(b, 0), m.height, old.height - anchor, False),
                ):
                    if end <= start or room <= 0:
                        continue
                    h = min(room, max(1, round((end - start) * scale)))
                    part = m.crop((0, start, m.width, end))
                    top = anchor - h if upper else anchor
                    new.paste(part.resize((width, h), Image.Resampling.LANCZOS),
                              ((old.width - width) // 2, top))
                if new.tobytes() != old.tobytes():
                    out = new
                    break
            if out is None:
                out = old.point(lambda x: round(x * 0.94))
            out.info.update(old.info)
            changes.append((i, j, (out, x, y, u)))
            before.append((page, i, j, row[j]))
    if not changes:
        raise ValueError("Hãy chọn chữ trên trang hiện tại.")
    for i, j, record in changes:
        pages[page][i][j] = record
    return record_edit(page, before)


def resize_selected(pages, d):
    page = int(d["page"])
    if not 0 <= page < len(pages):
        raise ValueError("Trang không hợp lệ.")
    selected = set(tuple(z) for z in d["items"])
    scale = float(d.get("scale", 1.0))
    if not selected:
        raise ValueError("Chưa chọn chữ.")
    if not 0.75 <= scale <= 1.35:
        raise ValueError("Cỡ vùng phải nằm trong khoảng 75% đến 135%.")
    changes, before = [], []
    for i, row in enumerate(pages[page]):
        for j, (old, x, y, u) in enumerate(row):
            if (i, j) not in selected:
                continue
            before.append((page, i, j, row[j]))
            # Keep the original mask and enlarge its layout slot. The previous
            # implementation pasted a larger mask into the old bitmap, which
            # clipped the left and right strokes at 110% and above.
            # Percentages refer to the original size, also after a retouch.
            new_u = old.info.setdefault("initial_unit", u) * scale
            new_x = x - old.width * (new_u - u) / 2
            new_y = y - old.info["base"] * (new_u - u)
            changes.append((i, j, (old, new_x, new_y, new_u)))
    if not changes:
        raise ValueError("Hãy chọn chữ trên trang hiện tại.")
    for i, j, record in changes:
        pages[page][i][j] = record
    return record_edit(page, before)


def action(op, d):
    global job, pending, typed
    if op == "discard":
        if pending and d.get("id") == pending[0]:
            pending = None
        return {}
    if op == "train":
        if not pending or d["id"] != pending[0]:
            raise ValueError("Hãy chọn lại tệp scan.")
        meta, ink = trainer.train(pending[1], set(d.get("omit", [])))
        cfg = install(dict(name=d["name"], model=meta, ink=ink))
        pending = None
        return cfg
    if op == "install":
        return install(d)
    name = d.get("profile", w.profile.name)
    if op in ("layout", "config") and name != w.profile.name:
        w.switch(name)
    if op == "config":
        return config()
    if op == "layout":
        typed = None
        c = checkcfg(d["cfg"])
        if len(d["text"]) > 80000:
            raise ValueError("Hãy chia nhỏ văn bản trên 80.000 ký tự.")
        pages, wr = w.layout(d["text"], c)
        uid = secrets.token_hex(6)
        history.clear()
        job = (uid, pages, c, w.profile.name)
        return dict(
            id=uid,
            count=len(pages),
            lines=wr.stats["lines"],
            abbr=sum(wr.abbr.values()),
            other="".join(sorted(wr.other)),
            step=round(max(c.step, c.size * 3.05), 2),
        )
    if not job or job[0] != d.get("id"):
        raise ValueError("Bản xem trước đã thay đổi. Hãy cập nhật nội dung.")
    uid, pages, c, name = job
    if op in ("ink", "retouch"):
        if name != w.profile.name:
            w.switch(name)
        return retouch(pages, d, op == "ink")
    if op == "positions":
        return dict(boxes=positions(pages[int(d["page"])]), undo=len(history))
    if op == "resize":
        return resize_selected(pages, d)
    if op in ("reroll", "revert"):
        if name != w.profile.name:
            w.switch(name)
        if op == "reroll":
            return reroll(pages, c, d)
        if not history:
            raise ValueError("Không còn lần viết lại để hoàn tác.")
        page, old = history.pop()
        for p, i, j, record in old:
            pages[p][i][j] = record
        return dict(page=page, undo=len(history))
    if op == "page":
        im = w.render(pages[int(d["page"])], c, d.get("dpi", 144))
        buf = io.BytesIO()
        im.save(buf, "PNG", compress_level=2)
        return buf.getvalue(), "image/png"
    raise ValueError(op)
