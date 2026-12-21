"""Render the source's Open Graph URLs for a publication host."""

import argparse
import re
import struct
from html import escape
from pathlib import Path
from urllib.parse import urlsplit


# Regional endpoints used by the same Yandex Metrika counter.
METRIKA_HOSTS = tuple(
    f"mc.yandex.{suffix}" for suffix in (
        "ru", "az", "by", "co.il", "com", "com.am", "com.ge", "com.tr",
        "ee", "fr", "kg", "kz", "lt", "lv", "md", "tj", "tm", "uz",
    )
)
METRIKA_HTTPS = " ".join(f"https://{host}" for host in METRIKA_HOSTS)
METRIKA_WEBSOCKET = " ".join(f"wss://{host}" for host in METRIKA_HOSTS)


def render(site: Path, target: str, *, indexable: bool = False, question_endpoint: str = "",
           explicit_index: bool = False, pages_headers: Path | None = None) -> None:
    parsed = urlsplit(target)
    if parsed.scheme != "https" or not parsed.hostname or parsed.query or parsed.fragment:
        raise ValueError("The publication must have a base HTTPS URL")
    target = target.rstrip("/") + "/"
    pages = (site / "index.html", *sorted(path for path in site.rglob("index.html") if path.parent != site))
    local_download = re.compile(r"""\bhref\s*=\s*["'](?:\.{1,2}/)*/?downloads/""", re.IGNORECASE)
    for index in pages:
        if local_download.search(index.read_text(encoding="utf-8")):
            raise ValueError(f"Replace preview downloads with versioned release URLs: {index}")
    endpoint_origin = ""
    if question_endpoint:
        parsed_endpoint = urlsplit(question_endpoint)
        if (parsed_endpoint.scheme != "https" or parsed_endpoint.username or parsed_endpoint.fragment
                or not re.fullmatch(r"[a-zA-Z0-9.-]+(?::[0-9]+)?", parsed_endpoint.netloc)):
            raise ValueError("The question endpoint must be an HTTPS URL")
        endpoint_origin = f"https://{parsed_endpoint.netloc}"
    policy = "; ".join((
        "default-src 'none'",
        "script-src 'self' https://mc.yandex.ru https://yastatic.net",
        "style-src 'self'",
        f"img-src 'self' data: {METRIKA_HTTPS}",
        "font-src 'self'",
        f"frame-src {METRIKA_HTTPS}",
        f"connect-src 'self' {METRIKA_HTTPS} {METRIKA_WEBSOCKET}" + (
            f" {endpoint_origin}" if endpoint_origin else ""),
        "base-uri 'none'",
        "form-action 'none'",
    ))
    for index in pages:
        render_page(site, index, target, indexable=indexable, explicit_index=explicit_index)
        if pages_headers is None:
            # Object Storage and GitVerse serve the HTML directly.
            html = index.read_text(encoding="utf-8")
            meta = (f'\n  <meta http-equiv="Content-Security-Policy" content="{escape(policy)}">'
                    '\n  <meta name="referrer" content="strict-origin-when-cross-origin">')
            charset = '  <meta charset="utf-8">'
            if html.count(charset) != 1:
                raise ValueError(f"Expected one UTF-8 declaration before the page assets: {index}")
            index.write_text(html.replace(charset, charset + meta, 1), encoding="utf-8")
    if pages_headers is not None:
        security_headers = pages_headers.read_text(encoding="utf-8").replace(
            "@CONTENT_SECURITY_POLICY@", policy + "; frame-ancestors 'none'")
        if any(len(line) > 2000 for line in security_headers.splitlines()):
            raise ValueError("A Cloudflare Pages header rule exceeds 2000 characters")
        (site / "_headers").write_text(security_headers, encoding="utf-8")
    if question_endpoint:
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
        html = re.sub(r'''(\bhref=["'](?:\./|\.\./)+(?:elektro|zayavki|bpo|tb|praktika(?:/(?:poverki|selektor|bpo|tb))?)/)(?=[?#"'])''',
                      r"\g<1>index.html", html)
    index.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("site", type=Path)
    parser.add_argument("target")
    parser.add_argument("--indexable", action="store_true")
    parser.add_argument("--explicit-index", action="store_true")
    parser.add_argument("--question-endpoint", default="")
    parser.add_argument("--pages-headers", type=Path)
    arguments = parser.parse_args()
    render(arguments.site, arguments.target, indexable=arguments.indexable,
           question_endpoint=arguments.question_endpoint, explicit_index=arguments.explicit_index,
           pages_headers=arguments.pages_headers)
