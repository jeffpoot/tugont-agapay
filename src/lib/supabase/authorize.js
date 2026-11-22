import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

// For protected admin pages and other role-restricted pages.
export async function requireRole(allowedRoles = []) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    redirect("/unauthorized");
  }

  if (!allowedRoles.includes(profile.role)) {
    redirect("/unauthorized");
  }

  return { user, profile };
}

// For admin-only pages.
export async function requireAdmin() {
  return requireRole(["admin"]);
}

// For resident-only role-restricted pages.
export async function requireResidentRole() {
  return requireRole(["resident"]);
}

// For resident pages.
// Any authenticated user can access, including pending residents.
export async function requireResident() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return { user };
}