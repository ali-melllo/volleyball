"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

export interface AuthUser { id: string; username: string }
interface Ctx {
  user: AuthUser | null; loading: boolean;
  signIn: (u: string, p: string) => Promise<string | null>;
  signUp: (u: string, p: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

// Simple username + password accounts, checked by Postgres functions (see supabase/schema.sql).
// No email and no Supabase Auth are involved, so there are no email limits or format errors.
const KEY = "vc:session";
const parse = (raw: string | null): AuthUser | null => {
  try { const v = raw ? (JSON.parse(raw) as Partial<AuthUser>) : null; return v && typeof v.id === "string" && typeof v.username === "string" ? { id: v.id, username: v.username } : null; } catch { return null; }
};
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { setUser(parse(localStorage.getItem(KEY))); setLoading(false); }, []);

  const call = useCallback(async (fn: "signup_user" | "login_user", u: string, p: string) => {
    if (!supabase) return "Supabase is not configured.";
    const { data, error } = await supabase.rpc(fn, { p_username: u, p_password: p });
    if (error) return /function|schema cache/i.test(error.message) ? "Database not set up yet. Run supabase/schema.sql in the Supabase SQL Editor." : error.message;
    const v = parse(JSON.stringify(data));
    if (!v) return "Unexpected response from the database.";
    localStorage.setItem(KEY, JSON.stringify(v)); setUser(v); return null;
  }, []);
  const signIn = useCallback((u: string, p: string) => call("login_user", u, p), [call]);
  const signUp = useCallback((u: string, p: string) => call("signup_user", u, p), [call]);
  const signOut = useCallback(async () => { localStorage.removeItem(KEY); setUser(null); }, []);
  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading, signIn, signUp, signOut]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
