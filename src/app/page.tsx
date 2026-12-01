"use client";

import React, { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import AppHeader from "@/components/layout/AppHeader";
import BottomNavigation, { ActiveTab } from "@/components/layout/BottomNavigation";
import QuickTimeEntryForm from "@/components/entry/QuickTimeEntryForm";
import BitacoraView from "@/components/bitacora/BitacoraView";
import ReportesView from "@/components/reportes/ReportesView";
import LoginView from "@/components/auth/LoginView";
import { AuthUser } from "@/types/database";
import { AUTH_CHANGE_EVENT, getRawStoredUser, logout, saveStoredUser } from "@/lib/auth-service";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";

const noopSubscribe = () => () => {};

function subscribeAuth(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
  };
}

export default function Home() {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const rawStoredUser = useSyncExternalStore(subscribeAuth, getRawStoredUser, () => null);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("entry");

  const currentUser = useMemo<AuthUser | null>(() => {
    if (!rawStoredUser) return null;
    try {
      return JSON.parse(rawStoredUser);
    } catch {
      return null;
    }
  }, [rawStoredUser]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash.includes("type=recovery") || search.includes("type=recovery")) {
        const timer = setTimeout(() => setIsRecoveryMode(true), 0);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await logout();
  };

  if (!isClient) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 text-sm">
        Cargando taller...
      </div>
    );
  }

  // Mostrar pantalla de actualización de contraseña si viene de un enlace de recuperación
  if (isRecoveryMode) {
    return (
      <LoginView
        key="recovery"
        initialMode="update-password"
        onLoginSuccess={(user) => {
          setIsRecoveryMode(false);
          saveStoredUser(user);
        }}
        onRecoveryComplete={() => setIsRecoveryMode(false)}
      />
    );
  }

  // Si no hay técnico autenticado, mostrar Login
  if (!currentUser) {
    return <LoginView key="auth" onLoginSuccess={(user) => saveStoredUser(user)} />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6">
        <AppHeader currentUser={currentUser} onLogout={handleLogout} />

        {activeTab === "entry" && (
          <div className="animate-in fade-in duration-150">
            <QuickTimeEntryForm
              currentUser={currentUser}
              onSuccess={() => setActiveTab("bitacora")}
            />
          </div>
        )}

        {activeTab === "bitacora" && (
          <div className="animate-in fade-in duration-150">
            <BitacoraView />
          </div>
        )}

        {activeTab === "reportes" && (
          <div className="animate-in fade-in duration-150">
            <ReportesView />
          </div>
        )}
      </main>

      <BottomNavigation activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}
