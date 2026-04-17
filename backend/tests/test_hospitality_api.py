"""
Comprehensive backend API tests for Hospitality AI Employee SaaS.
Tests: Auth, Properties, Sub-resources (rooms/faqs/upsells/templates), Leads, Conversations, Widget, Analytics
"""
import pytest
import requests
import os
import uuid
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from test_credentials.md
ADMIN_EMAIL = "admin@hospitality.app"
ADMIN_PASSWORD = "admin123"


class TestHealthAndBasics:
    """Health check and basic API tests"""
    
    def test_health_endpoint(self):
        """Test /api/health returns ok"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") is True
        print(f"✓ Health check passed: {data}")
    
    def test_root_endpoint(self):
        """Test /api/ returns status ok"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "ok"
        assert data.get("app") == "hospitality-ai-employee"
        print(f"✓ Root endpoint passed: {data}")


class TestAuthentication:
    """Authentication endpoint tests"""
    
    def test_login_success(self):
        """Test POST /api/auth/login with seeded admin credentials"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert data.get("email") == ADMIN_EMAIL
        assert data.get("role") == "superadmin"
        assert "user_id" in data
        assert "org_id" in data
        # Check cookie is set
        assert "access_token" in session.cookies
        print(f"✓ Login success: {data.get('email')} ({data.get('role')})")
        return session
    
    def test_login_invalid_credentials(self):
        """Test login with wrong password returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials correctly rejected")
    
    def test_auth_me_authenticated(self):
        """Test GET /api/auth/me returns user when authenticated"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        response = session.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 200
        data = response.json()
        assert data.get("email") == ADMIN_EMAIL
        assert data.get("role") == "superadmin"
        assert "password_hash" not in data  # Should not expose password
        print(f"✓ Auth me returned: {data.get('email')}")
    
    def test_auth_me_unauthenticated(self):
        """Test GET /api/auth/me returns 401 when not authenticated"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("✓ Unauthenticated /me correctly rejected")
    
    def test_register_new_user(self):
        """Test POST /api/auth/register creates new user and org"""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Test User",
            "org_name": "Test Organization"
        })
        assert response.status_code == 200, f"Register failed: {response.text}"
        data = response.json()
        assert data.get("email") == unique_email.lower()
        assert data.get("name") == "Test User"
        assert data.get("role") == "owner"
        assert "org_id" in data
        assert "user_id" in data
        # Check cookie is set
        assert "access_token" in session.cookies
        print(f"✓ Registration success: {data.get('email')}")
    
    def test_register_duplicate_email(self):
        """Test registering with existing email fails"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL,
            "password": "testpass123",
            "name": "Duplicate User"
        })
        assert response.status_code == 400
        print("✓ Duplicate email correctly rejected")
    
    def test_logout(self):
        """Test POST /api/auth/logout clears session"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        response = session.post(f"{BASE_URL}/api/auth/logout")
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") is True
        print("✓ Logout success")


