import "@/index.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/sonner";

import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import AuthCallback from "@/pages/AuthCallback";
import DashboardHome from "@/pages/DashboardHome";
import Properties from "@/pages/Properties";
import PropertyEditor from "@/pages/PropertyEditor";
import PropertyWizard from "@/pages/PropertyWizard";
import Inbox from "@/pages/Inbox";
import Leads from "@/pages/Leads";
import AISettings from "@/pages/AISettings";
import SettingsPage from "@/pages/SettingsPage";
import ChatDemo from "@/pages/ChatDemo";
import WidgetPicker from "@/pages/WidgetPicker";

function AppRouter() {
  // Handle emergent auth redirect (session_id in URL hash)
  if (typeof window !== "undefined" && window.location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth/callback" element={<AuthCallback />} />

      <Route path="/dashboard" element={<DashboardHome />} />
      <Route path="/dashboard/properties" element={<Properties />} />
      <Route path="/dashboard/properties/:id" element={<PropertyEditor />} />
      <Route path="/dashboard/properties/:id/wizard" element={<PropertyWizard />} />
      <Route path="/dashboard/inbox" element={<Inbox />} />
      <Route path="/dashboard/leads" element={<Leads />} />
      <Route path="/dashboard/ai" element={<AISettings />} />
      <Route path="/dashboard/settings" element={<SettingsPage />} />

      <Route path="/demo" element={<WidgetPicker />} />
      <Route path="/chat/:slug" element={<ChatDemo />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </BrowserRouter>
  );
}
