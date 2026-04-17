"""Seed demo data: 3 demo properties for the seeded admin org."""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Dict, Any

from templates import TEMPLATES


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _slugify(s: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in s.lower()).strip("-")


async def _create_property_from_template(db, org_id: str, name: str, template_key: str) -> str:
    """Create a property from preset template; returns property_id."""
    tpl = TEMPLATES[template_key]
    pid = f"prop_{uuid.uuid4().hex[:12]}"
    slug = _slugify(name) + "-" + uuid.uuid4().hex[:4]
    now = _now()
    prop = {
        "id": pid,
        "org_id": org_id,
        "slug": slug,
        "template_type": tpl["template_type"],
        "name": name,
        "type": tpl["type"],
        "short_description": tpl["short_description"],
        "full_description": tpl["full_description"],
        "logo_url": "",
        "hero_url": "",
        "gallery": [],
        "contact": tpl["contact"],
        "timezone": tpl["timezone"],
        "policies": tpl["policies"],
        "amenities": tpl["amenities"],
        "nearby": tpl["nearby"],
        "transfers": tpl["transfers"],
        "ai": tpl["ai"],
        "status": "published",
        "wizard_step": 8,
        "created_at": now,
        "updated_at": now,
    }
    await db.properties.insert_one(prop)
    for r in tpl["rooms"]:
        await db.room_types.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **r})
    for f in tpl["faqs"]:
        await db.faq_items.insert_one({"id": str(uuid.uuid4()), "property_id": pid, "language": "en", **f})
    for u in tpl["upsells"]:
        await db.upsell_offers.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **u})
    for t in tpl["templates"]:
        await db.message_templates.insert_one({"id": str(uuid.uuid4()), "property_id": pid, **t})
    return pid


async def _create_demo_lead(db, property_id: str, name: str, email: str, status: str):
    await db.leads.insert_one({
        "id": f"lead_{uuid.uuid4().hex[:10]}",
        "property_id": property_id,
        "conversation_id": None,
        "check_in": "2026-03-15",
        "check_out": "2026-03-20",
        "guests": 2,
        "room_preference": "Any",
        "name": name,
        "phone": "+1 555 0100",
        "email": email,
        "special_requests": "Late arrival around 22:00.",
        "status": status,
        "notes": "",
        "created_at": _now(),
    })


async def _create_demo_conversation(db, property_id: str):
    conv_id = f"conv_{uuid.uuid4().hex[:10]}"
    await db.conversations.insert_one({
        "id": conv_id,
        "property_id": property_id,
        "guest_name": "Sarah Johnson",
        "guest_email": "sarah@example.com",
        "channel": "web_widget",
        "status": "open",
        "ai_enabled": True,
        "language": "en",
        "mode": "faq",
        "created_at": _now(),
        "last_message_at": _now(),
        "needs_review": False,
    })
    msgs = [
        ("guest", "Hi! What time is check-in?"),
        ("ai", "Check-in is from 15:00. Let me know if you need anything else!"),
        ("guest", "Is parking available?"),
        ("ai", "Yes — free private parking for up to 2 cars is available."),
    ]
    for sender, text in msgs:
        await db.messages.insert_one({
            "id": str(uuid.uuid4()),
            "conversation_id": conv_id,
            "property_id": property_id,
            "sender": sender,
            "text": text,
            "mode": "faq",
            "created_at": _now(),
        })


async def seed_demo(db, org_id: str):
    """Idempotent: only seeds if org has no properties."""
    existing = await db.properties.count_documents({"org_id": org_id})
    if existing > 0:
        return
    villa_id = await _create_property_from_template(db, org_id, "Villa Aurora", "villa")
    hotel_id = await _create_property_from_template(db, org_id, "Casa Lumen Boutique", "boutique_hotel")
    apt_id = await _create_property_from_template(db, org_id, "Central Studio 42", "apartment")

    await _create_demo_lead(db, villa_id, "Marco Rossi", "marco@example.com", "new")
    await _create_demo_lead(db, villa_id, "Anna Weber", "anna@example.com", "hot")
    await _create_demo_lead(db, hotel_id, "James Chen", "james@example.com", "pending_follow_up")
    await _create_demo_lead(db, apt_id, "Lucia Gomez", "lucia@example.com", "contacted")

    await _create_demo_conversation(db, villa_id)
    await _create_demo_conversation(db, hotel_id)
