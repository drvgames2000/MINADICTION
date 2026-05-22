"""
Backend tests for extractors & hand_mine_count fields (MINADICTION feature).
Verifies: defaults, persistence, backward-compatibility on PUT.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
EMAIL = "miner@test.com"
PWD = "miner123"
USER = "TestMiner"
MINERAL_KEYS = ["coal", "copper", "iron", "silver", "gold", "platinum",
                "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal"]


@pytest.fixture(scope="module")
def token():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PWD})
    if r.status_code != 200:
        r = s.post(f"{BASE_URL}/api/auth/register",
                   json={"email": EMAIL, "password": PWD, "username": USER})
    assert r.status_code == 200, f"auth failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def client(token):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json",
                      "Authorization": f"Bearer {token}"})
    return s


def test_reset_then_defaults_have_extractor_fields(client):
    # Reset to known state
    r = client.post(f"{BASE_URL}/api/game/reset")
    assert r.status_code == 200, r.text
    fresh = r.json()
    assert "extractors" in fresh
    assert "hand_mine_count" in fresh
    assert set(fresh["extractors"].keys()) == set(MINERAL_KEYS)
    assert set(fresh["hand_mine_count"].keys()) == set(MINERAL_KEYS)
    assert all(v == 0 for v in fresh["extractors"].values())
    assert all(v == 0 for v in fresh["hand_mine_count"].values())


def test_get_state_returns_extractor_fields(client):
    r = client.get(f"{BASE_URL}/api/game/state")
    assert r.status_code == 200
    state = r.json()
    assert "extractors" in state and "hand_mine_count" in state
    for k in MINERAL_KEYS:
        assert k in state["extractors"]
        assert k in state["hand_mine_count"]


def test_put_persists_extractor_fields(client):
    # GET current state, mutate, PUT, then GET back
    g = client.get(f"{BASE_URL}/api/game/state").json()
    g.pop("user_id", None)
    g.pop("updated_at", None)
    g["extractors"] = {**g["extractors"], "coal": 5, "copper": 3}
    g["hand_mine_count"] = {**g["hand_mine_count"], "coal": 99, "copper": 50}
    r = client.put(f"{BASE_URL}/api/game/state", json=g)
    assert r.status_code == 200, r.text
    assert r.json() == {"ok": True}
    back = client.get(f"{BASE_URL}/api/game/state").json()
    assert back["extractors"]["coal"] == 5
    assert back["extractors"]["copper"] == 3
    assert back["hand_mine_count"]["coal"] == 99
    assert back["hand_mine_count"]["copper"] == 50


def test_put_backward_compat_without_extractors(client):
    # Old client format: omit extractors/hand_mine_count. Pydantic should accept {} default.
    payload = {
        "level": 1, "xp": 0, "coins": 0,
        "inventory": {k: 0 for k in MINERAL_KEYS},
        "stats": {"total_mined": 0, "total_xp_earned": 0,
                  "total_coins_earned": 0, "rarity_mined": {}},
        "achievements": [],
    }
    r = client.put(f"{BASE_URL}/api/game/state", json=payload)
    assert r.status_code == 200, r.text
    back = client.get(f"{BASE_URL}/api/game/state").json()
    assert back["extractors"] == {}
    assert back["hand_mine_count"] == {}


def test_cleanup_reset(client):
    r = client.post(f"{BASE_URL}/api/game/reset")
    assert r.status_code == 200
    fresh = r.json()
    assert all(v == 0 for v in fresh["extractors"].values())
    assert all(v == 0 for v in fresh["hand_mine_count"].values())
