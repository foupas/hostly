"""Hospitality AI Employee — multi-tenant SaaS backend."""
from __future__ import annotations
from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import os
import uuid
import json
import logging
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, APIRouter, Depends, HTTPException, UploadFile, File, Response, Header, Query, Request
from fastapi.responses import Response as FastAPIResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from models import (
    PropertyPatch, DuplicateInput, CreateFromTemplateInput, ImportConfigInput,
    RoomType, FaqItem, UpsellOffer, MessageTemplate, Lead, LeadPatch,
    WidgetSendInput, HumanReplyInput,
)
from auth import build_auth_router, seed_admin
from storage import init_storage, upload_image, get_object, MIME
from templates import TEMPLATES, blank_template
from seed import seed_demo, _slugify
from ai import build_system_prompt, generate_reply

# ============ setup ============
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Hospitality AI Employee")
api = APIRouter(prefix="/api")

auth_router, current_user_dep = build_auth_router(db)
api.include_router(auth_router)


# ============ helpers ============
def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def require_property(property_id: str, user: dict) -> dict:
    prop = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if user.get("role") != "superadmin" and prop.get("org_id") != user.get("org_id"):
        raise HTTPException(status_code=403, detail="Forbidden")
    return prop


# ============ health ============
@api.get("/")
async def root():
    return {"status": "ok", "app": "hospitality-ai-employee"}


@api.get("/health")
async def health():
    return {"ok": True, "time": _now_iso()}


# ============ organizations ============
@api.get("/orgs/me")
async def my_org(user: dict = Depends(current_user_dep)):
    org = await db.organizations.find_one({"id": user.get("org_id")}, {"_id": 0})
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


# ============ properties ============
@api.get("/properties")
async def list_properties(user: dict = Depends(current_user_dep)):
    q = {} if user.get("role") == "superadmin" else {"org_id": user.get("org_id")}
    items = await db.properties.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.post("/properties")
async def create_property(body: CreateFromTemplateInput, user: dict = Depends(current_user_dep)):
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name required")
    org_id = user.get("org_id")
    if not org_id:
        raise HTTPException(status_code=400, detail="User has no org")

    if body.template == "blank":
        tpl_data = blank_template(name)
        rooms, faqs, upsells, tpls = [], [], [], []
    elif body.template in TEMPLATES:
        tpl = TEMPLATES[body.template]
        tpl_data = {k: tpl[k] for k in ["template_type", "type", "short_description", "full_description", "timezone", "contact", "policies", "amenities", "nearby", "transfers", "ai"]}
        rooms = tpl["rooms"]
        faqs = tpl["faqs"]
        upsells = tpl["upsells"]
        tpls = tpl["templates"]
    else:
        raise HTTPException(status_code=400, detail="Unknown template")

    pid = f"prop_{uuid.uuid4().hex[:12]}"
    slug = _slugify(name) + "-" + uuid.uuid4().hex[:4]
    now = _now_iso()
    prop = {
        "id": pid,
        "org_id": org_id,
        "slug": slug,
        "name": name,
        "logo_url": "",
        "hero_url": "",
        "gallery": [],
        "status": "draft",
        "wizard_step": 1,
        "created_at": now,
        "updated_at": now,
        **tpl_data,
    }
    await db.properties.insert_one(prop)
    for r in rooms:
        await db.room_types.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **r})
    for f in faqs:
        await db.faq_items.insert_one({"id": str(uuid.uuid4()), "property_id": pid, "language": "en", **f})
    for u in upsells:
        await db.upsell_offers.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **u})
    for t in tpls:
        await db.message_templates.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **t})
    prop.pop("_id", None)
    return prop


