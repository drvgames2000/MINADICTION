"""Tests for Daily Streak claim/status + new daily_streak & town game-state fields.

Covers:
  - GET /api/daily/status returns rewards_table with 7 days, current_streak, claimed_today
  - POST /api/daily/claim succeeds first call (gems_credited=5 day=1)
  - Second call same UTC day returns HTTP 409
  - After claim, gems credited (verified via GET /api/game/state)
  - new_game_state seeds daily_streak + town for new users
  - PUT /api/game/state accepts daily_streak + town and persists them
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://mineral-tycoon.preview.emergentagent.com").rstrip("/")


def _register_fresh_user():
    suffix = uuid.uuid4().hex[:8]
    email = f"TEST_daily_{suffix}@example.com"
    payload = {"email": email, "password": "test1234", "username": f"TESTUSR_{suffix}"}
    r = requests.post(f"{BASE_URL}/api/auth/register", json=payload, timeout=20)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data
    return data["token"], email


@pytest.fixture(scope="module")
def fresh_client():
    token, email = _register_fresh_user()
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "Authorization": f"Bearer {token}"})
    s._email = email  # noqa: SLF001
    return s


# --- daily_streak + town in new_game_state ---------------------------------
class TestNewGameStateDefaults:
    def test_new_user_has_daily_streak_and_town(self, fresh_client):
        r = fresh_client.get(f"{BASE_URL}/api/game/state", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        # daily_streak default
        assert "daily_streak" in data, "missing daily_streak on new state"
        ds = data["daily_streak"]
        assert ds.get("current_streak") == 0
        assert ds.get("last_claim_date") in (None, "")
        assert ds.get("cycle_count") == 0
        # town default
        assert "town" in data, "missing town on new state"
        town = data["town"]
        assert isinstance(town.get("quests"), list)
        assert isinstance(town.get("shop"), list)
        assert isinstance(town.get("house"), dict)


# --- GET /api/daily/status -------------------------------------------------
class TestDailyStatus:
    def test_status_shape(self, fresh_client):
        r = fresh_client.get(f"{BASE_URL}/api/daily/status", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "rewards_table" in data
        assert len(data["rewards_table"]) == 7
        # Day 7 should be flagged is_bonus
        assert data["rewards_table"][6]["is_bonus"] is True
        # Day 1 reward = 5 (per config)
        assert data["rewards_table"][0]["gems"] == 5
        assert data["rewards_table"][0]["day"] == 1
        assert "current_streak" in data
        assert "claimed_today" in data
        # Fresh user has not claimed
        assert data["claimed_today"] is False
        assert data["current_streak"] == 0
        # next_day for fresh user = 1
        assert data["next_day"] == 1


# --- POST /api/daily/claim -------------------------------------------------
class TestDailyClaim:
    def test_first_claim_succeeds_and_credits_gems(self, fresh_client):
        # Get gems before
        pre = fresh_client.get(f"{BASE_URL}/api/game/state", timeout=15).json()
        pre_gems = int(pre.get("gems") or 0)

        r = fresh_client.post(f"{BASE_URL}/api/daily/claim", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["ok"] is True
        assert data["day"] == 1
        assert data["gems_credited"] == 5
        assert data["streak"]["current_streak"] == 1
        assert data["streak"]["last_claim_date"] is not None

        # Verify gems credited via GET /api/game/state
        post = fresh_client.get(f"{BASE_URL}/api/game/state", timeout=15).json()
        post_gems = int(post.get("gems") or 0)
        assert post_gems == pre_gems + 5, f"expected +5 gems, got pre={pre_gems} post={post_gems}"
        # daily_streak now reflects claim
        ds = post["daily_streak"]
        assert ds["current_streak"] == 1
        assert ds["last_claim_date"] is not None

    def test_second_claim_same_day_returns_409(self, fresh_client):
        r = fresh_client.post(f"{BASE_URL}/api/daily/claim", timeout=15)
        assert r.status_code == 409, f"expected 409, got {r.status_code} {r.text}"

    def test_status_after_claim(self, fresh_client):
        r = fresh_client.get(f"{BASE_URL}/api/daily/status", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["claimed_today"] is True
        assert data["current_streak"] == 1


# --- PUT /api/game/state accepts new fields --------------------------------
class TestPutAcceptsNewFields:
    def test_put_persists_daily_streak_and_town(self, fresh_client):
        # Get current state to use as a base
        cur = fresh_client.get(f"{BASE_URL}/api/game/state", timeout=15).json()
        # Build a minimal-but-valid payload using current values, override town
        new_town = {
            "quests": [{"id": "q_test_1", "goal_type": "mine", "goal": 10,
                        "snapshot": 0, "reward_kind": "coins", "reward": 100, "claimed": False}],
            "quests_date": "2026-01-15",
            "shop": [{"id": "npc_1", "kind": "coal", "payload": {"amount": 5},
                      "price_kind": "coins", "price": 50, "bought": False}],
            "shop_expires_at": "2026-01-15T12:00:00+00:00",
            "house": {"cosmetic_pot": True},
        }
        new_daily = {"current_streak": 3, "last_claim_date": "2026-01-10", "cycle_count": 0}
        payload = {
            "level": int(cur.get("level") or 1),
            "xp": int(cur.get("xp") or 0),
            "coins": int(cur.get("coins") or 0),
            "inventory": cur.get("inventory") or {},
            "stats": cur.get("stats") or {},
            "achievements": cur.get("achievements") or [],
            "mineral_progress": cur.get("mineral_progress") or {},
            "automine": cur.get("automine") or {},
            "upgrades": cur.get("upgrades") or {},
            "relics": cur.get("relics") or {},
            "pinned_relic": cur.get("pinned_relic"),
            "sell_locks": cur.get("sell_locks") or {},
            "extractors": cur.get("extractors") or {},
            "hand_mine_count": cur.get("hand_mine_count") or {},
            "gems": int(cur.get("gems") or 0),
            "skills": cur.get("skills") or {},
            "gem_upgrades": cur.get("gem_upgrades") or {},
            "gem_mine_state": cur.get("gem_mine_state") or {},
            "daily_streak": new_daily,
            "town": new_town,
        }
        r = fresh_client.put(f"{BASE_URL}/api/game/state", json=payload, timeout=15)
        assert r.status_code == 200, f"put failed: {r.status_code} {r.text}"

        # Re-fetch and verify persistence
        again = fresh_client.get(f"{BASE_URL}/api/game/state", timeout=15).json()
        assert again["town"]["quests_date"] == "2026-01-15"
        assert len(again["town"]["quests"]) == 1
        assert again["town"]["quests"][0]["id"] == "q_test_1"
        assert again["town"]["house"] == {"cosmetic_pot": True}
        assert again["daily_streak"]["current_streak"] == 3
        assert again["daily_streak"]["cycle_count"] == 0
