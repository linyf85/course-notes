"""Extract only user-approved static lecture pages and approved in-note aliases."""
import hashlib,json,pathlib,re,shutil,sys,tempfile,zipfile
from urllib.request import Request,urlopen
root=pathlib.Path(__file__).resolve().parent
target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "_site")
m=json.loads((root/"atomic-slides.json").read_text())
decks=m["decks"]; archives=m["archives"]
allowed={"atomic-xray-1":42,"atomic-xray-3":65,"atomic-nucleus-1":99,"optics-polarization-1":32,"optics-polarization-2":34,"optics-diffraction-2026-12":62,"methods-orthogonal":63,"methods-series-2":101,"atomic-basics":145,"atomic-energy-radiation":228,"atomic-quantum-basics":143,"methods-green":74,"methods-review-problems":7,"methods-review-answers":16,"optics-homework-combined":31,"optics-homework-5":5,"optics-sample-paper":4,"optics-past-paper-a":6,"ai-homework-combined":37,"ai-final-project-guide":2,"lab-heat-capacity-template":7,"marx-reading-report":26}
assert decks and all(k in allowed and d["pages"]==allowed[k] for k,d in decks.items())
seen=set()
for a in archives:
    ks=set(a["decks"]); assert ks and not ks&seen and ks<=set(decks);seen |= ks
    assert re.fullmatch(r"[a-z0-9-]+\.zip",a["name"]) and re.fullmatch(r"[0-9a-f]{64}",a["sha256"])
    assert a["url"].startswith("https://github.com/linyf85/course-notes/releases/download/") and a["url"].endswith("/"+a["name"])
    expect={}
    for k in ks:
        d=decks[k]
        assert set(d["files"])=={f"{i:03d}.webp" for i in range(1,d["pages"]+1)}
        expect.update({f"slide-assets/{k}/{name}":info for name,info in d["files"].items()})
    with tempfile.TemporaryDirectory() as td:
        p=pathlib.Path(td)/a["name"]
        if len(sys.argv)>2:shutil.copyfile(pathlib.Path(sys.argv[2])/a["name"],p)
        else:
            with urlopen(Request(a["url"],headers={"User-Agent":"Course library static builder"}),timeout=120) as src,p.open("wb") as f:
                n=0
                while b:=src.read(1048576):
                    n+=len(b);assert n<=a["bytes"];f.write(b)
        assert p.stat().st_size==a["bytes"] and hashlib.file_digest(p.open("rb"),"sha256").hexdigest()==a["sha256"]
        with zipfile.ZipFile(p) as z:
            assert len(z.infolist())==len(expect) and set(z.namelist())==set(expect)
            for name,info in expect.items():
                assert 20<z.getinfo(name).file_size==info["bytes"]<2500000
                b=z.read(name); assert hashlib.sha256(b).hexdigest()==info["sha256"] and b[:4]==b"RIFF" and b[8:12]==b"WEBP"
                f=target/name;assert not f.exists();f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
assert seen==set(decks)
alias_dir=root.parent/"updates/assets";alias_dir.mkdir(parents=True,exist_ok=True)
for name,source in m.get("aliases",{}).items():
    assert re.fullmatch(r"(?:atomic-xray|atomic-nucleus|optics-polarization)-[a-z0-9-]+\.webp",name)
    assert re.fullmatch(r"slide-assets/[a-z0-9-]+/[0-9]{3}\.webp",source)
    k=source.split("/")[1];assert k in decks
    f=target/source;assert f.exists()
    dest=alias_dir/name; assert not dest.exists() or dest.read_bytes()==f.read_bytes()
    shutil.copyfile(f,dest)
print("Verified",sum(d["pages"] for d in decks.values()),"approved pages; prepared",len(m.get("aliases",{})),"note illustrations.")
