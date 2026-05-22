"""Tests for the Ad-Reward (+5 gems / 10-min cooldown) flow and PUT /api/game/state
regression for the new skills/gems fields. Uses miner@test.com / miner123."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://mineral-tycoon.preview.emergentagent.com").rstrip("/")
EMAIL = "miner@test.com"
PASSWORD = "miner123"
USERNAME = "TestMiner"


@pytest.fixture(scope="module")
def token():
    s = requests.Session()
    # Try login; if no user, register.
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD}, timeout=15)
    if r.status_code != 200:
        s.post(f"{BASE_URL}/api/auth/register", json={"email": EMAIL, "password": PASSWORD, "username": USERNAME}, timeout=15)
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD}, timeout=15)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


def _get_state(headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=headers, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()


# ---------- Ad reward (+5 gems, 10-min cooldown) ----------

class TestAdReward:
    def test_status_endpoint_responds(self, auth_headers):
        # Reset cooldown by deleting ad_rewards is not exposed; rely on DB state.
        r = requests.get(f"{BASE_URL}/api/ads/reward/status", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "ready" in data and "seconds_left" in data
        assert isinstance(data["seconds_left"], int)

    def test_claim_credits_5_gems_then_cooldown(self, auth_headers):
        status = requests.get(f"{BASE_URL}/api/ads/reward/status", headers=auth_headers, timeout=15).json()
        if not status.get("ready"):
            pytest.skip(f"Ad cooldown active (seconds_left={status.get('seconds_left')}). Will validate cooldown branch instead.")

        before = _get_state(auth_headers).get("gems", 0)
        r = requests.post(f"{BASE_URL}/api/ads/reward/claim", headers=auth_headers, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["ok"] is True
        assert body["gems_credited"] == 5

        after = _get_state(auth_headers).get("gems", 0)
        assert after == before + 5, f"gems should increment by 5; before={before} after={after}"

        # Second call within 10 min must 429
        r2 = requests.post(f"{BASE_URL}/api/ads/reward/claim", headers=auth_headers, timeout=15)
        assert r2.status_code == 429, f"expected 429 cooldown, got {r2.status_code} {r2.text}"

        # Status now reports not-ready with positive seconds_left
        s2 = requests.get(f"{BASE_URL}/api/ads/reward/status", headers=auth_headers, timeout=15).json()
        assert s2["ready"] is False
        assert 0 < s2["seconds_left"] <= 10 * 60

    def test_claim_requires_auth(self):
        r = requests.post(f"{BASE_URL}/api/ads/reward/claim", timeout=15)
        assert r.status_code == 401


# ---------- PUT /api/game/state still accepts skills + gems ----------

class TestSaveStateSkillsGems:
    def test_put_state_with_skills_and_gems(self, auth_headers):
        state = _get_state(auth_headers)
        # Mutate gems + skills
        state["gems"] = state.get("gems", 0) + 1
        state["skills"] = {"hitomania": 2, "prisa_minera": 3, "super_value": 1}
        # Pydantic GameStateIn requires these top-level fields, drop server-only.
        for k in ("user_id", "updated_at", "_id"):
            state.pop(k, None)
        payload = {
            "level": state["level"], "xp": state["xp"], "coins": state["coins"],
            "inventory": state["inventory"], "stats": state["stats"], "achievements": state["achievements"],
            "mineral_progress": state.get("mineral_progress", {}),
            "automine": state.get("automine", {}),
            "upgrades": state.get("upgrades", {}),
            "relics": state.get("relics", {}),
            "pinned_relic": state.get("pinned_relic"),
            "sell_locks": state.get("sell_locks", {}),
            "extractors": state.get("extractors", {}),
            "hand_mine_count": state.get("hand_mine_count", {}),
            "gems": state["gems"],
            "skills": state["skills"],
        }
        r = requests.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload, timeout=15)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        # Verify persistence
        got = _get_state(auth_headers)
        assert got["gems"] == payload["gems"]
        assert got["skills"]["hitomania"] == 2
        assert got["skills"]["prisa_minera"] == 3
        assert got["skills"]["super_value"] == 1

    def test_put_state_backward_compat_without_skills(self, auth_headers):
        # Old client w/o skills/gems should still work (defaults).
        state = _get_state(auth_headers)
        payload = {
            "level": state["level"], "xp": state["xp"], "coins": state["coins"],
            "inventory": state["inventory"], "stats": state["stats"], "achievements": state["achievements"],
        }
        r = requests.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload, timeout=15)
        assert r.status_code == 200, r.text
