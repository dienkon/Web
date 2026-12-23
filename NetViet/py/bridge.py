import host, writer as w, trainer, json, secrets
from PIL import Image
from io import BytesIO

def request(raw):
    op, data = json.loads(raw)
    if op == "scan":
        result = {}
        seen = set()
        for i in range(data["count"]):
            with Image.open(f"/scan{i}.png") as scan:
                p, im = trainer.align(scan.convert("RGB"))
            if p in seen:
                raise ValueError("Trang bị trùng. Hãy chọn lại PDF.")
            seen.add(p)
            result.update(trainer.extract_page(p,im))
        if 0 not in seen or sum(a is not None for s,a in result.values()) < 12:
            raise ValueError("Cần có trang 1 đã điền đủ chữ và dấu.")
        host.pending=(secrets.token_hex(10),result)
        return json.dumps(dict(id=host.pending[0],cells=trainer.review(result)))
    if op in ("install","train") and data["name"].strip().casefold() in ("mali","patrick hand","đánh máy"):
        raise ValueError("Tên đã dành cho chữ mẫu.")
    value=host.action(op,data)
    if op=="page":
        with open("/page.png","wb") as f:
            f.write(value[0])
        return "null"
    return json.dumps(value)

