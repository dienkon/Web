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
            for j,k,s,x,y,width in trainer.cells(p):
                rect=tuple(round(v*trainer.K) for v in (x+.9,y+7,x+width-.9,y+22.5))
                result[f"{p+1}-{j+1}-{k+1}"]=(s,trainer.isolate(im.crop(rect)))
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

