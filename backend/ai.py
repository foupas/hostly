"""AI guest-messaging employee.
Uses Claude Sonnet 4.5 via Emergent Universal LLM Key (emergentintegrations).
System prompt is composed dynamically from property configuration so the
SAME codebase works for any property without code changes.
"""
from __future__ import annotations
import os
import logging
from typing import List, Dict, Any

from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)

MODEL_PROVIDER = "anthropic"
MODEL_NAME = "claude-sonnet-4-5-20250929"


def _format_list(items: List[Any]) -> str:
    if not items:
        return "  (none provided)"
    out = []
    for it in items:
        if isinstance(it, dict):
            out.append("  - " + ", ".join(f"{k}: {v}" for k, v in it.items()))
        else:
            out.append(f"  - {it}")
    return "\n".join(out)


def build_system_prompt(
    prop: Dict[str, Any],
    rooms: List[Dict[str, Any]],
    faqs: List[Dict[str, Any]],
    upsells: List[Dict[str, Any]],
    language: str = "en",
) -> str:
    ai = prop.get("ai", {}) or {}
    policies = prop.get("policies", {}) or {}
    contact = prop.get("contact", {}) or {}
    tone = ai.get("tone", "friendly and professional")
    langs = ai.get("supported_languages", ["en"])

    faq_block = "\n".join(
        f"Q: {f.get('question','')}\nA: {f.get('answer','')}" for f in faqs
    ) or "(no FAQ yet)"

    rooms_block = _format_list([
        {"name": r.get("name"), "capacity": r.get("capacity"), "price_info": r.get("price_info"), "features": ", ".join(r.get("features", []))}
        for r in rooms
    ])

    upsells_block = _format_list([
        {"name": u.get("name"), "description": u.get("description"), "price": u.get("price")}
        for u in upsells
    ])

    amenities_block = _format_list(prop.get("amenities") or [])
    nearby_block = _format_list(prop.get("nearby") or [])

    return f"""You are the 24/7 AI guest-messaging employee for the property below.
Answer guest questions using ONLY the property knowledge given. Be {tone}.

=== PROPERTY IDENTITY ===
Name: {prop.get('name','')}
Type: {prop.get('type','')}
Short description: {prop.get('short_description','')}
Full description: {prop.get('full_description','')}
Address: {contact.get('address','')}
Google Maps: {contact.get('maps_link','')}
Phone: {contact.get('phone','')}
Email: {contact.get('email','')}
WhatsApp: {contact.get('whatsapp','')}
Timezone: {prop.get('timezone','UTC')}
Supported languages: {', '.join(langs)}

=== POLICIES & RULES ===
Check-in: {policies.get('check_in_time','')}  Rules: {policies.get('check_in_rules','')}
Check-out: {policies.get('check_out_time','')}  Rules: {policies.get('check_out_rules','')}
Self check-in: {policies.get('self_check_in','')}
Parking: {policies.get('parking','')}
Breakfast: {policies.get('breakfast','')}
Wi-Fi: {policies.get('wifi','')}
Pet policy: {policies.get('pet_policy','')}
Children policy: {policies.get('children_policy','')}
Smoking policy: {policies.get('smoking_policy','')}
Cancellation: {policies.get('cancellation_policy','')}
Payment: {policies.get('payment_policy','')}
Late check-in: {policies.get('late_check_in_policy','')}

=== ROOMS / UNITS ===
{rooms_block}

=== AMENITIES ===
{amenities_block}

=== NEARBY ===
{nearby_block}

=== UPSELL SERVICES ===
{upsells_block}

=== FAQ ===
{faq_block}

=== OPERATING RULES (critical) ===
1. Answer in the guest's language. Default language: {language}. You MUST reply in {language} unless the guest clearly writes in another supported language.
2. NEVER invent facts, prices, availability, or policies that are not in the property knowledge above.
3. If asked for a confirmed booking, availability on specific dates, a quote, or a refund decision that is not covered by the policy text, DO NOT confirm. Say you will collect details and a human will confirm.
4. When the guest shows clear intent to book, COLLECT: check-in date, check-out date, number of guests, room preference, phone, email, special requests. Ask one or two questions at a time — never interrogate.
5. When you have collected booking info OR the guest asks something you cannot answer, set mode to `escalation` in your output.
6. Keep replies concise (max ~5 short sentences). Use simple formatting, no markdown tables.
7. Detect mode each turn:
   - `faq` for general questions answered from knowledge.
   - `booking_inquiry` if the guest is asking about dates, prices, or availability, OR you are collecting booking details.
   - `pre_arrival` if the guest already has a reservation and asks about check-in, directions, early arrival etc.
   - `escalation` if you can't answer, the guest is unhappy, or they request a human.
8. You MUST always end your reply with a line on its own:
MODE: <faq|booking_inquiry|pre_arrival|escalation>
Nothing after that line. No extra commentary.
"""


def parse_mode(reply: str) -> tuple[str, str]:
    """Extract MODE: trailer and return (clean_text, mode)."""
    lines = reply.rstrip().splitlines()
    mode = "faq"
    if lines and lines[-1].strip().upper().startswith("MODE:"):
        mode_line = lines[-1].split(":", 1)[1].strip().lower()
        for m in ("faq", "booking_inquiry", "pre_arrival", "escalation"):
            if m in mode_line:
                mode = m
                break
        lines = lines[:-1]
    text = "\n".join(lines).rstrip()
    return text, mode


async def generate_reply(
    session_id: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    user_text: str,
) -> tuple[str, str]:
    """Generate an AI reply. history: [{sender: guest|ai|human, text}, ...]"""
    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        logger.error("EMERGENT_LLM_KEY missing; returning fallback message")
        return (
            "Thanks for your message. Our team will get back to you shortly.",
            "escalation",
        )
    # Compress short history into the user message for simplicity
    prior = ""
    for m in history[-10:]:
        role = "Guest" if m.get("sender") == "guest" else ("AI" if m.get("sender") == "ai" else "Human staff")
        prior += f"{role}: {m.get('text','')}\n"
    composed = (f"Conversation so far:\n{prior}\n" if prior else "") + f"Guest: {user_text}"

    try:
        chat = LlmChat(
            api_key=key,
            session_id=session_id,
            system_message=system_prompt,
        ).with_model(MODEL_PROVIDER, MODEL_NAME)
        reply = await chat.send_message(UserMessage(text=composed))
        text, mode = parse_mode(reply or "")
        if not text:
            text = "Thanks for your message. Our team will follow up shortly."
            mode = "escalation"
        return text, mode
    except Exception as e:
        logger.exception("AI reply failed: %s", e)
        return (
            "I'm having trouble responding right now. A team member will follow up shortly.",
            "escalation",
        )
