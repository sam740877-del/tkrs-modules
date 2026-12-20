"""Render the source's Open Graph URLs for a publication host."""

import argparse
import re
import struct
from html import escape
from pathlib import Path
from urllib.parse import urlsplit


def render(site: Path, target: str, *, indexable: bool = False, question_endpoint: str = "",
           explicit_index: bool = False) -> None:
    parsed = urlsplit(target)
    if parsed.scheme != "https" or not parsed.hostname or parsed.query or parsed.fragment:
        raise ValueError("The publication must have a base HTTPS URL")
    target = target.rstrip("/") + "/"
    pages = (site / "index.html", *sorted(site.glob("*/index.html")))
    local_download = re.compile(r"""\bhref\s*=\s*["'](?:\.{1,2}/)*/?downloads/""", re.IGNORECASE)
    for index in pages:
        if local_download.search(index.read_text(encoding="utf-8")):
            raise ValueError(f"Replace preview downloads with versioned release URLs: {index}")
    for index in pages:
        render_page(site, index, target, indexable=indexable, explicit_index=explicit_index)
    if question_endpoint:
        parsed_endpoint = urlsplit(question_endpoint)
        if parsed_endpoint.scheme != "https" or not parsed_endpoint.hostname or parsed_endpoint.username or parsed_endpoint.fragment:
            raise ValueError("The question endpoint must be an HTTPS URL")
        homepage = site / "index.html"
        html = homepage.read_text(encoding="utf-8")
        marker = 'data-question-endpoint=""'
        if html.count(marker) != 1:
            raise ValueError("Expected one question form on the homepage")
        homepage.write_text(html.replace(marker, f'data-question-endpoint="{escape(question_endpoint)}"'), encoding="utf-8")


def render_page(site: Path, index: Path, target: str, *, indexable: bool,
                explicit_index: bool) -> None:
    page = "" if index.parent == site else index.parent.relative_to(site).as_posix() + "/"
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
    if not source_url.endswith("/" + page):
        raise ValueError(f"The Open Graph URL must match the page path: {index}")
    source_root = source_url.removesuffix(page)
    if not source_image.startswith(source_root):
        raise ValueError("The source image must be under the source publication URL")

    image = source_image.removeprefix(source_root)
    image_path = (site / image).resolve()
    if not image_path.is_relative_to(site.resolve()):
        raise ValueError("The share image must be included in the publication")
    png = image_path.read_bytes()
    if tags["image:type"] != ["image/png"] or png[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR":
        raise ValueError("The share image must be a PNG")
    width, height = struct.unpack(">II", png[16:24])
    if (str(width), str(height)) != (tags["image:width"][0], tags["image:height"][0]):
        raise ValueError("The image dimensions must match the Open Graph metadata")

    published_path = page + "index.html" if explicit_index and page else page
    html = html.replace(f'property="og:url" content="{source_url}"',
                        f'property="og:url" content="{target}{published_path}"')
    html = html.replace(f'property="og:image" content="{source_image}"', f'property="og:image" content="{target}{image}"')
    if indexable:
        html = html.replace(robots, f'<link rel="canonical" href="{target}{page}">')
    if explicit_index:
        # GitVerse resolves the root index but requires filenames in subdirectories.
        html = re.sub(r'''(\bhref=["'](?:\./|\.\./)(?:elektro|zayavki|bpo|tb)/)(?=[?#"'])''',
                      r"\g<1>index.html", html)
    index.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("site", type=Path)
    parser.add_argument("target")
    parser.add_argument("--indexable", action="store_true")
    parser.add_argument("--explicit-index", action="store_true")
    parser.add_argument("--question-endpoint", default="")
    arguments = parser.parse_args()
    render(arguments.site, arguments.target, indexable=arguments.indexable,
           question_endpoint=arguments.question_endpoint, explicit_index=arguments.explicit_index)
