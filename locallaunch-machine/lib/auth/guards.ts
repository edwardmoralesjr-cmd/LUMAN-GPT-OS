import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Verifies a session exists. Redirects to /login if not.
 * Call this at the top of every protected Server Component / Route Handler
 * — proxy.ts route protection is defense-in-depth, not the sole guard.
 */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return { supabase, user };
}

/**
 * Verifies a session exists AND the profile has role = 'admin'. Redirects
 * non-admins to /dashboard rather than exposing a 403 that confirms the
 * route's existence.
 */
export async function requireAdmin() {
  const { supabase, user } = await requireUser();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error || !profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  return { supabase, user, profile };
}
