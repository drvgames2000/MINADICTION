"""Backend tests for new pinned_relic and sell_locks fields."""
import os
import time
import pytest
import requests

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/') if 'REACT_APP_BACKEND_URL' in os.environ else "https://mineral-tycoon.preview.emergentagent.com"

EMAIL = "miner@test.com"
PASSWORD = "miner123"
USERNAME = "TestMiner"


@pytest.fixture(scope="module")
def token():
    # Try login first; if fails, register
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
    if r.status_code == 200:
        return r.json()["token"]
    r = requests.post(f"{BASE_URL}/api/auth/register", json={"email": EMAIL, "password": PASSWORD, "username": USERNAME})
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture
def auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


def test_get_state_has_new_fields(auth_headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert "pinned_relic" in data, "pinned_relic missing"
    assert "sell_locks" in data, "sell_locks missing"
    assert isinstance(data["sell_locks"], dict)


def _base_payload(state):
    return {
        "level": state.get("level", 1),
        "xp": state.get("xp", 0),
        "coins": state.get("coins", 0),
        "inventory": state.get("inventory", {}),
        "stats": state.get("stats", {"total_mined": 0, "total_xp_earned": 0, "total_coins_earned": 0, "rarity_mined": {}}),
        "achievements": state.get("achievements", []),
        "mineral_progress": state.get("mineral_progress", {}),
        "automine": state.get("automine", {}),
        "upgrades": state.get("upgrades", {}),
        "relics": state.get("relics", {"super_coal_pickaxe": 0}),
        "pinned_relic": state.get("pinned_relic"),
        "sell_locks": state.get("sell_locks", {}),
    }


def test_put_state_persists_pinned_relic(auth_headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
    state = r.json()
    payload = _base_payload(state)
    payload["pinned_relic"] = "super_coal_pickaxe"
    payload["sell_locks"] = {"copper": True, "iron": False}

    r2 = requests.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
    assert r2.status_code == 200, r2.text

    r3 = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
    fetched = r3.json()
    assert fetched["pinned_relic"] == "super_coal_pickaxe"
    assert fetched["sell_locks"].get("copper") is True
    assert fetched["sell_locks"].get("iron") is False


def test_put_state_unset_pin_and_clear_locks(auth_headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
    payload = _base_payload(r.json())
    payload["pinned_relic"] = None
    payload["sell_locks"] = {}
    r2 = requests.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
    assert r2.status_code == 200
    fetched = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers).json()
    assert fetched["pinned_relic"] is None
    assert fetched["sell_locks"] == {}


def test_inject_inventory(auth_headers):
    """Inject inventory used by frontend e2e tests."""
    r = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers)
    payload = _base_payload(r.json())
    payload["inventory"] = {k: 0 for k in ["coal","copper","iron","silver","gold","platinum","ruby","emerald","diamond","mythril","alexandrite","blackopal"]}
    payload["inventory"]["coal"] = 2500
    payload["inventory"]["copper"] = 500
    payload["pinned_relic"] = "super_coal_pickaxe"
    payload["sell_locks"] = {"copper": True}
    r2 = requests.put(f"{BASE_URL}/api/game/state", headers=auth_headers, json=payload)
    assert r2.status_code == 200
    fetched = requests.get(f"{BASE_URL}/api/game/state", headers=auth_headers).json()
    assert fetched["inventory"]["coal"] == 2500
    assert fetched["inventory"]["copper"] == 500
    assert fetched["pinned_relic"] == "super_coal_pickaxe"
    assert fetched["sell_locks"]["copper"] is True