@api.post("/properties/duplicate")
async def duplicate_property(body: DuplicateInput, user: dict = Depends(current_user_dep)):
    src = await require_property(body.source_property_id, user)
    pid = f"prop_{uuid.uuid4().hex[:12]}"
    slug = _slugify(body.new_name) + "-" + uuid.uuid4().hex[:4]
    now = _now_iso()
    new = {**src, "id": pid, "slug": slug, "name": body.new_name, "status": "draft",
           "wizard_step": 1, "created_at": now, "updated_at": now}
    new.pop("_id", None)
    if not body.copy_branding:
        new["logo_url"] = ""
        new["hero_url"] = ""
        new["gallery"] = []
    if not body.copy_policies:
        new["policies"] = {}
    if not body.copy_languages and "ai" in new and isinstance(new["ai"], dict):
        new["ai"] = {**new["ai"], "supported_languages": ["en"], "default_language": "en"}
    await db.properties.insert_one(new)

    if body.copy_rooms:
        rooms = await db.room_types.find({"property_id": src["id"]}, {"_id": 0}).to_list(200)
        for r in rooms:
            await db.room_types.insert_one({**r, "id": str(uuid.uuid4()), "property_id": pid})
    if body.copy_faq:
        faqs = await db.faq_items.find({"property_id": src["id"]}, {"_id": 0}).to_list(500)
        for f in faqs:
            await db.faq_items.insert_one({**f, "id": str(uuid.uuid4()), "property_id": pid})
    if body.copy_templates:
        tpls = await db.message_templates.find({"property_id": src["id"]}, {"_id": 0}).to_list(200)
        for t in tpls:
            await db.message_templates.insert_one({**t, "id": str(uuid.uuid4()), "property_id": pid})
        ups = await db.upsell_offers.find({"property_id": src["id"]}, {"_id": 0}).to_list(200)
        for u in ups:
            await db.upsell_offers.insert_one({**u, "id": str(uuid.uuid4()), "property_id": pid})

    new.pop("_id", None)
    return new


@api.get("/properties/{property_id}")
async def get_property(property_id: str, user: dict = Depends(current_user_dep)):
    return await require_property(property_id, user)


@api.patch("/properties/{property_id}")
async def update_property(property_id: str, body: PropertyPatch, user: dict = Depends(current_user_dep)):
    await require_property(property_id, user)
    updates = {k: (v.model_dump() if hasattr(v, "model_dump") else v) for k, v in body.model_dump(exclude_unset=True).items()}
    updates["updated_at"] = _now_iso()
    await db.properties.update_one({"id": property_id}, {"$set": updates})
    return await db.properties.find_one({"id": property_id}, {"_id": 0})


@api.delete("/properties/{property_id}")
async def delete_property(property_id: str, user: dict = Depends(current_user_dep)):
    await require_property(property_id, user)
    await db.properties.delete_one({"id": property_id})
    await db.room_types.delete_many({"property_id": property_id})
    await db.faq_items.delete_many({"property_id": property_id})
    await db.upsell_offers.delete_many({"property_id": property_id})
    await db.message_templates.delete_many({"property_id": property_id})
    await db.conversations.delete_many({"property_id": property_id})
    await db.messages.delete_many({"property_id": property_id})
    await db.leads.delete_many({"property_id": property_id})
    return {"ok": True}


# ============ property export / import ============
@api.get("/properties/{property_id}/export")
async def export_property(property_id: str, user: dict = Depends(current_user_dep)):
    prop = await require_property(property_id, user)
    rooms = await db.room_types.find({"property_id": property_id}, {"_id": 0}).to_list(500)
    faqs = await db.faq_items.find({"property_id": property_id}, {"_id": 0}).to_list(1000)
    upsells = await db.upsell_offers.find({"property_id": property_id}, {"_id": 0}).to_list(500)
    tpls = await db.message_templates.find({"property_id": property_id}, {"_id": 0}).to_list(500)
    safe = {k: v for k, v in prop.items() if k not in ("_id", "org_id", "id", "slug", "created_at", "updated_at")}
    return {
        "version": "1.0",
        "property": safe,
        "rooms": [{k: v for k, v in r.items() if k not in ("id", "property_id")} for r in rooms],
        "faqs": [{k: v for k, v in f.items() if k not in ("id", "property_id")} for f in faqs],
        "upsells": [{k: v for k, v in u.items() if k not in ("id", "property_id")} for u in upsells],
        "templates": [{k: v for k, v in t.items() if k not in ("id", "property_id")} for t in tpls],
    }


