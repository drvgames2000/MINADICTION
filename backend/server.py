from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import uuid
import jwt
import bcrypt
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, List

from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

# ----------------- DB ------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ----------------- App -----------------
app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGO = "HS256"
JWT_EXP_DAYS = 30

# ----------------- Helpers -----------------
def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ----------------- Models -----------------
class RegisterReq(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    username: str = Field(min_length=2, max_length=24)

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class AuthResp(BaseModel):
    token: str
    user: dict

MINERAL_KEYS = ["coal", "copper", "iron", "silver", "gold", "platinum", "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal"]
RARITY_KEYS = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "heroic", "divine", "ultimate"]
DEFAULT_INVENTORY = {k: 0 for k in MINERAL_KEYS}
DEFAULT_PROGRESS = {k: 0 for k in MINERAL_KEYS}
DEFAULT_AUTOMINE = {k: 0 for k in MINERAL_KEYS}
DEFAULT_RARITY_MINED = {k: 0 for k in RARITY_KEYS}
DEFAULT_RELICS = {"super_coal_pickaxe": 0, "copper_gear": 0, "knowledge_helmet": 0, "gran_veta": 0}
DEFAULT_EXTRACTORS = {k: 0 for k in MINERAL_KEYS}
DEFAULT_HAND_MINE_COUNT = {k: 0 for k in MINERAL_KEYS}
DEFAULT_SKILLS = {"hitomania": 0, "prisa_minera": 0, "super_value": 0}
DEFAULT_UPGRADES = {"spawn_speed": 0, "fortune": 0, "magic_mine": 0}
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
        "inventory": dict(DEFAULT_INVENTORY),
        "mineral_progress": dict(DEFAULT_PROGRESS),
        "automine": dict(DEFAULT_AUTOMINE),
        "upgrades": dict(DEFAULT_UPGRADES),
        "relics": dict(DEFAULT_RELICS),
        "pinned_relic": None,
        "sell_locks": {},
        "extractors": dict(DEFAULT_EXTRACTORS),
        "hand_mine_count": dict(DEFAULT_HAND_MINE_COUNT),
        "gems": 0,
        "skills": dict(DEFAULT_SKILLS),
        "stats": {**DEFAULT_STATS, "rarity_mined": dict(DEFAULT_RARITY_MINED)},
        "achievements": [],
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

class GameStateIn(BaseModel):
    level: int
    xp: int
    coins: int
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
    skills: Dict[str, int] = {}

# ----------------- Auth Routes -----------------
@api_router.post("/auth/register", response_model=AuthResp)
async def register(req: RegisterReq):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "username": req.username,
        "password_hash": hash_password(req.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    await db.game_states.insert_one(new_game_state(user_id))
    token = create_token(user_id, email)
    return {"token": token, "user": {"id": user_id, "email": email, "username": req.username}}

@api_router.post("/auth/login", response_model=AuthResp)
async def login(req: LoginReq):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["id"], email)
    return {"token": token, "user": {"id": user["id"], "email": email, "username": user["username"]}}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "email": user["email"], "username": user["username"]}

# ----------------- Game Routes -----------------
@api_router.get("/game/state")
async def get_state(user: dict = Depends(get_current_user)):
    state = await db.game_states.find_one({"user_id": user["id"]}, {"_id": 0})
    if not state:
        state = new_game_state(user["id"])
        await db.game_states.insert_one(state)
        state = await db.game_states.find_one({"user_id": user["id"]}, {"_id": 0})
    return state

@api_router.put("/game/state")
async def save_state(payload: GameStateIn, user: dict = Depends(get_current_user)):
    update_doc = payload.model_dump()
    update_doc["updated_at"] = datetime.now(timezone.utc).isoformat()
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
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.game_states.create_index("user_id", unique=True)

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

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
