"""Upload the prepared public showcase to its dedicated Yandex bucket."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import mimetypes
import os
from pathlib import Path
import subprocess


BUCKET = "oil-service.cv"
CONTENT_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".xml": "application/xml; charset=utf-8",
}


def upload(root, path):
    key = path.relative_to(root).as_posix()
    mime = CONTENT_TYPES.get(path.suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream"
    token = os.environ["YC_IAM_TOKEN"]
    command = ["yc", "storage", "s3api", "put-object",
               "--bucket", BUCKET, "--key", key, "--body", str(path), "--content-type", mime]
    try:
        response = subprocess.run(command, capture_output=True, text=True, timeout=60)
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"Yandex upload timed out for {key}") from None
    if response.returncode:
        raise RuntimeError(f"Yandex upload failed for {key}: {response.stderr.strip().replace(token, '[redacted]')}")
    return key


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    root = parser.parse_args().root.resolve()
    if not os.environ.get("YC_IAM_TOKEN"):
        parser.error("The federated IAM token is missing")
    home = root / "index.html"
    files = sorted(path for path in root.rglob("*") if path.is_file())
    if home not in files or not (root / "layout.css").is_file():
        parser.error("The prepared public showcase is missing")
    if any(path.is_symlink() or any(part.startswith(".") for part in path.relative_to(root).parts)
           for path in files):
        parser.error("The publication directory contains hidden files or symbolic links")
    assets = [path for path in files if path.suffix != ".html"]
    pages = [path for path in files if path.suffix == ".html" and path != home]
    with ThreadPoolExecutor(max_workers=6) as pool:
        for batch in (assets, pages):
            for key in pool.map(lambda path: upload(root, path), batch):
                print(key)
    print(upload(root, home))
    print(f"Uploaded {len(files)} public files to {BUCKET}")


if __name__ == "__main__":
    main()
