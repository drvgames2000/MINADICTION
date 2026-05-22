"""Backend tests for Gran Beta relic (iteration 7).
Validates DEFAULT_RELICS has gran_veta, PUT persists gran_veta level,
and backward-compat (no pinned_relic / sell_locks payload still accepted)."""
import os
import pytest
import requests

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/') if 'REACT_APP_BACKEND_URL' in os.environ else "https://mineral-tycoon.preview.emergentagent.com"

EMAIL = "miner@test.com"
PASSWORD = "miner123"
USERNAME = "TestMiner"


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
    if r.status_code == 200:
        return r.json()["token"]
    r = requests.post(f"{BASE_URL}/api/auth/register", json={"email": EMAIL, "password": PASSWORD, "username": USERNAME})
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture
def headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# Default relics must contain all 4 keys including gran_veta
def test_default_relics_has_gran_veta(headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=headers)
    assert r.status_code == 200
    s = r.json()
    assert "relics" in s
    relics = s["relics"]
    for k in ["super_coal_pickaxe", "copper_gear", "knowledge_helmet", "gran_veta"]:
        assert k in relics, f"relics missing {k}; got keys={list(relics.keys())}"


# Reset to ensure clean default shape
def test_reset_produces_gran_veta_default_zero(headers):
    r = requests.post(f"{BASE_URL}/api/game/reset", headers=headers)
    assert r.status_code == 200
    s = r.json()
    assert s["relics"]["gran_veta"] == 0
    assert s["relics"]["super_coal_pickaxe"] == 0
    assert s["relics"]["copper_gear"] == 0
    assert s["relics"]["knowledge_helmet"] == 0
    assert s["pinned_relic"] is None
    assert s["sell_locks"] == {}


def _payload(state, **overrides):
    p = {
        "level": state.get("level", 1),
        "xp": state.get("xp", 0),
        "coins": state.get("coins", 0),
        "inventory": state.get("inventory", {}),
        "stats": state.get("stats", {"total_mined": 0, "total_xp_earned": 0, "total_coins_earned": 0, "rarity_mined": {}}),
        "achievements": state.get("achievements", []),
        "mineral_progress": state.get("mineral_progress", {}),
        "automine": state.get("automine", {}),
        "upgrades": state.get("upgrades", {}),
        "relics": state.get("relics", {}),
        "pinned_relic": state.get("pinned_relic"),
        "sell_locks": state.get("sell_locks", {}),
    }
    p.update(overrides)
    return p


# PUT gran_veta lvl 5 + pinned + sell_locks → GET back
def test_put_gran_veta_level_pinned_and_locks_persist(headers):
    r = requests.get(f"{BASE_URL}/api/game/state", headers=headers)
    s = r.json()
    p = _payload(
        s,
        relics={**s.get("relics", {}), "gran_veta": 5},
        pinned_relic="gran_veta",
        sell_locks={"iron": True, "gold": True, "silver": False},
    )
    r2 = requests.put(f"{BASE_URL}/api/game/state", headers=headers, json=p)
    assert r2.status_code == 200, r2.text

    fetched = requests.get(f"{BASE_URL}/api/game/state", headers=headers).json()
    assert fetched["relics"]["gran_veta"] == 5
    assert fetched["pinned_relic"] == "gran_veta"
    assert fetched["sell_locks"]["iron"] is True
    assert fetched["sell_locks"]["gold"] is True
    assert fetched["sell_locks"]["silver"] is False


# Backward-compat: PUT without pinned_relic / sell_locks must still succeed (defaults applied)
def test_put_without_pinned_or_locks_backward_compat(headers):
    minimal = {
        "level": 1, "xp": 0, "coins": 0,
        "inventory": {}, "stats": {"total_mined": 0}, "achievements": [],
        "mineral_progress": {}, "automine": {}, "upgrades": {},
        "relics": {"gran_veta": 2},
    }
    r = requests.put(f"{BASE_URL}/api/game/state", headers=headers, json=minimal)
    assert r.status_code == 200, r.text


# Cleanup: reset back to defaults for follow-up frontend testing
def test_zz_cleanup_reset(headers):
    r = requests.post(f"{BASE_URL}/api/game/reset", headers=headers)
    assert r.status_code == 200
