"""Build a reproducible unpacked-extension ZIP and its static download page."""
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent
source = root / "extension"
site = root / "site"
release_dir = site / "releases"
release_dir.mkdir(parents=True, exist_ok=True)
version = json.loads((source / "manifest.json").read_text(encoding="utf-8"))["version"]
archive = release_dir / f"claude-kyc-{version}.zip"
with ZipFile(archive, "w") as package:
    for file in sorted(source.iterdir()):
        entry = ZipInfo(file.name, date_time=(2026, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        package.writestr(entry, file.read_bytes(), compress_type=ZIP_DEFLATED)

payload = archive.read_bytes()
page = (root / "download.template.html").read_text(encoding="utf-8")
for key, value in {"FILENAME": archive.name, "VERSION": version,
                   "SIZE": f"{len(payload)/1024:.1f}", "SHA256": sha256(payload).hexdigest()}.items():
    page = page.replace("{{" + key + "}}", value)
(site / "index.html").write_text(page, encoding="utf-8")
(site / "icon.png").write_bytes((source / "icon128.png").read_bytes())
print(archive)
