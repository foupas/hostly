"""Preset property templates + seed demo data.
These are plain dicts — ALL fields are editable from the admin UI.
This file never contains business logic tightly coupled to one property.
"""
from __future__ import annotations
from typing import Dict, Any, List


VILLA_TEMPLATE: Dict[str, Any] = {
    "template_type": "villa",
    "type": "villa",
    "short_description": "Private villa with pool for up to 8 guests.",
    "full_description": (
        "A serene private villa designed for relaxed, independent stays. "
        "Enjoy a private pool, sun terrace, and fully-equipped kitchen — "
        "perfect for families, couples, or small groups."
    ),
    "timezone": "Europe/Rome",
    "contact": {
        "phone": "+00 000 000 0000",
        "email": "stay@example.com",
        "whatsapp": "+00 000 000 0000",
        "address": "Edit address from the admin panel",
        "maps_link": "",
        "emergency_contact": "",
    },
    "policies": {
        "check_in_time": "16:00",
        "check_in_rules": "Self check-in with smart lock. Code sent 24h before arrival.",
        "check_out_time": "10:00",
        "check_out_rules": "Leave keys on the kitchen counter.",
        "self_check_in": "Smart lock code shared via email/WhatsApp 24h before arrival.",
        "parking": "Free private parking for 2 cars.",
        "breakfast": "Not included — nearby bakeries within 500m.",
        "wifi": "Free high-speed Wi-Fi. Network: Villa-Guest, password provided on arrival.",
        "pet_policy": "Small pets allowed on request (one-time cleaning fee).",
        "children_policy": "Children welcome. Crib available on request.",
        "smoking_policy": "No smoking indoors. Designated area on terrace.",
        "cancellation_policy": "Free cancellation up to 14 days before arrival.",
        "payment_policy": "30% deposit at booking, balance 7 days before arrival.",
        "late_check_in_policy": "Late check-in available any time with smart lock.",
    },
    "amenities": ["Private pool", "Air conditioning", "Wi-Fi", "Kitchen", "Washer", "Free parking", "Garden", "BBQ"],
    "nearby": [
        {"name": "Beach", "distance": "2.5 km"},
        {"name": "Supermarket", "distance": "500 m"},
        {"name": "Restaurants", "distance": "5 min walk"},
    ],
    "transfers": "Airport transfer available on request — 45 minutes drive.",
    "ai": {
        "tone": "warm, relaxed, personal — like a friendly villa host",
        "mode": "auto",
        "paused": False,
        "supported_languages": ["en", "it", "fr", "de"],
        "default_language": "en",
        "escalation_keywords": ["refund", "complaint", "urgent", "lawyer"],
    },
    "rooms": [
        {"name": "Master Bedroom", "capacity": 2, "price_info": "Included in villa price", "description": "King bed, en-suite, sea view.", "features": ["King bed", "En-suite", "Sea view"]},
        {"name": "Twin Room", "capacity": 2, "price_info": "Included", "description": "Two single beds, garden view.", "features": ["Twin beds", "Garden view"]},
        {"name": "Family Room", "capacity": 4, "price_info": "Included", "description": "Queen bed + bunk beds for children.", "features": ["Queen bed", "Bunk beds"]},
    ],
    "faqs": [
        {"question": "What time is check-in?", "answer": "Check-in is from 16:00. Self check-in via smart lock anytime after.", "category": "arrival"},
        {"question": "Is parking available?", "answer": "Yes — free private parking for up to 2 cars.", "category": "amenities"},
        {"question": "Do you allow pets?", "answer": "Small pets are allowed on request with a one-time cleaning fee.", "category": "policies"},
        {"question": "Is breakfast included?", "answer": "Breakfast is not included. Several bakeries are within 500m.", "category": "amenities"},
        {"question": "How far is the beach?", "answer": "The nearest beach is 2.5 km away — about 5 minutes by car.", "category": "location"},
    ],
    "upsells": [
        {"name": "Private chef dinner", "description": "3-course dinner prepared in the villa.", "price": "€85 per person"},
        {"name": "Airport transfer", "description": "Door-to-door private transfer.", "price": "€90 one way"},
        {"name": "Daily cleaning", "description": "Add daily housekeeping to your stay.", "price": "€45 per day"},
    ],
    "templates": [
        {"type": "pre_arrival", "language": "en", "subject": "Your villa is ready",
         "content": "Hi {{guest_name}}! Your villa is ready for your arrival on {{check_in}}. Your smart-lock code is {{code}}. We can't wait to welcome you!"},
        {"type": "post_booking", "language": "en", "subject": "Booking confirmed",
         "content": "Hi {{guest_name}}, your stay is confirmed for {{check_in}} → {{check_out}}. We'll send arrival instructions 24h before check-in."},
        {"type": "review_request", "language": "en", "subject": "How was your stay?",
         "content": "Hi {{guest_name}}, thanks for staying with us! If you enjoyed the villa, a quick review means a lot."},
    ],
}


