import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Service-role Supabase client. BYPASSES ROW LEVEL SECURITY.
 *
 * `import "server-only"` makes any accidental client-bundle import a build
 * error. Use this ONLY for:
 *   - Stripe webhook handlers (no user session exists)
 *   - Background job workers
 *   - Admin-only server routes that have already verified the caller's
 *     admin role via a normal (RLS-respecting) client first
 *
 * Never pass request-derived, unvalidated data straight into a query run
 * with this client — there is no RLS safety net behind it.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase admin client requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
