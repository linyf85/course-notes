"""Verify a single reviewed PDF courseware addition and extract its static pages."""
import hashlib,json,pathlib,sys,zipfile,io
root=pathlib.Path(__file__).resolve().parent
target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "_site")
slug="optics-diffraction-2"
m=json.loads((root/"diffraction-2-manifest.json").read_text())
assert m["decks"]=={slug:{"pages":95,"width":1440,"height":1080}}
expected={f"slide-assets/{slug}/{i:03d}.webp" for i in range(1,96)}
assert set(m["files"])==expected
b=b"".join((root/"courseware-assets"/f"{slug}.zip.part{i}").read_bytes() for i in (1,2))
assert 0<len(b)==m["bytes"]<20_000_000 and hashlib.sha256(b).hexdigest()==m["sha256"]
pdf=(root/"courseware-assets"/f"{slug}.pdf").read_bytes()
assert pdf.startswith(b"%PDF-") and len(pdf)==m["pdfBytes"] and hashlib.sha256(pdf).hexdigest()==m["pdfSha256"]
with zipfile.ZipFile(io.BytesIO(b)) as z:
    assert len(z.infolist())==len(expected) and set(z.namelist())==expected
    for name in sorted(expected):
        data=z.read(name);info=m["files"][name]
        assert 20<len(data)==info["bytes"]<2_500_000 and hashlib.sha256(data).hexdigest()==info["sha256"]
        assert data[:4]==b"RIFF" and data[8:12]==b"WEBP"
        f=target/name
        assert not f.exists(),f"Do not overwrite {f}"
        f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(data)
f=target/"slide-pdfs"/f"{slug}.pdf"
assert not f.exists()
f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(pdf)
print("Verified new diffraction PDF and all 95 static courseware pages")
