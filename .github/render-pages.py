"""Render the source's Open Graph URLs for a publication host."""

import argparse
import re
import struct
from pathlib import Path
from urllib.parse import urlsplit


def render(site: Path, target: str, *, indexable: bool = False) -> None:
    index = site / "index.html"
    html = index.read_text(encoding="utf-8")
    robots = '<meta name="robots" content="noindex">'
    if html.count(robots) != 1:
        raise ValueError("The source must include exactly one noindex tag")
    tags = {
        name: re.findall(rf'<meta property="og:{name}" content="([^"]+)">', html)
        for name in ("title", "description", "url", "image", "image:type", "image:width", "image:height")
    }
    if any(len(values) != 1 for values in tags.values()):
        raise ValueError("Each required Open Graph tag must appear exactly once")

    source_url = tags["url"][0]
    source_image = tags["image"][0]
    if not source_url.endswith("/") or not source_image.startswith(source_url):
        raise ValueError("The source image must be under the source publication URL")

    image = source_image.removeprefix(source_url)
    image_path = (site / image).resolve()
    if not image_path.is_relative_to(site.resolve()):
        raise ValueError("The share image must be included in the publication")
    png = image_path.read_bytes()
    if tags["image:type"] != ["image/png"] or png[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR":
        raise ValueError("The share image must be a PNG")
    width, height = struct.unpack(">II", png[16:24])
    if (str(width), str(height)) != (tags["image:width"][0], tags["image:height"][0]):
        raise ValueError("The image dimensions must match the Open Graph metadata")

    parsed = urlsplit(target)
    if parsed.scheme != "https" or not parsed.hostname or parsed.query or parsed.fragment:
        raise ValueError("The publication must have a base HTTPS URL")
    target = target.rstrip("/") + "/"
    html = html.replace(f'property="og:url" content="{source_url}"', f'property="og:url" content="{target}"')
    html = html.replace(f'property="og:image" content="{source_image}"', f'property="og:image" content="{target}{image}"')
    if indexable:
        html = html.replace(robots, f'<link rel="canonical" href="{target}">')
    index.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("site", type=Path)
    parser.add_argument("target")
    parser.add_argument("--indexable", action="store_true")
    arguments = parser.parse_args()
    render(arguments.site, arguments.target, indexable=arguments.indexable)
