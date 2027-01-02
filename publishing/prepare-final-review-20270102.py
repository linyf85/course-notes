"""Validate the approved final review source documents and static page readers."""
import hashlib, io, json, pathlib, sys, zipfile
root = pathlib.Path(__file__).resolve().parent
target = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
def hash_bytes(b):
    return hashlib.sha256(b).hexdigest()
def assemble(parts, base, expected_size, expected_hash):
    chunks = []
    for i, part in enumerate(parts, 1):
        assert part["name"] == f"{base}.part{i}"
        b = (root / "courseware-assets" / part["name"]).read_bytes()
        assert 0 < len(b) == part["bytes"] <= 3_600_000
        assert hash_bytes(b) == part["sha256"]
        chunks.append(b)
    data = b"".join(chunks)
    assert 0 < len(data) == expected_size <= 30_000_000
    assert hash_bytes(data) == expected_hash
    return data
for slug, n, w, h in [("atomic-final-review",84,1440,810),("optics-sample-explanations",9,1191,1684)]:
    m = json.loads((root / f"{slug}-manifest.json").read_text())
    assert m["decks"] == {slug: {"pages":n,"width":w,"height":h}}
    expected = {f"slide-assets/{slug}/{i:03d}.webp" for i in range(1,n+1)}
    assert set(m["files"]) == expected
    pdf = assemble(m["pdfParts"],slug+".pdf",m["pdfBytes"],m["pdfSha256"])
    archive = assemble(m["archiveParts"],slug+".zip",m["archiveBytes"],m["archiveSha256"])
    assert pdf.startswith(b"%PDF-")
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        assert len(z.infolist()) == n and set(z.namelist()) == expected
        for name in sorted(expected):
            data = z.read(name)
            assert 20 < len(data) == m["files"][name]["bytes"] < 2_500_000
            assert hash_bytes(data) == m["files"][name]["sha256"]
            assert data[:4] == b"RIFF" and data[8:12] == b"WEBP"
            f = target / name
            assert not f.exists()
            f.parent.mkdir(parents=True,exist_ok=True)
            f.write_bytes(data)
    f = target / "slide-pdfs" / f"{slug}.pdf"
    assert not f.exists()
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_bytes(pdf)
    print(f"Verified {slug}, {n} static pages and PDF")
