// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

// Runs on every sign-in. The owner's role comes from an invitation row for
// their email address; no page or button can grant a role. The sign-in
// settings only let a password account in once its email is confirmed, and an
// address the sign-in reports as unconfirmed gets nothing.
async function grantInvitedRoles(user: { id: string; email?: string; emailVerified?: boolean }) {
  if (!user.email || user.emailVerified === false) return;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invitations, error } = await supabaseAdmin
      .from("invitations")
      .select("id, role")
      .eq("email", user.email.trim().toLowerCase())
      .is("used_at", null);
    if (error) throw error;
    for (const invitation of invitations) {
      const { error: roleError } = await supabaseAdmin
        .from("user_roles")
        .upsert(
          { user_id: user.id, role: invitation.role },
          { onConflict: "user_id,role", ignoreDuplicates: true },
        );
      if (roleError) throw roleError;
      const { error: usedError } = await supabaseAdmin
        .from("invitations")
        .update({ used_at: new Date().toISOString(), used_by: user.id })
        .eq("id", invitation.id);
      if (usedError) throw usedError;
    }
  } catch (error) {
    // Customers can still sign in; the role is tried again at the next sign-in.
    console.error("Could not apply role invitations", error);
  }
}

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/account",
      hooks: {
        session: {
          create: {
            before: async ({ user }) => {
              await grantInvitedRoles(user);
            },
          },
        },
      },
    });
  }
  return instance;
}
