# PRD — Hospitality AI Employee Template (Multi-tenant SaaS)

## Original problem statement (condensed)
Reusable, multi-tenant SaaS template for hospitality businesses (villas, boutique hotels, apartments). AI guest messaging + booking employee that answers 24/7, captures leads, sends pre-arrival info, supports multilingual communication, enables human takeover, and allows launching new properties from templates or JSON — without code changes.

## User choices (Feb 2026)
- AI: Claude Sonnet 4.5 via Emergent Universal LLM Key.
- Auth: BOTH JWT email/password + Emergent Google OAuth (unified users collection).
- Storage: Emergent object storage.
- v1 scope: core (multi-tenant + property config + AI chat widget + inbox + leads + 3 seeded demos). Advanced approval flows deferred.
- Design: professional hospitality SaaS aesthetic; muted Mediterranean blue (#0369A1); clean Manrope/Figtree typography.

## Architecture
- Backend: FastAPI + MongoDB (Motor). All routes under `/api`. JWT in httpOnly cookie.
- Frontend: React + Tailwind + shadcn/ui.
- LLM: `emergentintegrations.llm.chat.LlmChat` with Anthropic `claude-sonnet-4-5-20250929`.
- Storage: Emergent object storage (public via `/api/files/{path}`).

## Implemented (first shipping version, 2026-02)
- Multi-tenant data model: users, organizations, properties, room_types, faq_items, upsell_offers, message_templates, conversations, messages, leads, files.
- Auth: register/login/logout/me + Google OAuth session exchange; admin seed (admin@hospitality.app / admin123).
- Property CRUD + create-from-template (villa, boutique_hotel, apartment, blank) + duplicate + JSON export/import.
- Sub-resource CRUD per property: rooms, faqs, upsells, templates.
- Inbox: list conversations across org, view messages, human reply that pauses AI, toggle AI per conversation.
- Leads: list across org, filter/update status, CSV export.
- Public chat widget: `/chat/:slug` + API `/api/widget/property/{slug}` and `/api/widget/send` that runs Claude 4.5 using property-scoped system prompt. Auto-creates leads on booking inquiry, flags conversations needing review on escalation.
- Analytics overview endpoint.
- Onboarding wizard (Basics → Branding → Policies → Amenities → FAQ → AI → Publish).
- Image upload via Emergent object storage (logo, hero, gallery).
- Seed data: 3 demo properties, 4 leads, 2 conversations with messages.
- Design: design_guidelines.json followed (Manrope/Figtree, #0369A1 primary, #0F766E teal secondary).

## Test results (iteration_1)
- Backend: 35/35 tests passed.
- Frontend: all core flows verified (landing, login, register, dashboard, properties CRUD, inbox, leads, public chat widget with live Claude 4.5).
- Only minor: chat widget send button z-index vs Emergent badge (fixed in follow-up).

## Backlog / next iterations
- P1: WhatsApp / email / Instagram channels (structure ready — add adapters in `/api/channels/`).
- P1: Approval mode (draft replies queue) and audit log UI.
- P1: Role-based team management UI (invite staff to an org).
- P2: Analytics charts (response time, lead conversion).
- P2: PMS + booking engine integrations.
- P2: Review request automation and scheduled templates.
- P2: Voice/phone agent.
- P2: Superadmin org switcher UI.
