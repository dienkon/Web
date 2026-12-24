import json
import secrets
from io import BytesIO

import host
import trainer
from PIL import Image


def drawing(encoded):
    with Image.open(BytesIO(host.decode(encoded))) as layer:
        if layer.size != (540, 340) or layer.mode != "RGBA":
            raise ValueError("Kích thước ô viết không hợp lệ.")
        mask = layer.getchannel("A")
        box = mask.point(lambda v: 255 if v > 60 else 0).getbbox()
        if not box or max(box[2]-box[0], box[3]-box[1]) < 5:
            raise ValueError("Ô chưa có nét. Hãy viết lại.")
        return trainer.np.array(mask.crop(box))


def pending(result):
    host.pending = (secrets.token_hex(10), result)
    return json.dumps(dict(id=host.pending[0], cells=trainer.review(result)))


def photo(im, corners):
    # Flatten broad shadows before reading corner squares and faint pen marks.
    np = trainer.np
    sample = im.convert("L").resize((48, 68), Image.Resampling.BOX)
    white = sample.filter(trainer.ImageFilter.MaxFilter(5)).resize(im.size, Image.Resampling.BILINEAR)
    scale = 250 / np.maximum(70, np.asarray(white).astype("float32"))
    rgb = np.array(im)
    for channel in range(3):
        rgb[:, :, channel] = np.minimum(255, rgb[:, :, channel] * scale)
    corrected = Image.fromarray(rgb)
    if not corners:
        return trainer.align(corrected)
    pts = []
    # Snap approximate finger taps to the black squares before solving perspective.
    side = min(im.width, im.height) / 42
    for u, v in corners:
        x, y = u * im.width, v * im.height
        x0, y0 = max(0, round(x-side*1.6)), max(0, round(y-side*1.6))
        tile = corrected.crop((x0, y0, min(im.width,round(x+side*1.6)),
                                min(im.height,round(y+side*1.6))))
        try:
            cx, cy = trainer.center(tile, side*.85)
            x, y = x0+cx, y0+cy
        except ValueError:
            pass
        pts.append((x,y))
    try:
        return trainer.rectify(corrected, pts)
    except (ValueError, np.linalg.LinAlgError):
        raise ValueError("Hãy chạm lại đúng tâm 4 mốc đen theo thứ tự trên phiếu.")


def request(raw):
    op, data = json.loads(raw)
    if op == "handwriting":
        result = {}
        for p in range(4):
            for j, k, label, *_ in trainer.cells(p):
                key = f"{p+1}-{j+1}-{k+1}"
                if key in data["samples"]:
                    result[key] = label, drawing(data["samples"][key])
                elif p == 0:
                    result[key] = label, None
        return pending(result)
    if op == "repair":
        if not host.pending or host.pending[0] != data["id"]:
            raise ValueError("Hãy chọn lại phiếu.")
        key = data["key"]
        rows = host.pending[1]
        rows[key] = rows[key][0], drawing(data["png"])
        return json.dumps(trainer.review({key: rows[key]})[0])
    if op == "scan":
        result = {}
        seen = set()
        if not 1 <= data["count"] <= 4:
            raise ValueError("Chọn từ 1 đến 4 trang.")
        for i in range(data["count"]):
            try:
                with Image.open(f"/scan{i}.png") as scan:
                    rgb = scan.convert("RGB")
                    p, im = (photo(rgb, data["corners"][i]) if "corners" in data
                             else trainer.align(rgb))
            except ValueError as e:
                raise ValueError(f"Tờ {i+1}. {e}")
            if p in seen:
                raise ValueError(f"Trang {p+1} bị trùng. Hãy chọn lại.")
            seen.add(p)
            result.update(trainer.extract_page(p, im))
        if 0 not in seen or sum(a is not None for s, a in result.values()) < 12:
            raise ValueError("Cần có trang 1 đã điền đủ chữ và dấu.")
        return pending(result)
    if op in ("install","train") and data["name"].strip().casefold() in ("mali","patrick hand","đánh máy"):
        raise ValueError("Tên đã dành cho chữ mẫu.")
    value = host.action(op, data)
    if op == "page":
        with open("/page.png","wb") as f:
            f.write(value[0])
        return "null"
    return json.dumps(value)