@api.post("/properties/import")
async def import_property(body: ImportConfigInput, user: dict = Depends(current_user_dep)):
    cfg = body.config or {}
    prop_cfg = cfg.get("property") or {}
    name = body.new_name or prop_cfg.get("name") or "Imported property"
    pid = f"prop_{uuid.uuid4().hex[:12]}"
    slug = _slugify(name) + "-" + uuid.uuid4().hex[:4]
    now = _now_iso()
    prop = {
        "id": pid,
        "org_id": user.get("org_id"),
        "slug": slug,
        "name": name,
        "logo_url": prop_cfg.get("logo_url", ""),
        "hero_url": prop_cfg.get("hero_url", ""),
        "gallery": prop_cfg.get("gallery", []),
        "status": "draft",
        "wizard_step": 8,
        "created_at": now,
        "updated_at": now,
        "template_type": prop_cfg.get("template_type", "custom"),
        "type": prop_cfg.get("type", "villa"),
        "short_description": prop_cfg.get("short_description", ""),
        "full_description": prop_cfg.get("full_description", ""),
        "timezone": prop_cfg.get("timezone", "UTC"),
        "contact": prop_cfg.get("contact", {}),
        "policies": prop_cfg.get("policies", {}),
        "amenities": prop_cfg.get("amenities", []),
        "nearby": prop_cfg.get("nearby", []),
        "transfers": prop_cfg.get("transfers", ""),
        "ai": prop_cfg.get("ai", {}),
    }
    await db.properties.insert_one(prop)
    for r in cfg.get("rooms", []):
        await db.room_types.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **r})
    for f in cfg.get("faqs", []):
        await db.faq_items.insert_one({"id": str(uuid.uuid4()), "property_id": pid, "language": f.get("language", "en"), **{k: v for k, v in f.items() if k != "language"}})
    for u in cfg.get("upsells", []):
        await db.upsell_offers.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **u})
    for t in cfg.get("templates", []):
        await db.message_templates.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **t})
    prop.pop("_id", None)
    return prop


# ============ rooms / faq / upsells / templates (generic CRUD per property) ============
def _subresource_endpoints(path: str, collection: str):
    @api.get(f"/properties/{{property_id}}/{path}")
    async def _list(property_id: str, user: dict = Depends(current_user_dep)):
        await require_property(property_id, user)
        return await db[collection].find({"property_id": property_id}, {"_id": 0}).to_list(1000)

    @api.post(f"/properties/{{property_id}}/{path}")
    async def _create(property_id: str, body: Dict[str, Any], user: dict = Depends(current_user_dep)):
        await require_property(property_id, user)
        body = dict(body)
        body["id"] = body.get("id") or str(uuid.uuid4())
        body["property_id"] = property_id
        await db[collection].insert_one(body)
        body.pop("_id", None)
        return body

    @api.patch(f"/properties/{{property_id}}/{path}/{{item_id}}")
    async def _update(property_id: str, item_id: str, body: Dict[str, Any], user: dict = Depends(current_user_dep)):
        await require_property(property_id, user)
        body.pop("id", None)
        body.pop("property_id", None)
        await db[collection].update_one({"id": item_id, "property_id": property_id}, {"$set": body})
        return await db[collection].find_one({"id": item_id}, {"_id": 0})

    @api.delete(f"/properties/{{property_id}}/{path}/{{item_id}}")
    async def _delete(property_id: str, item_id: str, user: dict = Depends(current_user_dep)):
        await require_property(property_id, user)
        await db[collection].delete_one({"id": item_id, "property_id": property_id})
        return {"ok": True}