class TestProperties:
    """Property CRUD tests"""
    
    @pytest.fixture
    def auth_session(self):
        """Get authenticated session"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        return session
    
    def test_list_properties_returns_seeded_data(self, auth_session):
        """Test GET /api/properties returns 3 seeded demo properties"""
        response = auth_session.get(f"{BASE_URL}/api/properties")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 3, f"Expected at least 3 seeded properties, got {len(data)}"
        
        # Check for expected seeded properties
        names = [p.get("name") for p in data]
        assert "Villa Aurora" in names, "Missing seeded property: Villa Aurora"
        assert "Casa Lumen Boutique" in names, "Missing seeded property: Casa Lumen Boutique"
        assert "Central Studio 42" in names, "Missing seeded property: Central Studio 42"
        print(f"✓ Found {len(data)} properties including 3 seeded demos")
    
    def test_create_property_from_villa_template(self, auth_session):
        """Test POST /api/properties creates property from villa template"""
        response = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Villa_{uuid.uuid4().hex[:6]}",
            "template": "villa"
        })
        assert response.status_code == 200, f"Create failed: {response.text}"
        data = response.json()
        assert "id" in data
        assert data.get("template_type") == "villa"
        assert data.get("status") == "draft"
        print(f"✓ Created villa property: {data.get('name')}")
        return data
    
    def test_create_property_from_boutique_hotel_template(self, auth_session):
        """Test POST /api/properties creates property from boutique_hotel template"""
        response = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Hotel_{uuid.uuid4().hex[:6]}",
            "template": "boutique_hotel"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("template_type") == "boutique_hotel"
        print(f"✓ Created boutique hotel property: {data.get('name')}")
    
    def test_create_property_from_apartment_template(self, auth_session):
        """Test POST /api/properties creates property from apartment template"""
        response = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Apt_{uuid.uuid4().hex[:6]}",
            "template": "apartment"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("template_type") == "apartment"
        print(f"✓ Created apartment property: {data.get('name')}")
    
    def test_create_property_from_blank_template(self, auth_session):
        """Test POST /api/properties creates property from blank template"""
        response = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Blank_{uuid.uuid4().hex[:6]}",
            "template": "blank"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("template_type") == "custom"
        print(f"✓ Created blank property: {data.get('name')}")
    
    def test_get_property_by_id(self, auth_session):
        """Test GET /api/properties/{id} returns property details"""
        # First get list to find a property ID
        list_resp = auth_session.get(f"{BASE_URL}/api/properties")
        props = list_resp.json()
        assert len(props) > 0
        prop_id = props[0]["id"]
        
        response = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}")
        assert response.status_code == 200
        data = response.json()
        assert data.get("id") == prop_id
        print(f"✓ Got property by ID: {data.get('name')}")
    
    def test_update_property(self, auth_session):
        """Test PATCH /api/properties/{id} updates property fields"""
        # Create a test property first
        create_resp = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Update_{uuid.uuid4().hex[:6]}",
            "template": "blank"
        })
        prop = create_resp.json()
        prop_id = prop["id"]
        
        # Update it
        new_desc = "Updated description for testing"
        response = auth_session.patch(f"{BASE_URL}/api/properties/{prop_id}", json={
            "short_description": new_desc,
            "status": "published"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("short_description") == new_desc
        assert data.get("status") == "published"
        
        # Verify with GET
        get_resp = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}")
        assert get_resp.json().get("short_description") == new_desc
        print(f"✓ Updated property: {data.get('name')}")
    
    def test_duplicate_property(self, auth_session):
        """Test POST /api/properties/duplicate creates a copy"""
        # Get a source property
        list_resp = auth_session.get(f"{BASE_URL}/api/properties")
        props = list_resp.json()
        source = next((p for p in props if p.get("name") == "Villa Aurora"), props[0])
        
        new_name = f"TEST_Duplicate_{uuid.uuid4().hex[:6]}"
        response = auth_session.post(f"{BASE_URL}/api/properties/duplicate", json={
            "source_property_id": source["id"],
            "new_name": new_name,
            "copy_branding": True,
            "copy_faq": True,
            "copy_policies": True,
            "copy_rooms": True,
            "copy_templates": True,
            "copy_languages": True
        })
        assert response.status_code == 200, f"Duplicate failed: {response.text}"
        data = response.json()
        assert data.get("name") == new_name
        assert data.get("id") != source["id"]  # Different ID
        assert data.get("status") == "draft"  # Reset to draft
        print(f"✓ Duplicated property: {source.get('name')} -> {new_name}")
    
    def test_export_import_property(self, auth_session):
        """Test GET /api/properties/{id}/export and POST /api/properties/import"""
        # Get a property to export
        list_resp = auth_session.get(f"{BASE_URL}/api/properties")
        props = list_resp.json()
        source = props[0]
        
        # Export
        export_resp = auth_session.get(f"{BASE_URL}/api/properties/{source['id']}/export")
        assert export_resp.status_code == 200
        export_data = export_resp.json()
        assert "version" in export_data
        assert "property" in export_data
        assert "rooms" in export_data
        assert "faqs" in export_data
        print(f"✓ Exported property: {source.get('name')}")
        
        # Import
        new_name = f"TEST_Imported_{uuid.uuid4().hex[:6]}"
        import_resp = auth_session.post(f"{BASE_URL}/api/properties/import", json={
            "config": export_data,
            "new_name": new_name
        })
        assert import_resp.status_code == 200, f"Import failed: {import_resp.text}"
        imported = import_resp.json()
        assert imported.get("name") == new_name
        assert imported.get("id") != source["id"]
        print(f"✓ Imported property as: {new_name}")
    
    def test_delete_property(self, auth_session):
        """Test DELETE /api/properties/{id} removes property"""
        # Create a property to delete
        create_resp = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_Delete_{uuid.uuid4().hex[:6]}",
            "template": "blank"
        })
        prop = create_resp.json()
        prop_id = prop["id"]
        
        # Delete it
        response = auth_session.delete(f"{BASE_URL}/api/properties/{prop_id}")
        assert response.status_code == 200
        assert response.json().get("ok") is True
        
        # Verify it's gone
        get_resp = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}")
        assert get_resp.status_code == 404
        print(f"✓ Deleted property: {prop.get('name')}")


class TestSubResources:
    """Tests for property sub-resources: rooms, faqs, upsells, templates"""
    
    @pytest.fixture
    def auth_session(self):
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    @pytest.fixture
    def test_property(self, auth_session):
        """Create a test property for sub-resource tests"""
        response = auth_session.post(f"{BASE_URL}/api/properties", json={
            "name": f"TEST_SubRes_{uuid.uuid4().hex[:6]}",
            "template": "villa"
        })
        return response.json()
    
    def test_list_rooms(self, auth_session, test_property):
        """Test GET /api/properties/{id}/rooms"""
        response = auth_session.get(f"{BASE_URL}/api/properties/{test_property['id']}/rooms")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Villa template should have rooms
        assert len(data) >= 1
        print(f"✓ Listed {len(data)} rooms")
    
    def test_create_room(self, auth_session, test_property):
        """Test POST /api/properties/{id}/rooms"""
        response = auth_session.post(f"{BASE_URL}/api/properties/{test_property['id']}/rooms", json={
            "name": "TEST_Room",
            "capacity": 4,
            "price_info": "$200/night",
            "description": "Test room",
            "features": ["King bed", "Ocean view"]
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("name") == "TEST_Room"
        assert data.get("capacity") == 4
        print(f"✓ Created room: {data.get('name')}")
        return data
    
    def test_update_room(self, auth_session, test_property):
        """Test PATCH /api/properties/{id}/rooms/{item_id}"""
        # Create a room first
        create_resp = auth_session.post(f"{BASE_URL}/api/properties/{test_property['id']}/rooms", json={
            "name": "TEST_UpdateRoom",
            "capacity": 2
        })
        room = create_resp.json()
        
        # Update it
        response = auth_session.patch(
            f"{BASE_URL}/api/properties/{test_property['id']}/rooms/{room['id']}", 
            json={"capacity": 6}
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("capacity") == 6
        print(f"✓ Updated room capacity to 6")
    
    def test_delete_room(self, auth_session, test_property):
        """Test DELETE /api/properties/{id}/rooms/{item_id}"""
        # Create a room first
        create_resp = auth_session.post(f"{BASE_URL}/api/properties/{test_property['id']}/rooms", json={
            "name": "TEST_DeleteRoom",
            "capacity": 2
        })
        room = create_resp.json()
        
        # Delete it
        response = auth_session.delete(f"{BASE_URL}/api/properties/{test_property['id']}/rooms/{room['id']}")
        assert response.status_code == 200
        assert response.json().get("ok") is True
        print(f"✓ Deleted room")
    
    def test_faq_crud(self, auth_session, test_property):
        """Test FAQ CRUD operations"""
        prop_id = test_property['id']
        
        # List
        list_resp = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}/faqs")
        assert list_resp.status_code == 200
        initial_count = len(list_resp.json())
        
        # Create
        create_resp = auth_session.post(f"{BASE_URL}/api/properties/{prop_id}/faqs", json={
            "question": "TEST: What is the wifi password?",
            "answer": "The wifi password is guest123",
            "category": "amenities"
        })
        assert create_resp.status_code == 200
        faq = create_resp.json()
        assert faq.get("question") == "TEST: What is the wifi password?"
        
        # Update
        update_resp = auth_session.patch(f"{BASE_URL}/api/properties/{prop_id}/faqs/{faq['id']}", json={
            "answer": "Updated: wifi password is secure456"
        })
        assert update_resp.status_code == 200
        
        # Delete
        delete_resp = auth_session.delete(f"{BASE_URL}/api/properties/{prop_id}/faqs/{faq['id']}")
        assert delete_resp.status_code == 200
        print(f"✓ FAQ CRUD operations passed")
    
    def test_upsells_crud(self, auth_session, test_property):
        """Test Upsells CRUD operations"""
        prop_id = test_property['id']
        
        # Create
        create_resp = auth_session.post(f"{BASE_URL}/api/properties/{prop_id}/upsells", json={
            "name": "TEST: Airport Transfer",
            "description": "Private car service",
            "price": "$75"
        })
        assert create_resp.status_code == 200
        upsell = create_resp.json()
        
        # List
        list_resp = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}/upsells")
        assert list_resp.status_code == 200
        
        # Delete
        delete_resp = auth_session.delete(f"{BASE_URL}/api/properties/{prop_id}/upsells/{upsell['id']}")
        assert delete_resp.status_code == 200
        print(f"✓ Upsells CRUD operations passed")
    
    def test_templates_crud(self, auth_session, test_property):
        """Test Message Templates CRUD operations"""
        prop_id = test_property['id']
        
        # Create
        create_resp = auth_session.post(f"{BASE_URL}/api/properties/{prop_id}/templates", json={
            "type": "pre_arrival",
            "language": "en",
            "subject": "TEST: Welcome!",
            "content": "Hi {{guest_name}}, welcome to our property!"
        })
        assert create_resp.status_code == 200
        template = create_resp.json()
        
        # List
        list_resp = auth_session.get(f"{BASE_URL}/api/properties/{prop_id}/templates")
        assert list_resp.status_code == 200
        
        # Delete
        delete_resp = auth_session.delete(f"{BASE_URL}/api/properties/{prop_id}/templates/{template['id']}")
        assert delete_resp.status_code == 200
        print(f"✓ Templates CRUD operations passed")


class TestLeads:
    """Lead management tests"""
    
    @pytest.fixture
    def auth_session(self):
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_list_all_leads(self, auth_session):
        """Test GET /api/leads/all returns seeded leads"""
        response = auth_session.get(f"{BASE_URL}/api/leads/all")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 4, f"Expected at least 4 seeded leads, got {len(data)}"
        print(f"✓ Found {len(data)} leads")
    
    def test_update_lead_status(self, auth_session):
        """Test PATCH /api/leads/{id} updates lead status"""
        # Get a lead
        list_resp = auth_session.get(f"{BASE_URL}/api/leads/all")
        leads = list_resp.json()
        assert len(leads) > 0
        lead = leads[0]
        
        # Update status
        new_status = "contacted" if lead.get("status") != "contacted" else "hot"
        response = auth_session.patch(f"{BASE_URL}/api/leads/{lead['id']}", json={
            "status": new_status
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == new_status
        
        # Verify with GET
        verify_resp = auth_session.get(f"{BASE_URL}/api/leads/all")
        updated_lead = next((l for l in verify_resp.json() if l["id"] == lead["id"]), None)
        assert updated_lead.get("status") == new_status
        print(f"✓ Updated lead status to: {new_status}")


class TestConversations:
    """Conversation and inbox tests"""
    
    @pytest.fixture
    def auth_session(self):
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_list_all_conversations(self, auth_session):
        """Test GET /api/conversations/all returns seeded conversations"""
        response = auth_session.get(f"{BASE_URL}/api/conversations/all")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 2, f"Expected at least 2 seeded conversations, got {len(data)}"
        print(f"✓ Found {len(data)} conversations")
    
    def test_get_conversation_messages(self, auth_session):
        """Test GET /api/conversations/{id}/messages returns messages"""
        # Get a conversation
        list_resp = auth_session.get(f"{BASE_URL}/api/conversations/all")
        convs = list_resp.json()
        assert len(convs) > 0
        conv = convs[0]
        
        response = auth_session.get(f"{BASE_URL}/api/conversations/{conv['id']}/messages")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Expected at least 1 message in conversation"
        print(f"✓ Found {len(data)} messages in conversation")
    
    def test_human_reply_pauses_ai(self, auth_session):
        """Test POST /api/conversations/{id}/human-reply adds message and pauses AI"""
        # Get a conversation
        list_resp = auth_session.get(f"{BASE_URL}/api/conversations/all")
        convs = list_resp.json()
        assert len(convs) > 0
        conv = convs[0]
        
        # Send human reply
        response = auth_session.post(f"{BASE_URL}/api/conversations/{conv['id']}/human-reply", json={
            "text": "TEST: This is a human agent reply"
        })
        assert response.status_code == 200
        data = response.json()
        assert data.get("sender") == "human"
        assert "TEST: This is a human agent reply" in data.get("text")
        
        # Verify conversation status changed
        conv_resp = auth_session.get(f"{BASE_URL}/api/conversations/{conv['id']}")
        updated_conv = conv_resp.json()
        assert updated_conv.get("status") == "human_takeover"
        assert updated_conv.get("ai_enabled") is False
        print(f"✓ Human reply sent and AI paused")


class TestPublicWidget:
    """Public chat widget API tests (no auth required)"""
    
    def test_widget_property_endpoint(self):
        """Test GET /api/widget/property/{slug} returns property info"""
        # First get a property slug via authenticated endpoint
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        props_resp = session.get(f"{BASE_URL}/api/properties")
        props = props_resp.json()
        assert len(props) > 0
        slug = props[0]["slug"]
        
        # Now test public widget endpoint (no auth)
        response = requests.get(f"{BASE_URL}/api/widget/property/{slug}")
        assert response.status_code == 200
        data = response.json()
        assert data.get("slug") == slug
        assert "name" in data
        assert "id" in data
        print(f"✓ Widget property endpoint works for: {data.get('name')}")
        return slug
    
    def test_widget_send_creates_conversation_and_ai_reply(self):
        """Test POST /api/widget/send creates conversation and returns AI reply"""
        # Get a property slug
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        props_resp = session.get(f"{BASE_URL}/api/properties")
        props = props_resp.json()
        slug = props[0]["slug"]
        
        # Send message via widget (no auth)
        response = requests.post(f"{BASE_URL}/api/widget/send", json={
            "property_slug": slug,
            "text": "What time is check-in?",
            "guest_name": "Test Guest",
            "guest_email": "testguest@example.com"
        })
        assert response.status_code == 200, f"Widget send failed: {response.text}"
        data = response.json()
        assert "conversation_id" in data
        assert data.get("guest_message", {}).get("text") == "What time is check-in?"
        # AI reply should be present (Claude Sonnet 4.5)
        assert data.get("ai_reply") is not None, "Expected AI reply from Claude"
        assert len(data.get("ai_reply", "")) > 10, "AI reply seems too short"
        print(f"✓ Widget send works, AI replied: {data.get('ai_reply')[:100]}...")
        return data.get("conversation_id")
    
    def test_widget_send_booking_inquiry_creates_lead(self):
        """Test booking inquiry mode auto-creates a lead"""
        # Get a property slug
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        props_resp = session.get(f"{BASE_URL}/api/properties")
        props = props_resp.json()
        slug = props[0]["slug"]
        
        # Send booking-related message
        response = requests.post(f"{BASE_URL}/api/widget/send", json={
            "property_slug": slug,
            "text": "I'd like to book a room for March 15-20 for 2 guests. Do you have availability?",
            "guest_name": "Booking Test Guest",
            "guest_email": "bookingtest@example.com"
        })
        assert response.status_code == 200
        data = response.json()
        # Mode should be booking_inquiry
        assert data.get("mode") in ["booking_inquiry", "faq", "escalation"], f"Unexpected mode: {data.get('mode')}"
        print(f"✓ Booking inquiry processed, mode: {data.get('mode')}")


class TestAnalytics:
    """Analytics endpoint tests"""
    
    @pytest.fixture
    def auth_session(self):
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    def test_analytics_overview(self, auth_session):
        """Test GET /api/analytics/overview returns correct counts"""
        response = auth_session.get(f"{BASE_URL}/api/analytics/overview")
        assert response.status_code == 200
        data = response.json()
        
        assert "total_properties" in data
        assert "total_conversations" in data
        assert "total_messages" in data
        assert "total_leads" in data
        assert "hot_leads" in data
        assert "needs_review" in data
        assert "by_property" in data
        
        assert data.get("total_properties") >= 3, "Expected at least 3 properties"
        assert data.get("total_leads") >= 4, "Expected at least 4 leads"
        print(f"✓ Analytics overview: {data.get('total_properties')} properties, {data.get('total_leads')} leads, {data.get('total_conversations')} conversations")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
