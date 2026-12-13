"""Verify anonymous access boundaries against local Pages emulation only."""
import os
import signal
import subprocess
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from pathlib import Path
from socket import socket

root = Path(__file__).resolve().parents[1]
with socket() as probe:
    probe.bind(("127.0.0.1", 0))
    port = probe.getsockname()[1]
base = f"http://127.0.0.1:{port}"

def check(path, status, method="GET"):
    req = Request(base + path, method=method, headers={"Origin": base})
    try:
        response = urlopen(req, timeout=5)
    except HTTPError as error:
        response = error
    with response:
        print(method, path, response.status)
        if response.status != status or response.url != req.full_url:
            raise RuntimeError(path)
        if path.startswith("/api/") and response.headers.get_content_type() != "application/json":
            raise RuntimeError("Expected JSON denial")

proc = subprocess.Popen([root / "node_modules/.bin/wrangler", "pages", "dev",
                         "tmp/noteshub-deploy", "--ip", "127.0.0.1", "--port", str(port)],
                        cwd=root, start_new_session=True,
                        env={**os.environ, "XDG_CONFIG_HOME": str(root / "tmp/config"), "WRANGLER_SEND_METRICS": "false",
                             "WRANGLER_LOG_PATH": str(root / "tmp/wrangler.log")})
try:
    for attempt in range(60):
        if proc.poll() is not None:
            raise RuntimeError("Pages stopped")
        try:
            check("/", 200)
            break
        except URLError:
            time.sleep(.5)
    else:
        raise TimeoutError("Pages did not start")
    for route in ("dashboard/state", "admin/overview", "content/engineering-mechanics-question-bank"):
        check("/api/" + route, 401)
    check("/api/razorpay/config", 503)
    check("/api/razorpay/order", 503, "POST")
finally:
    if proc.poll() is None:
        os.killpg(proc.pid, signal.SIGTERM)
        proc.wait(timeout=10)