_subresource_endpoints("rooms", "room_types")
_subresource_endpoints("faqs", "faq_items")
_subresource_endpoints("upsells", "upsell_offers")
_subresource_endpoints("templates", "message_templates")


# ============ leads ============
@api.get("/properties/{property_id}/leads")
async def list_leads(property_id: str, user: dict = Depends(current_user_dep)):
    await require_property(property_id, user)
    return await db.leads.find({"property_id": property_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.get("/leads/all")
async def list_all_leads(user: dict = Depends(current_user_dep)):
    q = {}
    if user.get("role") != "superadmin":
        props = await db.properties.find({"org_id": user.get("org_id")}, {"_id": 0, "id": 1}).to_list(500)
        q = {"property_id": {"$in": [p["id"] for p in props]}}
    return await db.leads.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.patch("/leads/{lead_id}")
async def update_lead(lead_id: str, body: LeadPatch, user: dict = Depends(current_user_dep)):
    existing = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Lead not found")
    await require_property(existing["property_id"], user)
    updates = body.model_dump(exclude_unset=True)
    await db.leads.update_one({"id": lead_id}, {"$set": updates})
    return await db.leads.find_one({"id": lead_id}, {"_id": 0})


# ============ conversations / inbox ============
@api.get("/properties/{property_id}/conversations")
async def list_conversations(property_id: str, user: dict = Depends(current_user_dep)):
    await require_property(property_id, user)
    return await db.conversations.find({"property_id": property_id}, {"_id": 0}).sort("last_message_at", -1).to_list(500)


@api.get("/conversations/all")
async def list_all_conversations(user: dict = Depends(current_user_dep)):
    q = {}
    if user.get("role") != "superadmin":
        props = await db.properties.find({"org_id": user.get("org_id")}, {"_id": 0, "id": 1}).to_list(500)
        q = {"property_id": {"$in": [p["id"] for p in props]}}
    return await db.conversations.find(q, {"_id": 0}).sort("last_message_at", -1).to_list(500)


@api.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str, user: dict = Depends(current_user_dep)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await require_property(conv["property_id"], user)
    return conv


@api.get("/conversations/{conversation_id}/messages")
async def get_messages(conversation_id: str, user: dict = Depends(current_user_dep)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await require_property(conv["property_id"], user)
    return await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)


@api.patch("/conversations/{conversation_id}")
async def update_conversation(conversation_id: str, body: Dict[str, Any], user: dict = Depends(current_user_dep)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await require_property(conv["property_id"], user)
    allowed = {k: v for k, v in body.items() if k in ("status", "ai_enabled", "needs_review", "mode", "guest_name", "guest_email")}
    await db.conversations.update_one({"id": conversation_id}, {"$set": allowed})
    return await db.conversations.find_one({"id": conversation_id}, {"_id": 0})


@api.post("/conversations/{conversation_id}/human-reply")
async def human_reply(conversation_id: str, body: HumanReplyInput, user: dict = Depends(current_user_dep)):
    conv = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await require_property(conv["property_id"], user)
    msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conversation_id,
        "property_id": conv["property_id"],
        "sender": "human",
        "text": body.text,
        "mode": conv.get("mode", "faq"),
        "created_at": _now_iso(),
    }
    await db.messages.insert_one(msg)
    await db.conversations.update_one(
        {"id": conversation_id},
        {"$set": {"last_message_at": msg["created_at"], "status": "human_takeover", "ai_enabled": False}},
    )
    msg.pop("_id", None)
    return msg


# ============ PUBLIC chat widget ============
@api.get("/widget/property/{slug}")
async def widget_property(slug: str):
    prop = await db.properties.find_one({"slug": slug}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    # Return only what the widget needs
    return {
        "id": prop["id"],
        "slug": prop["slug"],
        "name": prop["name"],
        "type": prop.get("type"),
        "short_description": prop.get("short_description", ""),
        "logo_url": prop.get("logo_url", ""),
        "widget_greeting": prop.get("widget_greeting", ""),
        "paused": (prop.get("ai") or {}).get("paused", False),
        "supported_languages": (prop.get("ai") or {}).get("supported_languages", ["en"]),
        "default_language": (prop.get("ai") or {}).get("default_language", "en"),
    }


@api.post("/widget/send")
async def widget_send(body: WidgetSendInput):
    prop = await db.properties.find_one({"slug": body.property_slug}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    ai = prop.get("ai") or {}
    lang = body.language or ai.get("default_language") or "en"

    # Ensure conversation
    conv_id = body.conversation_id
    if not conv_id:
        conv_id = f"conv_{uuid.uuid4().hex[:10]}"
        await db.conversations.insert_one({
            "id": conv_id,
            "property_id": prop["id"],
            "guest_name": body.guest_name or "Guest",
            "guest_email": body.guest_email or "",
            "channel": "web_widget",
            "status": "open",
            "ai_enabled": not ai.get("paused", False),
            "language": lang,
            "mode": "faq",
            "created_at": _now_iso(),
            "last_message_at": _now_iso(),
            "needs_review": False,
        })
    else:
        exists = await db.conversations.find_one({"id": conv_id}, {"_id": 0})
        if not exists or exists.get("property_id") != prop["id"]:
            raise HTTPException(status_code=404, detail="Conversation not found")

    now = _now_iso()
    guest_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "property_id": prop["id"],
        "sender": "guest",
        "text": body.text,
        "mode": "faq",
        "created_at": now,
    }
    await db.messages.insert_one(guest_msg)

    conv = await db.conversations.find_one({"id": conv_id}, {"_id": 0})

    # If AI paused / disabled or human takeover → do not reply
    ai_reply_text, mode = None, conv.get("mode", "faq")
    if not conv.get("ai_enabled", True) or conv.get("status") == "human_takeover" or ai.get("paused", False):
        await db.conversations.update_one({"id": conv_id}, {"$set": {"last_message_at": now, "needs_review": True}})
    else:
        rooms = await db.room_types.find({"property_id": prop["id"]}, {"_id": 0}).to_list(200)
        faqs = await db.faq_items.find({"property_id": prop["id"]}, {"_id": 0}).to_list(500)
        upsells = await db.upsell_offers.find({"property_id": prop["id"]}, {"_id": 0}).to_list(200)
        history = await db.messages.find({"conversation_id": conv_id}, {"_id": 0}).sort("created_at", 1).to_list(50)
        system_prompt = build_system_prompt(prop, rooms, faqs, upsells, language=lang)
        ai_reply_text, mode = await generate_reply(conv_id, system_prompt, history[:-1], body.text)

        ai_msg = {
            "id": str(uuid.uuid4()),
            "conversation_id": conv_id,
            "property_id": prop["id"],
            "sender": "ai",
            "text": ai_reply_text,
            "mode": mode,
            "created_at": _now_iso(),
        }
        await db.messages.insert_one(ai_msg)
        needs_review = mode == "escalation"
        await db.conversations.update_one(
            {"id": conv_id},
            {"$set": {"last_message_at": ai_msg["created_at"], "mode": mode, "needs_review": needs_review}},
        )
        if mode == "booking_inquiry":
            existing_lead = await db.leads.find_one({"conversation_id": conv_id}, {"_id": 0})
            if not existing_lead:
                await db.leads.insert_one({
                    "id": f"lead_{uuid.uuid4().hex[:10]}",
                    "property_id": prop["id"],
                    "conversation_id": conv_id,
                    "name": body.guest_name,
                    "email": body.guest_email,
                    "status": "new",
                    "notes": "Auto-created from widget booking inquiry.",
                    "created_at": _now_iso(),
                })

    return {
        "conversation_id": conv_id,
        "guest_message": {"text": body.text, "created_at": now},
        "ai_reply": ai_reply_text,
        "mode": mode,
    }


@api.get("/widget/conversation/{conversation_id}/messages")
async def widget_conversation_messages(conversation_id: str):
    msgs = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return msgs


# ============ upload (images) ============
@api.post("/upload")
async def upload(file: UploadFile = File(...), user: dict = Depends(current_user_dep)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are allowed")
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    try:
        result = upload_image(file.filename or "image", data, user.get("org_id", "unknown"), file.content_type)
    except Exception as e:
        logger.exception("Upload failed")
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")
    storage_path = result.get("path")
    await db.files.insert_one({
        "id": str(uuid.uuid4()),
        "storage_path": storage_path,
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result.get("size"),
        "org_id": user.get("org_id"),
        "is_deleted": False,
        "created_at": _now_iso(),
    })
    # Public URL served via our backend (cookie-authenticated)
    url = f"/api/files/{storage_path}"
    return {"path": storage_path, "url": url, "size": result.get("size")}


@api.get("/files/{full_path:path}")
async def file_download(full_path: str):
    """Public image fetch. We do not put secrets in storage paths; paths are
    UUID-based and treated as unguessable. (Hospitality logos/hero/gallery
    are intentionally public-viewable to be usable in the chat widget.)"""
    rec = await db.files.find_one({"storage_path": full_path, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        data, ct = get_object(full_path)
    except Exception as e:
        logger.exception("File fetch failed")
        raise HTTPException(status_code=500, detail="File fetch failed")
    return FastAPIResponse(content=data, media_type=rec.get("content_type") or ct)


# ============ analytics ============
@api.get("/analytics/overview")
async def analytics_overview(user: dict = Depends(current_user_dep)):
    q_props = {} if user.get("role") == "superadmin" else {"org_id": user.get("org_id")}
    properties = await db.properties.find(q_props, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    prop_ids = [p["id"] for p in properties]
    in_scope = {"property_id": {"$in": prop_ids}} if prop_ids else {"property_id": "__none__"}

    total_props = len(properties)
    total_convs = await db.conversations.count_documents(in_scope)
    total_msgs = await db.messages.count_documents(in_scope)
    total_leads = await db.leads.count_documents(in_scope)
    hot_leads = await db.leads.count_documents({**in_scope, "status": "hot"})
    needs_review = await db.conversations.count_documents({**in_scope, "needs_review": True})

    by_prop = []
    for p in properties:
        by_prop.append({
            "property_id": p["id"],
            "name": p["name"],
            "conversations": await db.conversations.count_documents({"property_id": p["id"]}),
            "leads": await db.leads.count_documents({"property_id": p["id"]}),
        })

    return {
        "total_properties": total_props,
        "total_conversations": total_convs,
        "total_messages": total_msgs,
        "total_leads": total_leads,
        "hot_leads": hot_leads,
        "needs_review": needs_review,
        "by_property": by_prop,
    }


# ============ register router ============
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # cookies sent via custom header token too; API prefix is /api
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # Indexes
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("user_id", unique=True)
        await db.organizations.create_index("id", unique=True)
        await db.properties.create_index("id", unique=True)
        await db.properties.create_index("slug", unique=True)
        await db.properties.create_index("org_id")
        await db.room_types.create_index("property_id")
        await db.faq_items.create_index("property_id")
        await db.upsell_offers.create_index("property_id")
        await db.message_templates.create_index("property_id")
        await db.conversations.create_index("property_id")
        await db.messages.create_index("conversation_id")
        await db.leads.create_index("property_id")
    except Exception as e:
        logger.warning("Index creation warning: %s", e)

    # Seed admin and demo data
    try:
        _, org_id = await seed_admin(db)
        await seed_demo(db, org_id)
    except Exception as e:
        logger.exception("Seeding failed: %s", e)

    # Init object storage (non-blocking)
    try:
        init_storage()
    except Exception as e:
        logger.warning("Storage init skipped: %s", e)


@app.on_event("shutdown")
async def shutdown():
    client.close()
