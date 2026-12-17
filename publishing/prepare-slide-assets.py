import hashlib, json, pathlib, re, sys, tempfile, zipfile
from urllib.request import Request, urlopen

root=pathlib.Path(__file__).resolve().parent
m=json.loads((root/"slide-viewer-data.json").read_text())
assert set(m["decks"])=={"optics-"+a for a in ("interface","superposition","interference","geometry-1","geometry-3","diffraction","fresnel")}
expected=set()
for key,page in m["decks"].items():
    assert 1<=page["pages"]<=150 and 600<=page["width"]<=2000 and 600<=page["height"]<=2000
    expected.update(f"slide-assets/{key}/{i:03d}.webp" for i in range(1,page["pages"]+1))
assert len(expected)==361
target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "_site")
asset="https://github.com/linyf85/course-notes/releases/download/optics-reader-v1/course-slides-optics-v1.zip"
assert re.fullmatch("[0-9a-f]{64}",m["sha256"]) and 0<m["archiveBytes"]<=65_000_000
with tempfile.TemporaryDirectory() as scratch:
    p=pathlib.Path(scratch)/"slides.zip"
    if len(sys.argv)>2:
        import shutil
        shutil.copyfile(sys.argv[2],p)
    else:
        with urlopen(Request(asset,headers={"User-Agent":"Course notes static build"}),timeout=90) as src,p.open("wb") as f:
            got=0
            while data:=src.read(1048576):
                got+=len(data)
                if got>m["archiveBytes"]:raise ValueError("Unexpected archive size")
                f.write(data)
    assert p.stat().st_size==m["archiveBytes"] and hashlib.sha256(p.read_bytes()).hexdigest()==m["sha256"]
    with zipfile.ZipFile(p) as z:
        entries=z.infolist()
        assert len(entries)==len(expected) and {x.filename for x in entries}==expected
        assert all(20<x.file_size<2_500_000 for x in entries)
        for x in entries:
            data=z.read(x)
            assert data.startswith(b"RIFF") and data[8:12]==b"WEBP"
            f=target/x.filename
            f.parent.mkdir(parents=True,exist_ok=True)
            f.write_bytes(data)
print(f"Verified and installed {len(expected)} static slide images")
