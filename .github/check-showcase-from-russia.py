"""Check HTML and CSS through Russian Globalping probes."""

from concurrent.futures import ThreadPoolExecutor
import json
from time import monotonic, sleep
from urllib.request import Request, urlopen


API = "https://api.globalping.io/v1/measurements"
HOSTS = ("oil-service.cv", "tkrs-uchet.gitverse.site")
PAGES = (("/", "text/html"), ("/layout.css", "text/css"))


def get_json(url, payload=None):
    headers = {"Content-Type": "application/json"} if payload else {}
    data = json.dumps(payload).encode() if payload else None
    with urlopen(Request(url, data=data, headers=headers), timeout=12) as result:
        return json.load(result)


def check(host, path, mime):
    started = get_json(API, {
        "type": "http",
        "target": host,
        "locations": [{"country": "RU"}],
        "limit": 2,
        "measurementOptions": {"protocol": "HTTPS", "request": {"method": "GET", "path": path}},
    })
    url = f"{API}/{started['id']}"
    deadline = monotonic() + 40
    while monotonic() < deadline:
        measurement = get_json(url)
        if measurement["status"] == "finished":
            break
        sleep(2)
    else:
        raise RuntimeError(f"{host}{path}: measurement timed out")

    results = [probe["result"] for probe in measurement["results"]]
    passed = 0
    for result in results:
        content_type = result.get("headers", {}).get("content-type", "")
        if mime == "text/html" and not content_type:
            body = (result.get("rawBody") or "").lower()
            # GitVerse omits Content-Type on its homepage, but sends the HTML body.
            content_type = mime if "<html" in body and "layout.css" in body else ""
        if (result.get("statusCode") == 200 and result.get("tls", {}).get("authorized") is True
                and content_type.startswith(mime)):
            passed += 1
    print(f"{host}{path}: {passed}/{len(results)} probes passed", flush=True)
    return passed > 0


def main():
    with ThreadPoolExecutor(max_workers=4) as pool:
        checks = [pool.submit(check, host, path, mime) for host in HOSTS for path, mime in PAGES]
        checks.extend(pool.submit(check, HOSTS[1], f"/{module}/index.html", "text/html")
                      for module in ("elektro", "zayavki", "bpo", "tb"))
        results = [result.result() for result in checks]
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
