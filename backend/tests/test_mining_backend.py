"""Mining v2 backend tests - new schema with mineral_progress, automine, no upgrades."""
import os
import random
import string
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://mineral-tycoon.preview.emergentagent.com').rstrip('/')

MINERAL_KEYS = ["coal", "copper", "iron", "silver", "gold", "platinum", "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal"]
RARITY_KEYS = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "heroic", "divine", "ultimate"]


def _rand(n=6):
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=n))


@pytest.fixture(scope="module")
def session():
    return requests.Session()


@pytest.fixture(scope="module")
def new_user(session):
    email = f"v2-test-{_rand()}@test.com"
    password = "v2test123"
    username = f"V2_{_rand(4)}"
    r = session.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": password, "username": username})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    return {"email": email, "password": password, "username": username, "token": data["token"], "id": data["user"]["id"]}


@pytest.fixture(scope="module")
def auth_headers(new_user):
    return {"Authorization": f"Bearer {new_user['token']}", "Content-Type": "application/json"}


# ---------- Auth ----------
class TestAuth:
    def test_login(self, session, new_user):
        r = session.post(f"{BASE_URL}/api/auth/login", json={"email": new_user["email"], "password": new_user["password"]})
        assert r.status_code == 200, r.text
        assert "token" in r.json()

    def test_me(self, session, auth_headers, new_user):
        r = session.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["username"] == new_user["username"]


# ---------- Game state new schema ----------
class TestGameState:
    def test_fresh_state_has_new_fields(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
        assert r.status_code == 200
        s = r.json()
        # Required top-level fields (v6 adds 'upgrades')
        for f in ["level", "xp", "coins", "inventory", "mineral_progress", "automine", "upgrades", "stats", "achievements"]:
            assert f in s, f"Missing field: {f}"
        # upgrades default 0 for spawn_speed, fortune, magic_mine
        assert isinstance(s["upgrades"], dict)
        for k in ["spawn_speed", "fortune", "magic_mine"]:
            assert k in s["upgrades"], f"upgrades missing {k}"
            assert s["upgrades"][k] == 0
        # mineral_progress dict has all 10 keys
        assert isinstance(s["mineral_progress"], dict)
        for k in MINERAL_KEYS:
            assert k in s["mineral_progress"], f"mineral_progress missing {k}"
            assert s["mineral_progress"][k] == 0
        # automine dict has all 10 keys
        assert isinstance(s["automine"], dict)
        for k in MINERAL_KEYS:
            assert k in s["automine"], f"automine missing {k}"
            assert s["automine"][k] == 0
        # stats.rarity_mined has all 9 rarity keys
        assert isinstance(s["stats"], dict)
        assert "rarity_mined" in s["stats"]
        for rk in RARITY_KEYS:
            assert rk in s["stats"]["rarity_mined"], f"rarity_mined missing {rk}"
        # Inventory has 10 keys
        for k in MINERAL_KEYS:
            assert k in s["inventory"]

    def test_put_state_accepts_new_fields(self, session, auth_headers):
        payload = {
            "level": 5,
            "xp": 5000,
            "coins": 12345,
            "inventory": {k: (i + 1) * 10 for i, k in enumerate(MINERAL_KEYS)},
            "mineral_progress": {k: (i + 1) * 100 for i, k in enumerate(MINERAL_KEYS)},
            "automine": {**{k: 0 for k in MINERAL_KEYS}, "coal": 3, "copper": 1},
            "stats": {
                "total_mined": 500,
                "total_xp_earned": 5000,
                "total_coins_earned": 100,
                "rarity_mined": {k: (i + 1) for i, k in enumerate(RARITY_KEYS)},
            },
            "achievements": ["first_mine", "miner_100"],
        }
        r = session.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        # Verify persistence
        r2 = session.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
        assert r2.status_code == 200
        s = r2.json()
        assert s["level"] == 5
        assert s["coins"] == 12345
        assert s["mineral_progress"]["coal"] == 100
        assert s["mineral_progress"]["blackopal"] == 1200
        assert s["automine"]["coal"] == 3
        assert s["stats"]["rarity_mined"]["ultimate"] == 9
        assert "first_mine" in s["achievements"]

    def test_put_rejects_unauthenticated(self, session):
        r = session.put(f"{BASE_URL}/api/game/state", json={"level": 1, "xp": 0, "coins": 0,
            "inventory": {}, "stats": {}, "achievements": []})
        assert r.status_code == 401

    def test_put_does_not_require_upgrades(self, session, auth_headers):
        # Schema explicitly drops 'upgrades'. PUT without it must succeed.
        payload = {
            "level": 1, "xp": 0, "coins": 0,
            "inventory": {k: 0 for k in MINERAL_KEYS},
            "mineral_progress": {k: 0 for k in MINERAL_KEYS},
            "automine": {k: 0 for k in MINERAL_KEYS},
            "stats": {"total_mined": 0, "total_xp_earned": 0, "total_coins_earned": 0,
                      "rarity_mined": {rk: 0 for rk in RARITY_KEYS}},
            "achievements": [],
        }
        r = session.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
        assert r.status_code == 200

    def test_reset(self, session, auth_headers):
        r = session.post(f"{BASE_URL}/api/game/reset", headers=auth_headers)
        assert r.status_code == 200
        s = r.json()
        assert s["level"] == 1
        assert s["coins"] == 0
        assert all(v == 0 for v in s["mineral_progress"].values())
        assert all(v == 0 for v in s["automine"].values())


# ---------- Leaderboard ----------
class TestLeaderboard:
    def test_leaderboard_shape(self, session, auth_headers, new_user):
        # Seed user with some xp/level so they show up
        payload = {
            "level": 6, "xp": 2000, "coins": 999,
            "inventory": {k: 0 for k in MINERAL_KEYS},
            "mineral_progress": {k: 0 for k in MINERAL_KEYS},
            "automine": {k: 0 for k in MINERAL_KEYS},
            "stats": {"total_mined": 42, "total_xp_earned": 2000, "total_coins_earned": 0,
                      "rarity_mined": {rk: 0 for rk in RARITY_KEYS}},
            "achievements": [],
        }
        session.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
        r = session.get(f"{BASE_URL}/api/leaderboard")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        if rows:
            row = rows[0]
            for f in ["username", "level", "xp", "coins"]:
                assert f in row, f"leaderboard row missing {f}"
            # Ensure no Mongo _id leaked
            assert "_id" not in row
