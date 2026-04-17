"""Pydantic models for Hospitality AI Employee SaaS."""
from __future__ import annotations
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, EmailStr, ConfigDict
import uuid


def _uuid() -> str:
    return str(uuid.uuid4())


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ============ USER / ORG ============
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str = Field(default_factory=_uuid)
    email: str
    name: str
    role: str = "owner"  # owner | staff | superadmin
    picture: Optional[str] = None
    auth_provider: str = "email"  # email | google
    created_at: str = Field(default_factory=_now_iso)


class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str
    org_name: Optional[str] = None


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class Organization(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    name: str
    owner_user_id: str
    created_at: str = Field(default_factory=_now_iso)


# ============ PROPERTY ============
class Contact(BaseModel):
    phone: Optional[str] = ""
    email: Optional[str] = ""
    whatsapp: Optional[str] = ""
    address: Optional[str] = ""
    maps_link: Optional[str] = ""
    emergency_contact: Optional[str] = ""


class Policies(BaseModel):
    check_in_time: str = "15:00"
    check_in_rules: str = ""
    check_out_time: str = "11:00"
    check_out_rules: str = ""
    self_check_in: str = ""
    parking: str = ""
    breakfast: str = ""
    wifi: str = ""
    pet_policy: str = ""
    children_policy: str = ""
    smoking_policy: str = ""
    cancellation_policy: str = ""
    payment_policy: str = ""
    late_check_in_policy: str = ""


class AIBehavior(BaseModel):
    tone: str = "friendly and professional"
    mode: str = "auto"  # auto | draft | manual
    paused: bool = False
    supported_languages: List[str] = Field(default_factory=lambda: ["en"])
    default_language: str = "en"
    escalation_keywords: List[str] = Field(
        default_factory=lambda: ["refund", "complaint", "lawyer", "urgent"]
    )


class Property(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    org_id: str
    slug: str
    template_type: str = "custom"  # villa | boutique_hotel | apartment | custom
    name: str
    type: str = "villa"
    short_description: str = ""
    full_description: str = ""
    logo_url: str = ""
    hero_url: str = ""
    gallery: List[str] = Field(default_factory=list)
    contact: Contact = Field(default_factory=Contact)
    timezone: str = "UTC"
    policies: Policies = Field(default_factory=Policies)
    amenities: List[str] = Field(default_factory=list)
    nearby: List[Dict[str, str]] = Field(default_factory=list)  # {name, distance}
    transfers: str = ""
    widget_greeting: str = ""
    ai: AIBehavior = Field(default_factory=AIBehavior)
    status: str = "draft"  # draft | published
    wizard_step: int = 0
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class PropertyPatch(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    logo_url: Optional[str] = None
    hero_url: Optional[str] = None
    gallery: Optional[List[str]] = None
    contact: Optional[Contact] = None
    timezone: Optional[str] = None
    policies: Optional[Policies] = None
    amenities: Optional[List[str]] = None
    nearby: Optional[List[Dict[str, str]]] = None
    transfers: Optional[str] = None
    widget_greeting: Optional[str] = None
    ai: Optional[AIBehavior] = None
    status: Optional[str] = None
    wizard_step: Optional[int] = None


# ============ SUBCOLLECTIONS ============
class RoomType(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    name: str
    description: str = ""
    capacity: int = 2
    price_info: str = ""
    features: List[str] = Field(default_factory=list)


class FaqItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    question: str
    answer: str
    category: str = "general"
    language: str = "en"


class UpsellOffer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    name: str
    description: str = ""
    price: str = ""


class MessageTemplate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    type: str  # pre_arrival | post_booking | review_request | welcome
    language: str = "en"
    subject: str = ""
    content: str


# ============ CONVERSATION / MESSAGE ============
class Conversation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    guest_name: Optional[str] = "Guest"
    guest_email: Optional[str] = ""
    channel: str = "web_widget"
    status: str = "open"  # open | human_takeover | closed
    ai_enabled: bool = True
    language: str = "en"
    mode: str = "faq"  # faq | booking_inquiry | pre_arrival | escalation
    created_at: str = Field(default_factory=_now_iso)
    last_message_at: str = Field(default_factory=_now_iso)
    needs_review: bool = False


class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    conversation_id: str
    property_id: str
    sender: str  # guest | ai | human
    text: str
    mode: str = "faq"
    created_at: str = Field(default_factory=_now_iso)


class WidgetSendInput(BaseModel):
    property_slug: str
    conversation_id: Optional[str] = None
    guest_name: Optional[str] = None
    guest_email: Optional[str] = None
    text: str
    language: Optional[str] = None


class HumanReplyInput(BaseModel):
    text: str


# ============ LEAD ============
class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=_uuid)
    property_id: str
    conversation_id: Optional[str] = None
    check_in: Optional[str] = None
    check_out: Optional[str] = None
    guests: Optional[int] = None
    room_preference: Optional[str] = None
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    special_requests: Optional[str] = None
    status: str = "new"  # new | hot | pending_follow_up | contacted | confirmed | closed
    notes: str = ""
    created_at: str = Field(default_factory=_now_iso)


class LeadPatch(BaseModel):
    check_in: Optional[str] = None
    check_out: Optional[str] = None
    guests: Optional[int] = None
    room_preference: Optional[str] = None
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    special_requests: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


# ============ MISC ============
class DuplicateInput(BaseModel):
    source_property_id: str
    new_name: str
    copy_branding: bool = True
    copy_faq: bool = True
    copy_policies: bool = True
    copy_rooms: bool = True
    copy_templates: bool = True
    copy_languages: bool = True


class CreateFromTemplateInput(BaseModel):
    template: str  # villa | boutique_hotel | apartment | blank
    name: str


class ImportConfigInput(BaseModel):
    config: Dict[str, Any]
    new_name: Optional[str] = None
