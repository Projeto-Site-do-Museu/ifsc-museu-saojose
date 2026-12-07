"""Prepare a galeria a partir do ZIP de vídeos do Notion (Pillow e FFmpeg)."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
import unicodedata
from urllib.parse import unquote
import zipfile

from PIL import Image

root = Path(__file__).resolve().parents[1]
args = argparse.ArgumentParser()
args.add_argument("zip", type=Path)
args.add_argument("--ffmpeg", default="ffmpeg")
options = args.parse_args()
videos = root / "public/videos"
dest = videos / "notion"
dest.mkdir(exist_ok=True)
existing = {}
for path in videos.glob("*.mp4"):
    with path.open("rb") as file:
        existing[hashlib.file_digest(file, "sha256").digest()] = path
catalog = []
with zipfile.ZipFile(options.zip) as archive, TemporaryDirectory() as tmp:
    table, = [n for n in archive.namelist() if n.endswith(".csv") and not n.endswith("_all.csv")]
    rows = csv.DictReader(io.StringIO(archive.read(table).decode("utf-8-sig")))
    for row in rows:
        if row["Add"].strip().lower() != "yes":
            continue
        title = row["Nome"].strip()
        slug = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
        slug = re.sub(r"[^a-z0-9]+", "-", slug.lower()).strip("-")
        name = unquote(row["Arquivos e mídia"])
        data = archive.read(name)
        digest = hashlib.sha256(data).digest()
        path = existing.get(digest)
        if path is None:
            path = dest / (digest.hex() + ".mp4")
            if not path.exists():
                original = Path(tmp) / ("original" + Path(name).suffix)
                original.write_bytes(data)
                output = Path(tmp) / "converted.mp4"
                subprocess.run([options.ffmpeg, "-loglevel", "error", "-y", "-i", str(original),
                                "-map", "0:v:0", "-map", "0:a:0?", "-vf",
                                "scale=w='min(iw,1280)':h='min(ih,720)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                                "-c:v", "libx264", "-threads", "4", "-preset", "veryfast", "-crf", "24",
                                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
                                "-movflags", "+faststart", str(output)], check=True)
                output.replace(path)
        poster = dest / (slug + ".webp")
        with Image.open(io.BytesIO(archive.read(unquote(row["thumbnail"])))) as im:
            im.thumbnail((640, 480))
            im.convert("RGB").save(poster, quality=80)
        catalog.append(dict(titulo=title, tipo=row["tipo"], descricao=row["Descrição"].strip(),
                            duracao=row["Duração"], creditos=row["Créditos"], adicionais=row["Créditos adicionais"],
                            src="/" + path.relative_to(root / "public").as_posix(),
                            poster="/videos/notion/" + poster.name))
        print(title, flush=True)
target = root / "src/lib/videos-notion.json"
target.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