BOUTIQUE_HOTEL_TEMPLATE: Dict[str, Any] = {
    "template_type": "boutique_hotel",
    "type": "boutique_hotel",
    "short_description": "18-room design-forward boutique hotel in the city centre.",
    "full_description": (
        "A curated boutique hotel with 18 individually-designed rooms, a rooftop bar, "
        "and a locally-sourced breakfast. Personal concierge, daily housekeeping, "
        "and 24/7 reception."
    ),
    "timezone": "Europe/Lisbon",
    "contact": {
        "phone": "+00 000 000 0000",
        "email": "reception@example.com",
        "whatsapp": "+00 000 000 0000",
        "address": "Edit address from the admin panel",
        "maps_link": "",
        "emergency_contact": "",
    },
    "policies": {
        "check_in_time": "15:00",
        "check_in_rules": "Reception is staffed 24/7. Photo ID required.",
        "check_out_time": "12:00",
        "check_out_rules": "Late check-out until 14:00 subject to availability.",
        "self_check_in": "Not required — reception is always open.",
        "parking": "Valet parking available for a fee.",
        "breakfast": "Continental breakfast included, served 07:30–10:30.",
        "wifi": "Complimentary high-speed Wi-Fi in all rooms and public areas.",
        "pet_policy": "Pets not allowed, except registered service animals.",
        "children_policy": "Children of all ages welcome. Cribs and extra beds on request.",
        "smoking_policy": "Non-smoking property. Designated outdoor area available.",
        "cancellation_policy": "Free cancellation up to 48 hours before arrival.",
        "payment_policy": "Card guarantee at booking. Payment on arrival.",
        "late_check_in_policy": "No surcharge for late arrivals — 24/7 reception.",
    },
    "amenities": ["Rooftop bar", "Daily housekeeping", "Concierge", "24/7 reception", "Breakfast", "Wi-Fi", "Laundry service"],
    "nearby": [
        {"name": "Historic city centre", "distance": "200 m"},
        {"name": "Museum district", "distance": "800 m"},
        {"name": "Metro station", "distance": "300 m"},
    ],
    "transfers": "Private airport transfer available on request.",
    "ai": {
        "tone": "polished, discreet, concierge-style",
        "mode": "auto",
        "paused": False,
        "supported_languages": ["en", "pt", "es", "fr"],
        "default_language": "en",
        "escalation_keywords": ["refund", "complaint", "manager", "urgent"],
    },
    "rooms": [
        {"name": "Classic Queen", "capacity": 2, "price_info": "From €120 / night", "description": "Queen bed, city view.", "features": ["Queen bed", "City view", "Rainshower"]},
        {"name": "Deluxe King", "capacity": 2, "price_info": "From €160 / night", "description": "King bed, balcony.", "features": ["King bed", "Balcony", "Bathtub"]},
        {"name": "Junior Suite", "capacity": 3, "price_info": "From €220 / night", "description": "King bed + sofa bed, lounge area.", "features": ["King bed", "Sofa bed", "Lounge"]},
    ],
    "faqs": [
        {"question": "Is breakfast included?", "answer": "Yes — a continental breakfast is served 07:30–10:30.", "category": "amenities"},
        {"question": "Do you have airport transfers?", "answer": "We can arrange a private transfer — please share your flight details.", "category": "transfers"},
        {"question": "What time is check-out?", "answer": "Check-out is at 12:00. Late check-out until 14:00 is possible on request.", "category": "policies"},
        {"question": "Is the rooftop bar open to guests?", "answer": "Yes — the rooftop bar is open daily from 18:00 to midnight.", "category": "amenities"},
    ],
    "upsells": [
        {"name": "Airport transfer", "description": "Private car, meet & greet.", "price": "€55 one way"},
        {"name": "Spa treatment", "description": "60-minute signature massage.", "price": "€95"},
        {"name": "Early check-in", "description": "Guaranteed early arrival from 10:00.", "price": "€30"},
    ],
    "templates": [
        {"type": "pre_arrival", "language": "en", "subject": "Looking forward to your arrival",
         "content": "Dear {{guest_name}}, we look forward to welcoming you on {{check_in}}. Reception is open 24/7 — please let us know your approximate arrival time."},
        {"type": "post_booking", "language": "en", "subject": "Reservation confirmed",
         "content": "Dear {{guest_name}}, your reservation for {{check_in}} → {{check_out}} is confirmed. Please don't hesitate to reach out with any special requests."},
        {"type": "review_request", "language": "en", "subject": "Thank you for staying with us",
         "content": "Dear {{guest_name}}, thank you for choosing our hotel. We'd be grateful for your feedback on your recent stay."},
    ],
}


