import hashlib,json,pathlib,re,sys,tempfile,zipfile
from urllib.request import Request,urlopen
root=pathlib.Path(__file__).resolve().parent
m=json.loads((root/"expanded-slide-data.json").read_text())
asset="https://github.com/linyf85/course-notes/releases/download/courseware-library-v2/course-slides-expanded-v1.zip"
allowed={"optics-geometry-2","methods-classification","methods-separation","methods-forced","methods-fourier","methods-series","atomic-alkali","atomic-multi","atomic-magnetic-1","atomic-magnetic-2","complex-combined","ai-combined"}
assert set(m["decks"])==allowed
assert re.fullmatch("[0-9a-f]{64}",m["sha256"]) and 0<m["archiveBytes"]<=220_000_000
target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "_site")
expected=set()
for slug,info in m["decks"].items():
    assert 1<=info["pages"]<=999
    expected.update(f"slide-assets/{slug}/{i:03d}.webp" for i in range(1,info["pages"]+1))
with tempfile.TemporaryDirectory() as temp:
    p=pathlib.Path(temp)/"courseware.zip"
    if len(sys.argv)>2:
        import shutil
        shutil.copyfile(sys.argv[2],p)
    else:
        with urlopen(Request(asset,headers={"User-Agent":"Course library static builder"}),timeout=120) as src,p.open("wb") as f:
            got=0
            while b:=src.read(1048576):
                got+=len(b)
                if got>m["archiveBytes"]:raise ValueError("Unexpected archive size")
                f.write(b)
    assert p.stat().st_size==m["archiveBytes"] and hashlib.file_digest(p.open("rb"),"sha256").hexdigest()==m["sha256"]
    with zipfile.ZipFile(p) as z:
        all_=z.infolist()
        assert len(all_)==len(expected) and {a.filename for a in all_}==expected
        assert all(20<a.file_size<2_500_000 for a in all_)
        for a in all_:
            data=z.read(a)
            assert data.startswith(b"RIFF") and data[8:12]==b"WEBP"
            f=target/a.filename
            assert not f.exists(),f"Do not overwrite a published asset: {f}"
            f.parent.mkdir(parents=True,exist_ok=True)
            f.write_bytes(data)
print(f"Verified {len(expected)} approved static images across {len(allowed)} original files")

# Current optics slides are rebuilt from the native PowerPoint PDF export.
if (root/"optics-pdf-manifest.json").exists():
    import subprocess
    subprocess.run([sys.executable,str(root/"prepare-optics-pdf.py"),str(target)],check=True)

# Additional reviewed diffraction deck, stored with its verified PDF and image archive.
if (root/"diffraction-2-manifest.json").exists():
    import subprocess
    subprocess.run([sys.executable,str(root/"prepare-diffraction-2.py"),str(target)],check=True)

# Reviewed final-exam documents, with pinned full PDF and image hashes.
if (root/"atomic-final-review-manifest.json").exists():
    import subprocess
    subprocess.run([sys.executable,str(root/"prepare-final-review-20270102.py"),str(target)],check=True)
