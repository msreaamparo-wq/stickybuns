"""End-to-end tests: a real browser against the built website and the local Supabase stand-in
(tests/e2e/mock-supabase.mjs). Nothing here talks to the real café database.

Build first with the mock as the Supabase URL (the mock must be running during the build):
    node tests/e2e/mock-supabase.mjs &
    NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock npm run build
    python -m pytest tests/e2e
The fixtures start the mock and `next start` when they aren't already running.
"""
import base64
import json
import os
import subprocess
import time
import urllib.request
from pathlib import Path

import pytest
from playwright.sync_api import Browser, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("E2E_BASE_URL", "http://localhost:3200")
MOCK = os.environ.get("E2E_MOCK_URL", "http://127.0.0.1:54321")
USERS = {
    "owner": "00000000-0000-4000-8000-000000009001",
    "staff": "00000000-0000-4000-8000-000000009002",
    "customer": "00000000-0000-4000-8000-000000009003",
}


def _up(url: str) -> bool:
    try:
        urllib.request.urlopen(url, timeout=2)
        return True
    except Exception:
        return False


def _wait(url: str, seconds: int = 90) -> None:
    end = time.time() + seconds
    while time.time() < end:
        if _up(url):
            return
        time.sleep(0.5)
    raise RuntimeError(f"{url} did not start")


@pytest.fixture(scope="session", autouse=True)
def servers():
    procs = []
    env = {
        **os.environ,
        "NEXT_PUBLIC_SUPABASE_URL": "http://127.0.0.1:54321",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "mock",
        "NEXT_TELEMETRY_DISABLED": "1",
    }
    if not _up(f"{MOCK}/__mock/state"):
        procs.append(subprocess.Popen(["node", "tests/e2e/mock-supabase.mjs"], cwd=ROOT, env=env))
        _wait(f"{MOCK}/__mock/state")
    if not _up(BASE):
        port = BASE.rsplit(":", 1)[-1]
        procs.append(subprocess.Popen(["npx", "next", "start", "-p", port], cwd=ROOT, env=env))
        _wait(BASE)
    yield
    for p in procs:
        p.terminate()


@pytest.fixture(scope="session")
def browser(servers) -> Browser:
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def mock_state() -> dict:
    return json.load(urllib.request.urlopen(f"{MOCK}/__mock/state"))


def mock_reset() -> None:
    urllib.request.urlopen(urllib.request.Request(f"{MOCK}/__mock/reset", method="POST"))


def _b64(d: dict) -> str:
    return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")


def session_cookie(role: str) -> dict:
    """A signed-in session for the mock (the mock trusts the user id inside the token)."""
    uid = USERS[role]
    exp = int(time.time()) + 3600
    jwt = _b64({"alg": "HS256", "typ": "JWT"}) + "." + _b64(
        {"sub": uid, "role": "authenticated", "aud": "authenticated", "email": f"{role}@example.test", "exp": exp}
    ) + ".sig"
    session = {
        "access_token": jwt,
        "token_type": "bearer",
        "expires_in": 3600,
        "expires_at": exp,
        "refresh_token": "test",
        "user": {"id": uid, "aud": "authenticated", "role": "authenticated", "email": f"{role}@example.test"},
    }
    value = "base64-" + base64.b64encode(json.dumps(session).encode()).decode().replace("+", "-").replace("/", "_").rstrip("=")
    return {"name": "sb-127-auth-token", "value": value, "domain": "localhost", "path": "/"}


@pytest.fixture
def new_page(browser):
    """new_page(role=None, width=1280) -> a page in a fresh context, signed in as `role` if given."""
    contexts = []

    def make(role: str | None = None, width: int = 1280):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, base_url=BASE)
        if role:
            ctx.add_cookies([session_cookie(role)])
        contexts.append(ctx)
        page = ctx.new_page()
        page.set_default_timeout(15000)
        return page

    yield make
    for c in contexts:
        c.close()
