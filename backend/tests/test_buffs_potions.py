"""Backend tests for new `buffs` top-level field on game_state.

Covers:
- new_game_state(): a freshly-registered user receives `buffs` defaults
  (or empty/missing-but-acceptable shape) without 500 errors.
- PUT /api/game/state accepts a `buffs` payload with the
  {xp:{until,mult}, gold:{until,mult}, spawn:{until,mult}, rarity:{until,tier_bonus}} shape
  and the values are persisted (GET returns them back).
- Regression: PUT /api/game/state with daily_streak + town still works.
- Regression: POST /api/daily/claim flow still works.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Fallback to the frontend .env
    from pathlib import Path
    env = Path("/app/frontend/.env").read_text()
    for line in env.splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
            break

assert BASE_URL, "REACT_APP_BACKEND_URL must be set"


@pytest.fixture(scope="module")
def fresh_user():
    """Register a brand-new user and return (token, email)."""
    email = f"new_potion_test_{int(time.time())}_{uuid.uuid4().hex[:6]}@example.com"
    payload = {"email": email, "password": "pwd123", "username": "PotionTester"}
    r = requests.post(f"{BASE_URL}/api/auth/register", json=payload, timeout=15)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    data = r.json()
    return {"token": data["token"], "email": email}


@pytest.fixture
def auth_headers(fresh_user):
    return {"Authorization": f"Bearer {fresh_user['token']}", "Content-Type": "application/json"}


# -- new_game_state defaults --
def test_fresh_user_game_state_returns_200_and_has_buffs_shape(auth_headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text
    state = r.json()
    # buffs is allowed to be missing/empty for legacy users, but the request must NOT 500.
    # We accept either: missing key, empty dict, or full default shape.
    buffs = state.get("buffs")
    if buffs is not None and buffs != {}:
        for kind in ("xp", "gold", "spawn", "rarity"):
            assert kind in buffs, f"missing buff kind {kind} in {buffs}"
            assert "until" in buffs[kind]


def _full_state_payload(buffs=None, daily_streak=None, town=None):
    """Build a minimal-but-valid GameStateIn payload."""
    return {
        "level": 1,
        "xp": 0,
        "coins": 100,
        "inventory": {},
        "stats": {"total_mined": 0, "total_xp_earned": 0, "total_coins_earned": 0, "rarity_mined": {}},
        "achievements": [],
        "mineral_progress": {},
        "automine": {},
        "upgrades": {},
        "relics": {},
        "pinned_relic": None,
        "sell_locks": {},
        "extractors": {},
        "hand_mine_count": {},
        "gems": 0,
        "skills": {},
        "gem_upgrades": {},
        "gem_mine_state": {},
        "daily_streak": daily_streak or {},
        "town": town or {},
        "buffs": buffs or {},
    }


# -- PUT /api/game/state accepts and persists buffs --
def test_put_state_persists_buffs(auth_headers):
    until_ms = int(time.time() * 1000) + 30 * 60 * 1000  # 30 min from now
    buffs = {
        "xp":     {"until": until_ms, "mult": 2},
        "gold":   {"until": 0,        "mult": 1},
        "spawn":  {"until": until_ms, "mult": 2},
        "rarity": {"until": 0,        "tier_bonus": 0},
    }
    body = _full_state_payload(buffs=buffs)
    r = requests.put(f"{BASE_URL}/api/game/state", json=body, headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text
    assert r.json().get("ok") is True

    # GET back & verify buffs persisted
    g = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers, timeout=15)
    assert g.status_code == 200
    state = g.json()
    persisted = state.get("buffs") or {}
    assert persisted.get("xp", {}).get("until") == until_ms, persisted
    assert persisted.get("xp", {}).get("mult") == 2
    assert persisted.get("spawn", {}).get("until") == until_ms
    assert persisted.get("rarity", {}).get("tier_bonus") == 0


# -- Regression: PUT with daily_streak + town still works --
def test_put_state_with_town_and_daily_streak_regression(auth_headers):
    town = {
        "quests": [{"id": "mine_50", "tier": "easy", "goal": 50, "goal_type": "total_mined",
                    "snapshot": 0, "reward_kind": "coins", "reward": 500, "claimed": False}],
        "quests_date": "2026-01-15",
        "shop": [],
        "shop_expires_at": None,
        "house": {"frame_amber": True},
        "equipped": {"profile_frame": "frame_amber", "pickaxe_skin": None, "grid_bg": None},
    }
    daily_streak = {"current_streak": 2, "last_claim_date": "2026-01-14", "cycle_count": 0}
    body = _full_state_payload(daily_streak=daily_streak, town=town)
    r = requests.put(f"{BASE_URL}/api/game/state", json=body, headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text

    g = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers, timeout=15)
    assert g.status_code == 200
    state = g.json()
    assert state.get("daily_streak", {}).get("current_streak") == 2
    assert state.get("town", {}).get("house", {}).get("frame_amber") is True


# -- Regression: daily/status + daily/claim flow --
def test_daily_status_endpoint_ok(auth_headers):
    r = requests.get(f"{BASE_URL}/api/daily/status", headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    for key in ("current_streak", "claimed_today", "next_day", "next_reward", "rewards_table"):
        assert key in body
    assert isinstance(body["rewards_table"], list) and len(body["rewards_table"]) == 7


def test_daily_claim_flow(auth_headers):
    # Fresh user → first claim should succeed with 200
    s = requests.get(f"{BASE_URL}/api/daily/status", headers=auth_headers, timeout=15).json()
    if s.get("claimed_today"):
        pytest.skip("already claimed today")
    r = requests.post(f"{BASE_URL}/api/daily/claim", headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data.get("ok") is True
    assert data.get("gems_credited", 0) >= 5

    # Second claim same day → 409
    r2 = requests.post(f"{BASE_URL}/api/daily/claim", headers=auth_headers, timeout=15)
    assert r2.status_code == 409


# -- Existing miner@test.com regression — GET state must not 500 even without buffs --
def test_existing_user_get_state_no_500():
    login = requests.post(f"{BASE_URL}/api/auth/login",
                          json={"email": "miner@test.com", "password": "miner123"},
                          timeout=15)
    if login.status_code != 200:
        pytest.skip(f"miner@test.com login not available: {login.status_code}")
    token = login.json()["token"]
    r = requests.get(f"{BASE_URL}/api/game/state",
                     headers={"Authorization": f"Bearer {token}"}, timeout=15)
    assert r.status_code == 200, r.text
    state = r.json()
    # State must be a dict and contain core keys
    for k in ("level", "xp", "coins", "inventory", "town"):
        assert k in state
