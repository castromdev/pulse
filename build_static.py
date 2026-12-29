from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).parent
OUTPUT = ROOT / "docs"
SOURCE = ROOT / "pulse"


def build():
    assets = OUTPUT / "static"
    assets.mkdir(parents=True, exist_ok=True)
    (OUTPUT / ".nojekyll").touch()
    for path in (SOURCE / "static").iterdir():
        if path.suffix in {".js", ".css", ".woff2", ".svg", ".txt"}:
            copyfile(path, assets / path.name)
    copyfile(ROOT / "browser.js", assets / "source.js")
    copyfile(SOURCE / "index.html", OUTPUT / "index.html")


if __name__ == "__main__":
    build()
