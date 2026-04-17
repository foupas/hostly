"""Authentication: JWT email/password + Emergent-managed Google OAuth.
Users unified in a single `users` collection. Sessions use httpOnly cookies.
"""
from __future__ import annotations
import os
import uuid
import bcrypt
import jwt
import requests
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, Response, HTTPException, Depends
from typing import Optional

from models import RegisterInput, LoginInput, User

JWT_ALGO = "HS256"
ACCESS_TTL_MIN = 60 * 24  # 24h, generous for admin use
REFRESH_TTL_DAYS = 30


def _secret() -> str:
    return os.environ["JWT_SECRET"]


def _hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def _verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def _create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TTL_MIN),
    }
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGO)


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TTL_MIN * 60,
        path="/",
    )


def _clear_auth_cookie(response: Response) -> None:
    response.delete_cookie("access_token", path="/")


def build_auth_router(db):
    router = APIRouter(prefix="/auth", tags=["auth"])

    async def _current_user(request: Request) -> dict:
        token = request.cookies.get("access_token")
        if not token:
            auth = request.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:]
        if not token:
            raise HTTPException(status_code=401, detail="Not authenticated")
        try:
            payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGO])
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("password_hash", None)
        return user

    @router.post("/register")
    async def register(body: RegisterInput, response: Response):
        email = body.email.lower().strip()
        if await db.users.find_one({"email": email}, {"_id": 0}):
            raise HTTPException(status_code=400, detail="Email already registered")
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        org_id = f"org_{uuid.uuid4().hex[:12]}"
        now = datetime.now(timezone.utc).isoformat()
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": body.name,
            "role": "owner",
            "auth_provider": "email",
            "password_hash": _hash_password(body.password),
            "org_id": org_id,
            "created_at": now,
        })
        await db.organizations.insert_one({
            "id": org_id,
            "name": body.org_name or f"{body.name}'s workspace",
            "owner_user_id": user_id,
            "created_at": now,
        })
        token = _create_access_token(user_id, email)
        _set_auth_cookie(response, token)
        return {
            "user_id": user_id,
            "email": email,
            "name": body.name,
            "role": "owner",
            "org_id": org_id,
            "auth_provider": "email",
        }

    @router.post("/login")
    async def login(body: LoginInput, response: Response):
        email = body.email.lower().strip()
        user = await db.users.find_one({"email": email}, {"_id": 0})
        if not user or not user.get("password_hash"):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        if not _verify_password(body.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = _create_access_token(user["user_id"], email)
        _set_auth_cookie(response, token)
        user.pop("password_hash", None)
        return user

    @router.post("/logout")
    async def logout(response: Response):
        _clear_auth_cookie(response)
        return {"ok": True}

    @router.get("/me")
    async def me(user: dict = Depends(_current_user)):
        return user

    # ============ Emergent Google OAuth ============
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    @router.post("/google/session")
    async def google_session(request: Request, response: Response):
        """Exchange Emergent session_id (from URL hash) for a unified JWT session.
        The frontend calls this after Emergent auth redirects back with #session_id=...
        """
        body = await request.json()
        session_id = body.get("session_id")
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id required")
        try:
            r = requests.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id},
                timeout=15,
            )
            r.raise_for_status()
            data = r.json()
        except Exception as e:
            raise HTTPException(status_code=401, detail=f"Google session exchange failed: {e}")

        email = (data.get("email") or "").lower().strip()
        name = data.get("name") or email.split("@")[0]
        picture = data.get("picture") or ""
        if not email:
            raise HTTPException(status_code=401, detail="Google session missing email")

        existing = await db.users.find_one({"email": email}, {"_id": 0})
        if existing:
            user_id = existing["user_id"]
            org_id = existing.get("org_id")
            if not org_id:
                org_id = f"org_{uuid.uuid4().hex[:12]}"
                await db.organizations.insert_one({
                    "id": org_id,
                    "name": f"{name}'s workspace",
                    "owner_user_id": user_id,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                })
                await db.users.update_one({"user_id": user_id}, {"$set": {"org_id": org_id, "picture": picture}})
            role = existing.get("role", "owner")
        else:
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            org_id = f"org_{uuid.uuid4().hex[:12]}"
            now = datetime.now(timezone.utc).isoformat()
            await db.users.insert_one({
                "user_id": user_id,
                "email": email,
                "name": name,
                "role": "owner",
                "auth_provider": "google",
                "picture": picture,
                "org_id": org_id,
                "created_at": now,
            })
            await db.organizations.insert_one({
                "id": org_id,
                "name": f"{name}'s workspace",
                "owner_user_id": user_id,
                "created_at": now,
            })
            role = "owner"

        token = _create_access_token(user_id, email)
        _set_auth_cookie(response, token)
        return {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": role,
            "org_id": org_id,
            "auth_provider": "google",
        }

    return router, _current_user


async def seed_admin(db):
    """Idempotent admin seed."""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@hospitality.app").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email}, {"_id": 0})
    now = datetime.now(timezone.utc).isoformat()
    if existing is None:
        user_id = "user_admin_seed01"
        org_id = "org_admin_seed01"
        await db.users.insert_one({
            "user_id": user_id,
            "email": admin_email,
            "name": "Platform Admin",
            "role": "superadmin",
            "auth_provider": "email",
            "password_hash": _hash_password(admin_password),
            "org_id": org_id,
            "created_at": now,
        })
        await db.organizations.insert_one({
            "id": org_id,
            "name": "Demo Hospitality Group",
            "owner_user_id": user_id,
            "created_at": now,
        })
        return user_id, org_id
    # Update password if env changed
    if existing.get("password_hash") and not _verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email}, {"$set": {"password_hash": _hash_password(admin_password)}}
        )
    org_id = existing.get("org_id")
    if not org_id:
        org_id = "org_admin_seed01"
        await db.organizations.update_one(
            {"id": org_id},
            {"$setOnInsert": {
                "id": org_id,
                "name": "Demo Hospitality Group",
                "owner_user_id": existing["user_id"],
                "created_at": now,
            }},
            upsert=True,
        )
        await db.users.update_one({"email": admin_email}, {"$set": {"org_id": org_id}})
    return existing["user_id"], org_id
