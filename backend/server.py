from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import jwt
from jwt import PyJWKClient
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, List

from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel

# ----------------- DB ------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ----------------- App -----------------
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ----------------- Firebase Auth (Google Sign-In) -----------------
# We verify Firebase ID tokens server-side without the Firebase Admin SDK by
# fetching Google's public RS256 keys (JWKS) and validating signature + aud +
# iss claims. The `aud` must equal our Firebase project ID and `iss` must be
# `https://securetoken.google.com/<projectId>`.
FIREBASE_PROJECT_ID = os.environ.get('FIREBASE_PROJECT_ID', 'minadiction')
_FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/[email protected]"
_jwks_client = PyJWKClient(_FIREBASE_JWKS_URL, cache_keys=True, lifespan=3600)

async def get_current_user(request: Request) -> dict:
    """Verify the bearer Firebase ID token and return the canonical user doc.

    Auto-creates the user document on first call (keyed by Firebase uid).
    The same uid is also used as the `user_id` for game_states (legacy field).
    """
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        # Fallback for sendBeacon-style calls
        token = request.query_params.get("token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        signing_key = _jwks_client.get_signing_key_from_jwt(token).key
        payload = jwt.decode(
            token,
            signing_key,
            algorithms=["RS256"],
            audience=FIREBASE_PROJECT_ID,
            issuer=f"https://securetoken.google.com/{FIREBASE_PROJECT_ID}",
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")
    uid = payload.get("sub") or payload.get("user_id")
    if not uid:
        raise HTTPException(status_code=401, detail="Token missing sub")
    user = await db.users.find_one({"id": uid}, {"_id": 0})
    if not user:
        # Auto-provision on first authenticated request from a new Firebase user.
        user = {
            "id": uid,
            "email": payload.get("email") or "",
            "username": payload.get("name") or (payload.get("email") or "Miner").split("@")[0],
            "photo_url": payload.get("picture") or "",
            "provider": "google.com",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        try:
            await db.users.insert_one(dict(user))
        except Exception:
            pass  # race-safe; another request may have inserted it
    return user

MINERAL_KEYS = ["coal", "copper", "iron", "silver", "gold", "platinum", "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal"]
RARITY_KEYS = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "heroic", "divine", "ultimate"]

# Mineral economy mirror (kept in sync with /app/frontend/src/lib/gameConfig.js).
# Used by offline-mining computation. xp = base XP per unit (rarity multiplier x1 for offline).
MINERAL_XP = {
    "coal": 1, "copper": 2, "iron": 4, "silver": 8, "gold": 16, "platinum": 32,
    "ruby": 64, "emerald": 128, "diamond": 256, "mythril": 512,
    "alexandrite": 1024, "blackopal": 2048,
}

# Auto-mine (v2): every 10s an autominer generates yields = [common, uncommon, rare, epic, legendary]
# units for its mineral. Yields scale per level per the formula matching the frontend:
#   common    = lvl
#   uncommon  = max(0, lvl - 2)
#   rare      = max(0, lvl - 4)
#   epic      = max(0, lvl - 6)
#   legendary = max(0, lvl - 8)
AUTOMINE_INTERVAL_MS_V2 = 10000  # constant 10s for all levels in v2
# rarity multipliers must mirror RARITY_MAP in gameConfig.js
RARITY_MULTS = {"common": 1, "uncommon": 2, "rare": 5, "epic": 12, "legendary": 30}
RARITY_ORDER_OFFLINE = ["common", "uncommon", "rare", "epic", "legendary"]

def auto_yields(lvl: int):
    return [lvl, max(0, lvl - 2), max(0, lvl - 4), max(0, lvl - 6), max(0, lvl - 8)]

OFFLINE_SPEED_FACTOR = 0.25  # auto-miners run at 1/4 speed while the player is away.
OFFLINE_MAX_HOURS = 24       # cap offline gains to 24 hours.

DEFAULT_INVENTORY = {k: 0 for k in MINERAL_KEYS}
DEFAULT_PROGRESS = {k: 0 for k in MINERAL_KEYS}
DEFAULT_AUTOMINE = {k: 0 for k in MINERAL_KEYS}
DEFAULT_RARITY_MINED = {k: 0 for k in RARITY_KEYS}
DEFAULT_RELICS = {"super_coal_pickaxe": 0, "copper_gear": 0, "knowledge_helmet": 0, "gran_veta": 0}
DEFAULT_EXTRACTORS = {k: 0 for k in MINERAL_KEYS}
DEFAULT_HAND_MINE_COUNT = {k: 0 for k in MINERAL_KEYS}
DEFAULT_SKILLS = {"hitomania": 0, "prisa_minera": 0, "super_value": 0}
DEFAULT_GEM_UPGRADES = {"spawn_gem": 0, "money_gem": 0}
DEFAULT_UPGRADES = {"spawn_speed": 0, "fortune": 0, "magic_mine": 0}
DEFAULT_DAILY_STREAK = {"current_streak": 0, "last_claim_date": None, "cycle_count": 0}
DEFAULT_TOWN = {
    "quests": [],          # list of { id, goal_type, goal, snapshot, reward_kind, reward, claimed }
    "quests_date": None,   # YYYY-MM-DD of last quest assignment
    "shop": [],            # list of 4 { id, kind, payload, price_kind, price, bought }
    "shop_expires_at": None,
    "house": {},           # { cosmetic_id: True }
    "equipped": {"profile_frame": None, "pickaxe_skin": None, "grid_bg": None},
}
DEFAULT_BUFFS = {
    "xp":     {"until": 0, "mult": 1},
    "gold":   {"until": 0, "mult": 1},
    "spawn":  {"until": 0, "mult": 1},
    "rarity": {"until": 0, "tier_bonus": 0},
}
DEFAULT_STATS = {
    "total_mined": 0,
    "total_xp_earned": 0,
    "total_coins_earned": 0,
    "rarity_mined": dict(DEFAULT_RARITY_MINED),
}

def new_game_state(user_id: str) -> dict:
    return {
        "user_id": user_id,
        "level": 1,
        "xp": 0,
        "coins": 0,
        "gems": 0,
        "red_gems": 0,
        "inventory": dict(DEFAULT_INVENTORY),
        "mineral_progress": dict(DEFAULT_PROGRESS),
        "automine": dict(DEFAULT_AUTOMINE),
        "upgrades": dict(DEFAULT_UPGRADES),
        "relics": dict(DEFAULT_RELICS),
        "pinned_relic": None,
        "sell_locks": {},
        "extractors": dict(DEFAULT_EXTRACTORS),
        "hand_mine_count": dict(DEFAULT_HAND_MINE_COUNT),
        "skills": dict(DEFAULT_SKILLS),
        "gem_upgrades": dict(DEFAULT_GEM_UPGRADES),
        "gem_mine_state": {"tray": 0, "last_gen_at": None},
        "daily_streak": dict(DEFAULT_DAILY_STREAK),
        "town": {**DEFAULT_TOWN, "quests": [], "shop": [], "house": {}},
        "buffs": {k: dict(v) for k, v in DEFAULT_BUFFS.items()},
        "stats": {**DEFAULT_STATS, "rarity_mined": dict(DEFAULT_RARITY_MINED)},
        "achievements": [],
        "last_seen_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def _parse_iso(s: str) -> Optional[datetime]:
    """Best-effort ISO-8601 → datetime (UTC). Returns None on failure."""
    if not s:
        return None
    try:
        # fromisoformat handles "+00:00" but not legacy "Z" suffix in some Pythons.
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return None


def compute_offline_gains(state: dict) -> dict:
    """Calculate inventory + XP gains while the player was offline (auto-mine v2).

    Rules:
    - Each autominer fires a "tick" every 10s. While offline they run at 1/4 speed
      → one effective tick per 40 wall-clock seconds.
    - Capped at OFFLINE_MAX_HOURS of wall-clock time.
    - Yields and rarity multipliers mirror the in-game model.
    - Does NOT touch the grid; pure inventory feed.

    Returns dict { duration_secs, gains: {mineral_key: units},
                   rarity_gains: {mineral: {rarity: count}}, total_units, total_xp }.
    """
    last_seen = _parse_iso(state.get("last_seen_at")) or _parse_iso(state.get("updated_at"))
    if not last_seen:
        return {"duration_secs": 0, "gains": {}, "rarity_gains": {}, "total_units": 0, "total_xp": 0}
    now = datetime.now(timezone.utc)
    delta = (now - last_seen).total_seconds()
    if delta < 60:
        return {"duration_secs": 0, "gains": {}, "rarity_gains": {}, "total_units": 0, "total_xp": 0}
    capped = min(delta, OFFLINE_MAX_HOURS * 3600)
    # Effective elapsed time with the offline 1/4 throttle, expressed in ms.
    effective_ms = capped * 1000 * OFFLINE_SPEED_FACTOR
    ticks_per_miner = int(effective_ms // AUTOMINE_INTERVAL_MS_V2)

    automine = state.get("automine") or {}
    gains: Dict[str, int] = {}
    rarity_gains: Dict[str, Dict[str, int]] = {}
    total_xp = 0
    if ticks_per_miner <= 0:
        return {"duration_secs": int(capped), "gains": {}, "rarity_gains": {}, "total_units": 0, "total_xp": 0}
    for mineral, level in automine.items():
        try:
            lvl = int(level)
        except (TypeError, ValueError):
            continue
        if lvl <= 0 or mineral not in MINERAL_XP:
            continue
        yields = auto_yields(min(lvl, 10))
        mineral_units = 0
        mineral_rarities: Dict[str, int] = {}
        for ridx, n in enumerate(yields):
            if n <= 0:
                continue
            rid = RARITY_ORDER_OFFLINE[ridx]
            count = n * ticks_per_miner
            mult = RARITY_MULTS[rid]
            mineral_units += count * mult
            total_xp += count * mult * MINERAL_XP[mineral]
            mineral_rarities[rid] = count
        if mineral_units > 0:
            gains[mineral] = mineral_units
            rarity_gains[mineral] = mineral_rarities
    total_units = sum(gains.values())
    return {
        "duration_secs": int(capped),
        "gains": gains,
        "rarity_gains": rarity_gains,
        "total_units": total_units,
        "total_xp": total_xp,
    }


def apply_offline_gains(state: dict, summary: dict) -> dict:
    """Mutates `state` in place, adding the offline gains to inventory + stats + XP.
    Returns the mutated state.
    """
    if not summary or not summary.get("gains"):
        return state
    inv = dict(state.get("inventory") or {})
    progress = dict(state.get("mineral_progress") or {})
    stats = dict(state.get("stats") or {})
    rarity_mined = dict(stats.get("rarity_mined") or {})
    rarity_gains = summary.get("rarity_gains") or {}
    total_event_count = 0
    for k, units in summary["gains"].items():
        inv[k] = int(inv.get(k, 0) or 0) + int(units)
        progress[k] = int(progress.get(k, 0) or 0) + int(units)
        # Accumulate per-rarity counts (auto-mine v2 produces multiple rarities)
        for rid, count in (rarity_gains.get(k) or {}).items():
            rarity_mined[rid] = int(rarity_mined.get(rid, 0) or 0) + int(count)
            total_event_count += int(count)
    # `total_mined` counts mining events (one per spawned item) — not units after rarity mult.
    stats["total_mined"] = int(stats.get("total_mined", 0) or 0) + (total_event_count or summary["total_units"])
    stats["total_xp_earned"] = int(stats.get("total_xp_earned", 0) or 0) + summary["total_xp"]
    stats["rarity_mined"] = rarity_mined
    state["inventory"] = inv
    state["mineral_progress"] = progress
    state["stats"] = stats
    state["xp"] = int(state.get("xp", 0) or 0) + summary["total_xp"]
    return state

class GameStateIn(BaseModel):
    level: int
    xp: int
    coins: int
    gems: int = 0
    red_gems: int = 0
    inventory: Dict[str, int]
    stats: dict
    achievements: List[str]
    mineral_progress: Dict[str, int] = {}
    automine: Dict[str, int] = {}
    upgrades: Dict[str, int] = {}
    relics: Dict[str, int] = {}
    pinned_relic: Optional[str] = None
    sell_locks: Dict[str, bool] = {}
    extractors: Dict[str, int] = {}
    hand_mine_count: Dict[str, int] = {}
    gems: int = 0
    red_gems: int = 0
    skills: Dict[str, int] = {}
    gem_upgrades: Dict[str, int] = {}
    gem_mine_state: dict = {}  # { tray: int, last_gen_at: iso }
    daily_streak: dict = {}
    town: dict = {}
    buffs: dict = {}

# ----------------- Auth Routes -----------------
# Email/password auth was replaced by Firebase Auth (Google Sign-In). All
# routes below now require a valid Firebase ID token in `Authorization`.
@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user.get("email", ""),
        "username": user.get("username") or "Miner",
        "photo_url": user.get("photo_url") or "",
    }

# ----------------- Game Routes -----------------
@api_router.get("/game/state")
async def get_state(user: dict = Depends(get_current_user)):
    state = await db.game_states.find_one({"user_id": user["id"]}, {"_id": 0})
    if not state:
        state = new_game_state(user["id"])
        await db.game_states.insert_one(state)
        state = await db.game_states.find_one({"user_id": user["id"]}, {"_id": 0})

    # Offline-mining: while the player was away, auto-miners run at 1/4 speed
    # for up to 24h, producing only common-rarity minerals.
    summary = compute_offline_gains(state)
    now_iso = datetime.now(timezone.utc).isoformat()
    if summary["total_units"] > 0:
        apply_offline_gains(state, summary)
        # Persist the delta + reset the seen marker so a refresh doesn't double-credit.
        await db.game_states.update_one(
            {"user_id": user["id"]},
            {"$set": {
                "inventory": state["inventory"],
                "mineral_progress": state["mineral_progress"],
                "stats": state["stats"],
                "xp": state["xp"],
                "last_seen_at": now_iso,
            }},
        )
        state["last_seen_at"] = now_iso
        state["offline_summary"] = summary
    else:
        # No gains — but still bump the seen marker so future calc starts from now.
        await db.game_states.update_one(
            {"user_id": user["id"]}, {"$set": {"last_seen_at": now_iso}}
        )
        state["last_seen_at"] = now_iso
        state["offline_summary"] = None
    return state

@api_router.put("/game/state")
async def save_state(payload: GameStateIn, user: dict = Depends(get_current_user)):
    update_doc = payload.model_dump()
    now_iso = datetime.now(timezone.utc).isoformat()
    update_doc["updated_at"] = now_iso
    # Refresh the offline-mining marker on every successful save so the gap is measured
    # from the last meaningful client activity, not from the previous get_state.
    update_doc["last_seen_at"] = now_iso
    await db.game_states.update_one(
        {"user_id": user["id"]},
        {"$set": update_doc},
        upsert=True,
    )
    return {"ok": True}

@api_router.post("/game/reset")
async def reset_state(user: dict = Depends(get_current_user)):
    fresh = new_game_state(user["id"])
    await db.game_states.update_one(
        {"user_id": user["id"]},
        {"$set": fresh},
        upsert=True,
    )
    fresh.pop("_id", None)
    return fresh

@api_router.get("/leaderboard")
async def leaderboard(limit: int = 10):
    pipeline = [
        {"$lookup": {"from": "users", "localField": "user_id", "foreignField": "id", "as": "user"}},
        {"$unwind": "$user"},
        {"$project": {"_id": 0, "username": "$user.username", "level": 1, "xp": 1, "coins": 1, "total_mined": "$stats.total_mined"}},
        {"$sort": {"level": -1, "xp": -1}},
        {"$limit": limit},
    ]
    rows = await db.game_states.aggregate(pipeline).to_list(limit)
    return rows

@api_router.get("/")
async def root():
    return {"message": "Mining Game API"}

# ----------------- Startup -----------------
@app.on_event("startup")
async def on_startup():
    # `id` is the Firebase uid (no longer a UUID). Email is optional now.
    # Drop the legacy unique index on `email` if it exists (multiple Firebase
    # users may have an empty `email` field and would collide).
    try:
        await db.users.drop_index("email_1")
    except Exception:
        pass
    await db.users.create_index("id", unique=True)
    await db.game_states.create_index("user_id", unique=True)

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

# ============================================================================
# GOOGLE PLAY BILLING — Gem packs (server-side purchase verification)
# ----------------------------------------------------------------------------
# The Android app uses Google Play Billing Library v8 to start a purchase flow
# from inside the Play Store. After a successful purchase, the app sends the
# {product_id, purchase_token} pair here, and the backend validates it against
# the Google Play Developer API before crediting gems.
#
# CONFIG: place a Service Account JSON under /app/backend/google_play_sa.json
# (path overridable via GOOGLE_PLAY_SA_JSON env var). Path is read at request
# time so you can drop the file in and reload nothing.
# ============================================================================

# Server-defined Play SKUs (Product IDs). The Android app must declare these
# in Play Console as MANAGED (one-time) products.
PLAY_PRODUCTS = {
    "gems_starter":  {"gems": 100,   "label": "Starter Pack"},
    "gems_miner":    {"gems": 500,   "label": "Miner Pack"},
    "gems_tycoon":   {"gems": 1500,  "label": "Tycoon Pack"},
    "gems_magnate":  {"gems": 5000,  "label": "Magnate Pack"},
}

ANDROID_PACKAGE_NAME = os.environ.get('ANDROID_PACKAGE_NAME', 'com.minadiction.game')

class PlayVerifyBody(BaseModel):
    product_id: str
    purchase_token: str

@api_router.get("/payments/products")
async def list_products():
    # Public catalogue — only IDs and gem amounts. Prices come from Play Store.
    return [{"id": k, **v} for k, v in PLAY_PRODUCTS.items()]

async def _verify_with_google_play(product_id: str, purchase_token: str) -> dict:
    """Validate a purchase token against Google Play Developer API.
    Returns {ok: bool, purchaseState: int|None, raw: dict|None, error: str|None}.
    Falls back to {ok: True, skipped: True} if no Service Account is configured
    (so test builds work). NEVER ship to production without the JSON in place.
    """
    sa_path = os.environ.get('GOOGLE_PLAY_SA_JSON', str(ROOT_DIR / 'google_play_sa.json'))
    if not os.path.exists(sa_path):
        # Test mode — no Service Account on disk yet
        return {"ok": True, "skipped": True, "raw": None}
    try:
        from google.oauth2 import service_account  # type: ignore
        from googleapiclient.discovery import build  # type: ignore
    except ImportError:
        return {"ok": False, "error": "google-api-python-client not installed"}
    try:
        credentials = service_account.Credentials.from_service_account_file(
            sa_path,
            scopes=["https://www.googleapis.com/auth/androidpublisher"],
        )
        service = build("androidpublisher", "v3", credentials=credentials, cache_discovery=False)
        result = service.purchases().products().get(
            packageName=ANDROID_PACKAGE_NAME,
            productId=product_id,
            token=purchase_token,
        ).execute()
        # purchaseState: 0=Purchased, 1=Canceled, 2=Pending
        state = result.get("purchaseState")
        return {"ok": state == 0, "purchaseState": state, "raw": result}
    except Exception as e:
        return {"ok": False, "error": str(e)}

@api_router.post("/payments/play/verify")
async def verify_play_purchase(body: PlayVerifyBody, user: dict = Depends(get_current_user)):
    if body.product_id not in PLAY_PRODUCTS:
        raise HTTPException(400, "Invalid product")
    # Idempotency: each purchase_token can only credit ONCE, even on retry.
    existing = await db.play_purchases.find_one({"_id": body.purchase_token})
    if existing and existing.get("credited"):
        return {"ok": True, "already_credited": True, "gems": existing.get("gems_credited", 0)}
    # If a different user already used this token → reject
    if existing and existing.get("user_id") != user["id"]:
        raise HTTPException(403, "Purchase already claimed by another account")
    verdict = await _verify_with_google_play(body.product_id, body.purchase_token)
    if not verdict.get("ok"):
        # Log the failure for inspection
        await db.play_purchases.update_one(
            {"_id": body.purchase_token},
            {"$set": {
                "user_id": user["id"],
                "product_id": body.product_id,
                "credited": False,
                "verdict": verdict,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }},
            upsert=True,
        )
        raise HTTPException(402, f"Purchase verification failed: {verdict.get('error') or verdict.get('purchaseState')}")
    gems = PLAY_PRODUCTS[body.product_id]["gems"]
    # NOTE: Gem credit is applied client-side to Firestore. Backend only
    # validates the purchase token + maintains an idempotency record.
    await db.play_purchases.update_one(
        {"_id": body.purchase_token},
        {"$set": {
            "user_id": user["id"],
            "product_id": body.product_id,
            "gems_credited": gems,
            "credited": True,
            "credited_at": datetime.now(timezone.utc).isoformat(),
            "verdict_skipped": verdict.get("skipped", False),
        }},
        upsert=True,
    )
    return {"ok": True, "gems_credited": gems, "skipped_verification": verdict.get("skipped", False)}

# ============================================================================
# REWARDED ADS — User can claim 5 free gems by watching an ad. Cooldown 10m.
# Trust model: client claims after watching. AdMob's server-side verification
# can be wired later via a hash callback URL (see ANDROID_RELEASE_CHECKLIST).
# ============================================================================
AD_REWARD_GEMS = 5
AD_REWARD_COOLDOWN_S = 10 * 60  # 10 minutes
AD_MAX_PER_DAY = 20             # max rewarded ads per UTC day
AD_LEVEL_BONUS_THRESHOLD = 7    # at lvl 7 the reward starts scaling

def _ad_reward_for_level(level: int) -> int:
    """Reward = 5 + max(0, level - 6).
    Lv1..6 = 5 gems. Lv7 = 6, Lv8 = 7, … Lv50 = 49, Lv100 = 99.
    """
    return AD_REWARD_GEMS + max(0, int(level or 1) - (AD_LEVEL_BONUS_THRESHOLD - 1))

@api_router.get("/ads/reward/status")
async def ad_reward_status(request: Request, user: dict = Depends(get_current_user)):
    doc = await db.ad_rewards.find_one({"_id": user["id"]})
    now = datetime.now(timezone.utc)
    # Client passes the current player level via ?level= so we can preview the
    # next reward without round-tripping Firestore.
    try:
        level = int(request.query_params.get("level") or 1)
    except (TypeError, ValueError):
        level = 1
    next_reward = _ad_reward_for_level(level)
    # Daily counter: reset if last_claim was on a different UTC day.
    today = now.strftime("%Y-%m-%d")
    claims_today = 0
    if doc:
        if doc.get("counter_date") == today:
            claims_today = int(doc.get("claims_today") or 0)
    ads_left_today = max(0, AD_MAX_PER_DAY - claims_today)
    ready_at = doc.get("ready_at") if doc else None
    if not ready_at:
        return {"ready": ads_left_today > 0, "seconds_left": 0,
                "next_reward_gems": next_reward,
                "ads_left_today": ads_left_today,
                "ads_max_per_day": AD_MAX_PER_DAY}
    if isinstance(ready_at, str):
        try:
            ready_at = datetime.fromisoformat(ready_at)
        except Exception:
            return {"ready": ads_left_today > 0, "seconds_left": 0,
                    "next_reward_gems": next_reward,
                    "ads_left_today": ads_left_today,
                    "ads_max_per_day": AD_MAX_PER_DAY}
    diff = (ready_at - now).total_seconds()
    if diff <= 0:
        return {"ready": ads_left_today > 0, "seconds_left": 0,
                "next_reward_gems": next_reward,
                "ads_left_today": ads_left_today,
                "ads_max_per_day": AD_MAX_PER_DAY}
    return {"ready": False, "seconds_left": int(diff),
            "next_reward_gems": next_reward,
            "ads_left_today": ads_left_today,
            "ads_max_per_day": AD_MAX_PER_DAY}

@api_router.post("/ads/reward/claim")
async def ad_reward_claim(request: Request, user: dict = Depends(get_current_user)):
    doc = await db.ad_rewards.find_one({"_id": user["id"]})
    now = datetime.now(timezone.utc)
    today = now.strftime("%Y-%m-%d")
    # Per-day cap
    claims_today = 0
    counter_date = today
    if doc:
        if doc.get("counter_date") == today:
            claims_today = int(doc.get("claims_today") or 0)
        else:
            counter_date = today
        if claims_today >= AD_MAX_PER_DAY:
            raise HTTPException(429, f"Daily ad limit reached ({AD_MAX_PER_DAY})")
        ready_at = doc.get("ready_at")
        if isinstance(ready_at, str):
            try: ready_at = datetime.fromisoformat(ready_at)
            except Exception: ready_at = None
        if ready_at and ready_at > now:
            raise HTTPException(429, "Cooldown active")
    # Client passes current level via ?level= ; backend trusts it for reward scaling.
    try:
        level = int(request.query_params.get("level") or 1)
    except (TypeError, ValueError):
        level = 1
    reward = _ad_reward_for_level(level)
    next_ready = (now + timedelta(seconds=AD_REWARD_COOLDOWN_S)).isoformat()
    # Gem credit applied client-side to Firestore — backend only enforces cooldown + cap.
    await db.ad_rewards.update_one(
        {"_id": user["id"]},
        {"$set": {
            "ready_at": next_ready,
            "last_claim_at": now.isoformat(),
            "counter_date": counter_date,
            "claims_today": claims_today + 1,
        }},
        upsert=True,
    )
    return {
        "ok": True,
        "gems_credited": reward,
        "next_ready_at": next_ready,
        "ads_left_today": max(0, AD_MAX_PER_DAY - claims_today - 1),
        "ads_max_per_day": AD_MAX_PER_DAY,
    }

# ============================================================================
# DAILY LOGIN STREAK — Player can claim +♦ once per UTC day. Streak progresses
# day 1→7 within a "cycle", then resets to day 1 but with cycle_count++ so
# day 7 rewards scale per cycle. Missing a day breaks the streak (back to 0).
# ============================================================================
# Reward per streak day (♦ gems). Day 7 is a "bonus" tier whose value scales
# by cycle_count. Players cannot claim twice in the same UTC day.
DAILY_REWARDS = [5, 10, 20, 30, 50, 75]          # days 1..6
DAILY_DAY7_BY_CYCLE = [200, 300, 500, 1000]      # cycle 1, 2, 3, 4+

def _today_utc() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")

def _yesterday_utc() -> str:
    return (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")

def _compute_next_streak(streak: dict) -> dict:
    """Return the streak state if the player claimed RIGHT NOW.
    - First claim ever (or after a break > 1 day): streak = 1.
    - Consecutive day: streak += 1 (resets to 1 after day 7, cycle_count += 1).
    - Same day: not allowed (caller checks).
    """
    today = _today_utc()
    yesterday = _yesterday_utc()
    last = (streak or {}).get("last_claim_date")
    cur = int((streak or {}).get("current_streak") or 0)
    cycle = int((streak or {}).get("cycle_count") or 0)
    if last == yesterday and cur >= 1:
        new = cur + 1 if cur < 7 else 1
        new_cycle = cycle + 1 if cur >= 7 else cycle
    else:
        new = 1
        new_cycle = cycle
    return {"current_streak": new, "last_claim_date": today, "cycle_count": new_cycle}

def _streak_reward_for(day: int, cycle_count: int) -> int:
    if day <= 0:
        return 0
    if day <= 6:
        return DAILY_REWARDS[day - 1]
    idx = min(cycle_count, len(DAILY_DAY7_BY_CYCLE) - 1)
    return DAILY_DAY7_BY_CYCLE[idx]

@api_router.get("/daily/status")
async def daily_status(user: dict = Depends(get_current_user)):
    # Daily streak lives in its own collection (keyed by Firebase uid). Game
    # state proper is in Firestore — backend only tracks the streak counter.
    doc = await db.daily_streaks.find_one({"_id": user["id"]})
    streak = (doc or {}).get("streak") or dict(DEFAULT_DAILY_STREAK)
    today = _today_utc()
    claimed_today = streak.get("last_claim_date") == today
    cur = int(streak.get("current_streak") or 0)
    cycle = int(streak.get("cycle_count") or 0)
    # Next "day index" the player will land on if they claim now
    if claimed_today:
        next_day = cur
    else:
        last = streak.get("last_claim_date")
        if last == _yesterday_utc() and cur >= 1:
            next_day = cur + 1 if cur < 7 else 1
        else:
            next_day = 1
    # Rewards table for the upcoming cycle (so UI shows all 7 days)
    upcoming_cycle = cycle + (1 if (cur >= 7 and not claimed_today) else 0)
    rewards = [
        {"day": d, "gems": _streak_reward_for(d, upcoming_cycle), "is_bonus": d == 7}
        for d in range(1, 8)
    ]
    return {
        "current_streak": cur,
        "last_claim_date": streak.get("last_claim_date"),
        "cycle_count": cycle,
        "claimed_today": claimed_today,
        "next_day": next_day,
        "next_reward": _streak_reward_for(next_day, upcoming_cycle if next_day == 7 else cycle),
        "rewards_table": rewards,
    }

@api_router.post("/daily/claim")
async def daily_claim(user: dict = Depends(get_current_user)):
    doc = await db.daily_streaks.find_one({"_id": user["id"]})
    streak = (doc or {}).get("streak") or dict(DEFAULT_DAILY_STREAK)
    today = _today_utc()
    if streak.get("last_claim_date") == today:
        raise HTTPException(409, "Already claimed today")
    new_streak = _compute_next_streak(streak)
    gems_reward = _streak_reward_for(new_streak["current_streak"], new_streak["cycle_count"])
    # Persist streak counter only — gem credit is applied client-side to Firestore.
    await db.daily_streaks.update_one(
        {"_id": user["id"]},
        {"$set": {"streak": new_streak}},
        upsert=True,
    )
    return {
        "ok": True,
        "day": new_streak["current_streak"],
        "gems_credited": gems_reward,
        "streak": new_streak,
    }

# ----------------- Mount -----------------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)
