"""Verify native-PowerPoint PDF overlay, then replace only its optical courseware assets."""
import hashlib, json, pathlib, sys, tempfile, zipfile
from urllib.request import Request, urlopen

root = pathlib.Path(__file__).resolve().parent
m = json.loads((root / "optics-pdf-manifest.json").read_text())
target = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "_site")
allowed = {
"optics-diffraction":34, "optics-diffraction-2026-12":62, "optics-fresnel":18,
"optics-geometry-1":52, "optics-geometry-3":58, "optics-interface":55,
"optics-interference":101, "optics-polarization-1":32, "optics-polarization-2":34, "optics-superposition":43}
assert {slug:d["pages"] for slug,d in m["decks"].items()} == allowed
expected = {f"slide-pdfs/{slug}.pdf" for slug in allowed}
expected |= {f"slide-assets/{slug}/{p:03d}.webp" for slug,n in allowed.items() for p in range(1,n+1)}
assert expected == set(m["files"])
assert m["url"] == "https://github.com/linyf85/course-notes/releases/download/optics-pdf-2026-12-27/optics-pdf-20261227.zip"
assert 0<m["bytes"]<250_000_000
with tempfile.TemporaryDirectory() as temp:
    p = pathlib.Path(temp)/"optics.zip"
    if len(sys.argv)>2:
        import shutil
        shutil.copyfile(sys.argv[2],p)
    else:
        with urlopen(Request(m["url"],headers={"User-Agent":"Course library static builder"}),timeout=120) as src,p.open("wb") as f:
            got=0
            while b:=src.read(1048576):
                got+=len(b)
                assert got<=m["bytes"]
                f.write(b)
    assert p.stat().st_size == m["bytes"]
    assert hashlib.file_digest(p.open("rb"),"sha256").hexdigest() == m["sha256"]
    with zipfile.ZipFile(p) as z:
        assert len(z.infolist())==len(expected) and set(z.namelist())==expected
        for name in sorted(expected):
            data=z.read(name)
            record=m["files"][name]
            assert len(data)==record["bytes"] and hashlib.sha256(data).hexdigest()==record["sha256"]
            if name.endswith(".webp"):
                assert data[:4]==b"RIFF" and data[8:12]==b"WEBP"
                assert (target/name).is_file(),f"Missing original asset: {name}"
            else:
                assert data.startswith(b"%PDF-")
        for name in sorted(expected):
            f=target/name
            f.parent.mkdir(parents=True,exist_ok=True)
            f.write_bytes(z.read(name))
print(f"Verified and installed {len(allowed)} native PDF sources and {sum(allowed.values())} corresponding pages.")
