"""Checks a built necronomicon: MCP and the local server must answer from the published index.

Usage: python smoke.py PATH_TO_BINARY SITE_DIR
"""
import json
import subprocess
import sys
import time
import urllib.request

binary, site = sys.argv[1:3]
PORT = 18787


def call(number, tool, arguments):
    return json.dumps({"jsonrpc": "2.0", "id": number, "method": "tools/call", "params": {"name": tool, "arguments": arguments}})


asked = [("search_projects", {"query": "json"}), ("get_project", {"repo": "orhun/batatui"}), ("get_skill", {})]
lines = "".join(call(i, *a) + "\n" for i, a in enumerate(asked))
done = subprocess.run([binary, "mcp", "--remote"], input=lines.encode(), capture_output=True, timeout=120)
answers = [json.loads(line)["result"] for line in done.stdout.decode().splitlines()]
assert len(answers) == len(asked), done.stderr.decode()
for (tool, _), answer in zip(asked, answers):
    assert not answer["isError"], (tool, answer["content"][0]["text"])
assert answers[0]["structuredContent"]["count"] > 0
print("mcp --remote answers", len(answers), "tool calls")

server = subprocess.Popen([binary, "serve", "--remote", "--port", str(PORT), "--site", site])
try:
    for path in ["api/v1/search?q=json", "api/v1/words/json.json", "api/", "style.css", ""]:
        for attempt in range(60):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/{path}", timeout=10) as answer:
                    assert len(answer.read()) > 100, path
                break
            except OSError:
                if attempt == 59 or server.poll() is not None:
                    raise
                time.sleep(0.5)
    print("serve --remote answers every page")
finally:
    server.kill()