APARTMENT_TEMPLATE: Dict[str, Any] = {
    "template_type": "apartment",
    "type": "apartment",
    "short_description": "Central 1-bedroom apartment, sleeps 3 — self check-in.",
    "full_description": (
        "A modern, central apartment perfect for short stays. Self check-in, "
        "fast Wi-Fi, and a fully-equipped kitchen. Ideal for remote workers "
        "and weekend travellers."
    ),
    "timezone": "Europe/Madrid",
    "contact": {
        "phone": "+00 000 000 0000",
        "email": "host@example.com",
        "whatsapp": "+00 000 000 0000",
        "address": "Edit address from the admin panel",
        "maps_link": "",
        "emergency_contact": "",
    },
    "policies": {
        "check_in_time": "15:00",
        "check_in_rules": "Self check-in via keybox. Instructions sent 24h before arrival.",
        "check_out_time": "11:00",
        "check_out_rules": "Place keys back in the keybox and close the door.",
        "self_check_in": "Keybox code shared 24h before arrival.",
        "parking": "Street parking in the area — paid, 09:00–20:00 weekdays.",
        "breakfast": "Not provided. Nespresso machine and basics included.",
        "wifi": "Free fiber Wi-Fi. Network name and password on the fridge.",
        "pet_policy": "No pets allowed.",
        "children_policy": "Children welcome. No crib available.",
        "smoking_policy": "Strictly no smoking — cleaning fee applies.",
        "cancellation_policy": "Non-refundable after booking.",
        "payment_policy": "Full payment at booking.",
        "late_check_in_policy": "Self check-in available any time.",
    },
    "amenities": ["Wi-Fi", "Kitchen", "Washer", "Smart TV", "Coffee machine", "Iron", "Self check-in"],
    "nearby": [
        {"name": "Metro station", "distance": "150 m"},
        {"name": "Supermarket", "distance": "100 m"},
        {"name": "City centre", "distance": "1.2 km"},
    ],
    "transfers": "Public transport is recommended — metro station 2 minutes walk.",
    "ai": {
        "tone": "friendly, clear, to-the-point",
        "mode": "auto",
        "paused": False,
        "supported_languages": ["en", "es"],
        "default_language": "en",
        "escalation_keywords": ["refund", "complaint", "urgent"],
    },
    "rooms": [
        {"name": "Bedroom", "capacity": 2, "price_info": "Whole apartment", "description": "Queen bed, blackout blinds.", "features": ["Queen bed", "Blackout blinds"]},
        {"name": "Sofa bed (living room)", "capacity": 1, "price_info": "Included", "description": "Comfortable sofa bed for one extra guest.", "features": ["Sofa bed"]},
    ],
    "faqs": [
        {"question": "How do I check in?", "answer": "Self check-in via a keybox. We send the code 24h before arrival.", "category": "arrival"},
        {"question": "Is there parking?", "answer": "Street parking is available in the area — paid on weekdays 09:00–20:00.", "category": "amenities"},
        {"question": "Is the apartment non-smoking?", "answer": "Yes, smoking is strictly not allowed — a cleaning fee applies.", "category": "policies"},
    ],
    "upsells": [
        {"name": "Mid-stay cleaning", "description": "Fresh towels + cleaning during your stay.", "price": "€40"},
        {"name": "Late check-out", "description": "Stay until 14:00 if available.", "price": "€25"},
    ],
    "templates": [
        {"type": "pre_arrival", "language": "en", "subject": "Arrival instructions",
         "content": "Hi {{guest_name}}, your arrival is on {{check_in}}. Keybox code: {{code}}. Full instructions attached."},
        {"type": "post_booking", "language": "en", "subject": "Booking confirmed",
         "content": "Hi {{guest_name}}, your booking is confirmed for {{check_in}} → {{check_out}}. Full instructions will arrive 24h before."},
        {"type": "review_request", "language": "en", "subject": "Quick favour",
         "content": "Hi {{guest_name}}, thanks for staying! If you enjoyed the place, a short review would mean a lot."},
    ],
}


TEMPLATES: Dict[str, Dict[str, Any]] = {
    "villa": VILLA_TEMPLATE,
    "boutique_hotel": BOUTIQUE_HOTEL_TEMPLATE,
    "apartment": APARTMENT_TEMPLATE,
}


def blank_template(name: str) -> Dict[str, Any]:
    return {
        "template_type": "custom",
        "type": "villa",
        "short_description": "",
        "full_description": "",
        "timezone": "UTC",
        "contact": {"phone": "", "email": "", "whatsapp": "", "address": "", "maps_link": "", "emergency_contact": ""},
        "policies": {},
        "amenities": [],
        "nearby": [],
        "transfers": "",
        "ai": {"tone": "friendly and professional", "mode": "auto", "paused": False, "supported_languages": ["en"], "default_language": "en", "escalation_keywords": []},
        "rooms": [],
        "faqs": [],
        "upsells": [],
        "templates": [],
    }
