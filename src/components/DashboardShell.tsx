"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import AppTopbar from "@/components/AppTopbar";
import FloatingAssistantWidget from "@/components/FloatingAssistantWidget";
import type { PermissionKey } from "@/lib/permissions";

interface DashboardShellProps {
  user: { id: string; name: string; role: string; username: string };
  permissions: PermissionKey[];
  children: React.ReactNode;
}

export default function DashboardShell({ user, permissions, children }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("warehouse-sidebar-collapsed") === "true");
    } catch {
      // Sidebar remains expanded when browser storage is unavailable.
    }
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      window.localStorage.setItem("warehouse-sidebar-collapsed", String(collapsed));
    } catch {
      // The sidebar still works without persistent browser storage.
    }
  }, [collapsed, preferencesLoaded]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const resetForMobile = () => {
      if (media.matches) setCollapsed(false);
    };
    resetForMobile();
    media.addEventListener("change", resetForMobile);
    return () => media.removeEventListener("change", resetForMobile);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <div className={`app-shell ${collapsed ? "sidebar-is-collapsed" : ""}`}>
      <Sidebar
        user={user}
        permissions={permissions}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <main className="main-content">
        <AppTopbar user={user} permissions={permissions} onOpenMobileMenu={() => setMobileOpen(true)} />
        <div className="main-content-inner">{children}</div>
      </main>
      {permissions.includes("assistant.use") && (
        <FloatingAssistantWidget userId={user.id} userName={user.name} />
      )}
    </div>
  );
}
