"""Backend tests for mining game: auth + game state + leaderboard."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://mineral-tycoon.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


def _rand_email():
    return f"miner-test-{uuid.uuid4().hex[:8]}@test.com"


@pytest.fixture(scope="module")
def user_ctx():
    email = _rand_email()
    pwd = "miner123"
    uname = "TestMiner"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": pwd, "username": uname}, timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": pwd, "username": uname, "token": data["token"], "user": data["user"]}


@pytest.fixture
def auth_headers(user_ctx):
    return {"Authorization": f"Bearer {user_ctx['token']}"}


# ---------------- Auth ----------------
class TestAuth:
    def test_register_returns_token_and_user(self, user_ctx):
        assert user_ctx["token"]
        assert user_ctx["user"]["email"] == user_ctx["email"]
        assert user_ctx["user"]["username"] == user_ctx["username"]
        assert "id" in user_ctx["user"]

    def test_register_duplicate_email_400(self, user_ctx):
        r = requests.post(f"{API}/auth/register", json={
            "email": user_ctx["email"], "password": "anyother", "username": "Dup"
        }, timeout=20)
        assert r.status_code == 400

    def test_login_success(self, user_ctx):
        r = requests.post(f"{API}/auth/login", json={"email": user_ctx["email"], "password": user_ctx["password"]}, timeout=20)
        assert r.status_code == 200
        d = r.json()
        assert d["token"]
        assert d["user"]["email"] == user_ctx["email"]

    def test_login_wrong_password_401(self, user_ctx):
        r = requests.post(f"{API}/auth/login", json={"email": user_ctx["email"], "password": "wrong-pass"}, timeout=20)
        assert r.status_code == 401

    def test_me_with_token(self, auth_headers, user_ctx):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        d = r.json()
        assert d["email"] == user_ctx["email"]
        assert d["username"] == user_ctx["username"]

    def test_me_without_token_401(self):
        r = requests.get(f"{API}/auth/me", timeout=20)
        assert r.status_code == 401


# ---------------- Game State ----------------
class TestGameState:
    def test_initial_state_defaults(self, auth_headers):
        r = requests.get(f"{API}/game/state", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        s = r.json()
        assert s["level"] == 1
        assert s["xp"] == 0
        assert s["coins"] == 0
        assert isinstance(s["inventory"], dict)
        assert s["inventory"].get("coal") == 0
        assert s["achievements"] == []
        assert "_id" not in s

    def test_put_state_persists(self, auth_headers):
        payload = {
            "level": 3,
            "xp": 75,
            "coins": 120,
            "inventory": {"coal": 12, "copper": 3, "iron": 1, "gold": 0, "ruby": 0, "emerald": 0, "diamond": 0, "voidstone": 0},
            "upgrades": {"pickaxe": 1, "haste": 0, "fortune": 0},
            "stats": {"total_mined": 16, "total_xp_earned": 75, "total_coins_earned": 120, "play_seconds": 60, "sessions": 1},
            "achievements": ["first_mine"],
        }
        r = requests.put(f"{API}/game/state", headers=auth_headers, json=payload, timeout=20)
        assert r.status_code == 200, r.text

        r2 = requests.get(f"{API}/game/state", headers=auth_headers, timeout=20)
        assert r2.status_code == 200
        s = r2.json()
        assert s["level"] == 3
        assert s["xp"] == 75
        assert s["coins"] == 120
        assert s["inventory"]["coal"] == 12
        assert s["upgrades"]["pickaxe"] == 1
        assert "first_mine" in s["achievements"]

    def test_reset_state(self, auth_headers):
        r = requests.post(f"{API}/game/reset", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        s = r.json()
        assert s["level"] == 1
        assert s["xp"] == 0
        assert s["coins"] == 0
        assert s["inventory"]["coal"] == 0
        assert s["achievements"] == []

        # verify persisted
        r2 = requests.get(f"{API}/game/state", headers=auth_headers, timeout=20)
        assert r2.status_code == 200
        s2 = r2.json()
        assert s2["level"] == 1 and s2["xp"] == 0


# ---------------- Leaderboard ----------------
class TestLeaderboard:
    def test_leaderboard_returns_list(self, auth_headers):
        # Save a known state to populate leaderboard
        payload = {
            "level": 5, "xp": 200, "coins": 500,
            "inventory": {"coal": 50, "copper": 20, "iron": 10, "gold": 5, "ruby": 0, "emerald": 0, "diamond": 0, "voidstone": 0},
            "upgrades": {"pickaxe": 2, "haste": 1, "fortune": 0},
            "stats": {"total_mined": 85, "total_xp_earned": 200, "total_coins_earned": 500, "play_seconds": 300, "sessions": 1},
            "achievements": ["first_mine"],
        }
        requests.put(f"{API}/game/state", headers=auth_headers, json=payload, timeout=20)
        r = requests.get(f"{API}/leaderboard", timeout=20)
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        if rows:
            row = rows[0]
            assert "username" in row and "level" in row and "xp" in row
