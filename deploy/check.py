"""Checks a hosted Necronomicon from outside: website, API, MCP, HTTPS, compression and rate limits.

Usage: python deploy/check.py https://your.domain [--insecure]

--insecure accepts a self-signed certificate, for tests. The rate limit check uses up this
computer's allowance for bulk downloads, so wait a minute before running it again.
"""
import gzip
import http.client
import json
import ssl
import sys
from urllib.parse import urlsplit

BASE = sys.argv[1].rstrip("/")
HOST = urlsplit(BASE).netloc
TLS = ssl._create_unverified_context() if "--insecure" in sys.argv else ssl.create_default_context()
passed, failed = 0, 0


def check(name, ok, seen=""):
    global passed, failed
    passed, failed = passed + bool(ok), failed + (not ok)
    print("ok  " if ok else "FAIL", name, "" if ok else f"-> {str(seen)[:300]}")


def ask(path, method="GET", body=None, headers={}, secure=True):
    kind = http.client.HTTPSConnection(HOST, timeout=30, context=TLS) if secure else http.client.HTTPConnection(HOST, timeout=30)
    kind.request(method, path, body, {"User-Agent": "necronomicon-check", **headers})
    answer = kind.getresponse()
    data = answer.read()
    if answer.getheader("Content-Encoding") == "gzip":
        data = gzip.decompress(data)
    return answer.status, {k.lower(): v for k, v in answer.getheaders()}, data


def mcp(method, params, headers={}):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params})
    return ask("/mcp", "POST", body, {"Content-Type": "application/json", "Accept": "application/json, text/event-stream", **headers})


status, headers, _ = ask("/api/", secure=False)
check("http sends people to https", status == 301 and headers.get("location") == f"{BASE}/api/", (status, headers.get("location")))

for path in ["/", "/api/", "/style.css", "/reference.js", "/SKILL.md", "/api/v1/libraries.json", "/api/v1/categories/charms.json", "/api/v1/adoption.json", "/api/v1/words/json.json"]:
    status, headers, data = ask(path, headers={"Accept-Encoding": "gzip"})
    small = len(data) < 1000  # nginx sends these as they are.
    check(f"{path} answers, compressed", status == 200 and len(data) > 100 and (small or headers.get("content-encoding") == "gzip"), (status, headers))

spec = json.loads(ask("/openapi.json")[2])
check("the spec names this address", spec["servers"][0]["url"] == BASE, spec["servers"])
check("the API page names this address", f"{BASE}/mcp".encode() in ask("/api/")[2])
if "--insecure" not in sys.argv:  # The guide always names HOSTED_URL, which a test server is not.
    check("the guide names this address", f"{BASE}/mcp".encode() in ask("/SKILL.md")[2])

status, headers, data = ask("/api/v1/search?q=json&category=charms")
found = json.loads(data)["projects"]
check("search finds libraries", status == 200 and found and all(p["category"] == "charms" for p in found), (status, data[:200]))
check("web pages may read the API", headers.get("access-control-allow-origin") == "*", headers)
ids = ",".join(p["id"] for p in found[:2])
status, _, data = ask(f"/api/v1/compare?ids={ids}")
check("compare gives both projects", status == 200 and json.loads(data)["count"] == 2, (status, data[:200]))
status, headers, data = ask("/api/v1/search?qq=json")
check("a wrong call says how to fix it", status == 400 and "qq" in json.loads(data)["detail"] and headers["content-type"] == "application/problem+json", (status, data))
check("a missing project is a 404", ask("/api/v1/projects/no/such.json")[0] == 404)

status, _, data = mcp("initialize", {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "check", "version": "1"}})
check("MCP opens", status == 200 and "result" in json.loads(data), (status, data[:200]))
status, _, data = mcp("tools/list", {})
check("MCP lists its tools", status == 200 and len(json.loads(data)["result"]["tools"]) == 8, (status, data[:200]))
status, _, data = mcp("tools/call", {"name": "search_projects", "arguments": {"query": "json"}})
check("MCP finds a library", status == 200 and json.loads(data)["result"]["isError"] is False, (status, data[:200]))
check("other websites may not use MCP", mcp("tools/list", {}, {"Origin": "https://evil.example"})[0] == 403)
check("a large request is refused", ask("/mcp", "POST", "x" * 70_000, {"Content-Type": "application/json"})[0] == 413)

answers = [ask("/api/v1/projects.json", "HEAD") for _ in range(10)]
limited = [headers for status, headers, _ in answers if status == 429]
check("bulk downloads are limited", answers[0][0] == 200 and limited, [a[0] for a in answers])
check("the limit says how long to wait", limited and limited[0].get("retry-after") == "10", limited[:1])
check("other addresses still answer", ask("/api/v1/libraries.json")[0] == 200)

print(passed, "passed,", failed, "failed")
sys.exit(1 if failed else 0)
