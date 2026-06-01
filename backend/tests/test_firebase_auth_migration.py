"""Tests for the Firebase Auth migration (iteration 12).

Verifies:
 - Public endpoints (/api/, /api/payments/products) still respond 200.
 - Legacy email/password endpoints (/api/auth/register, /api/auth/login) are REMOVED.
 - All protected endpoints return 401 without/with-invalid Authorization header.
 - `/api/auth/me` with bogus Bearer token returns 401 and detail contains "Invalid token".
"""
import os
import pytest
import requests
from pathlib import Path


def _load_frontend_backend_url() -> str:
    # Tests run server-side; REACT_APP_BACKEND_URL is defined in frontend/.env
    env_path = Path("/app/frontend/.env")
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            if line.startswith("REACT_APP_BACKEND_URL"):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("REACT_APP_BACKEND_URL not set")


BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or _load_frontend_backend_url()).rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Public endpoints ----------
class TestPublic:
    def test_root_ok(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "message" in data
        assert isinstance(data["message"], str)

    def test_products_list_returns_four_packs(self, session):
        r = session.get(f"{API}/payments/products")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 4, f"expected 4 gem packs, got {len(data)}"
        ids = {p["id"] for p in data}
        assert ids == {"gems_starter", "gems_miner", "gems_tycoon", "gems_magnate"}
        # validate each has gems + label
        gems_by_id = {p["id"]: p["gems"] for p in data}
        assert gems_by_id["gems_starter"] == 100
        assert gems_by_id["gems_miner"] == 500
        assert gems_by_id["gems_tycoon"] == 1500
        assert gems_by_id["gems_magnate"] == 5000
        for p in data:
            assert isinstance(p.get("label"), str) and p["label"]


# ---------- Legacy auth REMOVED ----------
class TestLegacyAuthRemoved:
    def test_register_endpoint_gone(self, session):
        r = session.post(f"{API}/auth/register",
                         json={"email": "x@y.com", "password": "pw", "username": "x"})
        # Must NOT be 200/201; must be 404 or 405 (route does not exist).
        assert r.status_code in (404, 405), \
            f"legacy /api/auth/register still alive: {r.status_code} {r.text[:200]}"

    def test_login_endpoint_gone(self, session):
        r = session.post(f"{API}/auth/login",
                         json={"email": "x@y.com", "password": "pw"})
        assert r.status_code in (404, 405), \
            f"legacy /api/auth/login still alive: {r.status_code} {r.text[:200]}"


# ---------- Protected endpoints — no auth ----------
PROTECTED_GETS = [
    "/auth/me",
    "/ads/reward/status",
    "/daily/status",
    "/game/state",
]
PROTECTED_POSTS = [
    ("/ads/reward/claim", {}),
    ("/daily/claim", {}),
    ("/payments/play/verify", {"product_id": "gems_starter", "purchase_token": "fake"}),
    ("/game/reset", {}),
]


@pytest.mark.parametrize("path", PROTECTED_GETS)
def test_get_without_auth_returns_401(session, path):
    r = session.get(f"{API}{path}")
    assert r.status_code == 401, f"{path} -> {r.status_code} {r.text[:200]}"
    body = r.json()
    assert "detail" in body
    assert body["detail"] == "Not authenticated"


@pytest.mark.parametrize("path,payload", PROTECTED_POSTS)
def test_post_without_auth_returns_401(session, path, payload):
    r = session.post(f"{API}{path}", json=payload)
    assert r.status_code == 401, f"{path} -> {r.status_code} {r.text[:200]}"
    body = r.json()
    assert "detail" in body
    assert body["detail"] == "Not authenticated"


# ---------- Invalid Bearer token ----------
class TestInvalidToken:
    def _headers(self, token):
        return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    def test_me_with_garbage_token(self, session):
        r = session.get(f"{API}/auth/me",
                        headers=self._headers("this.is.not.a.real.jwt"))
        assert r.status_code == 401, r.text
        detail = r.json().get("detail", "")
        assert "Invalid token" in detail, f"detail was: {detail!r}"

    def test_me_with_malformed_token(self, session):
        # Totally malformed (no dots → not a JWT)
        r = session.get(f"{API}/auth/me",
                        headers=self._headers("garbage"))
        assert r.status_code == 401
        detail = r.json().get("detail", "")
        assert "Invalid token" in detail, f"detail was: {detail!r}"

    def test_me_with_wrong_audience_token(self, session):
        # Hand-built RS256-looking JWT (header.payload.sig — bogus key) so the
        # JWKS lookup fails. Still must produce 401 + "Invalid token".
        fake = (
            "eyJhbGciOiJSUzI1NiIsImtpZCI6ImZha2VraWQiLCJ0eXAiOiJKV1QifQ."
            "eyJzdWIiOiIxMjMiLCJhdWQiOiJtaW5hZGljdGlvbiIsImlzcyI6Imh0dHBzOi8vc2VjdXJldG9rZW4uZ29vZ2xlLmNvbS9taW5hZGljdGlvbiJ9."
            "ZmFrZXNpZw"
        )
        r = session.get(f"{API}/auth/me", headers=self._headers(fake))
        assert r.status_code == 401
        detail = r.json().get("detail", "")
        assert "Invalid token" in detail or "Token expired" in detail, \
            f"detail was: {detail!r}"

    def test_protected_post_with_invalid_token(self, session):
        r = session.post(f"{API}/ads/reward/claim",
                         headers=self._headers("bogus"))
        assert r.status_code == 401
        detail = r.json().get("detail", "")
        assert "Invalid token" in detail, f"detail was: {detail!r}"


# ---------- Query-param token fallback (sendBeacon) ----------
class TestQueryParamTokenFallback:
    def test_invalid_query_token_also_401(self, session):
        # When no Authorization header is present, server.py falls back to ?token=
        r = session.get(f"{API}/auth/me?token=garbage")
        assert r.status_code == 401
        detail = r.json().get("detail", "")
        assert "Invalid token" in detail, f"detail was: {detail!r}"
